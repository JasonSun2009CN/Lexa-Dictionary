import { useEffect, useState } from "react";
import { Bookmark, Search, Volume2 } from "lucide-react";
import { useUiStore } from "../store/ui";
import { useLibraryStore } from "../store/library";
import { pronounce } from "../lib/speech";

interface Popover {
  text: string;
  x: number;
  y: number;
}

export function SelectionPopover() {
  const [popover, setPopover] = useState<Popover | null>(null);
  const search = useUiStore((s) => s.search);
  const toast = useUiStore((s) => s.toast);
  const addWord = useLibraryStore((s) => s.addWord);
  const accent = useLibraryStore((s) => s.settings.accent);

  useEffect(() => {
    const onMouseUp = (event: MouseEvent) => {
      if ((event.target as HTMLElement)?.closest?.(".selection-popover")) return;
      window.setTimeout(() => {
        const selection = window.getSelection();
        const text = selection?.toString().trim() || "";
        if (!text || text.length > 48 || text.split(/\s+/).length > 3) {
          setPopover(null);
          return;
        }
        if (!/^[\p{L}\p{M}'’\-.\s]+$/u.test(text)) {
          setPopover(null);
          return;
        }
        const anchor = event.target as HTMLElement;
        if (anchor.closest("input, textarea, .searchbar")) {
          setPopover(null);
          return;
        }
        const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
        const rect = range?.getBoundingClientRect();
        // Shadow-DOM selections can report a zero rect on the same frame as
        // mouseup; fall back to the pointer position.
        const hasRect = !!rect && (rect.width > 0 || rect.height > 0);
        const centerX = hasRect ? rect.left + rect.width / 2 : event.clientX;
        const topY = hasRect ? rect.top : event.clientY;
        setPopover({
          text,
          x: Math.min(Math.max(centerX, 110), window.innerWidth - 110),
          y: Math.max(topY - 10, 54),
        });
      }, 10);
    };
    const onDown = (event: MouseEvent) => {
      if (!(event.target as HTMLElement)?.closest?.(".selection-popover")) setPopover(null);
    };
    const onScroll = () => setPopover(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPopover(null);
    };
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!popover) return null;

  return (
    <div
      className="selection-popover"
      style={{ left: popover.x, top: popover.y }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => {
          search(popover.text);
          setPopover(null);
        }}
      >
        <Search size={13} /> 查词
      </button>
      <button
        onClick={async () => {
          const added = await addWord(popover.text);
          toast(added ? `已收藏 ${popover.text}` : "已在生词本中", added ? "success" : "info");
          setPopover(null);
        }}
      >
        <Bookmark size={13} /> 收藏
      </button>
      <button
        onClick={() => {
          pronounce(popover.text, accent);
          setPopover(null);
        }}
      >
        <Volume2 size={13} /> 发音
      </button>
    </div>
  );
}
