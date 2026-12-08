import { ArrowUpRight, BookOpen, Clock3, Flame, Library, Plus } from "lucide-react";
import { useDictStore } from "../store/dicts";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function ContextRail() {
  const wordbook = useLibraryStore((s) => s.wordbook);
  const history = useLibraryStore((s) => s.history);
  const settings = useLibraryStore((s) => s.settings);
  const dicts = useDictStore((s) => s.dicts);
  const loading = useDictStore((s) => s.loading);
  const setView = useUiStore((s) => s.setView);
  const search = useUiStore((s) => s.search);

  const now = Date.now();
  const due = wordbook.filter((w) => w.due <= now).length;
  const reviewedToday = wordbook.filter(
    (w) => w.lastReviewed && dayKey(w.lastReviewed) === dayKey(now),
  ).length;
  const streak = (() => {
    const days = new Set(
      wordbook
        .filter((w) => w.lastReviewed)
        .map((w) => dayKey(w.lastReviewed as number)),
    );
    let count = 0;
    const cursor = new Date();
    while (days.has(dayKey(cursor.getTime()))) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  })();

  const enabled = dicts.filter((d) => d.enabled);
  const loadingCount = Object.values(loading).filter(Boolean).length;

  return (
    <aside className="context-rail">
      <section className="rail-card today-card">
        <div className="rail-card-head">
          <span className="rail-eyebrow">Today</span>
          <span className="rail-icon">
            <Flame size={15} />
          </span>
        </div>
        <div className="today-main">
          <div>
            <div className="today-count">{reviewedToday}</div>
            <div className="today-caption">今日已复习</div>
          </div>
          <div className="today-divider" />
          <div>
            <div className="today-count small">{due}</div>
            <div className="today-caption">待复习</div>
          </div>
          <div className="today-divider" />
          <div>
            <div className="today-count small">{streak}</div>
            <div className="today-caption">连续天数</div>
          </div>
        </div>
        <button className="rail-primary" onClick={() => setView("review")}>
          开始复习
          <ArrowUpRight size={14} />
        </button>
      </section>

      <section className="rail-card">
        <div className="rail-card-head">
          <span className="rail-eyebrow">词库</span>
          <button className="rail-link" onClick={() => setView("dictionaries")}>
            <Plus size={13} /> 导入
          </button>
        </div>
        <div className="rail-dict-list">
          {enabled.slice(0, 4).map((dict) => (
            <button
              key={dict.id}
              className="rail-dict"
              onClick={() => setView("dictionaries")}
            >
              <span className={`rail-dict-icon ${dict.builtin ? "builtin" : ""}`}>
                <Library size={13} />
              </span>
              <span className="rail-dict-name">{dict.name}</span>
              <span className="rail-dict-count">
                {dict.entryCount >= 10000
                  ? `${(dict.entryCount / 10000).toFixed(1)}万`
                  : dict.entryCount}
              </span>
            </button>
          ))}
        </div>
        {loadingCount > 0 && <div className="rail-loading">正在载入 {loadingCount} 本词库…</div>}
      </section>

      <section className="rail-card">
        <div className="rail-card-head">
          <span className="rail-eyebrow">最近</span>
          <Clock3 size={13} className="rail-muted" />
        </div>
        {history.length === 0 ? (
          <div className="rail-empty">查过的词会出现在这里</div>
        ) : (
          <div className="rail-history">
            {history.slice(0, 6).map((item, i) => (
              <button
                key={`${item.word}-${i}`}
                className="rail-history-item"
                onClick={() => search(item.word)}
              >
                <span>{item.word}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="rail-card tip-card">
        <div className="tip-icon">
          <BookOpen size={15} />
        </div>
        <div>
          <div className="tip-title">把词留在记忆里</div>
          <p className="tip-text">
            {settings.clipboardCapture
              ? "剪贴板取词已开启，复制单词后会自动查词。"
              : "在设置里开启剪贴板取词，配合 ⌥⌘D 随时查词。"}
          </p>
        </div>
      </section>
    </aside>
  );
}
