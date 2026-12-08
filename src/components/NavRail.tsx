import {
  BookOpen,
  GraduationCap,
  History,
  Library,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import type { ViewId } from "../types";

const items: { id: ViewId; label: string; icon: typeof Search }[] = [
  { id: "search", label: "查词", icon: Search },
  { id: "wordbook", label: "生词本", icon: BookOpen },
  { id: "review", label: "复习", icon: GraduationCap },
  { id: "dictionaries", label: "词库", icon: Library },
  { id: "history", label: "历史", icon: History },
];

export function NavRail() {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const focusSearch = useUiStore((s) => s.focusSearch);
  const wordbook = useLibraryStore((s) => s.wordbook);
  const settings = useLibraryStore((s) => s.settings);

  const due = wordbook.filter((w) => w.due <= Date.now()).length;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const reviewedToday = wordbook.filter(
    (w) => (w.lastReviewed || 0) >= todayStart.getTime(),
  ).length;
  const goalPct = Math.min(100, Math.round((reviewedToday / Math.max(settings.dailyGoal, 1)) * 100));

  return (
    <aside className="nav-rail">
      <div className="brand" data-tauri-drag-region>
        <div className="brand-mark">Lx</div>
        <div className="brand-text">
          <span className="brand-name">Lexa</span>
          <span className="brand-sub">自由词典</span>
        </div>
      </div>

      <nav className="nav-items" aria-label="主导航">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              className={`nav-item ${active ? "active" : ""}`}
              onClick={() => {
                if (item.id === "search") focusSearch();
                setView(item.id);
              }}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
              {item.id === "review" && due > 0 && <span className="nav-badge">{due}</span>}
            </button>
          );
        })}
      </nav>

      <div className="nav-grow" />

      <div className="goal-card">
        <div className="goal-head">
          <Sparkles size={14} />
          <span>今日学习</span>
        </div>
        <div className="goal-number">
          {reviewedToday}
          <span>/ {settings.dailyGoal}</span>
        </div>
        <div className="goal-track">
          <div className="goal-fill" style={{ width: `${goalPct}%` }} />
        </div>
        <button className="goal-link" onClick={() => setView("review")}>
          去复习 {due > 0 ? `· ${due} 个待复习` : ""}
        </button>
      </div>

      <button
        className={`nav-item settings-item ${view === "settings" ? "active" : ""}`}
        onClick={() => setView("settings")}
      >
        <Settings size={17} strokeWidth={1.8} />
        <span>设置</span>
      </button>
    </aside>
  );
}
