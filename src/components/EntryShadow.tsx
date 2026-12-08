import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { dictBaseCSS } from "../lib/dictStyles";
import { pronounce } from "../lib/speech";
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";

interface Props {
  html: string;
  dictId: string;
  headword?: string;
  stylesheet?: string;
  onWord: (word: string) => void;
}

/**
 * MDict dictionaries come from many different tools. Normalise the few
 * recurring quirks before sanitising:
 *  - Oxford uses `xhtml:a` / `xhtml:br` namespace prefixes.
 *  - Most entries link to a stylesheet that lives inside the .mdd resource
 *    pack, which we cannot load yet; strip the dead <link>/<script> tags.
 *  - Some records carry stray control characters (0x00, 0x18, ...).
 */
function prepareHtml(html: string) {
  return (
    html
      .replace(/<(\/?)(?:xhtml:)([a-zA-Z][\w:-]*)/g, "<$1$2")
      // HTML has no </br>; browsers turn it into a second <br>.
      .replace(/<\/br\s*>/gi, "")
      .replace(/<link\b[^>]*>/gi, "")
      .replace(/<meta\b[^>]*>/gi, "")
      .replace(/<base\b[^>]*>/gi, "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<\/?head\b[^>]*>/gi, "")
      .replace(/<\/?body\b[^>]*>/gi, "")
      // DOMPurify drops href values with dictionary-specific schemes
      // (entry://, bword://, sound://, ...). Park them in data-href so the
      // click handler can still resolve them safely.
      .replace(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (match, a, b, c) => {
        const value = String(a ?? b ?? c ?? "");
        return /^(?:entry|bword|sound|snd|d|x|help|helpxr|helpp|addexample):/i.test(value)
          ? `data-href="${value.replace(/"/g, "&quot;")}"`
          : match;
      })
      // Some dictionaries draw the speaker with a CSS background image from
      // the missing .mdd pack, leaving an empty <a> behind. Give it a glyph.
      .replace(
        /(<a\b[^>]*data-href="(?:sound|snd):\/\/[^"]*"[^>]*>)\s*(<\/a>)/gi,
        "$1🔊$2",
      )
      // Empty structural blocks (often just a newline between tags) add
      // blank lines because the custom element defaults to inline-block.
      .replace(
        /<(infl|res-g|topic|audio|xaudio|o10|undt|unxt|unboxt)\b[^>]*>\s*<\/\1>/gi,
        "",
      )
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
  );
}

/**
 * Custom tags used by the dictionaries we have seen so far. Tags containing a
 * dash are covered by CUSTOM_ELEMENT_HANDLING below; the rest must be listed
 * here or DOMPurify flattens them (text survives, but layout is lost).
 */
const EXTRA_TAGS = [
  "style",
  // Oxford 9
  "arrow",
  "audio",
  "boxblock",
  "cf",
  "cset",
  "cl",
  "dtxt",
  "eb",
  "ebi",
  "ei",
  "exp",
  "fthzindex",
  "ftindex",
  "gl",
  "gram",
  "hkey",
  "idm",
  "inlinelist",
  "licontent",
  "phon",
  "pron",
  "ptl",
  "reg",
  "rx",
  "sdsymb",
  "shcut",
  "symbol",
  "titled",
  "topic",
  "un",
  "unbox",
  "unsyn",
  "v",
  "vgslabel",
  "vp",
  "vpform",
  "wx",
  "xh",
  "xrhead",
  "xrlabel",
  "xsymb",
  "brelabel",
  "namelabel",
  "chnsep",
  "boxtag",
  "fthzmark",
  "infl",
  "subj",
  "pos",
  "h",
  "x",
  "def",
  "chn",
  "audio-gb",
  "audio-us",
  "audio-gbs-liju",
  "audio-uss-liju",
  // Oxford 10
  "ad",
  "adt",
  "ai",
  "at",
  "mh",
  "o10",
  "ot",
  "other",
  "shcutt",
  "unboxt",
  "undt",
  "unxt",
  "xt",
  "deft",
  "h4t",
];

function sanitize(html: string) {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: EXTRA_TAGS,
    ADD_ATTR: ["data-speak", "data-word", "data-href"],
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "button"],
    FORBID_ATTR: ["srcdoc"],
    ALLOW_DATA_ATTR: true,
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: /^[a-z][a-z0-9-]*$/i,
      attributeNameCheck: /^[a-z][a-z0-9-]*$/i,
      allowCustomizedBuiltInElements: false,
    },
  });
}

/* -------------------------------------------------------------------------
 * Old dictionaries hard-code colours, e.g. OALD 7 wraps Chinese translations
 * in <font color="#000080"> and paints "noun" on a light blue band. On a dark
 * reader those become unreadable, so lighten dark text colours and soften
 * light background bands. Only applied while the app is in dark mode.
 * ---------------------------------------------------------------------- */

const NAMED_COLORS: Record<string, [number, number, number]> = {
  black: [0, 0, 0],
  navy: [0, 0, 128],
  blue: [0, 0, 255],
  darkblue: [0, 0, 139],
  darkgreen: [0, 100, 0],
  green: [0, 128, 0],
  maroon: [128, 0, 0],
  red: [255, 0, 0],
  purple: [128, 0, 128],
  teal: [0, 128, 128],
  olive: [128, 128, 0],
  gray: [128, 128, 128],
  grey: [128, 128, 128],
  silver: [192, 192, 192],
};

function parseColor(value: string): [number, number, number] | null {
  const v = value.trim().toLowerCase();
  if (NAMED_COLORS[v]) return NAMED_COLORS[v];
  let m = v.match(/^#([0-9a-f]{3})$/i);
  if (m) {
    return [
      parseInt(m[1][0] + m[1][0], 16),
      parseInt(m[1][1] + m[1][1], 16),
      parseInt(m[1][2] + m[1][2], 16),
    ];
  }
  m = v.match(/^#([0-9a-f]{6})$/i);
  if (m) {
    return [
      parseInt(m[1].slice(0, 2), 16),
      parseInt(m[1].slice(2, 4), 16),
      parseInt(m[1].slice(4, 6), 16),
    ];
  }
  m = v.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) {
      return [parts[0], parts[1], parts[2]];
    }
  }
  return null;
}

/** Relative luminance (0 = black, 1 = white). */
function luminance([r, g, b]: [number, number, number]) {
  const channel = (n: number) => {
    const c = n / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function rgbToHsl([r, g, b]: [number, number, number]) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

function readableTextColor(value: string) {
  const rgb = parseColor(value);
  if (!rgb) return null;
  const lum = luminance(rgb);
  if (lum >= 0.32) return null;
  const { h, s } = rgbToHsl(rgb);
  // Near-greyscale colours (black body text, grey labels) have no meaningful
  // hue; use the reader's text colour instead of tinting them red.
  if (s < 0.15) return "var(--rd-text)";
  return `hsl(${Math.round(h)} ${Math.round(Math.max(s, 0.45) * 100)}% 72%)`;
}

function adaptDarkColors(root: ShadowRoot) {
  if (document.documentElement.dataset.theme !== "dark") return;
  for (const el of root.querySelectorAll<HTMLElement>("[color], [style]")) {
    const attr = el.getAttribute("color");
    if (attr) {
      const fixed = readableTextColor(attr);
      if (fixed) el.style.color = fixed;
    }
    if (el.style.color) {
      const fixed = readableTextColor(el.style.color);
      if (fixed) el.style.color = fixed;
    }
    const bg = el.style.backgroundColor;
    if (bg) {
      const rgb = parseColor(bg);
      if (rgb && luminance(rgb) > 0.55) el.style.backgroundColor = "var(--rd-soft)";
    }
  }
}

/** Turn any dictionary link scheme into the word that should be looked up. */
function linkWord(href: string) {
  let word = href.trim();
  while (/^entry:\/\//i.test(word)) word = word.slice(8);
  if (/^bword:\/\//i.test(word)) word = word.slice(8);
  if (/^(?:d|x):/i.test(word)) word = word.slice(2);
  if (!word || word.startsWith("#")) return "";
  if (/^(?:help|helpxr|helpp|addexample|sound|snd|https?|mailto|javascript):/i.test(word)) {
    return "";
  }
  try {
    word = decodeURIComponent(word);
  } catch {
    // Keep the raw text if it is not valid percent-encoding.
  }
  return word.split("#")[0].trim();
}

export function EntryShadow({ html, dictId, headword, stylesheet, onWord }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<ShadowRoot | null>(null);
  const onWordRef = useRef(onWord);
  onWordRef.current = onWord;
  const headwordRef = useRef(headword || "");
  headwordRef.current = headword || "";

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let shadow = shadowRef.current;
    if (!shadow) {
      shadow = host.attachShadow({ mode: "open" });
      shadowRef.current = shadow;

      // Imported dictionaries often point <img> at files in the .mdd pack.
      // Hide the broken image; turn it into a speaker if it was a sound link.
      shadow.addEventListener(
        "error",
        (event) => {
          const img = event.target as HTMLImageElement;
          if (!img || img.tagName !== "IMG") return;
          const sound = img.closest<HTMLAnchorElement>(
            'a[href^="sound://"], a[href^="snd://"], a[data-href^="sound://"], a[data-href^="snd://"]',
          );
          img.remove();
          if (sound && !sound.textContent?.trim()) sound.textContent = "🔊";
        },
        true,
      );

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
        event.preventDefault();
        const href = link.dataset.href || link.getAttribute("href") || "";

        if (/^(?:sound|snd):\/\//i.test(href)) {
          const word = headwordRef.current || entryWord(html, "");
          if (word) pronounce(word, useLibraryStore.getState().settings.accent);
          return;
        }
        let anchorHref = href;
        while (/^entry:\/\//i.test(anchorHref)) anchorHref = anchorHref.slice(8);
        if (anchorHref.startsWith("#")) {
          const id = anchorHref.slice(1);
          if (!id) return;
          const escaped = CSS.escape(id);
          const anchor = shadow!.querySelector(
            `#${escaped}, [name="${escaped}"], [id="${escaped}"]`,
          );
          anchor?.scrollIntoView({ block: "start", behavior: "smooth" });
          return;
        }
        const word = linkWord(href);
        if (word) onWordRef.current(word);
      });
    }
    const safeHtml = sanitize(prepareHtml(html));
    const render = () => {
      shadow!.innerHTML = `<style></style><div class="dict-content" data-dict="${dictId}">${safeHtml}</div>`;
      // Set the dictionary's own stylesheet via textContent so it can never
      // break out of the style element and inject markup.
      const style = shadow!.querySelector("style");
      if (style) style.textContent = `${dictBaseCSS}\n${stylesheet || ""}`;
      adaptDarkColors(shadow!);
    };
    render();

    // Re-render when the user switches between light and dark mode so the
    // inline colours are adapted (or restored) without a page reload.
    const observer = new MutationObserver(render);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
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
