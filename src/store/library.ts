import { create } from "zustand";
import {
  addHistory,
  clearHistory,
  deleteWordbookEntry,
  exportAllData,
  getHistory,
  getWordbook,
  getWordbookWord,
  loadSettings,
  putWordbookEntry,
  replaceHistory,
  replaceWordbook,
  saveSettings,
} from "../lib/db";
import { defaultSettings, type HistoryEntry, type Settings, type WordbookEntry } from "../types";

export type ReviewQuality = 0 | 1 | 2 | 3;

interface LibraryState {
  settings: Settings;
  wordbook: WordbookEntry[];
  history: HistoryEntry[];
  ready: boolean;
  init: () => Promise<void>;
  patchSettings: (patch: Partial<Settings>) => void;
  addWord: (word: string, dictId?: string) => Promise<boolean>;
  removeWord: (word: string) => Promise<void>;
  updateWord: (word: string, patch: Partial<WordbookEntry>) => Promise<void>;
  review: (word: string, quality: ReviewQuality) => Promise<void>;
  logHistory: (word: string, dictId?: string) => Promise<void>;
  refreshHistory: () => Promise<void>;
  clearAllHistory: () => Promise<void>;
  exportData: () => Promise<void>;
  importData: (json: string) => Promise<void>;
}

const DAY = 24 * 60 * 60 * 1000;

function makeEntry(word: string, dictId?: string): WordbookEntry {
  return {
    word,
    addedAt: Date.now(),
    sourceDictId: dictId,
    note: "",
    tags: [],
    mastery: 0,
    due: Date.now(),
    interval: 0,
    ease: 2.5,
    reviews: 0,
    lapses: 0,
  };
}

function masteryFor(intervalDays: number, reviews: number): 0 | 1 | 2 | 3 {
  if (reviews === 0) return 0;
  if (intervalDays < 3) return 1;
  if (intervalDays < 21) return 2;
  return 3;
}

function applyTheme(settings: Settings) {
  const root = document.documentElement;
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const dark = settings.theme === "dark" || (settings.theme === "system" && systemDark);
  root.dataset.theme = dark ? "dark" : "light";
  root.style.setProperty("--reader-font-size", `${settings.fontSize}px`);
  if (settings.compactMode) root.dataset.compact = "true";
  else delete root.dataset.compact;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  settings: defaultSettings,
  wordbook: [],
  history: [],
  ready: false,

  async init() {
    const [storedSettings, wordbook, history] = await Promise.all([
      loadSettings(),
      getWordbook(),
      getHistory(),
    ]);
    const settings = { ...defaultSettings, ...storedSettings };
    set({ settings, wordbook, history, ready: true });
    applyTheme(settings);
    window
      .matchMedia?.("(prefers-color-scheme: dark)")
      .addEventListener?.("change", () => applyTheme(get().settings));
  },

  patchSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    applyTheme(settings);
    saveSettings(settings).catch(() => undefined);
  },

  async addWord(word, dictId) {
    const clean = word.trim();
    if (!clean) return false;
    const inState = get().wordbook.find(
      (w) => w.word.toLowerCase() === clean.toLowerCase(),
    );
    if (inState) return false;
    const existing = await getWordbookWord(clean);
    if (existing) return false;
    const entry = makeEntry(clean, dictId);
    await putWordbookEntry(entry);
    set((s) => ({ wordbook: [...s.wordbook, entry] }));
    return true;
  },

  async removeWord(word) {
    const target = get().wordbook.find(
      (w) => w.word.toLowerCase() === word.toLowerCase(),
    );
    if (!target) return;
    await deleteWordbookEntry(target.word);
    set((s) => ({ wordbook: s.wordbook.filter((w) => w.word !== target.word) }));
  },

  async updateWord(word, patch) {
    const current = get().wordbook.find((w) => w.word === word);
    if (!current) return;
    const entry = { ...current, ...patch };
    if (patch.mastery === undefined) {
      entry.mastery = masteryFor(entry.interval, entry.reviews);
    }
    await putWordbookEntry(entry);
    set((s) => ({ wordbook: s.wordbook.map((w) => (w.word === word ? entry : w)) }));
  },

  async review(word, quality) {
    const current = get().wordbook.find((w) => w.word === word);
    if (!current) return;
    const entry: WordbookEntry = { ...current };
    entry.reviews += 1;
    entry.lastReviewed = Date.now();

    if (quality === 0) {
      entry.lapses += 1;
      entry.interval = 0;
      entry.ease = Math.max(1.3, entry.ease - 0.2);
      entry.due = Date.now() + 10 * 60 * 1000;
    } else {
      if (quality === 1) {
        entry.ease = Math.max(1.3, entry.ease - 0.15);
        entry.interval = entry.interval === 0 ? 1 : Math.max(1, entry.interval * 1.2);
      } else if (quality === 2) {
        entry.ease = Math.min(3.2, entry.ease + 0.05);
        entry.interval = entry.interval === 0 ? 1 : entry.interval * entry.ease;
      } else {
        entry.ease = Math.min(3.2, entry.ease + 0.15);
        entry.interval = entry.interval === 0 ? 3 : entry.interval * entry.ease * 1.3;
      }
      entry.interval = Math.round(entry.interval * 10) / 10;
      entry.due = Date.now() + Math.max(0.04, entry.interval) * DAY;
    }
    entry.mastery = masteryFor(entry.interval, entry.reviews);
    await putWordbookEntry(entry);
    set((s) => ({ wordbook: s.wordbook.map((w) => (w.word === word ? entry : w)) }));
  },

  async logHistory(word, dictId) {
    await addHistory(word, dictId);
    set({ history: await getHistory() });
  },

  async refreshHistory() {
    set({ history: await getHistory() });
  },

  async clearAllHistory() {
    await clearHistory();
    set({ history: [] });
  },

  async exportData() {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lexa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async importData(json) {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed.wordbook)) throw new Error("备份文件格式不正确");
    await replaceWordbook(parsed.wordbook);
    if (Array.isArray(parsed.history)) await replaceHistory(parsed.history);
    const settings = parsed.settings
      ? { ...defaultSettings, ...(parsed.settings as Partial<Settings>) }
      : get().settings;
    if (parsed.settings) {
      await saveSettings(settings);
      applyTheme(settings);
    }
    set({ wordbook: parsed.wordbook, history: await getHistory(), settings });
  },
}));
