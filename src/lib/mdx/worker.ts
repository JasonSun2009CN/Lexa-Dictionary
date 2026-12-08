/// <reference lib="webworker" />
import { MdxParser, normalizeKey } from "./parser";

interface LoadedDict {
  id: string;
  parser: MdxParser;
  headwords: string[];
  offsets: number[] | Uint32Array;
  keyToIndex: Map<string, number>;
  lower: string[];
  caseSensitive: boolean;
  totalSize: number;
}

const dicts = new Map<string, LoadedDict>();

type Req =
  | { id: number; op: "import"; dictId: string; buffer: ArrayBuffer }
  | {
      id: number;
      op: "load";
      dictId: string;
      buffer: ArrayBuffer;
      headwords: string[];
      offsets: number[] | Uint32Array;
    }
  | { id: number; op: "unload"; dictId: string }
  | { id: number; op: "lookup"; dictId: string; word: string }
  | { id: number; op: "suggest"; query: string; limit?: number; dictIds?: string[] }
  | { id: number; op: "search"; query: string; limit?: number; dictIds?: string[]; mode?: "prefix" | "contains" | "fuzzy" };

function post(message: unknown, transfer: Transferable[] = []) {
  (self as DedicatedWorkerGlobalScope).postMessage(message, transfer);
}

function buildLoaded(
  id: string,
  parser: MdxParser,
  headwords: string[],
  offsets: number[] | Uint32Array,
): LoadedDict {
  const caseSensitive = !!parser.getHeader().keyCaseSensitive;
  const keyToIndex = new Map<string, number>();
  const lower = new Array<string>(headwords.length);
  for (let i = 0; i < headwords.length; i++) {
    const word = headwords[i];
    lower[i] = word.toLowerCase();
    const key = normalizeKey(word, caseSensitive);
    if (!keyToIndex.has(key)) keyToIndex.set(key, i);
  }
  return {
    id,
    parser,
    headwords,
    offsets,
    keyToIndex,
    lower,
    caseSensitive,
    totalSize: parser.getTotalDecompressedSize(),
  };
}

/** First index whose record offset is strictly greater than `offset`. */
function nextOffsetAfter(offsets: number[] | Uint32Array, offset: number) {
  let lo = 0;
  let hi = offsets.length - 1;
  let ans = offsets.length;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid] > offset) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}

function findIndex(dict: LoadedDict, word: string) {
  const key = normalizeKey(word, dict.caseSensitive);
  const idx = dict.keyToIndex.get(key);
  if (idx !== undefined) return idx;
  // Fallback: exact headword, covers keys whose punctuation was stripped.
  const lower = word.toLowerCase();
  const exact = dict.lower.indexOf(lower);
  if (exact >= 0) return exact;
  return -1;
}

function readEntry(dict: LoadedDict, idx: number) {
  const offset = Number(dict.offsets[idx]);
  const nextIdx = nextOffsetAfter(dict.offsets, offset);
  const next = nextIdx < dict.offsets.length ? Number(dict.offsets[nextIdx]) : dict.totalSize;
  return dict.parser.readDefinitionByOffset(offset, next);
}

function escapeHTML(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lookup(dict: LoadedDict, word: string) {
  let idx = findIndex(dict, word);
  if (idx < 0) return null;
  let definition = readEntry(dict, idx);
  let headword = dict.headwords[idx];
  let hops = 0;
  while (definition && /^\s*@@@LINK=/i.test(definition) && hops < 8) {
    const target = definition
      .replace(/^\s*@@@LINK=/i, "")
      .replace(/\r?\n[\s\S]*$/, "")
      .replace(/[\u0000-\u001F]/g, "")
      .trim()
      .replace(/^(?:entry:\/\/)+/i, "");
    if (!target) break;
    const nidx = findIndex(dict, target);
    if (nidx < 0) {
      // Redirect points outside this dictionary. Keep a clickable link so the
      // user can search the other installed dictionaries instead of seeing
      // the raw "@@@LINK=" marker.
      definition = `<div class="dict-link-missing">参见 <a href="entry://${encodeURIComponent(
        target,
      )}">${escapeHTML(target)}</a></div>`;
      break;
    }
    headword = dict.headwords[nidx];
    definition = readEntry(dict, nidx);
    hops++;
  }
  return {
    headword,
    definition,
    stylesheet: dict.parser.getHeader().stylesheet || "",
  };
}

function scoreMatch(word: string, query: string) {
  const w = word.toLowerCase();
  if (w === query) return 0;
  if (w.startsWith(query)) return 1 + Math.min(word.length - query.length, 30) / 100;
  const at = w.indexOf(query);
  if (at >= 0) return 2 + at / 100;
  return 99;
}

function editDistance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let best = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < best) best = curr[j];
    }
    if (best > max) return max + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

function search(
  query: string,
  limit: number,
  dictIds: string[] | undefined,
  mode: "prefix" | "contains" | "fuzzy" = "prefix",
) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: { dictId: string; word: string; score: number }[] = [];
  const seen = new Set<string>();
  // Respect the order the user chose for their dictionaries: the first
  // dictionary that offers a word owns the suggestion.
  const rank = new Map((dictIds ?? []).map((id, index) => [id, index]));
  const list = [...dicts.values()]
    .filter((d) => !dictIds || rank.has(d.id))
    .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));

  for (const dict of list) {
    let count = 0;
    for (let i = 0; i < dict.headwords.length && count < limit * 3; i++) {
      const word = dict.headwords[i];
      if (!word || !word.trim()) continue;
      const lower = dict.lower[i];
      const hit = mode === "contains" ? lower.includes(q) : lower.startsWith(q);
      if (!hit) continue;
      const dedupe = word.toLowerCase();
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      results.push({ dictId: dict.id, word, score: scoreMatch(word, q) });
      count++;
    }
  }

  if (!results.length && mode !== "contains") {
    const max = q.length <= 4 ? 1 : q.length <= 8 ? 2 : 3;
    for (const dict of list) {
      for (let i = 0; i < dict.headwords.length; i++) {
        const word = dict.headwords[i];
        if (!word || !word.trim()) continue;
        const dedupe = word.toLowerCase();
        if (seen.has(dedupe)) continue;
        if (Math.abs(word.length - q.length) > max) continue;
        const dist = editDistance(q, dedupe, max);
        if (dist <= max) {
          seen.add(dedupe);
          results.push({ dictId: dict.id, word, score: 10 + dist });
          if (results.length >= limit * 3) break;
        }
      }
    }
  }

  results.sort((a, b) =>
    a.score === b.score
      ? a.word.length - b.word.length || a.word.localeCompare(b.word)
      : a.score - b.score,
  );
  return results.slice(0, limit).map(({ dictId, word }) => ({ dictId, word }));
}

self.onmessage = (event: MessageEvent<Req>) => {
  const req = event.data;
  try {
    switch (req.op) {
      case "import": {
        const parser = new MdxParser(req.buffer);
        const index = parser.buildIndex((done, total) => {
          post({ id: req.id, progress: { done, total } });
        });
        const loaded = buildLoaded(req.dictId, parser, index.headwords, index.offsets);
        dicts.set(req.dictId, loaded);
        post(
          {
            id: req.id,
            result: {
              meta: index.meta,
              headwords: index.headwords,
              offsets: index.offsets,
              entryCount: index.entryCount,
            },
          },
          [index.offsets instanceof Uint32Array ? index.offsets.buffer : new ArrayBuffer(0)],
        );
        break;
      }
      case "load": {
        const parser = new MdxParser(req.buffer);
        dicts.set(
          req.dictId,
          buildLoaded(req.dictId, parser, req.headwords, req.offsets),
        );
        post({ id: req.id, result: { ok: true } });
        break;
      }
      case "unload": {
        dicts.delete(req.dictId);
        post({ id: req.id, result: { ok: true } });
        break;
      }
      case "lookup": {
        const dict = dicts.get(req.dictId);
        if (!dict) {
          post({ id: req.id, result: null });
          break;
        }
        post({ id: req.id, result: lookup(dict, req.word) });
        break;
      }
      case "suggest":
      case "search": {
        const limit = req.limit ?? (req.op === "suggest" ? 12 : 40);
        post({
          id: req.id,
          result: search(req.query, limit, req.dictIds, (req as any).mode),
        });
        break;
      }
    }
  } catch (err) {
    post({
      id: req.id,
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    });
  }
};
