import { create } from "zustand";
import { useDictStore } from "./dicts";
import { useLibraryStore } from "./library";
import { pronounce } from "../lib/speech";
import type { DictEntryResult, Toast, ViewId } from "../types";

interface SuggestionItem {
  dictId: string;
  word: string;
}

interface UiState {
  view: ViewId;
  query: string;
  currentWord: string;
  results: DictEntryResult[];
  suggestions: SuggestionItem[];
  searching: boolean;
  notFound: boolean;
  toastList: Toast[];
  searchFocusToken: number;
  selectedReviewWord: string | null;
  setView: (view: ViewId) => void;
  setQuery: (query: string) => void;
  search: (word: string, options?: { silent?: boolean }) => Promise<void>;
  clearSearch: () => void;
  focusSearch: () => void;
  toast: (message: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: number) => void;
  setSelectedReviewWord: (word: string | null) => void;
}

let toastSeq = 0;
let searchSeq = 0;

export const useUiStore = create<UiState>((set, get) => ({
  view: "search",
  query: "",
  currentWord: "",
  results: [],
  suggestions: [],
  searching: false,
  notFound: false,
  toastList: [],
  searchFocusToken: 0,
  selectedReviewWord: null,

  setView(view) {
    set({ view });
  },

  setQuery(query) {
    set({ query });
  },

  async search(word, options) {
    const clean = word.trim();
    if (!clean) {
      get().clearSearch();
      return;
    }
    const token = ++searchSeq;
    set({
      query: clean,
      currentWord: clean,
      view: "search",
      searching: true,
      notFound: false,
      suggestions: [],
    });
    const dicts = useDictStore.getState();
    const results = await dicts.lookup(clean);
    if (token !== searchSeq) return;
    set({ results, searching: false, notFound: results.length === 0 });
    if (results.length === 0) {
      const suggestions = await dicts.suggest(clean, 18);
      if (token !== searchSeq) return;
      set({ suggestions });
    }
    if (!options?.silent) {
      const library = useLibraryStore.getState();
      library.logHistory(clean, results[0]?.dictId).catch(() => undefined);
      if (library.settings.autoPronounce) {
        pronounce(clean, library.settings.accent);
      }
    }
  },

  clearSearch() {
    searchSeq++;
    set({
      query: "",
      currentWord: "",
      results: [],
      suggestions: [],
      searching: false,
      notFound: false,
    });
  },

  focusSearch() {
    set((s) => ({ searchFocusToken: s.searchFocusToken + 1 }));
  },

  toast(message, kind = "info") {
    const id = ++toastSeq;
    set((s) => ({ toastList: [...s.toastList, { id, message, kind }] }));
    setTimeout(() => get().dismissToast(id), 3200);
  },

  dismissToast(id) {
    set((s) => ({ toastList: s.toastList.filter((t) => t.id !== id) }));
  },

  setSelectedReviewWord(word) {
    set({ selectedReviewWord: word });
  },
}));
