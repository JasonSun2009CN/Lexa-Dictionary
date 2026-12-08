import { useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileArchive,
  FolderOpen,
  GripVertical,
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
  const reorder = useDictStore((s) => s.reorder);
  const move = useDictStore((s) => s.move);
  const toast = useUiStore((s) => s.toast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{ id: string; after: boolean } | null>(null);
  // Drag events can fire before React flushes the state updates from
  // dragstart/dragover, so the hot path reads these refs instead.
  const dragIdRef = useRef<string | null>(null);
  const dropHintRef = useRef<{ id: string; after: boolean } | null>(null);
  const importedIds = dicts.filter((d) => !d.builtin).map((d) => d.id);

  const endDrag = () => {
    dragIdRef.current = null;
    dropHintRef.current = null;
    setDragId(null);
    setDropHint(null);
  };

  const commitDrop = (sourceId: string, targetId: string, after: boolean) => {
    if (sourceId === targetId) return;
    const ids = importedIds.filter((id) => id !== sourceId);
    const at = ids.indexOf(targetId);
    if (at < 0) return;
    ids.splice(after ? at + 1 : at, 0, sourceId);
    reorder(ids);
  };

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
        <span>{dicts.length} 本 · 顺序决定查词结果的排列</span>
      </div>

      <div
        className="dict-list"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          // Drops between rows are not a reorder; swallow them so the browser
          // does not treat the drag as a file/text drop.
          e.preventDefault();
          endDrag();
        }}
      >
        {dicts.map((dict) => {
          const importedIndex = dict.builtin ? -1 : importedIds.indexOf(dict.id);
          const canMoveUp = importedIndex > 0;
          const canMoveDown = importedIndex >= 0 && importedIndex < importedIds.length - 1;
          const classes = ["dict-row"];
          if (!dict.enabled) classes.push("disabled");
          if (dragId === dict.id) classes.push("dragging");
          if (dropHint?.id === dict.id) classes.push(dropHint.after ? "drop-after" : "drop-before");
          return (
            <div
              className={classes.join(" ")}
              key={dict.id}
              onDragOver={(e) => {
                if (dict.builtin || !dragIdRef.current || dragIdRef.current === dict.id) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                const rect = e.currentTarget.getBoundingClientRect();
                const after = e.clientY > rect.top + rect.height / 2;
                if (dropHintRef.current?.id === dict.id && dropHintRef.current.after === after) return;
                const hint = { id: dict.id, after };
                dropHintRef.current = hint;
                setDropHint(hint);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                if (dropHintRef.current?.id === dict.id) {
                  dropHintRef.current = null;
                  setDropHint(null);
                }
              }}
              onDrop={(e) => {
                if (dict.builtin) return;
                e.preventDefault();
                const sourceId = e.dataTransfer.getData("text/plain") || dragIdRef.current;
                const hint = dropHintRef.current;
                endDrag();
                if (sourceId && hint) commitDrop(sourceId, dict.id, hint.after);
              }}
            >
              <span className="dict-grip-slot">
                {!dict.builtin && (
                  <button
                    type="button"
                    className="dict-grip"
                    title="拖动调整顺序，或聚焦后按 ↑ / ↓"
                    aria-label={`调整「${dict.name}」的顺序`}
                    draggable
                    onDragStart={(e) => {
                      dragIdRef.current = dict.id;
                      setDragId(dict.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", dict.id);
                    }}
                    onDragEnd={endDrag}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        move(dict.id, -1);
                      } else if (e.key === "ArrowDown") {
                        e.preventDefault();
                        move(dict.id, 1);
                      }
                    }}
                  >
                    <GripVertical size={15} />
                  </button>
                )}
              </span>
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
                <div className="dict-move">
                  <button
                    type="button"
                    className="plain-icon"
                    title="上移"
                    aria-label={`上移「${dict.name}」`}
                    disabled={!canMoveUp}
                    onClick={() => move(dict.id, -1)}
                  >
                    <ChevronUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="plain-icon"
                    title="下移"
                    aria-label={`下移「${dict.name}」`}
                    disabled={!canMoveDown}
                    onClick={() => move(dict.id, 1)}
                  >
                    <ChevronDown size={15} />
                  </button>
                </div>
              )}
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
          );
        })}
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
