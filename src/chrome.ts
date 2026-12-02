/** Airy holographic HUD chrome, orbital reticle, and frosted floating surfaces. */
const hudFrame = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none"><path d="M10 1H1V10M190 1H199V10M10 99H1V90M190 99H199V90" fill="none" stroke="#ff5866" stroke-width="1.6" vector-effect="non-scaling-stroke"/><path d="M92 1H108M92 99H108" fill="none" stroke="#eef2f7" stroke-width="1.2" opacity=".45" vector-effect="non-scaling-stroke"/></svg>`)}")`;

export const CHROME_CSS = `
/* Shared frosted glass tokens & tactical micro-accents */
.shell {
  --glass-surface: linear-gradient(155deg, rgba(16, 18, 25, 0.82), rgba(8, 10, 14, 0.88) 65%, rgba(16, 18, 28, 0.86));
  --glass-pill: linear-gradient(105deg, rgba(16, 19, 27, 0.80), rgba(16, 19, 27, 0.42) 72%, var(--coral-soft));
  --glass-pill-right: linear-gradient(255deg, rgba(16, 19, 27, 0.80), rgba(16, 19, 27, 0.42) 72%, var(--coral-soft));
  --hud-shadow: 0 22px 54px rgba(0, 0, 0, 0.58), 0 0 24px var(--coral-soft);
  --hairline: rgba(255, 255, 255, 0.11);
  --coral-hairline: rgba(255, 88, 102, 0.34);
}

/* Tool & Chat views sit inside one unified airy frosted holographic frame */
.shell:not([data-screen=home]) {
  position: relative;
  border-radius: 14px;
  border: 1px solid var(--coral-hairline);
  background: var(--glass-surface);
  backdrop-filter: blur(22px) saturate(1.15);
  -webkit-backdrop-filter: blur(22px) saturate(1.15);
  box-shadow: var(--hud-shadow), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  overflow: hidden;
  pointer-events: auto;
}
.shell:not([data-screen=home])::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
  background: ${hudFrame} center / 100% 100% no-repeat;
  opacity: .72;
}
.shell.picking {
  border-color: var(--coral) !important;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
  pointer-events: none !important;
}
.shell.picking::before { display: none; }

/* Header bar — level, crisp, spacious */
.top {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px 6px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}
[data-screen=home] .top {
  padding: 4px 8px 2px;
  border-bottom: 0;
  gap: 8px;
}
.title {
  margin-right: auto;
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 5px 10px 5px 11px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  user-select: none;
  transition: background .16s ease, border-color .16s ease;
}
.title:hover {
  background: rgba(255, 255, 255, 0.035);
  border-color: rgba(255, 255, 255, 0.09);
}
[data-screen=home] .title {
  background: rgba(11, 13, 19, 0.72);
  border-color: var(--coral-hairline);
  border-left: 3px solid var(--coral);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36);
}
.brand-line {
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}
.hazard {
  font-size: 15px;
  line-height: 1;
  color: var(--coral);
  filter: drop-shadow(0 0 6px rgba(255, 88, 102, 0.55));
}
.brand {
  font: 900 18px/1 var(--display);
  letter-spacing: 1.2px;
  color: var(--paper);
}
.brand em {
  font: 600 10px/1 var(--mono);
  font-style: normal;
  color: var(--coral-bright);
  margin-left: 2px;
  letter-spacing: .3px;
}
.top .badge {
  display: none;
}
.system-clock, .chat-name {
  font: 500 10px/1.3 var(--mono);
  color: var(--muted);
  letter-spacing: .04em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shell:not([data-screen=home]) .system-clock { display: none; }
[data-screen=home] .chat-name { display: none; }

.top-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.hud-btn {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  min-height: 34px;
  padding: 0;
  border-radius: 9px;
  border: 1px solid var(--hairline);
  background: rgba(255, 255, 255, 0.04);
  color: var(--paper);
  font-size: 16px;
  line-height: 1;
  transition: border-color .16s, background .16s, color .16s, box-shadow .16s;
}
[data-screen=home] .hud-btn {
  background: rgba(11, 13, 19, 0.74);
  border-color: rgba(255, 88, 102, 0.28);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}
.hud-btn svg { width: 16px; height: 16px; }
.hud-btn:hover:enabled {
  border-color: var(--coral);
  background: rgba(255, 88, 102, 0.14);
  color: #fff;
  box-shadow: 0 0 14px rgba(255, 88, 102, 0.25);
}
.hud-btn.close { font-size: 20px; }

/* Navigation strip — clean compact wrap so every workspace is 1 tap away without clipping */
nav {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(6, 7, 11, 0.35);
}
[data-screen=home] nav { display: none; }
nav button {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  min-height: 25px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font: 600 11px/1.1 system-ui, -apple-system, sans-serif;
  white-space: nowrap;
  transition: color .15s, background .15s, border-color .15s;
}
nav button[data-tab=home] {
  color: var(--paper);
  border-color: rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  margin-right: 3px;
}
nav button:hover:enabled {
  color: var(--paper);
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: none;
}
nav button.active {
  color: #fff;
  background: var(--realm-soft, rgba(255, 88, 102, 0.14));
  border-color: var(--realm-border, var(--coral-hairline));
  box-shadow: inset 2px 0 0 var(--realm-accent, var(--coral));
}
nav button.nav-realm {
  margin-left: auto;
  color: var(--ice);
  border-color: rgba(182, 216, 234, 0.24);
  background: rgba(182, 216, 234, 0.08);
  font-weight: 700;
}
[data-realm=toolkit] nav button.nav-realm {
  color: var(--coral-bright);
  border-color: var(--coral-hairline);
  background: var(--coral-soft);
}
nav button.nav-realm:hover:enabled {
  border-color: var(--coral);
  color: #fff;
}
.nav-index { display: none; }

/* Dual-realm identity tokens: Toolkit (cool tactical focus) vs Playground (vibrant chaos) */
.shell[data-realm=toolkit] {
  --realm-accent: var(--ice, #b6d8ea);
  --realm-bright: #eef8ff;
  --realm-soft: rgba(182, 216, 234, 0.14);
  --realm-border: rgba(182, 216, 234, 0.42);
}
.shell[data-realm=playground] {
  --realm-accent: var(--coral, #ff5866);
  --realm-bright: var(--coral-bright, #ff7c87);
  --realm-soft: var(--coral-soft, rgba(255, 88, 102, 0.16));
  --realm-border: var(--coral-hairline, rgba(255, 88, 102, 0.44));
}

/* Home HUD Realm Switcher (Toolkit vs Playground) */
.realm-switch-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 4px;
  pointer-events: auto;
}
.realm-switch {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(9, 11, 17, 0.80);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.38);
}
.realm-pill {
  min-height: 26px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font: 700 10.5px/1 var(--mono);
  letter-spacing: .05em;
  transition: background .16s, color .16s, border-color .16s, box-shadow .16s;
}
.realm-pill[aria-pressed=true][data-realm=toolkit] {
  background: rgba(182, 216, 234, 0.16);
  border-color: rgba(182, 216, 234, 0.48);
  color: #eef8ff;
  box-shadow: 0 0 12px rgba(182, 216, 234, 0.16);
}
.realm-pill[aria-pressed=true][data-realm=playground] {
  background: var(--coral-soft);
  border-color: var(--coral);
  color: #fff;
  box-shadow: 0 0 14px var(--coral-soft);
}
.realm-workshop-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(182, 216, 234, 0.34);
  background: rgba(9, 11, 17, 0.78);
  color: var(--ice);
  font: 700 10px/1 var(--mono);
  letter-spacing: .06em;
}
.realm-workshop-badge button {
  min-height: 20px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 9.5px;
  color: #fff;
}

/* ==========================================================================
   HOME HUD — Airy floating holographic halo around unobstructed Kazz
   ========================================================================== */
[data-screen=home] .body {
  overflow: visible;
  padding: 0 6px 2px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0;
}
.orbit {
  position: relative;
  flex: none;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(118px, 34%) minmax(0, 1fr);
  grid-template-rows: auto auto;
  align-items: center;
  gap: 4px 4px;
  padding: 2px 6px 2px;
  pointer-events: none;
}

/* Concentric holographic target rings & orbit dots */
.hud-halo {
  position: absolute;
  left: 50%;
  top: 43%;
  width: min(244px, 64%);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 0;
}
.hud-halo-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}

/* Central Kazz mascot stage — clear center corridor, zero overlap */
.hud-core {
  grid-column: 2;
  grid-row: 1;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 204px;
  pointer-events: none;
}
.orbit-kazz {
  width: 100%;
  height: 182px;
  object-fit: contain;
  filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.62)) drop-shadow(0 0 18px rgba(255, 88, 102, 0.10));
  pointer-events: auto;
  cursor: grab;
  transition: transform .22s ease, filter .22s ease;
}
.hud-core-tag {
  margin-top: 2px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(9, 11, 16, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.10);
  font: 600 9px/1.4 var(--mono);
  letter-spacing: .09em;
  color: var(--ice);
  text-transform: uppercase;
  backdrop-filter: blur(10px);
}
.hud-core-tag.busy {
  border-color: var(--coral);
  color: var(--coral-bright);
}
.shell[data-realm=playground] .hud-core-tag {
  color: var(--coral-bright);
  border-color: var(--coral-hairline);
}

/* Holographic left & right wing columns */
.hud-wing {
  position: relative;
  z-index: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}
.hud-wing-left { grid-column: 1; align-items: stretch; }
.hud-wing-right { grid-column: 3; align-items: stretch; }

/* Subtle organic radial arc stagger without protruding outside panel bounds */
.hud-wing-left .shard:nth-child(2),
.hud-wing-left .shard:nth-child(3) { transform: translateX(-3px); }
.hud-wing-right .shard:nth-child(2) { transform: translateX(3px); }

/* Shared shard pill style — airy translucent gradient + left/right icon nodes */
.shard {
  pointer-events: auto;
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: var(--glass-pill);
  backdrop-filter: blur(16px) saturate(1.1);
  -webkit-backdrop-filter: blur(16px) saturate(1.1);
  color: var(--paper);
  font: 600 12px/1.15 system-ui, -apple-system, sans-serif;
  text-align: left;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition: transform .16s ease, border-color .16s ease, background .16s ease, box-shadow .16s ease;
}
.hud-wing-right .shard {
  flex-direction: row-reverse;
  text-align: right;
  background: var(--glass-pill-right);
}
.shard-ico {
  width: 23px;
  height: 23px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--paper);
}
.shard svg { width: 12px; height: 12px; }
.shard-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Tier 1 — Primary Core Workspaces (Chat, Editor, Summary+, Gallery, Twitch, Arcade) */
.shard.tier-core {
  min-height: 44px;
  padding: 7px 9px;
  border-color: var(--realm-border, var(--coral-hairline));
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42), 0 0 14px var(--realm-soft, var(--coral-soft)), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
.shard.tier-core .shard-ico {
  width: 26px;
  height: 26px;
  background: var(--realm-soft, var(--coral-soft));
  border-color: var(--realm-border, var(--coral-hairline));
  color: var(--realm-bright, var(--coral-bright));
}
.shard.tier-core .shard-label {
  font-weight: 700;
  font-size: 12.5px;
  color: #fff;
}

/* Tier 2 — Supporting Tools & Secondary Modes */
.shard.tier-tool {
  min-height: 38px;
  padding: 6px 10px;
  border-color: rgba(255, 255, 255, 0.13);
}
.shard.tier-tool .shard-label {
  font-weight: 600;
  font-size: 12px;
  color: #dce3ec;
}

.shard:hover:enabled {
  transform: translateY(-1px) !important;
  border-color: var(--realm-accent, var(--coral));
  background: linear-gradient(135deg, var(--realm-soft, var(--coral-soft)), rgba(16, 19, 27, 0.85));
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45), 0 0 18px var(--realm-soft, var(--coral-soft));
  color: #fff;
}
.shard:active:enabled { transform: translateY(0) !important; }

/* Tier 3 — Quiet Automation Dock below Kazz (Commentary, Chat names) */
.hud-dock {
  grid-column: 1 / -1;
  grid-row: 2;
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 2px;
  pointer-events: none;
}
.shard.tier-tweak {
  min-height: 32px;
  padding: 5px 11px 5px 8px;
  gap: 6px;
  border-radius: 8px;
  background: rgba(10, 12, 18, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.10);
  font-size: 11.5px;
  color: var(--muted);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.30);
}
.shard.tier-tweak .shard-ico {
  width: 20px;
  height: 20px;
  border-color: rgba(255, 255, 255, 0.11);
  color: var(--muted);
}
.shard.tier-tweak svg { width: 11px; height: 11px; }
.shard.tier-tweak .shard-label { font-weight: 600; }
.shard.tier-tweak:hover:enabled .shard-label,
.shard.tier-tweak:hover:enabled .shard-ico { color: #fff; }

.feature-light {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: transparent;
  transition: background .15s, box-shadow .15s, border-color .15s;
}
.feature-light.on {
  background: var(--coral);
  border-color: var(--coral-bright);
  box-shadow: 0 0 8px rgba(255, 88, 102, 0.85);
}

/* Docked micro-status footer + resize grip */
.status {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 6px 10px;
  margin: 0;
  flex-shrink: 0;
  pointer-events: auto;
  font: 500 10.5px/1.35 var(--mono);
  color: var(--muted);
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(7, 8, 12, 0.74);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}
[data-screen=home] .status {
  margin-top: 6px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.10);
}
.status span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.status.error {
  border-color: var(--coral);
  color: #ffadb5;
}
.status button {
  min-height: 24px;
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 6px;
}
.resize-handle {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  min-height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  display: inline-flex;
  align-items: flex-end;
  justify-content: flex-end;
  cursor: nwse-resize;
  touch-action: none;
  opacity: .7;
}
.resize-handle:hover {
  opacity: 1;
  color: var(--coral-bright);
  background: transparent;
  border: 0;
  box-shadow: none;
}
[data-screen=home] .resize-handle { display: none; }
.shell.picking .top, .shell.picking nav, .shell.picking .body { visibility: hidden; }
.shell.picking .status {
  margin-top: auto;
  border-radius: 10px;
  border: 1px solid var(--coral);
  font-size: 12px;
}

@container kazz (max-width: 380px) {
  .orbit {
    grid-template-columns: minmax(0, 1fr) minmax(106px, 34%) minmax(0, 1fr);
    gap: 4px 4px;
  }
  .hud-core { height: 192px; }
  .orbit-kazz { height: 170px; }
  .shard { padding: 6px 8px; gap: 6px; font-size: 11.5px; }
  .shard.tier-core { min-height: 40px; padding: 6px 8px; }
  .shard.tier-core .shard-label { font-size: 12px; }
  .shard-ico { width: 22px; height: 22px; }
  .shard.tier-core .shard-ico { width: 24px; height: 24px; }
}
@media (max-width: 600px) {
  .resize-handle { display: none; }
  .hud-resize { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .shard, .title, .hud-btn, .orbit-kazz { transition: none !important; }
}
`;
