import type { SpindleFloatWidgetHandle } from 'lumiverse-spindle-types';
import { draggable } from './drag';
import { resizable, type PanelDimensions } from './resize';
import { escapeHTML as e, type Settings, type TwitchMessage, type TwitchMood, type View } from './shared';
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
  gap: 6px;
  padding: 7px 9px;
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
  padding: 2px 6px;
  border-radius: 4px;
  background: #eb0400;
  color: #fff;
  font: 800 9px/1.1 var(--mono);
  letter-spacing: .06em;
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
  font: 700 10.5px/1 var(--mono);
  letter-spacing: .06em;
  color: #dedee3;
  white-space: nowrap;
}
.twitch-viewers {
  margin-right: auto;
  font: 600 10px/1 var(--mono);
  color: #bf94ff;
  white-space: nowrap;
}
.twitch-head-btns {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}
.twitch-head-btns button {
  min-height: 24px;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #efeff1;
  font-size: 12px;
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
    <div class="twitch-log-wrap">
      <div class="twitch-log" role="log" aria-label="Live Twitch reactions"></div>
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
  const seen = new Set<string>();
  let pollTimer: ReturnType<typeof setTimeout> | undefined;
  let dripTimer: ReturnType<typeof setTimeout> | undefined;
  let eventTimer: ReturnType<typeof setTimeout> | undefined;
  let clockTimer: ReturnType<typeof setInterval> | undefined;
  let nextWaveAt = 0;
  let lastSize: PanelDimensions | undefined;

  const isEnabled = () => options.hasChat() && !!options.settings()?.twitchEnabled;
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
    viewersEl.textContent = `${formatViewers(viewers)} watching`;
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
    clearInterval(clockTimer); clockTimer = undefined;
    nextWaveAt = 0;
  }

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
      const result = await options.rpc<{ viewers: number; messages: TwitchMessage[] } | null>('twitchTick', { reason, ...(messageId ? { messageId } : {}) });
      if (destroyed || requestEpoch !== epoch || !result) return;
      viewers = result.viewers;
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
    const enabled = !!view?.state.settings.twitchEnabled && options.hasChat();
    petButton.hidden = enabled;
    screen.hidden = !enabled;
    if (!enabled) {
      ++epoch;
      clearTimers();
      dripQueue = [];
      inFlight = false;
      pendingBurst = false;
      lastSize = undefined;
      void options.rpc('cancelTwitch').catch(() => {});
      return;
    }
    if (view) {
      lastSize = { width: view.state.settings.twitchWidth, height: view.state.settings.twitchHeight };
      viewers = view.state.twitchViewers ?? viewers;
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
  actions: { burst(): void; clear(): void; liveMessages(): TwitchMessage[] },
) {
  const s = { ...ui.view().state.settings, ...draft };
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

  body.innerHTML = `<div class="section-head"><div><div class="eyebrow">STREAM OVERLAY</div><h2>Twitch chat</h2></div><span class="badge">${s.twitchEnabled ? 'LIVE WIDGET' : 'OFF'}</span></div>
    <form class="feature-form twitch-form">
      <label class="check feature-toggle"><span>Replace Kazz widget with Twitch chat</span><input class="twitch-enabled" type="checkbox" role="switch" ${s.twitchEnabled ? 'checked' : ''}></label>
      <p class="muted" style="font-size:12px">Swaps Kazz’s floating mascot for a live Twitch chat screen reacting to your roleplay in real time.</p>
      <div class="tier-card">
        <label class="field" style="margin-top:0">Update every <output class="twitch-interval-value">${s.twitchInterval}</output> seconds<input class="twitch-interval" type="range" min="5" max="180" step="1" value="${s.twitchInterval}"></label>
        <div class="segments twitch-interval-presets" aria-label="Interval presets">${[[5, '5s'], [15, '15s'], [30, '30s'], [60, '60s']].map(([sec, label]) => `<button type="button" data-tw-sec="${sec}" aria-pressed="${s.twitchInterval === sec}">${label}</button>`).join('')}</div>
        <label class="check" style="margin:12px 0 2px"><input class="twitch-on-message" type="checkbox" role="switch" ${s.twitchTriggerOnMessage ? 'checked' : ''}>React immediately to new roleplay messages</label>
      </div>
      <details class="tweak-group">
        <summary>Stream vibe & screen size</summary>
        <fieldset style="margin-top:4px"><legend>Chat vibe</legend><div class="segments">${moodList.map(([key, label]) => `<button type="button" data-tw-mood="${key}" aria-pressed="${s.twitchMood === key}">${label}</button>`).join('')}</div></fieldset>
        <fieldset style="margin-bottom:6px"><legend>Screen widget size</legend><div class="segments">${sizePresets.map(([w, h, label]) => `<button type="button" data-tw-w="${w}" data-tw-h="${h}" aria-pressed="${s.twitchWidth === w && s.twitchHeight === h}">${label}</button>`).join('')}</div><small>Drag the screen widget’s header to move or bottom-right corner to resize freely.</small></fieldset>
      </details>
      <div class="row" style="margin-top:12px"><button class="primary save-twitch" type="submit" data-mutate>Save preferences</button><button type="button" class="twitch-burst" ${s.twitchEnabled ? '' : 'disabled'}>React now</button><button type="button" class="quiet-btn twitch-clear" data-mutate>Clear chat</button></div>
    </form>
    <div class="twitch-preview-box">
      <div class="twitch-preview-head"><span>STREAM LOG PREVIEW</span><span>${messages.length} lines</span></div>
      <div class="twitch-preview-feed">${messages.slice(-12).map(renderTwitchMessageHTML).join('') || '<span class="muted">No stream chat yet. Enable the widget and close this menu (or tap React now).</span>'}</div>
    </div>`;

  let mood: TwitchMood = s.twitchMood;
  let width = s.twitchWidth, height = s.twitchHeight;
  const intervalInput = body.querySelector<HTMLInputElement>('.twitch-interval')!;
  const intervalOut = body.querySelector<HTMLElement>('.twitch-interval-value')!;
  const read = (): Partial<Settings> => ({
    twitchEnabled: body.querySelector<HTMLInputElement>('.twitch-enabled')!.checked,
    twitchInterval: Number(intervalInput.value),
    twitchTriggerOnMessage: body.querySelector<HTMLInputElement>('.twitch-on-message')!.checked,
    twitchMood: mood,
    twitchWidth: width,
    twitchHeight: height,
  });

  intervalInput.addEventListener('input', () => {
    const val = Number(intervalInput.value);
    intervalOut.textContent = String(val);
    body.querySelectorAll<HTMLButtonElement>('[data-tw-sec]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.twSec) === val)));
    onDraft(read());
  });
  body.querySelector('.twitch-enabled')!.addEventListener('change', () => onDraft(read()));
  body.querySelector('.twitch-on-message')!.addEventListener('change', () => onDraft(read()));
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
  body.querySelector('.twitch-burst')!.addEventListener('click', actions.burst);
  body.querySelector('.twitch-clear')!.addEventListener('click', actions.clear);
  body.querySelector('form')!.addEventListener('submit', event => {
    event.preventDefault(); if (ui.busy()) return;
    const next = { ...ui.view().state.settings, ...read() };
    onDraft({});
    void ui.run('settings', { settings: next }, next.twitchEnabled ? 'Twitch chat widget enabled. Close the menu to watch it live.' : 'Kazz mascot restored.');
  });
}
