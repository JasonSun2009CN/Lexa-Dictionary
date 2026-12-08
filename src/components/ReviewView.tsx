import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Brain, Check, Eye, RefreshCw, Volume2 } from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useDictStore } from "../store/dicts";
import { useUiStore } from "../store/ui";
import { pronounce } from "../lib/speech";
import { EntryShadow } from "./EntryShadow";
import { formatDateTime } from "../lib/format";
import type { ReviewQuality } from "../store/library";
import type { DictEntryResult } from "../types";

const qualities: { q: ReviewQuality; label: string; hint: string; tone: string }[] = [
  { q: 0, label: "忘记了", hint: "10 分钟后再来", tone: "again" },
  { q: 1, label: "有点印象", hint: "明天再看", tone: "hard" },
  { q: 2, label: "记得", hint: "按记忆曲线拉长", tone: "good" },
  { q: 3, label: "太简单", hint: "快速跳过", tone: "easy" },
];

export function ReviewView() {
  const wordbook = useLibraryStore((s) => s.wordbook);
  const review = useLibraryStore((s) => s.review);
  const settings = useLibraryStore((s) => s.settings);
  const lookup = useDictStore((s) => s.lookup);
  const search = useUiStore((s) => s.search);
  const setView = useUiStore((s) => s.setView);
  const toast = useUiStore((s) => s.toast);

  const [queue, setQueue] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<DictEntryResult[]>([]);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const dueWords = useMemo(
    () =>
      [...wordbook]
        .filter((w) => w.due <= Date.now())
        .sort((a, b) => a.due - b.due),
    [wordbook],
  );

  useEffect(() => {
    if (!started) {
      setQueue(dueWords.map((w) => w.word));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = queue[0];
  const entry = wordbook.find((w) => w.word === current);

  useEffect(() => {
    setRevealed(false);
    setResults([]);
    if (!current) return;
    let cancelled = false;
    setLoadingEntry(true);
    lookup(current)
      .then((res) => {
        if (!cancelled) setResults(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingEntry(false);
      });
    return () => {
      cancelled = true;
    };
  }, [current, lookup]);

  const startSession = (words = dueWords.map((w) => w.word)) => {
    setQueue(words);
    setReviewedCount(0);
    setStarted(true);
    setRevealed(false);
  };

  const startFreeReview = () => {
    const shuffled = [...wordbook].sort(() => Math.random() - 0.5).slice(0, 12);
    startSession(shuffled.map((w) => w.word));
  };

  const grade = async (quality: ReviewQuality) => {
    if (!current) return;
    await review(current, quality);
    setReviewedCount((n) => n + 1);
    setQueue((q) => q.slice(1));
    if (quality === 0) {
      setQueue((q) => [...q, current]);
      toast("已放回队尾，稍后再试", "info");
    }
  };

  if (wordbook.length === 0) {
    return (
      <div className="view standard-view">
        <header className="view-header">
          <div>
            <div className="view-eyebrow">Review</div>
            <h1 className="view-title">复习</h1>
          </div>
        </header>
        <div className="empty-state">
          <div className="empty-icon">
            <Brain size={22} />
          </div>
          <h2>还没有可复习的词</h2>
          <p>先把查到的词加入生词本，Lexa 会自动安排复习时间。</p>
          <button className="btn primary" onClick={() => setView("search")}>
            去查词 <ArrowRight size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (!queue.length) {
    const nextDue = [...wordbook]
      .filter((w) => w.due > Date.now())
      .sort((a, b) => a.due - b.due)[0];
    return (
      <div className="view standard-view">
        <header className="view-header">
          <div>
            <div className="view-eyebrow">Review</div>
            <h1 className="view-title">今天的复习完成了</h1>
            <p className="view-desc">
              {reviewedCount > 0
                ? `这一轮复习了 ${reviewedCount} 次，记忆正在慢慢变牢。`
                : "目前没有到期的单词，可以自由复习巩固一下。"}
            </p>
          </div>
        </header>

        <div className="review-done">
          <div className="done-ring">
            <Check size={30} />
          </div>
          <h2>{reviewedCount > 0 ? "干净利落。" : "今天没有到期单词。"}</h2>
          <p>
            {nextDue
              ? `下一批将在 ${formatDateTime(nextDue.due)} 到期。`
              : "词库里的单词都已安排好了。"}
          </p>
          <div className="done-actions">
            <button className="btn primary" onClick={startFreeReview}>
              <RefreshCw size={14} /> 自由复习 12 词
            </button>
            <button className="btn ghost" onClick={() => setView("wordbook")}>
              查看生词本
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="view standard-view review-view">
      <header className="review-top">
        <div>
          <div className="view-eyebrow">Review session</div>
          <h1 className="view-title">复习</h1>
        </div>
        <div className="review-progress-wrap">
          <span className="review-progress-label">
            剩余 {queue.length} · 已完成 {reviewedCount}
          </span>
          <div className="review-progress">
            <div
              className="review-progress-fill"
              style={{
                width: `${Math.min(
                  100,
                  (reviewedCount / Math.max(reviewedCount + queue.length, 1)) * 100,
                )}%`,
              }}
            />
          </div>
        </div>
      </header>

      <div className="flashcard">
        <div className="flashcard-inner">
          <div className="flashcard-top">
            <span className="flashcard-tag">
              {entry?.mastery === 0 ? "新词" : entry?.mastery === 3 ? "巩固" : "复习"}
            </span>
            <button
              className="icon-btn"
              onClick={() => pronounce(current, settings.accent)}
              title="发音"
              aria-label="发音"
            >
              <Volume2 size={17} />
            </button>
          </div>

          <div className="flashcard-word">{current}</div>

          {!revealed ? (
            <button className="reveal-btn" onClick={() => setRevealed(true)}>
              <Eye size={15} /> 显示释义
            </button>
          ) : (
            <div className="flashcard-def">
              {loadingEntry ? (
                <div className="mini-loading">正在读取释义…</div>
              ) : results.length ? (
                <EntryShadow
                  html={results[0].definition}
                  dictId={results[0].dictId}
                  headword={results[0].headword}
                  stylesheet={results[0].stylesheet}
                  onWord={(w) => search(w)}
                />
              ) : (
                <div className="mini-loading">
                  当前启用的词库中没有这条释义。
                  <button className="link-btn" onClick={() => search(current)}>
                    打开查词页
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={`quality-row ${revealed ? "visible" : ""}`}>
        {qualities.map((item) => (
          <button
            key={item.q}
            className={`quality-btn ${item.tone}`}
            disabled={!revealed}
            onClick={() => grade(item.q)}
          >
            <span className="quality-label">{item.label}</span>
            <span className="quality-hint">{item.hint}</span>
          </button>
        ))}
      </div>
      <p className="review-hint">根据回忆的难易程度选择，下一次复习时间会自动计算。</p>
    </div>
  );
}
