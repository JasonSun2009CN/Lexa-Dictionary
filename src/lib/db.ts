import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  DictIndexRecord,
  DictMeta,
  HistoryEntry,
  Settings,
  WordbookEntry,
} from "../types";

interface LexaDB extends DBSchema {
  dicts: {
    key: string;
    value: DictMeta;
  };
  files: {
    key: string;
    value: { id: string; data: ArrayBuffer };
  };
  indices: {
    key: string;
    value: DictIndexRecord;
  };
  wordbook: {
    key: string;
    value: WordbookEntry;
    indexes: { "by-due": number; "by-added": number };
  };
  history: {
    key: number;
    value: HistoryEntry;
    indexes: { "by-time": number };
  };
  settings: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<LexaDB>> | null = null;

export function db() {
  if (!dbPromise) {
    dbPromise = openDB<LexaDB>("lexa-dictionary", 1, {
      upgrade(database) {
        database.createObjectStore("dicts", { keyPath: "id" });
        database.createObjectStore("files", { keyPath: "id" });
        database.createObjectStore("indices", { keyPath: "id" });
        const wordbook = database.createObjectStore("wordbook", { keyPath: "word" });
        wordbook.createIndex("by-due", "due");
        wordbook.createIndex("by-added", "addedAt");
        const history = database.createObjectStore("history", {
          keyPath: "id",
          autoIncrement: true,
        });
        history.createIndex("by-time", "at");
        database.createObjectStore("settings");
      },
    });
  }
  return dbPromise;
}

/* ------------------------------- dictionaries ------------------------------ */

export async function getAllDictionaries(): Promise<DictMeta[]> {
  const all = await (await db()).getAll("dicts");
  return all.sort((a, b) => a.order - b.order);
}

export async function putDictionary(meta: DictMeta) {
  await (await db()).put("dicts", meta);
}

export async function deleteDictionary(id: string) {
  const database = await db();
  await database.delete("dicts", id);
  await database.delete("files", id);
  await database.delete("indices", id);
}

export async function saveDictionaryFile(id: string, data: ArrayBuffer) {
  await (await db()).put("files", { id, data });
}

export async function getDictionaryFile(id: string) {
  const record = await (await db()).get("files", id);
  return record?.data;
}

export async function saveDictionaryIndex(index: DictIndexRecord) {
  await (await db()).put("indices", index);
}

export async function getDictionaryIndex(id: string) {
  return (await db()).get("indices", id);
}

export async function deleteDictionaryIndex(id: string) {
  await (await db()).delete("indices", id);
}

/* --------------------------------- wordbook -------------------------------- */

export async function getWordbook(): Promise<WordbookEntry[]> {
  const database = await db();
  return database.getAllFromIndex("wordbook", "by-added");
}

export async function getWordbookWord(word: string) {
  return (await db()).get("wordbook", word);
}

export async function putWordbookEntry(entry: WordbookEntry) {
  await (await db()).put("wordbook", entry);
}

export async function deleteWordbookEntry(word: string) {
  await (await db()).delete("wordbook", word);
}

export async function getDueWords(now = Date.now(), limit = 50) {
  const database = await db();
  const all = await database.getAllFromIndex("wordbook", "by-due");
  return all.filter((w) => w.due <= now).slice(0, limit);
}

export async function replaceWordbook(entries: WordbookEntry[]) {
  const database = await db();
  const tx = database.transaction("wordbook", "readwrite");
  await tx.store.clear();
  for (const entry of entries) await tx.store.put(entry);
  await tx.done;
}

/* --------------------------------- history --------------------------------- */

export async function addHistory(word: string, dictId?: string) {
  const database = await db();
  const last = await database.getAllFromIndex("history", "by-time");
  const previous = last[last.length - 1];
  if (previous && previous.word === word && Date.now() - previous.at < 1000 * 30) return;
  await database.add("history", { word, dictId, at: Date.now() });
  // Keep history tidy.
  if (last.length > 300) {
    const remove = last.slice(0, last.length - 300);
    for (const item of remove) if (item.id != null) await database.delete("history", item.id);
  }
}

export async function getHistory(limit = 200): Promise<HistoryEntry[]> {
  const database = await db();
  const all = await database.getAllFromIndex("history", "by-time");
  return all.slice(-limit).reverse();
}

export async function clearHistory() {
  await (await db()).clear("history");
}

export async function replaceHistory(entries: HistoryEntry[]) {
  const database = await db();
  const tx = database.transaction("history", "readwrite");
  await tx.store.clear();
  for (const entry of entries) {
    const { id: _id, ...rest } = entry;
    await tx.store.add(rest);
  }
  await tx.done;
}

/* --------------------------------- settings -------------------------------- */

export async function loadSettings(): Promise<Partial<Settings>> {
  const value = await (await db()).get("settings", "app");
  return (value as Partial<Settings>) || {};
}

export async function saveSettings(settings: Settings) {
  await (await db()).put("settings", settings, "app");
}

export async function exportAllData() {
  const database = await db();
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    wordbook: await database.getAll("wordbook"),
    history: await database.getAll("history"),
    settings: await database.get("settings", "app"),
  };
}
