import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Download,
  Play,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { dueLabel } from "../lib/format";
import type { WordbookEntry } from "../types";

const masteryLabels = ["新词", "学习中", "熟悉", "已掌握"];
const masteryClass = ["m0", "m1", "m2", "m3"];

type Filter = "all" | "due" | "new" | "learning" | "mastered";
type Sort = "added" | "due" | "alpha";

export function WordbookView() {
  const wordbook = useLibraryStore((s) => s.wordbook);
  const removeWord = useLibraryStore((s) => s.removeWord);
  const updateWord = useLibraryStore((s) => s.updateWord);
  const exportData = useLibraryStore((s) => s.exportData);
  const search = useUiStore((s) => s.search);
  const setView = useUiStore((s) => s.setView);

  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("added");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");

  const now = Date.now();
  const list = useMemo(() => {
    let out = [...wordbook];
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.note.toLowerCase().includes(q) ||
          w.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    if (filter === "due") out = out.filter((w) => w.due <= now);
    if (filter === "new") out = out.filter((w) => w.reviews === 0);
    if (filter === "learning") out = out.filter((w) => w.reviews > 0 && w.mastery < 3);
    if (filter === "mastered") out = out.filter((w) => w.mastery === 3);
    if (sort === "added") out.sort((a, b) => b.addedAt - a.addedAt);
    if (sort === "due") out.sort((a, b) => a.due - b.due);
    if (sort === "alpha") out.sort((a, b) => a.word.localeCompare(b.word));
    return out;
  }, [wordbook, query, filter, sort, now]);

  const due = wordbook.filter((w) => w.due <= now).length;
  const mastered = wordbook.filter((w) => w.mastery === 3).length;

  return (
    <div className="view standard-view">
      <header className="view-header">
        <div>
          <div className="view-eyebrow">Vocabulary</div>
          <h1 className="view-title">生词本</h1>
          <p className="view-desc">
            收藏的每一词，都会进入记忆曲线。当前 {wordbook.length} 个词，{due} 个待复习。
          </p>
        </div>
        <div className="header-actions">
          <button className="btn ghost" onClick={() => exportData()}>
            <Download size={15} /> 导出
          </button>
          <button className="btn primary" onClick={() => setView("review")} disabled={!due}>
            <Play size={15} /> 复习 {due > 0 ? `(${due})` : ""}
          </button>
        </div>
      </header>

      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-label">总词数</span>
          <span className="stat-value">{wordbook.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">待复习</span>
          <span className="stat-value accent">{due}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">已掌握</span>
          <span className="stat-value">{mastered}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">累计复习</span>
          <span className="stat-value">
            {wordbook.reduce((sum, w) => sum + w.reviews, 0)}
          </span>
        </div>
      </div>

      <div className="list-toolbar">
        <div className="filter-chips">
          {(
            [
              ["all", "全部"],
              ["due", "待复习"],
              ["new", "新词"],
              ["learning", "学习中"],
              ["mastered", "已掌握"],
            ] as [Filter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              className={`chip ${filter === id ? "active" : ""}`}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <div className="inline-search">
            <Search size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="筛选单词、标签或笔记"
              aria-label="筛选生词本"
            />
            {query && (
              <button className="plain-icon" onClick={() => setQuery("")} aria-label="清空筛选">
                <X size={13} />
              </button>
            )}
          </div>
          <select
            className="select"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label="排序"
          >
            <option value="added">最近添加</option>
            <option value="due">复习时间</option>
            <option value="alpha">字母顺序</option>
          </select>
        </div>
      </div>

      {wordbook.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <BookOpen size={22} />
          </div>
          <h2>生词本还是空的</h2>
          <p>查词时点一下书签，或者选中任意单词加入生词本。</p>
          <button className="btn primary" onClick={() => setView("search")}>
            去查一个词 <ArrowUpRight size={14} />
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="empty-state compact">
          <h2>没有符合条件的词</h2>
          <p>换个筛选条件试试。</p>
        </div>
      ) : (
        <div className="wordbook-list">
          {list.map((entry) => (
            <WordRow
              key={entry.word}
              entry={entry}
              expanded={expanded === entry.word}
              onToggle={() => {
                setExpanded(expanded === entry.word ? null : entry.word);
                setTagDraft("");
              }}
              onOpen={() => search(entry.word)}
              onRemove={() => removeWord(entry.word)}
              onUpdate={(patch) => updateWord(entry.word, patch)}
              tagDraft={tagDraft}
              setTagDraft={setTagDraft}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function WordRow({
  entry,
  expanded,
  onToggle,
  onOpen,
  onRemove,
  onUpdate,
  tagDraft,
  setTagDraft,
}: {
  entry: WordbookEntry;
  expanded: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onUpdate: (patch: Partial<WordbookEntry>) => void;
  tagDraft: string;
  setTagDraft: (v: string) => void;
}) {
  const [note, setNote] = useState(entry.note);

  const addTag = () => {
    const tag = tagDraft.trim();
    if (!tag || entry.tags.includes(tag)) return;
    onUpdate({ tags: [...entry.tags, tag] });
    setTagDraft("");
  };

  return (
    <div className={`word-row ${expanded ? "expanded" : ""}`}>
      <div className="word-row-main">
        <button className="word-open" onClick={onOpen} title="查看释义">
          {entry.word}
        </button>
        <span className={`mastery-pill ${masteryClass[entry.mastery]}`}>
          {masteryLabels[entry.mastery]}
        </span>
        {entry.tags.slice(0, 2).map((tag) => (
          <span className="tag-pill" key={tag}>
            {tag}
          </span>
        ))}
        {entry.note && <span className="note-dot" title={entry.note} />}
        <span className="word-row-spacer" />
        <span className="due-text">{dueLabel(entry.due)}</span>
        <span className="reviews-text">{entry.reviews} 次</span>
        <button className="plain-icon" onClick={onToggle} aria-label="编辑单词">
          <Tag size={14} />
        </button>
        <button className="plain-icon danger" onClick={onRemove} aria-label="删除单词">
          <Trash2 size={14} />
        </button>
      </div>

      {expanded && (
        <div className="word-editor">
          <label className="field">
            <span>笔记</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => onUpdate({ note })}
              placeholder="记下搭配、例句或自己的联想…"
              rows={2}
            />
          </label>
          <div className="field">
            <span>标签</span>
            <div className="tag-editor">
              {entry.tags.map((tag) => (
                <span className="tag-pill removable" key={tag}>
                  {tag}
                  <button
                    onClick={() => onUpdate({ tags: entry.tags.filter((t) => t !== tag) })}
                    aria-label={`删除标签 ${tag}`}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
              <input
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                placeholder="+ 标签"
                aria-label="添加标签"
              />
            </div>
          </div>
          <div className="editor-actions">
            <button
              className="btn tiny"
              onClick={() => {
                const interval = Math.max(entry.interval, 30);
                onUpdate({ mastery: 3, interval, due: Date.now() + interval * 86400000 });
              }}
            >
              <Check size={13} /> 标记已掌握
            </button>
            <button className="btn tiny ghost" onClick={onOpen}>
              查看释义
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
