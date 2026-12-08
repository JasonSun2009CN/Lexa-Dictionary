import { useState } from "react";
import { Bookmark, BookmarkCheck, Check, ChevronDown, Copy, Volume2 } from "lucide-react";
import type { DictEntryResult } from "../types";
import { EntryShadow, entryWord, plainText } from "./EntryShadow";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { pronounce } from "../lib/speech";

interface Props {
  result: DictEntryResult;
  index: number;
  collapsible?: boolean;
}

export function EntryCard({ result, index, collapsible = true }: Props) {
  const [open, setOpen] = useState(index < 2);
  const [copied, setCopied] = useState(false);
  const wordbook = useLibraryStore((s) => s.wordbook);
  const addWord = useLibraryStore((s) => s.addWord);
  const removeWord = useLibraryStore((s) => s.removeWord);
  const search = useUiStore((s) => s.search);
  const toast = useUiStore((s) => s.toast);

  const headword = result.builtin ? result.headword : entryWord(result.definition, result.headword);
  const saved = wordbook.some((w) => w.word.toLowerCase() === headword.toLowerCase());

  const toggleSave = async () => {
    if (saved) {
      await removeWord(headword);
      toast(`已从生词本移除 ${headword}`, "info");
    } else {
      const added = await addWord(headword, result.dictId);
      toast(added ? `已收藏 ${headword}` : `${headword} 已在生词本中`, added ? "success" : "info");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${headword}\n\n${plainText(result.definition)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("复制失败，请检查剪贴板权限", "error");
    }
  };

  return (
    <article className={`entry-card ${open ? "is-open" : ""}`}>
      <header className="entry-card-head">
        <div className="entry-source">
          <span className="dict-dot" />
          <span className="dict-source-name">{result.dictName}</span>
          {result.builtin && <span className="source-tag">内置</span>}
        </div>
        <div className="entry-actions">
          <button
            className="tool-btn"
            onClick={() => pronounce(headword, "us")}
            title="美式发音"
            aria-label="美式发音"
          >
            <Volume2 size={15} />
            <span>US</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => pronounce(headword, "uk")}
            title="英式发音"
            aria-label="英式发音"
          >
            <Volume2 size={15} />
            <span>UK</span>
          </button>
          <button
            className={`tool-btn ${saved ? "is-saved" : ""}`}
            onClick={toggleSave}
            title={saved ? "移出生词本" : "加入生词本"}
            aria-label={saved ? "移出生词本" : "加入生词本"}
          >
            {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>
          <button className="tool-btn" onClick={copy} title="复制释义" aria-label="复制释义">
            {copied ? <Check size={15} /> : <Copy size={15} />}
          </button>
          {collapsible && (
            <button
              className="tool-btn chevron"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "收起" : "展开"}
            >
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </header>

      {open && (
        <div className="entry-body">
          <EntryShadow
            html={result.definition}
            dictId={result.dictId}
            headword={headword}
            stylesheet={result.stylesheet}
            onWord={(next) => search(next)}
          />
        </div>
      )}
    </article>
  );
}
