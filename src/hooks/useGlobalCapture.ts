import { useEffect, useRef } from "react";
import { readClipboardText, isTauri, isCapturableWord } from "../lib/platform";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";

/**
 * Clipboard word capture.
 * - Browser: exposes nothing globally; the search bar has a paste-lookup button.
 * - Tauri: polls the clipboard when enabled and registers a global shortcut.
 */
export function useGlobalCapture() {
  const enabled = useLibraryStore((s) => s.settings.clipboardCapture);
  const last = useRef<string>("");
  const busy = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: number | undefined;

    const tick = async () => {
      // Browsers only expose the clipboard to focused pages; Tauri can read it
      // while the app is in the background, which is the whole point of capture.
      if (busy.current || (!isTauri() && !document.hasFocus())) return;
      busy.current = true;
      try {
        const text = await readClipboardText();
        if (!cancelled && text && isCapturableWord(text) && text.trim() !== last.current) {
          last.current = text.trim();
          useUiStore.getState().search(text.trim(), { silent: true });
          useUiStore.getState().toast(`已取词：${text.trim()}`, "info");
        }
      } finally {
        busy.current = false;
      }
    };

    timer = window.setInterval(tick, 1100);
    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
    };
  }, [enabled]);

  useEffect(() => {
    if (!isTauri() || !enabled) return;
    let unregister: (() => Promise<void>) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const { register, unregister: off } = await import(
          "@tauri-apps/plugin-global-shortcut"
        );
        await register("Alt+CommandOrControl+D", async () => {
          const text = await readClipboardText();
          if (!text || !isCapturableWord(text)) {
            useUiStore.getState().toast("剪贴板里没有可查询的单词", "error");
            return;
          }
          try {
            const { getCurrentWindow } = await import("@tauri-apps/api/window");
            await getCurrentWindow().show();
            await getCurrentWindow().setFocus();
          } catch {
            // ignore
          }
          useUiStore.getState().search(text.trim());
        });
        if (cancelled) await off("Alt+CommandOrControl+D");
        else unregister = () => off("Alt+CommandOrControl+D");
      } catch {
        // Shortcut can conflict with another app; ignore silently.
      }
    })();

    return () => {
      cancelled = true;
      unregister?.().catch(() => undefined);
    };
  }, [enabled]);
}
