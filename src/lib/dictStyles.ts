/**
 * Base stylesheet injected into every dictionary shadow root.
 * The goal is fidelity to Eudic's imported-dictionary reader:
 * dense typography, blue entry links, quiet examples, generous line-height.
 */
export const dictBaseCSS = `
:host {
  --rd-bg: var(--reader-bg, #ffffff);
  --rd-text: var(--reader-text, #262626);
  --rd-muted: var(--reader-muted, #6f6f6f);
  --rd-link: var(--reader-link, #2f6fbe);
  --rd-accent: var(--reader-accent, #a8442a);
  --rd-line: var(--reader-line, #e7e2d8);
  --rd-soft: var(--reader-soft, #f7f5f0);
  --rd-leading: var(--reader-leading, 1.72);
  display: block;
  color: var(--rd-text);
  background: var(--rd-bg);
  font-family: "Helvetica Neue", Helvetica, Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: var(--reader-font-size, 16px);
  line-height: var(--rd-leading);
  -webkit-font-smoothing: antialiased;
}
* { box-sizing: border-box; }
::selection { background: color-mix(in srgb, var(--rd-link) 22%, transparent); }
a { color: var(--rd-link); text-decoration: none; cursor: pointer; }
a:hover { text-decoration: underline; }
img { max-width: 100%; height: auto; }
p { margin: 0.35em 0; }
ul, ol { margin: 0.35em 0; padding-inline-start: 1.35em; }
li { margin: 0.15em 0; }
table { border-collapse: collapse; max-width: 100%; }
td, th { padding: 2px 6px; vertical-align: top; }

h1, h2, h3, h4 { font-weight: 700; line-height: 1.28; margin: 0.2em 0 0.35em; }
h1, .headword { font-size: 1.72em; letter-spacing: -0.01em; }
h2 { font-size: 1.25em; }
h3 { font-size: 1.05em; }

.phonetic, .ph, .pron, .ipa, .pronunciation, .phon {
  color: var(--rd-muted);
  font-family: "Iowan Old Style", "Palatino Linotype", "Songti SC", Georgia, serif;
  font-size: 0.95em;
  margin-inline-start: 0.45em;
  font-weight: 400;
}
.pos, .part-of-speech, .ps, .pos-g, .fl {
  color: var(--rd-accent);
  font-weight: 700;
  font-style: italic;
  margin-inline-end: 0.35em;
}
.def, .trans, .cn, .meaning, .definition, .t {
  color: var(--rd-text);
}
.def-en, .en, .eg, .example-en {
  color: var(--rd-muted);
}
.example, .ex, .egx, .li-ex, .sentence, .x {
  color: var(--rd-muted);
  font-size: 0.94em;
  margin: 0.28em 0 0.28em 0.1em;
}
.example em, .ex em, .x em, .example i, .ex i { color: var(--rd-text); }
.ex-en, .ex-zh { display: block; }
.ex-zh { opacity: 0.82; }

.collins, .star, .rate, .frequency, .freq {
  color: #d97706;
  letter-spacing: 0.06em;
}
.idiom, .phrase, .colloc, .collocation {
  font-weight: 600;
  color: var(--rd-text);
  margin-top: 0.55em;
}
.note, .usage, .grammar, .syn, .ant, .rel {
  background: var(--rd-soft);
  border-radius: 6px;
  padding: 0.5em 0.7em;
  margin: 0.55em 0;
  font-size: 0.94em;
}
.entry, .entry-wrapper, .dict-entry { padding: 0; }
.senses { display: flex; flex-direction: column; gap: 0.55em; }
.sense { position: relative; padding-left: 0; }
.sense-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.35em;
  height: 1.35em;
  border-radius: 50%;
  background: var(--rd-soft);
  color: var(--rd-muted);
  font-size: 0.72em;
  font-weight: 700;
  margin-inline-end: 0.45em;
  vertical-align: 0.12em;
}
.def-en { margin-top: 0.15em; }
.example { border-left: 2px solid var(--rd-line); padding-left: 0.7em; }

/* Eudic-like header block used by the built-in dictionary */
.lexa-builtin-entry { padding: 2px 0 6px; }
.entry-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.2em 0.4em; }
.entry-head .headword {
  font-family: "Iowan Old Style", "Palatino Linotype", "Songti SC", "Noto Serif SC", Georgia, serif;
  font-weight: 600;
  margin: 0;
  font-size: 2.05em;
  letter-spacing: -0.015em;
}
.forms {
  color: var(--rd-muted);
  font-size: 0.9em;
  margin: 0.1em 0 0.8em;
}
.lexa-builtin-entry .senses { margin-top: 0.9em; }
.lexa-builtin-entry .sense { line-height: 1.7; }
.lexa-builtin-entry .def { font-size: 1.02em; }
.lexa-builtin-entry .def-en { font-size: 0.95em; }
.lexa-builtin-entry .example { margin-top: 0.4em; }

mark, .highlight, .search-highlight {
  background: color-mix(in srgb, #f2c14e 38%, transparent);
  color: inherit;
  border-radius: 2px;
  padding: 0 1px;
}

/* ---- Compatibility for imported dictionaries ------------------------- */

/* Oxford 9 / MDict use XML-ish custom tags that have no browser defaults. */
h-g, top-g, sn-gs, sn-g, sn-blk, sn-blk-nolist, x-gs, x-g-blk,
x, def, deft, infl, pos-g, pos-blk,
label-g-blk, idm-gs, idm-gs-blk,
idm-blk, idm-g, vp-gs, vp-g, v-gs, v-g-blk, eb-blk, eb, cf-blk, cl-blk,
gram-blk, gram-g, res-g, shcut-blk, subentry-g, unbox, wx,
exp, dis-g, rx-g, boxblock, o10, adt, undt, unxt, unboxt {
  display: block;
}
/* Cross-references can sit inside a running definition ("a line or row;
   to form a queue / line") or form their own synonym block. */
xr-gs { display: inline; }
xr-gs[xt="syn"] { display: block; margin-top: 0.25em; }
xr-g-blk, xr-g, xh-blk, gl-blk, xrhead, xrlabel { display: inline; }
top-g { margin-bottom: 0.25em; }
h {
  display: block;
  font-size: 1.7em;
  font-weight: 700;
  line-height: 1.25;
  margin: 0 0 0.15em;
  letter-spacing: -0.01em;
}
def { margin: 0.18em 0; }
deft { margin-top: 0.1em; }
chn { color: var(--rd-accent); }
x {
  color: var(--rd-muted);
  margin: 0.22em 0 0.22em 0.15em;
}
x-gs { margin-top: 0.35em; }
xr-gs { color: var(--rd-muted); }
xh { font-weight: 600; }
infl { color: var(--rd-muted); font-size: 0.92em; }
subj { font-style: italic; color: var(--rd-muted); }
boxtag {
  display: inline-block;
  background: var(--rd-soft);
  border-radius: 3px;
  padding: 0 0.3em;
  font-size: 0.76em;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--rd-muted);
}
pron-gs { display: block; }
pron-g, phon-blk { display: inline; }
pron-g-blk { display: block; }
pron-g-blk > br:first-child { display: none; }
phon { color: var(--rd-muted); font-family: "Iowan Old Style", "Palatino Linotype", "Songti SC", Georgia, serif; }
audio-gb, audio-us, audio-gbs-liju, audio-uss-liju {
  color: var(--rd-link);
  cursor: pointer;
}

/* Oxford 10 */
.webtop { margin-bottom: 0.3em; }
.entry > .top-container { margin-bottom: 0.2em; }
.variants { color: var(--rd-muted); font-size: 0.92em; }
.labels { color: var(--rd-muted); }
.phons_br, .phons_n_am { display: inline-block; margin-right: 0.6em; }
.sound { text-decoration: none; }
.senses_multiple { padding-inline-start: 1.2em; }
/* "jump to other results" is a mobile-only helper in the original skin. */
.link-right { display: none; }

/* Empty custom blocks add blank lines; empty sound links need an icon
   because their original background image lives in the missing .mdd pack. */
infl:empty, o10:empty, audio:empty, undt:empty, unxt:empty, unboxt:empty {
  display: none;
}
a[data-href^="sound://"]:empty::after,
a[data-href^="snd://"]:empty::after,
a[href^="sound://"]:empty::after,
a[href^="snd://"]:empty::after {
  content: "🔊";
  font-size: 0.85em;
  opacity: 0.75;
}
a[data-href^="sound://"],
a[data-href^="snd://"] {
  cursor: pointer;
}

/* Collins COBUILD */
.C1_color_bar { display: none; }
.C1_word_header { margin-bottom: 0.35em; }
.C1_word_header_word {
  font-size: 1.5em;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.C1_explanation_item { margin: 0.7em 0; }
.C1_explanation_box { line-height: 1.75; }
.C1_item_number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.3em;
  height: 1.3em;
  border-radius: 50%;
  background: var(--rd-soft);
  color: var(--rd-muted);
  font-size: 0.72em;
  font-weight: 700;
  margin-inline-end: 0.4em;
  vertical-align: 0.1em;
}
.C1_item_number a { color: inherit; }
.C1_explanation_label {
  color: var(--rd-accent);
  font-size: 0.8em;
  font-weight: 700;
}
.C1_text_blue { color: var(--rd-accent); }
.C1_inline_word { font-weight: 600; }
.C1_word_gram { color: var(--rd-muted); font-size: 0.85em; }
.C1_sentence_en { color: var(--rd-muted); }
.C1_vExplain_s { color: var(--rd-muted); font-size: 0.9em; }

/* Redirect target that only exists in another dictionary. */
.dict-link-missing {
  background: var(--rd-soft);
  border-radius: 6px;
  padding: 0.5em 0.7em;
}
`;
