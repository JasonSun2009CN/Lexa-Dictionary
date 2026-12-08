/** Plain text for dictionary descriptions, which often contain full HTML. */
export function stripHtml(html: string) {
  if (!html) return "";
  if (typeof DOMParser === "undefined") {
    return html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim();
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("style,script").forEach((node) => node.remove());
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

export function formatBytes(bytes: number) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function formatDateTime(ts: number) {
  const d = new Date(ts);
  return `${formatDate(ts)} ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
}

export function relativeDay(ts: number, now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const target = new Date(ts);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - start.getTime()) / 86400000);
  if (diff === 0) return "今天";
  if (diff === 1) return "明天";
  if (diff === -1) return "昨天";
  if (diff < 0) return `${Math.abs(diff)} 天前`;
  return `${diff} 天后`;
}

export function dueLabel(ts: number, now = Date.now()) {
  if (ts <= now) return "待复习";
  const minutes = Math.round((ts - now) / 60000);
  if (minutes < 60) return `${minutes} 分钟后`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小时后`;
  return relativeDay(ts, now);
}

export function groupByDay<T extends { at?: number; addedAt?: number; lastReviewed?: number }>(
  items: T[],
  pick: (item: T) => number,
) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const d = new Date(pick(item));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate(),
    ).padStart(2, "0")}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return [...map.entries()];
}

export function dayHeading(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((start.getTime() - date.getTime()) / 86400000);
  const label =
    diff === 0 ? "今天" : diff === 1 ? "昨天" : diff === 2 ? "前天" : `${m} 月 ${d} 日`;
  return `${label} · ${y}`;
}
