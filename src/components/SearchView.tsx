import { Fragment, useEffect, useMemo } from "react";
import { ArrowRight, BookMarked, Library, Sparkles, Timer, Wand2 } from "lucide-react";
import { SearchBar } from "./SearchBar";
import { EntryCard } from "./EntryCard";
import { ContextRail } from "./ContextRail";
import { useUiStore } from "../store/ui";
import { useLibraryStore } from "../store/library";
import { useDictStore } from "../store/dicts";
import { builtinDictionary } from "../lib/builtin";

const quickWords = ["serendipity", "ephemeral", "nuance", "resilience", "zenith"];

function rotationWord() {
  const start = new Date(new Date().getFullYear(), 0, 0).getTime();
  const days = Math.floor((Date.now() - start) / 86400000);
  return builtinDictionary.entries[days % builtinDictionary.entries.length];
}

export function SearchView() {
  const currentWord = useUiStore((s) => s.currentWord);
  const results = useUiStore((s) => s.results);
  const suggestions = useUiStore((s) => s.suggestions);
  const searching = useUiStore((s) => s.searching);
  const notFound = useUiStore((s) => s.notFound);
  const search = useUiStore((s) => s.search);
  const focusToken = useUiStore((s) => s.searchFocusToken);
  const history = useLibraryStore((s) => s.history);
  const dicts = useDictStore((s) => s.dicts);
  const loading = useDictStore((s) => s.loading);

  const showLanding = !currentWord && !searching;
  const featured = useMemo(rotationWord, []);
  const loadingCount = Object.values(loading).filter(Boolean).length;
  const enabledCount = dicts.filter((d) => d.enabled).length;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentWord]);

  if (showLanding) {
    return (
      <div className="view search-view landing-view">
        <div className="search-layout">
          <section className="search-main">
            <div className="hero">
              <div className="hero-eyebrow">
                <span className="eyebrow-dot" />
                Lexa · 离线优先的词典
              </div>
              <h1 className="hero-title">
                把词查明白，
                <br />
                也把它记住。
              </h1>
              <p className="hero-sub">
                导入自己的 mdx 词库，像欧路一样阅读；用一套更安静的方式收藏、复习。
              </p>
              <div className="hero-search">
                <SearchBar variant="hero" autoFocusToken={focusToken} />
              </div>

              <div className="quick-row">
                <span className="quick-label">试试</span>
                {quickWords.map((word) => (
                  <button key={word} className="chip" onClick={() => search(word)}>
                    {word}
                  </button>
                ))}
              </div>

              {history.length > 0 && (
                <div className="recent-block">
                  <div className="section-label">最近查过</div>
                  <div className="recent-grid">
                    {history.slice(0, 8).map((item, i) => (
                      <button
                        key={`${item.word}-${i}`}
                        className="recent-item"
                        onClick={() => search(item.word)}
                      >
                        <span className="recent-word">{item.word}</span>
                        <ArrowRight size={13} className="recent-arrow" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="feature-row">
              <div className="feature-card">
                <span className="feature-icon">
                  <Library size={17} />
                </span>
                <div>
                  <div className="feature-title">mdx 词库直读</div>
                  <p>本地解析，原样呈现词典排版，不上传任何文件。</p>
                </div>
              </div>
              <div className="feature-card">
                <span className="feature-icon">
                  <BookMarked size={17} />
                </span>
                <div>
                  <div className="feature-title">生词本 + 记忆曲线</div>
                  <p>收藏、标签、笔记，按自己的节奏复习。</p>
                </div>
              </div>
              <div className="feature-card">
                <span className="feature-icon">
                  <Wand2 size={17} />
                </span>
                <div>
                  <div className="feature-title">取词与发音</div>
                  <p>划词查词、剪贴板取词，英美发音随手可听。</p>
                </div>
              </div>
            </div>

            <div className="word-of-day">
              <div className="wod-top">
                <span className="section-label">
                  <Sparkles size={13} /> 今日一词
                </span>
                <span className="wod-dict">Lexa 基础词典</span>
              </div>
              <button className="wod-word" onClick={() => search(featured.word)}>
                {featured.word}
              </button>
              <div className="wod-meta">
                {featured.phonetic && <span>{featured.phonetic}</span>}
                <span>{featured.senses[0].pos}</span>
                <span>{featured.senses[0].zh}</span>
              </div>
            </div>
          </section>
          <ContextRail />
        </div>
      </div>
    );
  }

  return (
    <div className="view search-view">
      <div className="search-layout">
        <section className="search-main">
          <div className="search-top">
            <SearchBar variant="compact" autoFocusToken={focusToken} />
          </div>

          {searching ? (
            <div className="entry-skeleton" aria-label="正在查询">
              <div className="skel skel-title" />
              <div className="skel skel-line" />
              <div className="skel skel-line short" />
              <div className="skel skel-block" />
              <div className="skel skel-line" />
            </div>
          ) : notFound ? (
            <div className="notfound">
              <div className="notfound-glyph">?</div>
              <h2>没有找到 “{currentWord}”</h2>
              <p>
                {loadingCount > 0
                  ? "词库还在载入中，稍等片刻再试一次。"
                  : "试试更短的词根、检查拼写，或换一本词库。"}
              </p>
              {suggestions.length > 0 && (
                <>
                  <div className="section-label">你可能想查</div>
                  <div className="suggestion-grid">
                    {suggestions.map((item) => (
                      <button
                        key={`${item.dictId}-${item.word}`}
                        className="suggestion-card"
                        onClick={() => search(item.word)}
                      >
                        <span>{item.word}</span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="web-links">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(currentWord + " 意思")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  在 Google 搜索
                </a>
                <a
                  href={`https://en.wiktionary.org/wiki/${encodeURIComponent(currentWord)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Wiktionary
                </a>
              </div>
            </div>
          ) : (
            <div className="results">
              <header className="results-head">
                <div>
                  <h1 className="results-word">{results[0]?.headword || currentWord}</h1>
                  <div className="results-meta">
                    <span>
                      在 {results.length} 本词典中找到
                      {enabledCount > results.length ? ` · 共启用 ${enabledCount} 本` : ""}
                    </span>
                    {loadingCount > 0 && (
                      <span className="loading-hint">
                        <Timer size={12} /> 还有 {loadingCount} 本正在载入
                      </span>
                    )}
                  </div>
                </div>
              </header>

              <div className="entry-list">
                {results.map((result, index) => (
                  <Fragment key={result.dictId}>
                    <EntryCard result={result} index={index} />
                  </Fragment>
                ))}
              </div>

              <div className="results-footer">
                <span className="tip-inline">
                  提示：选中释义里的任意单词即可继续查词。
                </span>
              </div>
            </div>
          )}
        </section>
        <ContextRail />
      </div>
    </div>
  );
}
