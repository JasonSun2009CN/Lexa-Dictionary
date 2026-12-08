import { create } from "zustand";
import { builtinDictionary, renderBuiltinHTML } from "../lib/builtin";
import {
  deleteDictionary,
  deleteDictionaryIndex,
  getAllDictionaries,
  getDictionaryFile,
  getDictionaryIndex,
  putDictionary,
  saveDictionaryFile,
  saveDictionaryIndex,
} from "../lib/db";
import { mdx } from "../lib/mdx/client";
import { stripHtml } from "../lib/format";
import { useLibraryStore } from "./library";
import type { DictEntryResult, DictMeta } from "../types";

export interface ImportJob {
  id: string;
  fileName: string;
  progress: number;
  phase: string;
  error?: string;
}

interface DictState {
  dicts: DictMeta[];
  loaded: Record<string, boolean>;
  loading: Record<string, boolean>;
  jobs: ImportJob[];
  initializing: boolean;
  init: () => Promise<void>;
  ensureLoaded: (id: string) => Promise<boolean>;
  suggest: (query: string, limit?: number) => Promise<{ dictId: string; word: string }[]>;
  lookup: (word: string) => Promise<DictEntryResult[]>;
  importFiles: (files: File[]) => Promise<void>;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  reorder: (ids: string[]) => Promise<void>;
  move: (id: string, delta: number) => Promise<void>;
  setJobs: (jobs: ImportJob[]) => void;
}

const builtinMeta: DictMeta = {
  id: builtinDictionary.id,
  name: builtinDictionary.name,
  description: builtinDictionary.description,
  fileName: "builtin",
  fileSize: 0,
  entryCount: builtinDictionary.entries.length,
  enabled: true,
  builtin: true,
  importedAt: 0,
  order: -1,
  accent: "#b7462a",
};

/**
 * Imported dictionaries get compact 0-based order values, so a freshly
 * imported dictionary always lands after the ones already installed.
 */
function nextOrder(dicts: DictMeta[]) {
  const orders = dicts.filter((d) => !d.builtin).map((d) => d.order);
  return orders.length ? Math.max(...orders) + 1 : 0;
}

export const useDictStore = create<DictState>((set, get) => ({
  dicts: [],
  loaded: {},
  loading: {},
  jobs: [],
  initializing: true,

  async init() {
    let all: DictMeta[];
    try {
      all = await getAllDictionaries();
      if (!all.some((d) => d.id === "builtin")) {
        await putDictionary(builtinMeta);
        all = [builtinMeta, ...all];
      }
    } catch {
      // IndexedDB can be unavailable (private windows, locked profiles).
      // The built-in dictionary still works for the current session.
      set({ dicts: [builtinMeta], initializing: false });
      return;
    }
    set({ dicts: all, initializing: false });
    // Load enabled dictionaries into the worker in the background.
    for (const dict of all) {
      if (dict.enabled && !dict.builtin) {
        get().ensureLoaded(dict.id).catch(() => undefined);
      }
    }
  },

  async ensureLoaded(id: string) {
    if (id === "builtin") return true;
    if (get().loaded[id]) return true;
    if (get().loading[id]) {
      // Wait for an in-flight load.
      for (let i = 0; i < 100; i++) {
        await new Promise((r) => setTimeout(r, 100));
        if (get().loaded[id]) return true;
        if (!get().loading[id]) break;
      }
      return !!get().loaded[id];
    }
    set((s) => ({ loading: { ...s.loading, [id]: true } }));
    try {
      const [file, index] = await Promise.all([getDictionaryFile(id), getDictionaryIndex(id)]);
      if (!file || !index) throw new Error("词库文件缺失");
      await mdx.load(id, file, index.headwords, index.offsets);
      set((s) => ({
        loaded: { ...s.loaded, [id]: true },
        loading: { ...s.loading, [id]: false },
      }));
      return true;
    } catch (err) {
      set((s) => ({ loading: { ...s.loading, [id]: false } }));
      throw err;
    }
  },

  async suggest(query, limit = 12) {
    const q = query.trim();
    if (!q) return [];
    const enabled = get().dicts.filter((d) => d.enabled);
    const out: { dictId: string; word: string }[] = [];
    const seen = new Set<string>();
    const builtin = useLibraryStore.getState().settings.showBuiltin
      ? enabled.find((d) => d.builtin)
      : undefined;
    if (builtin) {
      const lower = q.toLowerCase();
      const matches = builtinDictionary.entries
        .filter((e) => e.word.toLowerCase().startsWith(lower))
        .sort((a, b) => a.word.length - b.word.length)
        .slice(0, 6);
      for (const m of matches) {
        seen.add(m.word.toLowerCase());
        out.push({ dictId: "builtin", word: m.word });
      }
    }
    const ids = enabled.filter((d) => !d.builtin).map((d) => d.id);
    if (ids.length) {
      try {
        const remote = await mdx.suggest(q, limit, ids);
        for (const r of remote) {
          if (!seen.has(r.word.toLowerCase())) {
            seen.add(r.word.toLowerCase());
            out.push(r);
          }
        }
      } catch {
        // A dictionary that has not finished loading should not break search.
      }
    }
    return out.slice(0, limit);
  },

  async lookup(word) {
    const q = word.trim();
    if (!q) return [];
    const enabled = get().dicts.filter((d) => d.enabled);
    const results: DictEntryResult[] = [];

    const builtin = useLibraryStore.getState().settings.showBuiltin
      ? enabled.find((d) => d.builtin)
      : undefined;
    if (builtin) {
      const exact = builtinDictionary.entries.find((e) => e.word.toLowerCase() === q.toLowerCase());
      if (exact) {
        results.push({
          dictId: "builtin",
          dictName: builtin.name,
          headword: exact.word,
          definition: renderBuiltinHTML(exact),
          builtin: true,
        });
      }
    }

    for (const dict of enabled) {
      if (dict.builtin) continue;
      try {
        const ok = await get().ensureLoaded(dict.id);
        if (!ok) continue;
        const found = await mdx.lookup(dict.id, q);
        if (found && found.definition) {
          results.push({
            dictId: dict.id,
            dictName: dict.name,
            headword: found.headword,
            definition: found.definition,
            stylesheet: found.stylesheet || undefined,
          });
        }
      } catch {
        // Skip broken dictionaries but keep the rest usable.
      }
    }
    return results;
  },

  async importFiles(files) {
    const newJobs: ImportJob[] = [];
    for (const file of files) {
      if (!/\.mdx$/i.test(file.name)) continue;
      newJobs.push({
        id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        progress: 0,
        phase: "读取文件",
      });
    }
    if (!newJobs.length) return;
    set((s) => ({ jobs: [...s.jobs, ...newJobs] }));

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!/\.mdx$/i.test(file.name)) continue;
      const job = newJobs.shift();
      if (!job) break;
      const update = (patch: Partial<ImportJob>) =>
        set((s) => ({
          jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, ...patch } : j)),
        }));
      try {
        const id = `mdx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const buffer = await file.arrayBuffer();
        update({ phase: "解析词库", progress: 3 });
        const slice = buffer.slice(0);
        const result = await mdx.importDictionary(id, slice, (done, total) => {
          update({
            phase: "建立词条索引",
            progress: 3 + Math.round((done / Math.max(total, 1)) * 92),
          });
        });
        update({ phase: "写入本地存储", progress: 96 });
        await saveDictionaryFile(id, buffer);
        await saveDictionaryIndex({ id, headwords: result.headwords, offsets: result.offsets });
        const rawTitle = result.meta.title?.trim() || "";
        const title =
          rawTitle && !/^title\s*\(no html code allowed\)$/i.test(rawTitle) ? rawTitle : "";
        const meta: DictMeta = {
          id,
          name: title || file.name.replace(/\.mdx$/i, ""),
          description: stripHtml(result.meta.description || ""),
          fileName: file.name,
          fileSize: file.size,
          entryCount: result.entryCount,
          enabled: true,
          importedAt: Date.now(),
          order: nextOrder(get().dicts),
        };
        await putDictionary(meta);
        set((s) => ({
          dicts: [...s.dicts, meta],
          loaded: { ...s.loaded, [id]: true },
          jobs: s.jobs.map((j) =>
            j.id === job.id ? { ...j, progress: 100, phase: "完成" } : j,
          ),
        }));
        setTimeout(() => {
          set((s) => ({ jobs: s.jobs.filter((j) => j.id !== job.id) }));
        }, 2600);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        update({ phase: "导入失败", error: message, progress: 100 });
        setTimeout(() => {
          set((s) => ({ jobs: s.jobs.filter((j) => j.id !== job.id) }));
        }, 8000);
      }
    }
  },

  async toggle(id) {
    const dict = get().dicts.find((d) => d.id === id);
    if (!dict || dict.builtin) return;
    const enabled = !dict.enabled;
    const next = { ...dict, enabled };
    await putDictionary(next);
    set((s) => ({ dicts: s.dicts.map((d) => (d.id === id ? next : d)) }));
    if (enabled) {
      get().ensureLoaded(id).catch(() => undefined);
    } else {
      await mdx.unload(id).catch(() => undefined);
      set((s) => {
        const loaded = { ...s.loaded };
        delete loaded[id];
        return { loaded };
      });
    }
  },

  async remove(id) {
    await mdx.unload(id).catch(() => undefined);
    await deleteDictionary(id);
    await deleteDictionaryIndex(id);
    set((s) => {
      const loaded = { ...s.loaded };
      delete loaded[id];
      return { dicts: s.dicts.filter((d) => d.id !== id), loaded };
    });
  },

  /**
   * Reorder imported dictionaries. `ids` is the full list of imported
   * dictionaries in the wanted order; unknown ids are ignored and missing
   * ones keep their relative position at the end. The built-in dictionary is
   * pinned first because it is the fallback when nothing else matches.
   */
  async reorder(ids) {
    const current = get().dicts;
    const imported = current.filter((d) => !d.builtin);
    if (imported.length < 2) return;
    const pending = new Map(imported.map((d) => [d.id, d]));
    const ordered: DictMeta[] = [];
    for (const id of ids) {
      const dict = pending.get(id);
      if (!dict) continue;
      pending.delete(id);
      ordered.push(dict);
    }
    ordered.push(...pending.values());

    const changed: DictMeta[] = [];
    const updated = ordered.map((dict, index) => {
      if (dict.order === index) return dict;
      const next = { ...dict, order: index };
      changed.push(next);
      return next;
    });

    const builtins = current.filter((d) => d.builtin);
    set({ dicts: [...builtins, ...updated] });
    if (!changed.length) return;
    try {
      await Promise.all(changed.map((dict) => putDictionary(dict)));
    } catch {
      // Keep the in-memory order; it will be persisted on the next change.
    }
  },

  async move(id, delta) {
    const imported = get().dicts.filter((d) => !d.builtin);
    const from = imported.findIndex((d) => d.id === id);
    if (from < 0) return;
    const to = Math.min(Math.max(from + delta, 0), imported.length - 1);
    if (to === from) return;
    const ids = imported.map((d) => d.id);
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    await get().reorder(ids);
  },

  setJobs(jobs) {
    set({ jobs });
  },
}));
