import { useState } from "react";
import { ArrowRight, BookOpen, Brain, FileArchive, ShieldCheck } from "lucide-react";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { isTauri } from "../lib/platform";

export function Onboarding() {
  const ready = useLibraryStore((s) => s.ready);
  const settings = useLibraryStore((s) => s.settings);
  const patch = useLibraryStore((s) => s.patchSettings);
  const setView = useUiStore((s) => s.setView);
  const focusSearch = useUiStore((s) => s.focusSearch);
  const [leaving, setLeaving] = useState(false);

  if (!ready || settings.onboardingDone || leaving) return null;

  const finish = (goDictionaries: boolean) => {
    setLeaving(true);
    patch({ onboardingDone: true });
    setTimeout(() => {
      if (goDictionaries) setView("dictionaries");
      else {
        setView("search");
        focusSearch();
      }
    }, 120);
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding">
        <div className="onboarding-brand">
          <span className="brand-mark large">Lx</span>
          <span>Lexa 词典</span>
        </div>
        <h1>
          一个安静的词典，
          <br />
          属于你自己的词库。
        </h1>
        <p className="onboarding-sub">
          免费、离线、不订阅。导入 mdx，查词、收藏、复习，都在这一台设备上完成。
        </p>

        <div className="onboarding-features">
          <div className="ob-feature">
            <span>
              <FileArchive size={17} />
            </span>
            <div>
              <div>导入你的 mdx</div>
              <p>本地解析，欧路同款释义排版</p>
            </div>
          </div>
          <div className="ob-feature">
            <span>
              <BookOpen size={17} />
            </span>
            <div>
              <div>生词本与笔记</div>
              <p>标签、笔记、掌握度一应俱全</p>
            </div>
          </div>
          <div className="ob-feature">
            <span>
              <Brain size={17} />
            </span>
            <div>
              <div>记忆曲线复习</div>
              <p>按难易度自动安排下次复习</p>
            </div>
          </div>
        </div>

        <div className="onboarding-actions">
          <button className="btn primary large" onClick={() => finish(true)}>
            <FileArchive size={16} /> 导入我的词库
            <ArrowRight size={15} />
          </button>
          <button className="btn ghost large" onClick={() => finish(false)}>
            先用内置词典
          </button>
        </div>

        <div className="onboarding-foot">
          <ShieldCheck size={13} />
          <span>
            文件不会上传。{isTauri() ? "桌面版支持 ⌥⌘D 全局取词。" : "网页版数据保存在浏览器中。"}
          </span>
        </div>
      </div>
    </div>
  );
}
