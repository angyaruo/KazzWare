import { CHROME_CSS } from './chrome';

export const CSS = `
:host {
  --ink: #07080d;
  --void: #07080d;
  --glow: #ff5866;
  --coral: #ff5866;
  --coral-bright: #ff7c87;
  --coral-soft: rgba(255, 88, 102, 0.14);
  --paper: #eef2f7;
  --ice: #b6d8ea;
  --red: #ff5866;
  --acid: #9ad8cc;
  --muted: #939ead;
  --display: KazzDisplay, Impact, 'Arial Narrow', sans-serif;
  --mono: ui-monospace, Consolas, monospace;
  display: block;
  height: 100%;
  font: 13.5px/1.55 system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--paper);
  color-scheme: dark;
  pointer-events: none;
}
* { box-sizing: border-box; }
button, input, textarea, select { font: inherit; }
button { cursor: pointer; }
button:disabled { opacity: .45; cursor: not-allowed; }
[hidden] { display: none !important; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible, summary:focus-visible, .title:focus-visible {
  outline: 2px solid var(--coral);
  outline-offset: 2px;
}
::selection { background: var(--coral); color: #090a0e; }

/* Base controls — clean airy dark-glass hairline style */
button, select, input, textarea {
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--paper);
  background: rgba(14, 17, 25, 0.72);
  border-radius: 9px;
}
button {
  min-height: 38px;
  padding: 8px 13px;
  font-weight: 600;
  font-size: 13px;
  transition: background .15s, border-color .15s, box-shadow .15s, color .15s;
}
button:hover:enabled {
  background: rgba(255, 88, 102, 0.13);
  border-color: var(--coral);
  color: #fff;
  box-shadow: 0 0 16px rgba(255, 88, 102, 0.18);
}
button:active:enabled {
  background: rgba(255, 88, 102, 0.22);
}

/* Primary action — crisp tactical coral highlight */
.primary {
  background: var(--coral);
  color: #090a0e;
  border-color: var(--coral);
  font-weight: 750;
  box-shadow: 0 4px 16px rgba(255, 88, 102, 0.26);
}
.primary:hover:enabled {
  background: var(--coral-bright);
  border-color: var(--coral-bright);
  color: #090a0e;
  box-shadow: 0 6px 20px rgba(255, 88, 102, 0.36);
}
.quiet-btn {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.10);
  color: var(--muted);
  font-size: 12px;
  min-height: 32px;
  padding: 5px 10px;
}
.quiet-btn:hover:enabled {
  color: var(--paper);
  border-color: rgba(255, 255, 255, 0.26);
  background: rgba(255, 255, 255, 0.05);
  box-shadow: none;
}

.muted, small { color: var(--muted); }
small { display: block; font-size: 11.5px; line-height: 1.5; margin-top: 5px; }
h1, h2, h3, p { margin: 0; }
h2 { font: 900 24px/1.08 var(--display); letter-spacing: .5px; color: #fff; }
h3 { font: 700 13px/1.2 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ice); }
p + p { margin-top: 10px; }

label { display: block; font-size: 12.5px; font-weight: 600; color: #dbe2ec; }
input, textarea, select {
  width: 100%;
  max-width: 100%;
  padding: 9px 12px;
  margin-top: 6px;
  min-height: 40px;
  font-size: 13.5px;
  transition: border-color .15s, background .15s;
}
input:hover, textarea:hover, select:hover { border-color: rgba(255, 255, 255, 0.26); }
input:focus, textarea:focus, select:focus { border-color: var(--coral); background: rgba(14, 17, 25, 0.92); }
textarea { resize: vertical; min-height: 92px; line-height: 1.6; }

/* Single clean native dropdown arrow across browsers & webviews */
select {
  padding-right: 12px;
  background-color: rgba(14, 17, 25, 0.84);
  text-overflow: ellipsis;
}

/* Tactical switches & sliders */
input[type=checkbox] {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex-shrink: 0;
  width: 36px;
  min-height: 20px;
  height: 20px;
  border-radius: 6px;
  margin: 0;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.22);
  cursor: pointer;
  padding: 0;
  transition: background .15s, border-color .15s;
}
input[type=checkbox]:before {
  content: '';
  position: absolute;
  left: 3px;
  top: 3px;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: var(--muted);
  transition: translate .15s, background .15s;
}
input[type=checkbox]:checked {
  background: rgba(255, 88, 102, 0.20);
  border-color: var(--coral);
}
input[type=checkbox]:checked:before {
  background: var(--coral-bright);
  translate: 16px 0;
  box-shadow: 0 0 8px rgba(255, 88, 102, 0.65);
}

input[type=range] {
  -webkit-appearance: none;
  appearance: none;
  min-height: 26px;
  height: 26px;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
}
input[type=range]::-webkit-slider-runnable-track {
  height: 2px;
  background: rgba(255, 255, 255, 0.22);
  border-radius: 2px;
}
input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 12px;
  height: 16px;
  border-radius: 3px;
  margin-top: -7px;
  background: var(--coral);
  border: 1px solid #fff;
  box-shadow: 0 0 10px rgba(255, 88, 102, 0.6);
}
input[type=range]::-moz-range-track { height: 2px; background: rgba(255, 255, 255, 0.22); }
input[type=range]::-moz-range-thumb {
  width: 12px;
  height: 16px;
  border-radius: 3px;
  background: var(--coral);
  border: 1px solid #fff;
}

label.check {
  display: flex;
  gap: 10px;
  align-items: center;
  font: 500 13px/1.4 system-ui, -apple-system, sans-serif;
  margin: 12px 0;
  min-height: 36px;
}
.field { margin: 14px 0; }
.row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.stack { display: flex; flex-direction: column; gap: 10px; }
fieldset { margin: 16px 0; padding: 0; border: 0; min-width: 0; }
legend { font-size: 12.5px; font-weight: 600; color: #dbe2ec; margin-bottom: 8px; }

.segments {
  display: flex;
  gap: 4px;
  border: 1px solid rgba(255, 255, 255, 0.13);
  background: rgba(7, 8, 12, 0.65);
  padding: 3px;
  border-radius: 9px;
}
.segments button {
  flex: 1;
  min-height: 32px;
  padding: 5px 8px;
  background: transparent;
  border: 0;
  border-radius: 6px;
  font-size: 12px;
  color: var(--muted);
}
.segments button[aria-pressed=true] {
  background: var(--coral);
  color: #090a0e;
  font-weight: 750;
}

/* Visual hierarchy containers — Tier 1 hero vs Tier 2 card vs Tier 3 subtle tweaks */
.tier-hero {
  padding: 14px;
  border-radius: 11px;
  border: 1px solid rgba(255, 88, 102, 0.34);
  border-left: 3px solid var(--coral);
  background: linear-gradient(145deg, rgba(255, 88, 102, 0.08), rgba(255, 255, 255, 0.02));
  margin: 12px 0 16px;
}
.tier-hero > label:first-child,
.tier-hero > .field:first-child { margin-top: 0; }

.tier-card {
  padding: 12px 13px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.025);
  margin: 12px 0;
}

.tweak-group {
  margin: 16px 0 6px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.018);
  padding: 10px 12px;
}
.tweak-group > summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font: 600 11.5px/1.3 var(--mono);
  letter-spacing: .06em;
  text-transform: uppercase;
  color: var(--muted);
}
.tweak-group > summary::-webkit-details-marker { display: none; }
.tweak-group > summary::after {
  content: '▾';
  font-size: 11px;
  opacity: .75;
  transition: transform .15s;
}
.tweak-group[open] > summary::after { transform: rotate(180deg); }
.tweak-group[open] > summary { color: var(--paper); margin-bottom: 10px; }

.feature-toggle {
  justify-content: space-between;
  padding: 12px 14px;
  background: linear-gradient(90deg, rgba(255, 88, 102, 0.11), rgba(255, 255, 255, 0.02));
  border: 1px solid rgba(255, 88, 102, 0.34);
  border-left: 3px solid var(--coral);
  border-radius: 10px;
  margin: 0 0 12px;
}
.feature-toggle span { font-weight: 700; font-size: 13.5px; color: #fff; }
.feature-form > .primary { width: 100%; margin-top: 14px; }
.feature-form output { font-weight: 750; color: var(--coral-bright); font-family: var(--mono); }

.bubble-preview {
  margin: 12px auto 0;
  width: min(100%, var(--preview-width));
  padding: 11px 14px;
  background: rgba(12, 15, 22, 0.88);
  color: var(--paper);
  border: 1px solid var(--coral-hairline);
  border-left: 3px solid var(--coral);
  border-radius: 10px;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
  font-size: 13px;
}
.bubble-preview b {
  display: block;
  font: 700 9.5px var(--mono);
  letter-spacing: .08em;
  color: var(--coral-bright);
  margin-bottom: 4px;
}

/* Main Shell & Internal Scrolling */
.shell {
  container: kazz / inline-size;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  isolation: isolate;
  pointer-events: none;
  background: none;
  border: 0;
  overflow: visible;
}
.body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding: 14px 14px 18px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 88, 102, 0.45) transparent;
  overflow-wrap: anywhere;
  pointer-events: auto;
}
.body::-webkit-scrollbar { width: 5px; }
.body::-webkit-scrollbar-thumb { background: rgba(255, 88, 102, 0.42); border-radius: 4px; }
.body::-webkit-scrollbar-track { background: transparent; }
[data-screen=chat] .body { padding: 8px 12px 10px; }

.workbench {
  pointer-events: auto;
  padding: 0;
  margin: 0;
  background: none;
  border: 0;
  box-shadow: none;
}
.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin: 0 0 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.section-head .eyebrow {
  font: 600 9.5px/1 var(--mono);
  letter-spacing: .09em;
  color: var(--coral-bright);
  margin-bottom: 3px;
}
.section-head .badge {
  font: 600 9.5px/1 var(--mono);
  padding: 4px 7px;
  border-radius: 5px;
  background: rgba(182, 216, 234, 0.10);
  border: 1px solid rgba(182, 216, 234, 0.24);
  color: var(--ice);
  white-space: nowrap;
}
.workbench > .muted { font-size: 12.5px; margin-bottom: 12px; }
.note {
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.025);
  border-left: 2px solid var(--ice);
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--muted);
  margin: 14px 0 4px;
  border-radius: 6px;
}

/* Compact 1-row tactical Target strip */
.target-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  margin: 0 0 14px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  border-left: 2px solid var(--ice);
  background: rgba(255, 255, 255, 0.03);
}
.target-readout {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.target-readout > span:last-child {
  font: 600 9px/1.2 var(--mono);
  letter-spacing: .08em;
  color: var(--muted);
  order: -1;
}
.target-name {
  font-size: 12.5px;
  font-weight: 650;
  color: var(--paper);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.target-tools .row { gap: 5px; flex-wrap: nowrap; flex-shrink: 0; }
.target-tools button {
  min-height: 28px;
  padding: 4px 8px;
  font-size: 11.5px;
  border-radius: 6px;
}
.follow-target[aria-pressed=true] {
  border-color: rgba(182, 216, 234, 0.55);
  background: rgba(182, 216, 234, 0.12);
  color: var(--ice);
}

.range {
  display: inline-block;
  font: 600 11px/1.3 var(--mono);
  padding: 4px 8px;
  margin: 0 0 8px;
  border-radius: 6px;
  background: rgba(255, 88, 102, 0.13);
  border: 1px solid rgba(255, 88, 102, 0.32);
  color: var(--coral-bright);
}
.hits { white-space: pre-wrap; font: 12px/1.55 var(--mono); color: var(--ice); }

.history {
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 9px;
  padding: 10px 12px;
  margin: 8px 0;
  background: rgba(255, 255, 255, 0.02);
}
.history strong { font-size: 13px; color: var(--paper); }
.history p { font-size: 11px; color: var(--muted); margin-top: 2px; }
.history button { min-height: 30px; padding: 4px 10px; font-size: 11.5px; margin-top: 8px; }
.history summary { cursor: pointer; font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
.summary { white-space: pre-wrap; font-size: 13px; line-height: 1.6; margin-top: 10px; color: #dbe2ec; }
.empty {
  font-size: 12.5px;
  color: var(--muted);
  padding: 14px 12px;
  border: 1px dashed rgba(255, 255, 255, 0.14);
  border-radius: 9px;
  margin: 12px 0;
}

/* Holographic KazzNet gallery viewport (replaces phone bezel) */
.holo-feed {
  margin: 14px 0 4px;
  border-radius: 11px;
  border: 1px solid rgba(182, 216, 234, 0.28);
  background: rgba(7, 9, 14, 0.72);
  overflow: hidden;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
}
.holo-feed-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 11px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(182, 216, 234, 0.05);
  font: 600 9.5px/1 var(--mono);
  letter-spacing: .08em;
  color: var(--ice);
}
.holo-feed-bar span:last-child { color: var(--coral-bright); }
.screen { height: min(440px, 52vh); min-height: 300px; overflow: hidden; background: #0d1117; }
.screen iframe { width: 100%; height: 100%; border: 0; }
.gallery-empty {
  display: grid;
  text-align: center;
  padding: 16px 10px;
  gap: 8px;
}
.off-duty { height: 144px; max-width: 90%; object-fit: contain; justify-self: center; }
.badge {
  display: inline-block;
  font: 600 9.5px var(--mono);
  padding: 3px 6px;
  background: rgba(255, 255, 255, 0.07);
  border-radius: 5px;
}

/* Floating launcher mascot */
.mascot {
  position: relative;
  display: block;
  pointer-events: auto;
  width: 100%;
  height: 100%;
  padding: 0;
  min-height: 0;
  border: 0;
  background: transparent;
  touch-action: none;
  user-select: none;
  overflow: visible;
  cursor: grab;
}
.mascot:hover:enabled, .mascot:active:enabled { background: transparent; border: 0; box-shadow: none; }
.mascot img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: auto;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.65));
}
.mascot .dot {
  position: absolute;
  right: 9%;
  bottom: 12%;
  height: 8px;
  width: 8px;
  background: var(--coral);
  border: 1.5px solid #090a0e;
  border-radius: 50%;
  box-shadow: 0 0 8px rgba(255, 88, 102, 0.75);
}
.mascot.busy .dot { animation: pulse 1.2s ease-in-out infinite; }
.mascot.peek { overflow: visible; border-radius: 0; }
.mascot.peek img { position: absolute; inset: 0; width: 100%; max-width: none; height: 100%; object-fit: contain; }
.mascot.peek .dot { right: 4px; bottom: 5px; }
.mascot.peek.peek-left img { transform: scaleX(-1); }
.mascot.peek.peek-left .dot { left: 4px; right: auto; }
[data-dragging] { cursor: grabbing !important; }
@keyframes pulse { 50% { opacity: .35; transform: scale(.85); } }

@container kazz (max-width: 360px) {
  .body { padding: 11px 10px 14px; }
  .target-tools { flex-wrap: wrap; }
  .target-tools .row { width: 100%; justify-content: flex-end; }
}
@media (max-width: 600px) {
  input, textarea, select { font-size: 16px; }
  .top { padding-top: max(8px, env(safe-area-inset-top)); }
  .status { padding-bottom: max(6px, env(safe-area-inset-bottom)); }
}
@media (max-height: 470px) {
  [data-screen=home] .body { overflow: auto; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
${CHROME_CSS}
`;
