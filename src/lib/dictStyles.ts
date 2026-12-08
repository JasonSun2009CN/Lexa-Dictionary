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
`;
