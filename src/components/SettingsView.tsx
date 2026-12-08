import { useRef } from "react";
import {
  BookOpenCheck,
  Clipboard,
  Download,
  Info,
  Keyboard,
  Library,
  Moon,
  Monitor,
  Sun,
  Upload,
  Volume2,
} from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { isTauri } from "../lib/platform";
import type { Settings } from "../types";

export function SettingsView() {
  const settings = useLibraryStore((s) => s.settings);
  const patchSettings = useLibraryStore((s) => s.patchSettings);
  const exportData = useLibraryStore((s) => s.exportData);
  const importData = useLibraryStore((s) => s.importData);
  const toast = useUiStore((s) => s.toast);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    patchSettings({ [key]: value } as Partial<Settings>);

  return (
    <div className="view standard-view settings-view">
      <header className="view-header">
        <div>
          <div className="view-eyebrow">Preferences</div>
          <h1 className="view-title">设置</h1>
          <p className="view-desc">让 Lexa 更接近你查词和记忆的习惯。</p>
        </div>
      </header>

      <section className="settings-group">
        <div className="settings-group-title">外观</div>
        <div className="setting-row">
          <div className="setting-label">
            <Monitor size={16} />
            <div>
              <div>主题</div>
              <p>浅色纸张、深色夜读，或跟随系统。</p>
            </div>
          </div>
          <div className="segmented">
            {(
              [
                ["system", "跟随系统", Monitor],
                ["light", "浅色", Sun],
                ["dark", "深色", Moon],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                className={settings.theme === value ? "active" : ""}
                onClick={() => set("theme", value)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-label">
            <BookOpenCheck size={16} />
            <div>
              <div>释义字号</div>
              <p>只影响词典内容的字号，界面保持稳定。</p>
            </div>
          </div>
          <div className="range-wrap">
            <input
              type="range"
              min={13}
              max={22}
              step={1}
              value={settings.fontSize}
              onChange={(e) => set("fontSize", Number(e.target.value))}
              aria-label="释义字号"
            />
            <span className="range-value">{settings.fontSize}px</span>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-label">
            <Volume2 size={16} />
            <div>
              <div>默认发音</div>
              <p>点击发音按钮时优先使用的口音。</p>
            </div>
          </div>
          <div className="segmented small">
            <button
              className={settings.accent === "us" ? "active" : ""}
              onClick={() => set("accent", "us")}
            >
              美式 US
            </button>
            <button
              className={settings.accent === "uk" ? "active" : ""}
              onClick={() => set("accent", "uk")}
            >
              英式 UK
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-label">
            <BookOpenCheck size={16} />
            <div>
              <div>紧凑排版</div>
              <p>缩小行距与卡片间距，同屏显示更多内容。</p>
            </div>
          </div>
          <Switch
            checked={settings.compactMode}
            onChange={() => set("compactMode", !settings.compactMode)}
            label="紧凑排版"
          />
        </div>
      </section>

      <section className="settings-group">
        <div className="settings-group-title">查词与发音</div>
        <div className="setting-row">
          <div className="setting-label">
            <Library size={16} />
            <div>
              <div>显示内置词典</div>
              <p>查词结果中保留 Lexa 自带的精选词条，方便离线应急。</p>
            </div>
          </div>
          <Switch
            checked={settings.showBuiltin}
            onChange={() => set("showBuiltin", !settings.showBuiltin)}
            label="显示内置词典"
          />
        </div>

        <div className="setting-row">
          <div className="setting-label">
            <Volume2 size={16} />
            <div>
              <div>查词后自动发音</div>
              <p>每次查询成功后朗读一次单词。</p>
            </div>
          </div>
          <Switch
            checked={settings.autoPronounce}
            onChange={() => set("autoPronounce", !settings.autoPronounce)}
            label="自动发音"
          />
        </div>

        <div className="setting-row">
          <div className="setting-label">
            <Clipboard size={16} />
            <div>
              <div>剪贴板取词</div>
              <p>
                {isTauri()
                  ? "开启后，复制英文单词会自动查词；⌥⌘D 可从任意应用取词。"
                  : "开启后，应用在前台时会监听剪贴板变化。网页版受浏览器权限限制。"}
              </p>
            </div>
          </div>
          <Switch
            checked={settings.clipboardCapture}
            onChange={() => set("clipboardCapture", !settings.clipboardCapture)}
            label="剪贴板取词"
          />
        </div>
      </section>

      <section className="settings-group">
        <div className="settings-group-title">学习</div>
        <div className="setting-row">
          <div className="setting-label">
            <BookOpenCheck size={16} />
            <div>
              <div>每日复习目标</div>
              <p>用于今日进度环，不会限制实际复习数量。</p>
            </div>
          </div>
          <div className="stepper">
            <button onClick={() => set("dailyGoal", Math.max(5, settings.dailyGoal - 5))}>−</button>
            <span>{settings.dailyGoal}</span>
            <button onClick={() => set("dailyGoal", Math.min(200, settings.dailyGoal + 5))}>+</button>
          </div>
        </div>
      </section>

      <section className="settings-group">
        <div className="settings-group-title">数据</div>
        <div className="setting-row">
          <div className="setting-label">
            <Download size={16} />
            <div>
              <div>备份与迁移</div>
              <p>导出生词本、标签、笔记、历史和设置（不含 mdx 词库文件）。</p>
            </div>
          </div>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => exportData()}>
              <Download size={14} /> 导出
            </button>
            <button className="btn ghost" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> 导入
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  await importData(await file.text());
                  toast("备份已恢复", "success");
                } catch (err) {
                  toast(err instanceof Error ? err.message : "恢复失败", "error");
                }
              }}
            />
          </div>
        </div>
      </section>

      <section className="settings-group about-group">
        <div className="settings-group-title">关于</div>
        <div className="about-card">
          <div className="about-mark">Lx</div>
          <div className="about-text">
            <div className="about-name">Lexa 词典 0.1</div>
            <p>
              一个轻量、免费、离线的欧路词典平替。自研界面，导入词库使用欧路式阅读排版。
              mdx 解析在本地完成，不发送任何内容到服务器。
            </p>
            <div className="shortcut-list">
              <span>
                <Keyboard size={13} /> <kbd>⌘K</kbd> 聚焦搜索
              </span>
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> 选择候选
              </span>
              <span>
                <kbd>↵</kbd> 查询
              </span>
              <span>
                <kbd>⌥⌘D</kbd> 剪贴板取词
              </span>
            </div>
          </div>
        </div>
        <div className="about-foot">
          <span>
            <Info size={12} /> 词库版权归原作者所有，请合法使用。
          </span>
          <button
            className="link-btn"
            onClick={() => set("onboardingDone", false)}
          >
            重新查看欢迎页
          </button>
        </div>
      </section>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? "on" : ""}`}
      onClick={onChange}
    >
      <span className="switch-thumb" />
    </button>
  );
}
