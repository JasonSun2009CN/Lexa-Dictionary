export type ViewId = "search" | "wordbook" | "review" | "dictionaries" | "history" | "settings";

export interface DictMeta {
  id: string;
  name: string;
  description?: string;
  fileName: string;
  fileSize: number;
  entryCount: number;
  enabled: boolean;
  builtin?: boolean;
  importedAt: number;
  order: number;
  accent?: string;
}

export interface DictIndexRecord {
  id: string;
  headwords: string[];
  offsets: number[] | Uint32Array;
}

export interface WordbookEntry {
  word: string;
  addedAt: number;
  sourceDictId?: string;
  note: string;
  tags: string[];
  mastery: 0 | 1 | 2 | 3; // 0 new, 1 learning, 2 familiar, 3 mastered
  due: number;
  interval: number;
  ease: number;
  reviews: number;
  lapses: number;
  lastReviewed?: number;
}

export interface HistoryEntry {
  id?: number;
  word: string;
  at: number;
  dictId?: string;
}

export type Accent = "us" | "uk";

export interface Settings {
  theme: "light" | "dark" | "system";
  fontSize: number;
  accent: Accent;
  autoPronounce: boolean;
  clipboardCapture: boolean;
  dailyGoal: number;
  showBuiltin: boolean;
  compactMode: boolean;
  onboardingDone: boolean;
}

export const defaultSettings: Settings = {
  theme: "system",
  fontSize: 16,
  accent: "us",
  autoPronounce: false,
  clipboardCapture: false,
  dailyGoal: 20,
  showBuiltin: true,
  compactMode: false,
  onboardingDone: false,
};

export interface DictEntryResult {
  dictId: string;
  dictName: string;
  headword: string;
  definition: string;
  stylesheet?: string;
  html?: string;
  builtin?: boolean;
}

export interface Toast {
  id: number;
  message: string;
  kind?: "info" | "success" | "error";
}
