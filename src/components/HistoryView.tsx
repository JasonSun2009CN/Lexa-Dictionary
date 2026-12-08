import { useMemo } from "react";
import { ArrowRight, History, Trash2 } from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { dayHeading, groupByDay } from "../lib/format";

export function HistoryView() {
  const history = useLibraryStore((s) => s.history);
  const clearAllHistory = useLibraryStore((s) => s.clearAllHistory);
  const search = useUiStore((s) => s.search);
  const setView = useUiStore((s) => s.setView);

  const groups = useMemo(() => groupByDay(history, (item) => item.at), [history]);

  return (
    <div className="view standard-view">
      <header className="view-header">
        <div>
          <div className="view-eyebrow">Timeline</div>
          <h1 className="view-title">查询历史</h1>
          <p className="view-desc">最近 {history.length} 次查词，只保存在本地。</p>
        </div>
        {history.length > 0 && (
          <button
            className="btn ghost danger-text"
            onClick={() => {
              if (window.confirm("清空全部查询历史？")) clearAllHistory();
            }}
          >
            <Trash2 size={15} /> 清空
          </button>
        )}
      </header>

      {history.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <History size={22} />
          </div>
          <h2>还没有查询记录</h2>
          <p>查过的词会自动出现在这里，方便回头再看。</p>
          <button className="btn primary" onClick={() => setView("search")}>
            去查词 <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="history-groups">
          {groups.map(([key, items]) => (
            <section className="history-group" key={key}>
              <div className="history-date">{dayHeading(key)}</div>
              <div className="history-list">
                {items.map((item, index) => (
                  <button
                    key={`${item.word}-${item.at}-${index}`}
                    className="history-row"
                    onClick={() => search(item.word)}
                  >
                    <span className="history-word">{item.word}</span>
                    <span className="history-time">
                      {String(new Date(item.at).getHours()).padStart(2, "0")}:
                      {String(new Date(item.at).getMinutes()).padStart(2, "0")}
                    </span>
                    <ArrowRight size={13} className="history-arrow" />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
