import { useEffect } from "react";
import { NavRail } from "./components/NavRail";
import { SearchView } from "./components/SearchView";
import { WordbookView } from "./components/WordbookView";
import { ReviewView } from "./components/ReviewView";
import { DictionariesView } from "./components/DictionariesView";
import { HistoryView } from "./components/HistoryView";
import { SettingsView } from "./components/SettingsView";
import { Toasts } from "./components/Toasts";
import { SelectionPopover } from "./components/SelectionPopover";
import { Onboarding } from "./components/Onboarding";
import { useDictStore } from "./store/dicts";
import { useLibraryStore } from "./store/library";
import { useUiStore } from "./store/ui";
import { useGlobalCapture } from "./hooks/useGlobalCapture";
import { isTauri } from "./lib/platform";

export default function App() {
  const view = useUiStore((s) => s.view);
  const initDicts = useDictStore((s) => s.init);
  const initLibrary = useLibraryStore((s) => s.init);
  const ready = useLibraryStore((s) => s.ready);
  const focusSearch = useUiStore((s) => s.focusSearch);
  const setView = useUiStore((s) => s.setView);

  useEffect(() => {
    Promise.allSettled([initLibrary(), initDicts()]).then((results) => {
      if (results.some((r) => r.status === "rejected")) {
        useUiStore
          .getState()
          .toast("本地存储不可用，本次更改可能无法保存", "error");
      }
      // Never leave the shell invisible because storage failed.
      if (!useLibraryStore.getState().ready) {
        useLibraryStore.setState({ ready: true });
      }
    });
    if (isTauri()) document.documentElement.dataset.platform = "tauri";
  }, [initLibrary, initDicts]);

  useGlobalCapture();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setView("search");
        focusSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusSearch, setView]);

  return (
    <div className={`app ${ready ? "is-ready" : "is-loading"}`}>
      <NavRail />
      <main className="main-scroll" id="main">
        {view === "search" && <SearchView />}
        {view === "wordbook" && <WordbookView />}
        {view === "review" && <ReviewView />}
        {view === "dictionaries" && <DictionariesView />}
        {view === "history" && <HistoryView />}
        {view === "settings" && <SettingsView />}
      </main>
      <Toasts />
      <SelectionPopover />
      <Onboarding />
    </div>
  );
}
