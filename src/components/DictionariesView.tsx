import { useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  FileArchive,
  FolderOpen,
  HardDrive,
  Info,
  Library,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useDictStore } from "../store/dicts";
import { formatBytes, stripHtml } from "../lib/format";
import { useUiStore } from "../store/ui";

export function DictionariesView() {
  const dicts = useDictStore((s) => s.dicts);
  const jobs = useDictStore((s) => s.jobs);
  const loading = useDictStore((s) => s.loading);
  const importFiles = useDictStore((s) => s.importFiles);
  const toggle = useDictStore((s) => s.toggle);
  const remove = useDictStore((s) => s.remove);
  const toast = useUiStore((s) => s.toast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (files: FileList | File[]) => {
    const arr = [...files];
    const mdx = arr.filter((f) => /\.mdx$/i.test(f.name));
    const mdd = arr.filter((f) => /\.mdd$/i.test(f.name));
    const eudb = arr.filter((f) => /\.eudb$/i.test(f.name));
    if (eudb.length && !mdx.length) {
      toast("暂不支持欧路 .eudb 数据库，请导入对应的 .mdx 词库", "error");
      return;
    }
    if (mdd.length && !mdx.length) {
      toast("mdd 是发音/图片资源包，目前只支持导入 mdx 主词库", "error");
      return;
    }
    if (!mdx.length) {
      toast("请选择 .mdx 格式的词库文件", "error");
      return;
    }
    if (eudb.length) toast("已忽略 .eudb 文件（请使用 .mdx 词库）", "info");
    if (mdd.length) toast("已忽略 mdd 资源包（暂不支持内嵌图片/音频）", "info");
    await importFiles(mdx);
  };

  return (
    <div className="view standard-view">
      <header className="view-header">
        <div>
          <div className="view-eyebrow">Dictionaries</div>
          <h1 className="view-title">词库</h1>
          <p className="view-desc">
            本地解析 mdx，文件只保存在这台设备上。启用的词库会一起参与查词。
          </p>
        </div>
        <div className="header-actions">
          <button className="btn primary" onClick={() => inputRef.current?.click()}>
            <Plus size={15} /> 导入 mdx
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".mdx,.mdd,.eudb"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <div className="dropzone-icon">
          <UploadCloud size={22} />
        </div>
        <div>
          <div className="dropzone-title">把 .mdx 词库拖到这里</div>
          <div className="dropzone-sub">
            支持一次导入多本 · 文件不会上传 · 首次建立索引需要几秒
          </div>
        </div>
      </div>

      {jobs.length > 0 && (
        <div className="import-jobs">
          {jobs.map((job) => (
            <div className={`import-job ${job.error ? "failed" : ""}`} key={job.id}>
              <div className="job-head">
                <span className="job-name">
                  <FileArchive size={14} /> {job.fileName}
                </span>
                <span className="job-phase">{job.error ? "导入失败" : job.phase}</span>
              </div>
              <div className="job-track">
                <div className="job-fill" style={{ width: `${job.progress}%` }} />
              </div>
              {job.error && <div className="job-error">{job.error}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="dict-section-head">
        <h2>已安装</h2>
        <span>{dicts.length} 本</span>
      </div>

      <div className="dict-list">
        {dicts.map((dict) => (
          <div className={`dict-row ${dict.enabled ? "" : "disabled"}`} key={dict.id}>
            <div className={`dict-cover ${dict.builtin ? "builtin" : ""}`}>
              {dict.builtin ? <BookOpen size={18} /> : <Library size={18} />}
            </div>
            <div className="dict-info">
              <div className="dict-name-line">
                <span className="dict-name">{dict.name}</span>
                {dict.builtin && <span className="source-tag">内置</span>}
                {loading[dict.id] && <span className="dict-loading">载入中…</span>}
              </div>
              <div className="dict-desc">{stripHtml(dict.description || "") || dict.fileName}</div>
              <div className="dict-meta">
                <span>{dict.entryCount.toLocaleString()} 词条</span>
                {!dict.builtin && <span>{formatBytes(dict.fileSize)}</span>}
                {!dict.builtin && <span>{dict.fileName}</span>}
              </div>
            </div>
            {!dict.builtin && (
              <button
                className="plain-icon danger dict-delete"
                title="删除词库"
                onClick={() => {
                  if (window.confirm(`删除「${dict.name}」？本地的释义文件也会一起删除。`)) {
                    remove(dict.id);
                    toast("词库已删除", "info");
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
            <Switch
              checked={dict.enabled}
              disabled={!!dict.builtin}
              onChange={() => toggle(dict.id)}
              label={`启用 ${dict.name}`}
            />
          </div>
        ))}
      </div>

      <div className="info-grid">
        <div className="info-card">
          <span className="info-icon">
            <FolderOpen size={16} />
          </span>
          <div>
            <div className="info-title">关于 mdx / mdd</div>
            <p>
              mdx 是主词库，包含单词与释义；mdd 是配套的图片、发音资源包。当前版本读取 mdx
              的完整 HTML 释义，并自动适配常见词典的自定义标签、跳转与重定向。mdd
              资源解析将在后续版本支持，缺失的发音会用系统语音替代。
            </p>
          </div>
        </div>
        <div className="info-card">
          <span className="info-icon">
            <HardDrive size={16} />
          </span>
          <div>
            <div className="info-title">本地存储</div>
            <p>
              词库文件存入浏览器 IndexedDB；桌面版的同一份代码运行在 Tauri
              壳中，数据仍在本地。请在设置里定期导出备份。
            </p>
          </div>
        </div>
        <div className="info-card">
          <span className="info-icon">
            <CheckCircle2 size={16} />
          </span>
          <div>
            <div className="info-title">版权提示</div>
            <p>
              Lexa 只提供读取工具，不附带任何商业词典内容。请确保你导入的 mdx
              词库拥有合法使用权。
            </p>
          </div>
        </div>
        <div className="info-card">
          <span className="info-icon">
            <Info size={16} />
          </span>
          <div>
            <div className="info-title">兼容性</div>
            <p>
              支持 MDict 1.x / 2.0 的 mdx，包含 zlib、LZO 压缩与加密词头（Encrypted=1/2）。已适配
              Oxford、Collins、Merriam-Webster 等常见词库的自定义标签、@@@LINK 重定向与 entry:// /
              bword:// / sound:// 链接。若某本词库仍无法导入，欢迎反馈文件名与引擎版本。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Switch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? "on" : ""}`}
      disabled={disabled}
      onClick={onChange}
    >
      <span className="switch-thumb" />
    </button>
  );
}
