import type { SpindleFloatWidgetHandle } from 'lumiverse-spindle-types';
import { draggable } from './drag';
import { resizable, type PanelDimensions } from './resize';
import {
  escapeHTML as e,
  type Settings,
  type TwitchAlert,
  type TwitchMessage,
  type TwitchMood,
  type TwitchPrediction,
  type View,
  type WidgetMode,
} from './shared';
import type { StoryUI } from './story-ui';

const EMOTES = new Set([
  'KEKW', 'LUL', 'OMEGALUL', 'PogChamp', 'monkaS', 'CatJam', 'PepeHands',
  'NotLikeThis', 'Kappa', 'ICANT', 'Sadge', 'Clap', 'EZ', 'modCheck', 'LULE',
]);

const BADGE_CLASS: Record<string, string> = {
  MOD: 'mod',
  VIP: 'vip',
  SUB: 'sub',
  KAZZ: 'kazz',
  LIVE: 'live',
  BOT: 'bot',
  OG: 'og',
};

const formatViewers = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);

export function formatTwitchText(text: string): string {
  return e(text).replace(/\b([A-Za-z]{2,16})\b/g, token => EMOTES.has(token) ? `<span class="tw-emote">${token}</span>` : token);
}

export const TWITCH_CSS = `
.twitch-screen {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid rgba(145, 71, 255, 0.48);
  background: linear-gradient(160deg, rgba(16, 15, 24, 0.92), rgba(9, 10, 14, 0.95) 68%, rgba(28, 12, 22, 0.90));
  backdrop-filter: blur(20px) saturate(1.15);
  -webkit-backdrop-filter: blur(20px) saturate(1.15);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.62), 0 0 22px rgba(145, 71, 255, 0.16);
  color: #efeff1;
  font: 12.5px/1.42 system-ui, -apple-system, 'Segoe UI', sans-serif;
  overflow: hidden;
  pointer-events: auto;
}
.twitch-screen[hidden] { display: none !important; }
.twitch-header {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 8px;
  background: rgba(24, 24, 32, 0.90);
  border-bottom: 1px solid rgba(145, 71, 255, 0.28);
  cursor: grab;
  touch-action: none;
  user-select: none;
  flex-shrink: 0;
}
.twitch-live {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 5px;
  border-radius: 4px;
  background: #eb0400;
  color: #fff;
  font: 800 8.5px/1.1 var(--mono);
  letter-spacing: .05em;
  flex-shrink: 0;
}
.twitch-live.paused { background: #3f4450; color: #c7cdd6; }
.twitch-live i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #fff;
  display: inline-block;
}
.twitch-live:not(.paused) i { animation: pulse 1.3s ease-in-out infinite; }
.twitch-title {
  font: 700 10px/1 var(--mono);
  letter-spacing: .04em;
  color: #dedee3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.twitch-viewers {
  margin-right: auto;
  font: 600 9.5px/1 var(--mono);
  color: #bf94ff;
  white-space: nowrap;
  flex-shrink: 0;
}
.twitch-head-btns {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}
.twitch-head-btns button {
  min-height: 22px;
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #efeff1;
  font-size: 11px;
  line-height: 1;
}
.twitch-head-btns button:hover:enabled {
  border-color: #9147ff;
  background: rgba(145, 71, 255, 0.24);
  box-shadow: none;
}

.twitch-log-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.twitch-log {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgba(145, 71, 255, 0.5) transparent;
  padding: 7px 9px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.twitch-log::-webkit-scrollbar { width: 4px; }
.twitch-log::-webkit-scrollbar-thumb { background: rgba(145, 71, 255, 0.5); border-radius: 4px; }
.twitch-msg {
  overflow-wrap: anywhere;
  line-height: 1.42;
  padding: 2px 4px;
  border-radius: 5px;
  animation: tw-in .18s ease-out;
}
.twitch-msg.own {
  background: rgba(255, 88, 102, 0.12);
  border-left: 2px solid #ff5866;
  padding-left: 6px;
}
.tw-badge {
  display: inline-block;
  vertical-align: 1px;
  margin-right: 4px;
  padding: 1px 4px;
  border-radius: 3px;
  font: 800 8.5px/1.2 var(--mono);
  letter-spacing: .04em;
  background: #3a3d48;
  color: #fff;
}
.tw-badge.mod { background: #00ad03; color: #051806; }
.tw-badge.vip { background: #e005b9; color: #fff; }
.tw-badge.sub { background: #9147ff; color: #fff; }
.tw-badge.kazz { background: #ff5866; color: #090a0e; }
.tw-badge.live { background: #eb0400; color: #fff; }
.tw-author { font-weight: 700; }
.tw-colon { color: #adadb8; margin-right: 4px; }
.tw-emote {
  display: inline-block;
  padding: 0 4px;
  border-radius: 4px;
  background: rgba(145, 71, 255, 0.22);
  border: 1px solid rgba(145, 71, 255, 0.35);
  color: #d8bfff;
  font: 700 10.5px/1.35 var(--mono);
}
.twitch-empty {
  margin: auto 4px;
  text-align: center;
  color: #adadb8;
  font-size: 12px;
  padding: 12px 10px;
  border: 1px dashed rgba(145, 71, 255, 0.28);
  border-radius: 8px;
}
.twitch-jump {
  position: absolute;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  min-height: 24px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid #9147ff;
  background: rgba(14, 14, 20, 0.94);
  color: #e6d6ff;
  font-size: 10.5px;
  font-weight: 700;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5);
}

.twitch-jump:hover:enabled { background: rgba(145, 71, 255, 0.25); }

/* Stream Pack: Live Predictions */
.twitch-pred-slot {
  flex-shrink: 0;
  padding: 6px 9px;
  background: linear-gradient(180deg, rgba(35, 22, 62, 0.94), rgba(19, 17, 30, 0.95));
  border-bottom: 1px solid rgba(145, 71, 255, 0.36);
  font-size: 11px;
  animation: tw-in .18s ease-out;
}
.twitch-pred-top {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
}
.twitch-pred-pill {
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(145, 71, 255, 0.3);
  border: 1px solid rgba(191, 148, 255, 0.45);
  color: #e6d6ff;
  font: 800 8.5px/1.2 var(--mono);
  letter-spacing: .05em;
}
.twitch-pred-pill.yes { background: rgba(0, 245, 147, 0.2); border-color: #00f593; color: #8dffcd; }
.twitch-pred-pill.no { background: rgba(255, 88, 102, 0.22); border-color: #ff5866; color: #ff9da6; }
.twitch-pred-pool { margin-left: auto; font: 600 9.5px var(--mono); color: #bf94ff; }
.twitch-pred-q { font-weight: 700; color: #fff; line-height: 1.3; margin-bottom: 5px; }
.twitch-pred-bar {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 88, 102, 0.52);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.twitch-pred-bar > div { height: 100%; background: linear-gradient(90deg, #56b4ff, #9147ff); transition: width .25s; }
.twitch-pred-labels {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  margin-top: 3px;
  font: 600 9.5px/1.2 var(--mono);
  color: #b6d8ea;
}
.twitch-pred-labels span:last-child { color: #ff9da6; }
.twitch-pred-note { margin-top: 4px; color: #8dffcd; font: 600 10px/1.3 system-ui, sans-serif; }
.twitch-pred-act { display: flex; gap: 3px; }
.twitch-pred-act button {
  min-height: 18px;
  padding: 1px 5px;
  font: 700 9px/1 var(--mono);
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #dedee3;
}
.twitch-pred-act button:hover:enabled { border-color: #bf94ff; color: #fff; box-shadow: none; }

/* Stream Pack: Alert Toasts */
.twitch-alert-slot {
  position: absolute;
  left: 8px;
  right: 8px;
  top: 8px;
  z-index: 4;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid rgba(255, 198, 72, 0.68);
  background: linear-gradient(135deg, rgba(46, 20, 74, 0.96), rgba(20, 14, 30, 0.96));
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.65), 0 0 16px rgba(255, 198, 72, 0.2);
  font-size: 11px;
  animation: tw-in .2s ease-out;
  pointer-events: auto;
}
.twitch-alert-head { display: flex; align-items: center; gap: 5px; font-weight: 800; color: #ffd470; font-size: 10.5px; }
.twitch-alert-body { margin-top: 2px; color: #f4f2ff; line-height: 1.35; }

/* Stream Pack: Mini Kazz VTuber PiP Cam */
.twitch-vtuber {
  position: absolute;
  right: 8px;
  bottom: 8px;
  z-index: 3;
  max-width: 196px;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 5px 7px;
  border-radius: 10px;
  border: 1px solid rgba(255, 88, 102, 0.45);
  background: linear-gradient(155deg, rgba(16, 16, 24, 0.92), rgba(10, 11, 16, 0.94));
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
  pointer-events: auto;
}
.twitch-vtuber.collapsed { padding: 3px; border-radius: 999px; }
.twitch-vtuber.collapsed .twitch-vtuber-copy { display: none; }
.twitch-vtuber-cam {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid rgba(255, 88, 102, 0.55);
  background: radial-gradient(circle, rgba(255, 88, 102, 0.25), rgba(8, 10, 16, 0.95));
  flex-shrink: 0;
  cursor: pointer;
}
.twitch-vtuber.collapsed .twitch-vtuber-cam { border-radius: 50%; width: 30px; height: 30px; }
.twitch-log-wrap.has-vtuber .twitch-log { padding-bottom: 48px; }
.twitch-vtuber-cam img { width: 100%; height: 100%; object-fit: cover; transform: scale(2.15); transform-origin: 50% 24%; display: block; }
.twitch-vtuber-cam i {
  position: absolute;
  right: 2px;
  top: 2px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #00f593;
  box-shadow: 0 0 6px #00f593;
}
.twitch-vtuber-copy { min-width: 0; font-size: 10.5px; line-height: 1.3; color: #eef2f7; }
.twitch-vtuber-copy b { display: block; font: 800 8.5px/1.1 var(--mono); color: #ff7c87; letter-spacing: .06em; margin-bottom: 2px; }
.twitch-vtuber-copy span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.twitch-foot {
  flex-shrink: 0;
  padding: 6px 8px 5px;
  background: rgba(18, 18, 25, 0.90);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.twitch-say-form {
  display: flex;
  gap: 5px;
  align-items: center;
}
.twitch-say-input {
  flex: 1;
  min-width: 0;
  margin: 0;
  min-height: 30px;
  height: 30px;
  padding: 4px 8px;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(7, 8, 12, 0.82);
  color: #efeff1;
}
.twitch-say-input:focus { border-color: #9147ff; }
.twitch-say-send {
  min-height: 30px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 700;
  border-radius: 6px;
  border: 1px solid #9147ff;
  background: #9147ff;
  color: #fff;
  flex-shrink: 0;
}
.twitch-say-send:hover:enabled {
  background: #a970ff;
  border-color: #a970ff;
  box-shadow: none;
}
.twitch-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 4px;
  font: 500 9.5px/1.2 var(--mono);
  color: #9b9ba8;
}
.twitch-meta-status {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.twitch-resize {
  width: 16px;
  height: 16px;
  min-height: 16px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #9b9ba8;
  cursor: nwse-resize;
  touch-action: none;
  display: inline-flex;
  align-items: flex-end;
  justify-content: flex-end;
  flex-shrink: 0;
}
.twitch-resize:hover:enabled { color: #bf94ff; background: transparent; border: 0; box-shadow: none; }

/* Preview widget inside Twitch tab */
.twitch-preview-box {
  margin-top: 12px;
  border: 1px solid rgba(145, 71, 255, 0.34);
  border-radius: 10px;
  background: rgba(12, 12, 18, 0.85);
  overflow: hidden;
}
.twitch-preview-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: rgba(145, 71, 255, 0.12);
  border-bottom: 1px solid rgba(145, 71, 255, 0.22);
  font: 700 10px/1 var(--mono);
  color: #d8bfff;
}
.twitch-preview-feed {
  max-height: 156px;
  overflow-y: auto;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
}

@keyframes tw-in {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .twitch-msg, .twitch-live i { animation: none !important; }
}
`;

export function renderTwitchMessageHTML(m: TwitchMessage): string {
  const badge = m.badge ? `<span class="tw-badge ${BADGE_CLASS[m.badge] || ''}">${e(m.badge)}</span>` : '';
  const color = m.color && /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#bf94ff';
  return `<div class="twitch-msg ${m.own ? 'own' : ''}" data-tw-id="${e(m.id)}">${badge}<span class="tw-author" style="color:${color}">${e(m.author)}</span><span class="tw-colon">:</span><span>${formatTwitchText(m.text)}</span></div>`;
}

type TwitchControllerOptions = {
  widget: SpindleFloatWidgetHandle;
  screen: HTMLElement;
  petButton: HTMLElement;
  vtuberAvatar?: string;
  visible(): boolean;
  hasChat(): boolean;
  settings(): Settings | undefined;
  rpc<T>(action: string, data?: Record<string, unknown>): Promise<T>;
  openMenu(tab?: 'home' | 'twitch'): void;
  saveDimensions(dims: PanelDimensions): void;
  onUpdate(messages: TwitchMessage[], viewers: number): void;
  error(text: string): void;
};

const RESIZE_SVG = `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M11 3v8H3M11 7l-4 4"/></svg>`;

export function createTwitchController(options: TwitchControllerOptions) {
  const { screen, petButton, widget } = options;
  screen.innerHTML = `
    <header class="twitch-header" role="button" tabindex="0" aria-label="Move Twitch chat widget; drag or use arrow keys" title="Drag to move">
      <span class="twitch-live"><i></i>LIVE</span>
      <span class="twitch-title">STREAM CHAT</span>
      <span class="twitch-viewers">1.2k</span>
      <div class="twitch-head-btns">
        <button class="twitch-pause" type="button" aria-label="Pause Twitch chat updates" title="Pause updates">⏸</button>
        <button class="twitch-refresh" type="button" aria-label="React now" title="Burst chat now">↻</button>
        <button class="twitch-config" type="button" aria-label="Twitch chat settings" title="Twitch settings">⚙</button>
        <button class="twitch-open" type="button" aria-label="Open KazzWare menu" title="Open KazzWare">◱</button>
      </div>
    </header>
    <div class="twitch-pred-slot" hidden></div>
    <div class="twitch-log-wrap">
      <div class="twitch-alert-slot" hidden></div>
      <div class="twitch-log" role="log" aria-label="Live Twitch reactions"></div>
      <div class="twitch-vtuber" hidden>
        <div class="twitch-vtuber-copy"><b>KAZZ CAM</b><span>Vibing in stream…</span></div>
        <button class="twitch-vtuber-cam" type="button" title="Toggle Kazz PiP caption">${options.vtuberAvatar ? `<img src="${e(options.vtuberAvatar)}" alt="Kazz VTuber cam" draggable="false">` : ''}<i></i></button>
      </div>
      <button class="twitch-jump" type="button" hidden>New messages ↓</button>
    </div>
    <footer class="twitch-foot">
      <form class="twitch-say-form">
        <input class="twitch-say-input" type="text" maxlength="280" placeholder="Message stream chat…" aria-label="Send message to Twitch chat">
        <button class="twitch-say-send" type="submit">Chat</button>
      </form>
      <div class="twitch-meta-row">
        <span class="twitch-meta-status">Standby</span>
        <button class="twitch-resize" type="button" aria-label="Resize Twitch chat screen" title="Drag corner to resize · double-click to reset">${RESIZE_SVG}</button>
      </div>
    </footer>`;

  const header = screen.querySelector<HTMLElement>('.twitch-header')!;
  const predSlot = screen.querySelector<HTMLElement>('.twitch-pred-slot')!;
  const alertSlot = screen.querySelector<HTMLElement>('.twitch-alert-slot')!;
  const vtuberEl = screen.querySelector<HTMLElement>('.twitch-vtuber')!;
  const vtuberCopy = screen.querySelector<HTMLElement>('.twitch-vtuber-copy span')!;
  const vtuberBtn = screen.querySelector<HTMLButtonElement>('.twitch-vtuber-cam')!;
  const liveBadge = screen.querySelector<HTMLElement>('.twitch-live')!;
  const viewersEl = screen.querySelector<HTMLElement>('.twitch-viewers')!;
  const pauseBtn = screen.querySelector<HTMLButtonElement>('.twitch-pause')!;
  const refreshBtn = screen.querySelector<HTMLButtonElement>('.twitch-refresh')!;
  const configBtn = screen.querySelector<HTMLButtonElement>('.twitch-config')!;
  const openBtn = screen.querySelector<HTMLButtonElement>('.twitch-open')!;
  const logEl = screen.querySelector<HTMLElement>('.twitch-log')!;
  const jumpBtn = screen.querySelector<HTMLButtonElement>('.twitch-jump')!;
  const form = screen.querySelector<HTMLFormElement>('.twitch-say-form')!;
  const input = screen.querySelector<HTMLInputElement>('.twitch-say-input')!;
  const statusEl = screen.querySelector<HTMLElement>('.twitch-meta-status')!;
  const resizeGrip = screen.querySelector<HTMLButtonElement>('.twitch-resize')!;

  let epoch = 0, destroyed = false, paused = false, inFlight = false, pendingBurst = false;
  let viewers = 1240;
  let displayed: TwitchMessage[] = [];
  let dripQueue: TwitchMessage[] = [];
  let prediction: TwitchPrediction | null = null;
  let vtuberLine = '';
  let vtuberCollapsed = false;
  const seen = new Set<string>();
  const seenAlerts = new Set<string>();
  let pollTimer: ReturnType<typeof setTimeout> | undefined;
  let dripTimer: ReturnType<typeof setTimeout> | undefined;
  let eventTimer: ReturnType<typeof setTimeout> | undefined;
  let alertTimer: ReturnType<typeof setTimeout> | undefined;
  let clockTimer: ReturnType<typeof setInterval> | undefined;
  let nextWaveAt = 0;
  let lastSize: PanelDimensions | undefined;

  const isEnabled = () => options.hasChat() && !options.settings()?.workshopOnly && !!options.settings()?.twitchEnabled;
  const hasConnection = () => !!options.settings()?.connectionId;

  const drag = draggable(header, widget);
  const resize = resizable(
    resizeGrip,
    widget,
    () => {
      const s = options.settings();
      return { width: lastSize?.width ?? s?.twitchWidth ?? 300, height: lastSize?.height ?? s?.twitchHeight ?? 360 };
    },
    () => {
      const vh = window.visualViewport?.height || window.innerHeight;
      const pos = widget.getPosition();
      return {
        minWidth: Math.min(240, window.innerWidth - 16),
        minHeight: Math.min(220, vh - 24),
        maxWidth: Math.max(240, Math.min(480, window.innerWidth - Math.max(8, pos.x) - 8)),
        maxHeight: Math.max(220, Math.min(580, vh - Math.max(8, pos.y) - 8)),
      };
    },
    (dims, committed) => {
      lastSize = dims;
      widget.setSize(dims.width, dims.height);
      if (committed) options.saveDimensions(dims);
    },
    () => {
      lastSize = { width: 300, height: 360 };
      widget.setSize(300, 360);
      options.saveDimensions(lastSize);
    },
  );

  header.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', ev => ev.stopPropagation()));
  screen.addEventListener('pointerdown', ev => ev.stopPropagation());

  function atBottom() {
    return logEl.scrollHeight - logEl.clientHeight - logEl.scrollTop < 36;
  }

  function renderLog(scroll = atBottom()) {
    if (!displayed.length) {
      const msg = hasConnection()
        ? 'Waiting for chatters to tune in…'
        : 'Open Settings (⚙) and choose a connection to go live.';
      logEl.innerHTML = `<div class="twitch-empty">${msg}</div>`;
      jumpBtn.hidden = true;
      return;
    }
    logEl.innerHTML = displayed.map(renderTwitchMessageHTML).join('');
    if (scroll) {
      logEl.scrollTop = logEl.scrollHeight;
      jumpBtn.hidden = true;
    } else {
      jumpBtn.hidden = false;
    }
  }

  logEl.addEventListener('scroll', () => {
    if (atBottom()) jumpBtn.hidden = true;
  });
  jumpBtn.addEventListener('click', () => {
    logEl.scrollTop = logEl.scrollHeight;
    jumpBtn.hidden = true;
  });

  function updateMeta() {
    viewersEl.textContent = `👁 ${formatViewers(viewers)}`;
    liveBadge.classList.toggle('paused', paused || !hasConnection());
    liveBadge.innerHTML = `<i></i>${paused ? 'PAUSED' : hasConnection() ? 'LIVE' : 'OFFLINE'}`;
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.title = paused ? 'Resume stream updates' : 'Pause stream updates';
    pauseBtn.setAttribute('aria-label', paused ? 'Resume Twitch chat updates' : 'Pause Twitch chat updates');
    if (!hasConnection()) statusEl.textContent = 'Connection required in Settings';
    else if (inFlight) statusEl.textContent = 'Chatters reacting…';
    else if (paused) statusEl.textContent = 'Updates paused';
    else if (nextWaveAt > Date.now()) statusEl.textContent = `Next wave in ${Math.max(1, Math.ceil((nextWaveAt - Date.now()) / 1000))}s`;
    else statusEl.textContent = `Every ${options.settings()?.twitchInterval ?? 15}s · Live`;
  }

  function clearTimers() {
    clearTimeout(pollTimer); pollTimer = undefined;
    clearTimeout(dripTimer); dripTimer = undefined;
    clearTimeout(eventTimer); eventTimer = undefined;
    clearTimeout(alertTimer); alertTimer = undefined;
    clearInterval(clockTimer); clockTimer = undefined;
    nextWaveAt = 0;
  }

  function renderPrediction() {
    const s = options.settings();
    if (!s?.twitchPredictions || !prediction) {
      predSlot.hidden = true;
      predSlot.innerHTML = '';
      return;
    }
    predSlot.hidden = false;
    const settled = prediction.status !== 'open';
    const badgeCls = settled ? ` ${prediction.status}` : '';
    const badgeText = prediction.status === 'yes' ? `WON: ${prediction.yesLabel}` : prediction.status === 'no' ? `WON: ${prediction.noLabel}` : 'PREDICTION';
    predSlot.innerHTML = `
      <div class="twitch-pred-top">
        <span class="twitch-pred-pill${badgeCls}">${e(badgeText)}</span>
        <span class="twitch-pred-pool">${formatViewers(prediction.pool)} pts</span>
        <div class="twitch-pred-act">
          ${settled ? '' : '<button type="button" data-pred="yes" title="Settle option 1">✓1</button><button type="button" data-pred="no" title="Settle option 2">✓2</button>'}
          <button type="button" data-pred="clear" title="Close prediction">×</button>
        </div>
      </div>
      <div class="twitch-pred-q">${e(prediction.question)}</div>
      <div class="twitch-pred-bar"><div style="width:${prediction.yesPct}%"></div></div>
      <div class="twitch-pred-labels"><span>${e(prediction.yesLabel)} ${prediction.yesPct}%</span><span>${100 - prediction.yesPct}% ${e(prediction.noLabel)}</span></div>
      ${prediction.resolutionNote ? `<div class="twitch-pred-note">${e(prediction.resolutionNote)}</div>` : ''}`;
  }

  function showAlert(alert: TwitchAlert | undefined) {
    const s = options.settings();
    if (!s?.twitchAlerts || !alert || seenAlerts.has(alert.id)) return;
    seenAlerts.add(alert.id);
    if (seenAlerts.size > 40) seenAlerts.delete(seenAlerts.values().next().value!);
    clearTimeout(alertTimer);
    const badge = alert.kind === 'gift' ? '🎁' : alert.kind === 'sub' ? '★' : '💎';
    alertSlot.innerHTML = `<div class="twitch-alert-head">${badge} ${e(alert.author)} · ${e(alert.amount)}</div><div class="twitch-alert-body">${e(alert.text)}</div>`;
    alertSlot.hidden = false;
    alertTimer = setTimeout(() => { alertSlot.hidden = true; }, 6200);
  }

  function renderVtuber() {
    const s = options.settings();
    const show = !!s?.twitchVtuber && isEnabled() && (!!vtuberLine || hasConnection());
    vtuberEl.hidden = !show;
    vtuberEl.classList.toggle('collapsed', vtuberCollapsed);
    screen.querySelector('.twitch-log-wrap')?.classList.toggle('has-vtuber', show);
    if (show) vtuberCopy.textContent = vtuberLine || 'Chat is unhinged tonight…';
  }

  predSlot.addEventListener('click', async ev => {
    const btn = (ev.target as Element).closest<HTMLButtonElement>('[data-pred]');
    if (!btn || destroyed) return;
    try {
      const next = await options.rpc<TwitchPrediction | null>('twitchResolvePrediction', { status: btn.dataset.pred });
      prediction = next;
      renderPrediction();
    } catch (err) {
      options.error((err as Error).message);
    }
  });

  vtuberBtn.addEventListener('click', () => {
    vtuberCollapsed = !vtuberCollapsed;
    renderVtuber();
  });

  function appendMessage(msg: TwitchMessage) {
    if (seen.has(msg.id)) return;
    seen.add(msg.id);
    if (seen.size > 200) seen.delete(seen.values().next().value!);
    const stick = atBottom();
    displayed = [...displayed.slice(-79), msg];
    renderLog(stick);
    options.onUpdate(displayed, viewers);
  }

  function runDrip(requestEpoch: number) {
    clearTimeout(dripTimer);
    if (destroyed || requestEpoch !== epoch || !dripQueue.length) return;
    const next = dripQueue.shift()!;
    appendMessage(next);
    if (!dripQueue.length) return;
    const s = options.settings();
    const intervalMs = Math.max(5, s?.twitchInterval ?? 15) * 1000;
    const gap = Math.max(650, Math.min(2400, Math.floor((intervalMs * 0.72) / (dripQueue.length + 1))));
    dripTimer = setTimeout(() => runDrip(requestEpoch), gap);
  }

  function scheduleNextWave() {
    clearTimeout(pollTimer);
    clearInterval(clockTimer);
    if (destroyed || !isEnabled() || paused || !hasConnection() || !options.visible() || document.hidden) {
      nextWaveAt = 0;
      updateMeta();
      return;
    }
    const intervalMs = Math.max(5, options.settings()?.twitchInterval ?? 15) * 1000;
    nextWaveAt = Date.now() + intervalMs;
    updateMeta();
    clockTimer = setInterval(updateMeta, 1000);
    pollTimer = setTimeout(() => { void triggerWave('periodic'); }, intervalMs);
  }

  async function triggerWave(reason: 'periodic' | 'message' | 'manual', messageId?: string) {
    if (destroyed || !isEnabled() || !hasConnection()) return;
    if (paused && reason !== 'manual') return;
    if (inFlight) {
      if (reason === 'message') pendingBurst = true;
      return;
    }
    const requestEpoch = epoch;
    inFlight = true;
    clearTimeout(pollTimer); pollTimer = undefined;
    nextWaveAt = 0;
    updateMeta();
    try {
      const result = await options.rpc<{
        viewers: number;
        messages: TwitchMessage[];
        prediction?: TwitchPrediction | null;
        alert?: TwitchAlert;
        vtuberLine?: string;
      } | null>('twitchTick', { reason, ...(messageId ? { messageId } : {}) });
      if (destroyed || requestEpoch !== epoch || !result) return;
      viewers = result.viewers;
      if (result.prediction !== undefined) { prediction = result.prediction; renderPrediction(); }
      if (result.vtuberLine !== undefined) { vtuberLine = result.vtuberLine; renderVtuber(); }
      if (result.alert) showAlert(result.alert);
      if (reason === 'manual' && result.messages.length) {
        appendMessage(result.messages[0]);
        dripQueue.push(...result.messages.slice(1));
      } else {
        dripQueue.push(...result.messages);
      }
      runDrip(requestEpoch);
    } catch (err) {
      if (!destroyed && requestEpoch === epoch) options.error(`Twitch chat: ${(err as Error).message}`);
    } finally {
      if (requestEpoch === epoch) {
        inFlight = false;
        if (pendingBurst && !paused && !destroyed && isEnabled()) {
          pendingBurst = false;
          void triggerWave('message');
        } else {
          scheduleNextWave();
        }
      }
    }
  }

  function syncSize() {
    if (!isEnabled()) return;
    const s = options.settings();
    const vh = window.visualViewport?.height || window.innerHeight;
    const w = Math.max(Math.min(240, window.innerWidth - 16), Math.min(lastSize?.width ?? s?.twitchWidth ?? 300, window.innerWidth - 16));
    const h = Math.max(180, Math.min(lastSize?.height ?? s?.twitchHeight ?? 360, vh - 24));
    widget.setSize(w, h);
    const pos = widget.getPosition();
    widget.moveTo(Math.max(8, Math.min(pos.x, window.innerWidth - w - 8)), Math.max(8, Math.min(pos.y, vh - h - 8)));
  }

  function sync(view?: View) {
    const enabled = !!view?.state.settings.twitchEnabled && !view?.state.settings.workshopOnly && options.hasChat();
    const mode = view?.state.settings.workshopOnly
      ? 'mascot'
      : (view?.state.settings.widgetMode ?? (enabled ? 'twitch' : 'mascot'));
    if (enabled) petButton.hidden = true;
    else if (mode === 'mascot') petButton.hidden = false;
    screen.hidden = !enabled;
    if (!enabled) {
      ++epoch;
      clearTimers();
      dripQueue = [];
      inFlight = false;
      pendingBurst = false;
      lastSize = undefined;
      alertSlot.hidden = true;
      void options.rpc('cancelTwitch').catch(() => {});
      return;
    }
    if (view) {
      lastSize = { width: view.state.settings.twitchWidth, height: view.state.settings.twitchHeight };
      viewers = view.state.twitchViewers ?? viewers;
      prediction = view.state.twitchPrediction ?? null;
      vtuberLine = view.state.twitchVtuberLine ?? '';
      if (!view.state.twitchMessages.length && displayed.length && !dripQueue.length) {
        displayed = []; seen.clear();
      } else {
        for (const m of view.state.twitchMessages) {
          if (!seen.has(m.id) && !dripQueue.some(q => q.id === m.id)) {
            seen.add(m.id);
            displayed.push(m);
          }
        }
        displayed = displayed.slice(-80);
      }
    }
    syncSize();
    renderPrediction();
    renderVtuber();
    renderLog();
    updateMeta();
    if (!paused && hasConnection() && options.visible() && !document.hidden) {
      if (!displayed.length && !inFlight && !pollTimer) void triggerWave('periodic');
      else if (!pollTimer && !inFlight) scheduleNextWave();
    } else {
      clearTimeout(pollTimer); pollTimer = undefined;
      clearInterval(clockTimer); clockTimer = undefined;
      nextWaveAt = 0;
      updateMeta();
    }
  }

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    if (paused) {
      ++epoch;
      clearTimers();
      dripQueue = [];
      inFlight = false;
      pendingBurst = false;
      void options.rpc('cancelTwitch').catch(() => {});
      updateMeta();
    } else {
      scheduleNextWave();
    }
  });
  refreshBtn.addEventListener('click', () => { void triggerWave('manual'); });
  configBtn.addEventListener('click', () => options.openMenu('twitch'));
  openBtn.addEventListener('click', () => options.openMenu('home'));

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const text = input.value.trim();
    if (!text || !isEnabled() || destroyed) return;
    input.value = '';
    const requestEpoch = epoch;
    try {
      const res = await options.rpc<{ viewers: number; messages: TwitchMessage[] }>('twitchSay', { text });
      if (destroyed || requestEpoch !== epoch || !res) return;
      viewers = res.viewers;
      for (const m of res.messages) appendMessage(m);
    } catch (err) {
      if (!destroyed && requestEpoch === epoch) options.error((err as Error).message);
    }
  });

  const onVisibility = () => {
    if (!isEnabled()) return;
    if (document.hidden) {
      clearTimeout(pollTimer); pollTimer = undefined;
      clearInterval(clockTimer); clockTimer = undefined;
      nextWaveAt = 0;
      updateMeta();
    } else if (!paused && options.visible() && !inFlight) {
      scheduleNextWave();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    sync,
    syncSize,
    burst: (reason: 'periodic' | 'message' | 'manual' = 'manual', messageId?: string) => void triggerWave(reason, messageId),
    onStoryActivity(messageId?: string) {
      if (!isEnabled() || paused || !options.settings()?.twitchTriggerOnMessage || !hasConnection() || document.hidden) return;
      clearTimeout(eventTimer);
      eventTimer = setTimeout(() => { void triggerWave('message', messageId); }, 160);
    },
    reset() {
      ++epoch;
      clearTimers();
      dripQueue = [];
      displayed = [];
      seen.clear();
      inFlight = false;
      pendingBurst = false;
      paused = false;
      lastSize = undefined;
      void options.rpc('cancelTwitch').catch(() => {});
      renderLog(true);
    },
    destroy() {
      destroyed = true;
      ++epoch;
      clearTimers();
      drag.destroy();
      resize.destroy();
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

export function renderTwitchTab(
  body: HTMLElement,
  ui: StoryUI,
  draft: Partial<Settings>,
  onDraft: (draft: Partial<Settings>) => void,
  actions: { burst(mode?: WidgetMode): void; clear(mode?: 'twitch' | 'phone'): void; liveMessages(): TwitchMessage[] },
) {
  const s = { ...ui.view().state.settings, ...draft };
  const mode: WidgetMode = draft.widgetMode ?? (draft.twitchEnabled === true ? 'twitch' : draft.twitchEnabled === false && s.widgetMode === 'twitch' ? 'mascot' : s.widgetMode);
  const messages = actions.liveMessages();
  const moodList: [TwitchMood, string][] = [
    ['chaotic', 'Chaotic'],
    ['shippers', 'Shippers'],
    ['backseat', 'Backseat'],
    ['chill', 'Chill'],
  ];
  const sizePresets: [number, number, string][] = [
    [260, 300, 'Small'],
    [300, 360, 'Medium'],
    [360, 440, 'Large'],
  ];
  const widgetModes: [WidgetMode, string][] = [
    ['mascot', 'Mascot'],
    ['twitch', 'Twitch'],
    ['phone', 'Phone'],
    ['ost', 'OST'],
    ['rpg', 'RPG HUD'],
  ];

  body.innerHTML = `<div class="section-head"><div><div class="eyebrow">SCREEN & STREAM OVERLAY</div><h2>Twitch & Live Screens</h2></div><span class="badge">${e(mode.toUpperCase())}</span></div>
    <form class="feature-form twitch-form">
      <div class="tier-card" style="margin-top:0">
        <fieldset style="margin:0"><legend>Floating widget mode (replaces Kazz launcher)</legend><div class="segments">${widgetModes.map(([key, label]) => `<button type="button" data-wmode="${key}" aria-pressed="${mode === key}">${label}</button>`).join('')}</div></fieldset>
        <label class="check feature-toggle" style="margin:10px 0 0"><span>Replace Kazz widget with Twitch chat</span><input class="twitch-enabled" type="checkbox" role="switch" ${mode === 'twitch' ? 'checked' : ''}></label>
      </div>
      <div class="tier-card">
        <label class="field" style="margin-top:0">Update every <output class="twitch-interval-value">${s.twitchInterval}</output> seconds<input class="twitch-interval" type="range" min="5" max="180" step="1" value="${s.twitchInterval}"></label>
        <div class="segments twitch-interval-presets" aria-label="Interval presets">${[[5, '5s'], [15, '15s'], [30, '30s'], [60, '60s']].map(([sec, label]) => `<button type="button" data-tw-sec="${sec}" aria-pressed="${s.twitchInterval === sec}">${label}</button>`).join('')}</div>
        <label class="check" style="margin:12px 0 2px"><input class="twitch-on-message" type="checkbox" role="switch" ${s.twitchTriggerOnMessage ? 'checked' : ''}>React immediately to new roleplay messages</label>
      </div>
      <details class="tweak-group">
        <summary>Stream Pack, vibe & screen modes</summary>
        <label class="check"><input class="twitch-preds" type="checkbox" ${s.twitchPredictions ? 'checked' : ''}>Channel point predictions (live bets)</label>
        <label class="check"><input class="twitch-alerts" type="checkbox" ${s.twitchAlerts ? 'checked' : ''}>Bit cheers & gifted sub alerts</label>
        <label class="check"><input class="twitch-vtuber" type="checkbox" ${s.twitchVtuber ? 'checked' : ''}>Kazz VTuber PiP cam corner</label>
        <label class="check"><input class="twitch-comm" type="checkbox" ${s.twitchToCommentary ? 'checked' : ''}>Let Kazz Commentary roast Twitch viewers</label>
        <fieldset style="margin-top:6px"><legend>Chat vibe</legend><div class="segments">${moodList.map(([key, label]) => `<button type="button" data-tw-mood="${key}" aria-pressed="${s.twitchMood === key}">${label}</button>`).join('')}</div></fieldset>
        <fieldset style="margin-top:6px"><legend>KazzPhone backstage texts</legend>
          <label class="field" style="margin:4px 0 8px">Backstage cadence (sec)<input class="phone-interval" type="number" min="10" max="300" value="${s.phoneInterval}"></label>
          <label class="check" style="margin:4px 0"><input class="phone-trigger" type="checkbox" ${s.phoneTriggerOnMessage ? 'checked' : ''}>Text backstage on new RP turns</label>
        </fieldset>
        <fieldset style="margin-top:6px"><legend>OST & RPG automation</legend>
          <label class="check" style="margin:4px 0"><input class="ost-auto" type="checkbox" ${s.ostAutoUpdate ? 'checked' : ''}>Auto-refresh Scene OST on RP turns</label>
          <label class="check" style="margin:4px 0"><input class="rpg-auto" type="checkbox" ${s.rpgAutoUpdate ? 'checked' : ''}>Auto-refresh RPG HUD meters on RP turns</label>
        </fieldset>
        <fieldset style="margin-bottom:6px"><legend>Screen widget size</legend><div class="segments">${sizePresets.map(([w, h, label]) => `<button type="button" data-tw-w="${w}" data-tw-h="${h}" aria-pressed="${s.twitchWidth === w && s.twitchHeight === h}">${label}</button>`).join('')}</div><small>Drag any screen widget’s header to move or bottom-right corner to resize freely.</small></fieldset>
      </details>
      <div class="row" style="margin-top:12px"><button class="primary save-twitch" type="submit" data-mutate>Save preferences</button><button type="button" class="twitch-burst" ${mode === 'mascot' ? 'disabled' : ''}>Refresh active</button><button type="button" class="quiet-btn twitch-clear" data-mutate>Clear chat</button></div>
    </form>
    <div class="twitch-preview-box">
      <div class="twitch-preview-head"><span>STREAM LOG PREVIEW</span><span>${messages.length} lines</span></div>
      <div class="twitch-preview-feed">${messages.slice(-12).map(renderTwitchMessageHTML).join('') || '<span class="muted">No stream chat yet. Choose a live screen above and close this menu (or tap Refresh active).</span>'}</div>
    </div>`;

  let nextMode: WidgetMode = mode;
  let mood: TwitchMood = s.twitchMood;
  let width = s.twitchWidth, height = s.twitchHeight;
  const intervalInput = body.querySelector<HTMLInputElement>('.twitch-interval')!;
  const intervalOut = body.querySelector<HTMLElement>('.twitch-interval-value')!;
  const twitchToggle = body.querySelector<HTMLInputElement>('.twitch-enabled')!;
  const burstBtn = body.querySelector<HTMLButtonElement>('.twitch-burst')!;
  const syncModeUI = () => {
    twitchToggle.checked = nextMode === 'twitch';
    burstBtn.disabled = nextMode === 'mascot';
    body.querySelectorAll<HTMLButtonElement>('[data-wmode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wmode === nextMode)));
    const badge = body.querySelector('.section-head .badge');
    if (badge) badge.textContent = nextMode.toUpperCase();
  };
  const resolvedMode = (): WidgetMode => {
    if (twitchToggle.checked && nextMode === 'mascot') return 'twitch';
    if (!twitchToggle.checked && nextMode === 'twitch') return 'mascot';
    return nextMode;
  };
  const read = (): Partial<Settings> => {
    const modeNow = resolvedMode();
    return {
      widgetMode: modeNow,
      twitchEnabled: modeNow === 'twitch',
      twitchInterval: Number(intervalInput.value),
      twitchTriggerOnMessage: body.querySelector<HTMLInputElement>('.twitch-on-message')!.checked,
      twitchMood: mood,
      twitchPredictions: body.querySelector<HTMLInputElement>('.twitch-preds')!.checked,
      twitchAlerts: body.querySelector<HTMLInputElement>('.twitch-alerts')!.checked,
      twitchVtuber: body.querySelector<HTMLInputElement>('.twitch-vtuber')!.checked,
      twitchToCommentary: body.querySelector<HTMLInputElement>('.twitch-comm')!.checked,
      phoneInterval: Number(body.querySelector<HTMLInputElement>('.phone-interval')!.value),
      phoneTriggerOnMessage: body.querySelector<HTMLInputElement>('.phone-trigger')!.checked,
      ostAutoUpdate: body.querySelector<HTMLInputElement>('.ost-auto')!.checked,
      rpgAutoUpdate: body.querySelector<HTMLInputElement>('.rpg-auto')!.checked,
      twitchWidth: width,
      twitchHeight: height,
    };
  };

  intervalInput.addEventListener('input', () => {
    const val = Number(intervalInput.value);
    intervalOut.textContent = String(val);
    body.querySelectorAll<HTMLButtonElement>('[data-tw-sec]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.twSec) === val)));
    onDraft(read());
  });
  body.querySelectorAll<HTMLButtonElement>('[data-wmode]').forEach(btn => btn.addEventListener('click', () => {
    nextMode = btn.dataset.wmode as WidgetMode;
    syncModeUI();
    onDraft(read());
  }));
  twitchToggle.addEventListener('change', () => {
    nextMode = twitchToggle.checked ? 'twitch' : 'mascot';
    syncModeUI();
    onDraft(read());
  });
  for (const sel of ['.twitch-on-message', '.twitch-preds', '.twitch-alerts', '.twitch-vtuber', '.twitch-comm', '.phone-interval', '.phone-trigger', '.ost-auto', '.rpg-auto']) {
    body.querySelector(sel)!.addEventListener('change', () => onDraft(read()));
  }
  body.querySelectorAll<HTMLButtonElement>('[data-tw-sec]').forEach(btn => btn.addEventListener('click', () => {
    intervalInput.value = btn.dataset.twSec!;
    intervalOut.textContent = btn.dataset.twSec!;
    body.querySelectorAll<HTMLButtonElement>('[data-tw-sec]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    onDraft(read());
  }));
  body.querySelectorAll<HTMLButtonElement>('[data-tw-mood]').forEach(btn => btn.addEventListener('click', () => {
    mood = btn.dataset.twMood as TwitchMood;
    body.querySelectorAll<HTMLButtonElement>('[data-tw-mood]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    onDraft(read());
  }));
  body.querySelectorAll<HTMLButtonElement>('[data-tw-w]').forEach(btn => btn.addEventListener('click', () => {
    width = Number(btn.dataset.twW); height = Number(btn.dataset.twH);
    body.querySelectorAll<HTMLButtonElement>('[data-tw-w]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    onDraft(read());
  }));
  burstBtn.addEventListener('click', () => actions.burst(nextMode));
  body.querySelector('.twitch-clear')!.addEventListener('click', () => actions.clear(nextMode === 'phone' ? 'phone' : 'twitch'));
  body.querySelector('form')!.addEventListener('submit', event => {
    event.preventDefault(); if (ui.busy()) return;
    const next = { ...ui.view().state.settings, ...read() };
    onDraft({});
    const labels: Record<WidgetMode, string> = {
      mascot: 'Kazz mascot restored.',
      twitch: 'Twitch chat widget enabled. Close the menu to watch it live.',
      phone: 'KazzPhone backstage chat active.',
      ost: 'Scene OST player active.',
      rpg: 'RPG Scene HUD active.',
    };
    void ui.run('settings', { settings: next }, labels[next.widgetMode]);
  });
}
