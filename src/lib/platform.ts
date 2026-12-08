export function isTauri() {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function readClipboardText(): Promise<string | null> {
  if (isTauri()) {
    try {
      const { readText } = await import("@tauri-apps/plugin-clipboard-manager");
      return (await readText()) || null;
    } catch {
      return null;
    }
  }
  try {
    return (await navigator.clipboard.readText()) || null;
  } catch {
    return null;
  }
}

export function isCapturableWord(text: string) {
  const clean = text.trim();
  if (!clean || clean.length > 48) return false;
  if (!/^[\p{L}\p{M}'’\-.\s]+$/u.test(clean)) return false;
  return clean.split(/\s+/).length <= 3;
}
