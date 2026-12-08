import { useEffect, useMemo, useRef, useState } from "react";
import { Clipboard, CornerDownLeft, Search, X } from "lucide-react";
import { useDictStore } from "../store/dicts";
import { useUiStore } from "../store/ui";
import { readClipboardText } from "../lib/platform";

interface Props {
  variant?: "hero" | "compact";
  autoFocusToken?: number;
}

export function SearchBar({ variant = "compact", autoFocusToken = 0 }: Props) {
  const query = useUiStore((s) => s.query);
  const setQuery = useUiStore((s) => s.setQuery);
  const search = useUiStore((s) => s.search);
  const dicts = useDictStore((s) => s.dicts);
  const suggest = useDictStore((s) => s.suggest);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<{ dictId: string; word: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pasteBusy, setPasteBusy] = useState(false);

  const dictName = useMemo(() => {
    const map = new Map<string, string>();
    dicts.forEach((d) => map.set(d.id, d.name));
    return map;
  }, [dicts]);

  useEffect(() => {
    if (autoFocusToken > 0) {
      inputRef.current?.focus();
      inputRef.current?.select();
      // Focusing programmatically also fires onFocus; don't pop the menu open.
      const frame = requestAnimationFrame(() => setOpen(false));
      return () => cancelAnimationFrame(frame);
    }
  }, [autoFocusToken]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await suggest(q, 10);
      if (!cancelled) {
        setItems(result);
        setActive(-1);
      }
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, suggest]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const submit = (word?: string) => {
    const target = (word ?? query).trim();
    if (!target) return;
    setOpen(false);
    inputRef.current?.blur();
    search(target);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (active >= 0 && items[active]) submit(items[active].word);
      else submit();
    } else if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const pasteLookup = async () => {
    setPasteBusy(true);
    try {
      const text = await readClipboardText();
      if (text?.trim()) {
        setQuery(text.trim());
        submit(text.trim());
      } else {
        useUiStore.getState().toast("剪贴板里没有文本", "error");
      }
    } finally {
      setPasteBusy(false);
    }
  };

  const visible = open && query.trim().length > 0;

  return (
    <div className={`searchbar-wrap searchbar-${variant}`} ref={wrapRef}>
      <div className={`searchbar ${visible ? "is-open" : ""}`}>
        <Search size={variant === "hero" ? 21 : 18} className="searchbar-icon" aria-hidden />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="输入单词、词组或中文释义…"
          spellCheck={false}
          autoComplete="off"
          aria-label="搜索单词"
        />
        {query && (
          <button
            className="icon-btn subtle"
            aria-label="清空"
            onClick={() => {
              setQuery("");
              useUiStore.getState().clearSearch();
              inputRef.current?.focus();
            }}
          >
            <X size={15} />
          </button>
        )}
        <button
          className="icon-btn subtle paste-btn"
          title="从剪贴板取词"
          aria-label="从剪贴板取词"
          onClick={pasteLookup}
          disabled={pasteBusy}
        >
          <Clipboard size={15} />
        </button>
        <kbd className="search-kbd">⌘K</kbd>
        <button className="search-submit" onClick={() => submit()} aria-label="查询">
          <CornerDownLeft size={15} />
        </button>
      </div>

      {visible && (
        <div className="suggestions" role="listbox">
          {items.length === 0 ? (
            <div className="suggestion-empty">
              <span>在全部词库中查找</span>
              <strong>“{query.trim()}”</strong>
            </div>
          ) : (
            items.map((item, index) => (
              <button
                key={`${item.dictId}-${item.word}`}
                role="option"
                aria-selected={index === active}
                className={`suggestion-item ${index === active ? "active" : ""}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => submit(item.word)}
              >
                <span className="suggestion-word">{item.word}</span>
                <span className="suggestion-dict">{dictName.get(item.dictId) || item.dictId}</span>
              </button>
            ))
          )}
          <div className="suggestion-footer">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> 选择
            </span>
            <span>
              <kbd>↵</kbd> 查询
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
