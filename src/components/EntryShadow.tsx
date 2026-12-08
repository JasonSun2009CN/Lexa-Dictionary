import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { dictBaseCSS } from "../lib/dictStyles";
import { pronounce } from "../lib/speech";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";

interface Props {
  html: string;
  dictId: string;
  stylesheet?: string;
  onWord: (word: string) => void;
}

function sanitize(html: string) {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ["style"],
    ADD_ATTR: ["data-speak", "data-word"],
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "button"],
    FORBID_ATTR: ["srcdoc"],
    ALLOW_DATA_ATTR: true,
  });
}

export function EntryShadow({ html, dictId, stylesheet, onWord }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<ShadowRoot | null>(null);
  const onWordRef = useRef(onWord);
  onWordRef.current = onWord;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let shadow = shadowRef.current;
    if (!shadow) {
      shadow = host.attachShadow({ mode: "open" });
      shadowRef.current = shadow;
      shadow.addEventListener("click", (event) => {
        const target = event.target as HTMLElement;
        const speak = target.closest<HTMLElement>("[data-speak]");
        if (speak) {
          event.preventDefault();
          pronounce(speak.dataset.speak || "", useLibraryStore.getState().settings.accent);
          return;
        }
        const link = target.closest<HTMLAnchorElement>("a");
        if (!link) return;
        const href = link.getAttribute("href") || "";
        const word =
          link.dataset.word ||
          (href.startsWith("entry://")
            ? decodeURIComponent(href.slice(8))
            : href.startsWith("#")
              ? ""
              : "");
        if (word) {
          event.preventDefault();
          onWordRef.current(word.trim());
        }
      });
    }
    shadow.innerHTML = `<style></style><div class="dict-content" data-dict="${dictId}">${sanitize(
      html,
    )}</div>`;
    // Set the dictionary's own stylesheet via textContent so it can never
    // break out of the style element and inject markup.
    const style = shadow.querySelector("style");
    if (style) style.textContent = `${dictBaseCSS}\n${stylesheet || ""}`;
  }, [html, dictId, stylesheet]);

  return <div className="entry-shadow" ref={hostRef} />;
}

export function plainText(html: string) {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el.innerText.replace(/\n{3,}/g, "\n\n").trim();
}

export function entryWord(html: string, fallback: string) {
  const match = html.match(/<(?:h1|h2)[^>]*>([\s\S]{1,80}?)<\/(?:h1|h2)>/i);
  if (!match) return fallback;
  const text = match[1].replace(/<[^>]+>/g, "").trim();
  return text || fallback;
}
