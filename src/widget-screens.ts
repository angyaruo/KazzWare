import type { SpindleFloatWidgetHandle } from 'lumiverse-spindle-types';
import { draggable } from './drag';
import { resizable, type PanelDimensions } from './resize';
import { createAmbientAudio } from './ambient-audio';
import {
  escapeHTML as e,
  type PhoneMessage,
  type RpgSnapshot,
  type SceneTrack,
  type Settings,
  type View,
  type WidgetMode,
} from './shared';

export const WIDGET_SCREENS_CSS = `
.alt-screen {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 13px;
  border: 1px solid rgba(182, 216, 234, 0.30);
  background: linear-gradient(155deg, rgba(14, 16, 24, 0.94), rgba(7, 8, 13, 0.96));
  backdrop-filter: blur(22px) saturate(1.18);
  -webkit-backdrop-filter: blur(22px) saturate(1.18);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.65), 0 0 22px var(--coral-soft, rgba(255, 88, 102, 0.16));
  color: var(--paper, #eef2f7);
  font: 12.5px/1.44 system-ui, -apple-system, 'Segoe UI', sans-serif;
  overflow: hidden;
  pointer-events: auto;
}
.alt-screen[hidden] { display: none !important; }
.alt-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  background: rgba(18, 21, 31, 0.90);
  border-bottom: 1px solid rgba(255, 255, 255, 0.10);
  cursor: grab;
  touch-action: none;
  user-select: none;
  flex-shrink: 0;
}
.alt-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--coral-soft, rgba(255, 88, 102, 0.18));
  border: 1px solid var(--coral, #ff5866);
  color: var(--coral-bright, #ff7c87);
  font: 800 8.5px/1.1 var(--mono);
  letter-spacing: .06em;
}
.alt-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: 700 11px/1.1 var(--mono);
  letter-spacing: .04em;
  color: #fff;
}
.alt-btns { display: flex; gap: 3px; flex-shrink: 0; }
.alt-btns button {
  width: 24px;
  height: 24px;
  min-height: 24px;
  padding: 0;
  border-radius: 6px;
  font-size: 11.5px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #eef2f7;
}
.alt-btns button:hover:enabled { border-color: var(--coral, #ff5866); color: #fff; box-shadow: none; }
.alt-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 9px 10px;
  scrollbar-width: thin;
}
.alt-foot {
  flex-shrink: 0;
  padding: 6px 8px 5px;
  background: rgba(14, 17, 25, 0.90);
  border-top: 1px solid rgba(255, 255, 255, 0.09);
}
.alt-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font: 500 9.5px/1.2 var(--mono);
  color: var(--muted, #939ead);
}
.alt-resize {
  width: 16px;
  height: 16px;
  min-height: 16px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted, #939ead);
  cursor: nwse-resize;
  touch-action: none;
  display: inline-flex;
  align-items: flex-end;
  justify-content: flex-end;
}

/* KazzPhone DMs */
.ph-feed { display: flex; flex-direction: column; gap: 8px; }
.ph-row { display: flex; gap: 7px; align-items: flex-end; }
.ph-row.own { flex-direction: row-reverse; }
.ph-ava {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font: 800 10px/1 system-ui;
  color: #090a0e;
  flex-shrink: 0;
}
.ph-bubble {
  max-width: 82%;
  padding: 7px 10px;
  border-radius: 12px 12px 12px 4px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.11);
  overflow-wrap: anywhere;
}
.ph-row.own .ph-bubble {
  border-radius: 12px 12px 4px 12px;
  background: var(--coral-soft, rgba(255, 88, 102, 0.18));
  border-color: rgba(255, 88, 102, 0.42);
}
.ph-sender { font-size: 10px; font-weight: 700; margin-bottom: 2px; display: flex; gap: 5px; }
.ph-sender span { color: var(--muted, #939ead); font-weight: 500; }
.ph-form { display: flex; gap: 5px; margin-bottom: 4px; }
.ph-input { flex: 1; min-width: 0; min-height: 30px; height: 30px; margin: 0; padding: 4px 9px; font-size: 12px; border-radius: 999px; }
.ph-send { min-height: 30px; padding: 4px 11px; border-radius: 999px; font-size: 11px; }

/* Scene OST Player */
.ost-card { display: flex; flex-direction: column; gap: 10px; }
.ost-hero { display: flex; gap: 11px; align-items: center; }
.ost-art {
  width: 66px;
  height: 66px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
}
.ost-eq { display: flex; align-items: flex-end; gap: 3px; height: 26px; }
.ost-eq i { width: 4px; border-radius: 2px; background: #fff; height: 9px; opacity: .75; }
.ost-art.playing .ost-eq i:nth-child(1) { animation: ost-bar .7s ease-in-out infinite alternate; }
.ost-art.playing .ost-eq i:nth-child(2) { animation: ost-bar .52s ease-in-out .15s infinite alternate; }
.ost-art.playing .ost-eq i:nth-child(3) { animation: ost-bar .82s ease-in-out .3s infinite alternate; }
.ost-art.playing .ost-eq i:nth-child(4) { animation: ost-bar .6s ease-in-out .08s infinite alternate; }
@keyframes ost-bar { from { height: 5px; } to { height: 24px; } }
.ost-info { min-width: 0; flex: 1; }
.ost-track { font: 800 15px/1.2 system-ui; color: #fff; }
.ost-artist { font-size: 12px; color: var(--ice, #b6d8ea); margin-top: 2px; }
.ost-album { font: 600 10px/1.2 var(--mono); color: var(--muted, #939ead); margin-top: 4px; }
.ost-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.ost-pills span { padding: 3px 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); font: 700 10px var(--mono); }
.ost-liner { padding: 8px 10px; border-radius: 9px; background: rgba(255, 255, 255, 0.04); border-left: 2px solid var(--coral, #ff5866); font-size: 11.5px; color: #dbe2ec; }
.ost-controls { display: flex; gap: 7px; }
.ost-controls button { flex: 1; min-height: 32px; font-size: 12px; }

/* RPG / Dating-Sim HUD */
.rpg-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 8px; }
.rpg-route { font: 800 12.5px/1.2 system-ui; color: #fff; }
.rpg-risk { padding: 2px 7px; border-radius: 4px; background: var(--coral-soft, rgba(255, 88, 102, 0.18)); border: 1px solid var(--coral, #ff5866); font: 800 9.5px var(--mono); color: var(--coral-bright, #ff7c87); }
.rpg-bond { display: flex; justify-content: space-between; align-items: center; padding: 6px 9px; border-radius: 8px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.10); margin-bottom: 9px; font-size: 11.5px; }
.rpg-hearts { letter-spacing: 2px; color: var(--coral-bright, #ff7c87); }
.rpg-stats { display: flex; flex-direction: column; gap: 7px; margin-bottom: 9px; }
.rpg-stat-row { display: flex; justify-content: space-between; font: 700 10.5px/1.1 var(--mono); margin-bottom: 3px; }
.rpg-bar { height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.09); overflow: hidden; }
.rpg-bar > div { height: 100%; border-radius: 999px; transition: width .28s ease; }
.rpg-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
.rpg-chips span { padding: 2px 7px; border-radius: 4px; background: rgba(182, 216, 234, 0.12); border: 1px solid rgba(182, 216, 234, 0.28); font: 700 9.5px var(--mono); color: var(--ice, #b6d8ea); }
.rpg-note { font-size: 11.5px; color: var(--muted, #939ead); border-left: 2px solid var(--ice, #b6d8ea); padding-left: 8px; }
`;

const RESIZE_SVG = `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M11 3v8H3M11 7l-4 4"/></svg>`;

type ScreenPatch = {
  phoneMessages?: PhoneMessage[];
  phoneChannel?: string;
  ostTrack?: SceneTrack | null;
  rpgSnapshot?: RpgSnapshot | null;
};

type Options = {
  widget: SpindleFloatWidgetHandle;
  phoneEl: HTMLElement;
  ostEl: HTMLElement;
  rpgEl: HTMLElement;
  petButton: HTMLElement;
  visible(): boolean;
  hasChat(): boolean;
  settings(): Settings | undefined;
  rpc<T>(action: string, data?: Record<string, unknown>): Promise<T>;
  openMenu(tab?: 'home' | 'twitch'): void;
  saveDimensions(dims: PanelDimensions): void;
  onPatch?(patch: ScreenPatch): void;
  error(text: string): void;
};

export function createScreenWidgets(options: Options) {
  const { widget, phoneEl, ostEl, rpgEl, petButton } = options;
  const audio = createAmbientAudio();

  phoneEl.innerHTML = `
    <header class="alt-header" role="button" tabindex="0" aria-label="Move KazzPhone widget"><span class="alt-tag">KAZZPHONE</span><span class="alt-title ph-channel">Cast Backstage</span><div class="alt-btns"><button class="ph-pause" type="button" title="Pause">⏸</button><button class="ph-burst" type="button" title="New texts">↻</button><button class="ph-cfg" type="button" title="Settings">⚙</button><button class="ph-open" type="button" title="Menu">◱</button></div></header>
    <div class="alt-body ph-log" role="log" aria-label="Backstage cast group chat"></div>
    <footer class="alt-foot">
      <form class="ph-form"><input class="ph-input" type="text" maxlength="280" placeholder="Text cast backstage…" aria-label="Send backstage DM"><button class="primary ph-send" type="submit">Send</button></form>
      <div class="alt-meta-row"><span class="ph-status">Standby</span><button class="alt-resize ph-resize" type="button" aria-label="Resize widget">${RESIZE_SVG}</button></div>
    </footer>`;

  ostEl.innerHTML = `
    <header class="alt-header" role="button" tabindex="0" aria-label="Move Scene OST widget"><span class="alt-tag">SCENE OST</span><span class="alt-title">ADAPTIVE DECK</span><div class="alt-btns"><button class="ost-burst" type="button" title="Refresh soundtrack">↻</button><button class="ost-cfg" type="button" title="Settings">⚙</button><button class="ost-open" type="button" title="Menu">◱</button></div></header>
    <div class="alt-body ost-body"></div>
    <footer class="alt-foot"><div class="alt-meta-row"><span class="ost-status">Ready</span><button class="alt-resize ost-resize" type="button" aria-label="Resize widget">${RESIZE_SVG}</button></div></footer>`;

  rpgEl.innerHTML = `
    <header class="alt-header" role="button" tabindex="0" aria-label="Move RPG HUD widget"><span class="alt-tag">SCENE HUD</span><span class="alt-title">ROUTE RADAR</span><div class="alt-btns"><button class="rpg-burst" type="button" title="Scan scene">↻</button><button class="rpg-cfg" type="button" title="Settings">⚙</button><button class="rpg-open" type="button" title="Menu">◱</button></div></header>
    <div class="alt-body rpg-body"></div>
    <footer class="alt-foot"><div class="alt-meta-row"><span class="rpg-status">Standby</span><button class="alt-resize rpg-resize" type="button" aria-label="Resize widget">${RESIZE_SVG}</button></div></footer>`;

  const screens = [phoneEl, ostEl, rpgEl];
  const drags = screens.map(el => draggable(el.querySelector<HTMLElement>('.alt-header')!, widget));
  let lastSize: PanelDimensions | undefined;
  let phoneMsgs: PhoneMessage[] = [];
  let phoneChannel = 'Cast Backstage';
  let ostTrack: SceneTrack | null = null;
  let rpgSnap: RpgSnapshot | null = null;
  let pausedPhone = false;
  let phoneInFlight = false;
  let ostInFlight = false;
  let rpgInFlight = false;
  let phoneTimer: ReturnType<typeof setTimeout> | undefined;
  let eventTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  let epoch = 0;

  const currentMode = (): WidgetMode => {
    const s = options.settings();
    if (s?.workshopOnly) return 'mascot';
    return s?.widgetMode ?? (s?.twitchEnabled ? 'twitch' : 'mascot');
  };
  const hasConnection = () => !!options.settings()?.connectionId;

  const boundsFn = () => {
    const vh = window.visualViewport?.height || window.innerHeight;
    const pos = widget.getPosition();
    return {
      minWidth: Math.min(240, window.innerWidth - 16),
      minHeight: Math.min(220, vh - 24),
      maxWidth: Math.max(240, Math.min(480, window.innerWidth - Math.max(8, pos.x) - 8)),
      maxHeight: Math.max(220, Math.min(580, vh - Math.max(8, pos.y) - 8)),
    };
  };
  const onResizeDims = (dims: PanelDimensions, committed: boolean) => {
    lastSize = dims;
    widget.setSize(dims.width, dims.height);
    if (committed) options.saveDimensions(dims);
  };
  const onResetDims = () => {
    lastSize = { width: 300, height: 360 };
    widget.setSize(300, 360);
    options.saveDimensions(lastSize);
  };
  const resizers = ['.ph-resize', '.ost-resize', '.rpg-resize'].map((sel, i) =>
    resizable(screens[i].querySelector<HTMLElement>(sel)!, widget, () => ({ width: lastSize?.width ?? options.settings()?.twitchWidth ?? 300, height: lastSize?.height ?? options.settings()?.twitchHeight ?? 360 }), boundsFn, onResizeDims, onResetDims),
  );
  screens.forEach(el => {
    el.addEventListener('pointerdown', ev => ev.stopPropagation());
    el.querySelectorAll('.alt-header button').forEach(b => b.addEventListener('pointerdown', ev => ev.stopPropagation()));
  });

  function syncSize() {
    const m = currentMode();
    if (m === 'mascot' || m === 'twitch' || !options.hasChat()) return;
    const s = options.settings();
    const vh = window.visualViewport?.height || window.innerHeight;
    const w = Math.max(Math.min(240, window.innerWidth - 16), Math.min(lastSize?.width ?? s?.twitchWidth ?? 300, window.innerWidth - 16));
    const h = Math.max(200, Math.min(lastSize?.height ?? s?.twitchHeight ?? 360, vh - 24));
    widget.setSize(w, h);
    const pos = widget.getPosition();
    widget.moveTo(Math.max(8, Math.min(pos.x, window.innerWidth - w - 8)), Math.max(8, Math.min(pos.y, vh - h - 8)));
  }

  function renderPhone() {
    phoneEl.querySelector('.ph-channel')!.textContent = phoneChannel;
    const log = phoneEl.querySelector<HTMLElement>('.ph-log')!;
    if (!phoneMsgs.length) {
      log.innerHTML = `<div class="muted" style="text-align:center;padding:18px 8px">${hasConnection() ? 'Tap ↻ to summon behind-the-scenes cast texts.' : 'Choose a connection in Settings first.'}</div>`;
    } else {
      log.innerHTML = `<div class="ph-feed">${phoneMsgs.map(m => {
        const init = (m.sender.trim()[0] || '?').toUpperCase();
        const bg = m.color || '#b6d8ea';
        return `<div class="ph-row ${m.own ? 'own' : ''}">
          <div class="ph-ava" style="background:${bg}">${e(init)}</div>
          <div class="ph-bubble">
            <div class="ph-sender" style="color:${m.own ? '#ff7c87' : bg}">${e(m.sender)}${m.handle ? `<span>${e(m.handle)}</span>` : ''}</div>
            <div>${e(m.text)}</div>
          </div>
        </div>`;
      }).join('')}</div>`;
      log.scrollTop = log.scrollHeight;
    }
    const status = phoneEl.querySelector('.ph-status')!;
    status.textContent = phoneInFlight ? 'Typing…' : pausedPhone ? 'Paused' : `Every ${options.settings()?.phoneInterval ?? 30}s`;
    phoneEl.querySelector<HTMLButtonElement>('.ph-pause')!.textContent = pausedPhone ? '▶' : '⏸';
  }

  function renderOst() {
    const body = ostEl.querySelector<HTMLElement>('.ost-body')!;
    const playing = audio.isPlaying();
    if (!ostTrack) {
      body.innerHTML = `<div class="muted" style="text-align:center;padding:24px 10px">${hasConnection() ? 'Tap ↻ to score the current roleplay beat.' : 'Choose a connection in Settings first.'}</div>`;
    } else {
      const accent = ostTrack.accent || '#ff5866';
      body.innerHTML = `<div class="ost-card">
        <div class="ost-hero">
          <div class="ost-art ${playing ? 'playing' : ''}" style="background:radial-gradient(circle at 25% 25%, ${accent}, #11131c 75%)">
            <div class="ost-eq"><i></i><i></i><i></i><i></i></div>
          </div>
          <div class="ost-info">
            <div class="ost-track">${e(ostTrack.title)}</div>
            <div class="ost-artist">${e(ostTrack.artist)}</div>
            <div class="ost-album">${e(ostTrack.album)}</div>
          </div>
        </div>
        <div class="ost-pills"><span>${e(ostTrack.mood)}</span><span>${ostTrack.bpm} BPM</span><span>${playing ? 'SYNTH ON' : 'MUTED'}</span></div>
        <div class="ost-liner">${e(ostTrack.commentary)}</div>
        <div class="ost-controls">
          <button type="button" class="primary ost-audio-toggle">${playing ? '⏹ Stop ambient synth' : '▶ Play ambient synth'}</button>
        </div>
      </div>`;
      body.querySelector('.ost-audio-toggle')!.addEventListener('click', () => {
        if (audio.isPlaying()) audio.stop();
        else audio.start(ostTrack?.mood || 'atmospheric', ostTrack?.bpm || 110);
        renderOst();
      });
    }
    ostEl.querySelector('.ost-status')!.textContent = ostInFlight ? 'Composing scene track…' : ostTrack ? `${ostTrack.mood} · ${ostTrack.bpm} BPM` : 'Ready';
  }

  function renderRpg() {
    const body = rpgEl.querySelector<HTMLElement>('.rpg-body')!;
    if (!rpgSnap) {
      body.innerHTML = `<div class="muted" style="text-align:center;padding:24px 10px">${hasConnection() ? 'Tap ↻ to inspect route, bond & danger meters.' : 'Choose a connection in Settings first.'}</div>`;
    } else {
      const hearts = rpgSnap.affinityHearts ?? 3;
      const heartStr = `${'♥'.repeat(hearts)}${'♡'.repeat(Math.max(0, 5 - hearts))}`;
      body.innerHTML = `
        <div class="rpg-top"><span class="rpg-route">${e(rpgSnap.route)}</span><span class="rpg-risk">${e(rpgSnap.risk)}</span></div>
        ${rpgSnap.affinityName ? `<div class="rpg-bond"><b>${e(rpgSnap.affinityName)}</b><span class="rpg-hearts">${heartStr}</span></div>` : ''}
        <div class="rpg-stats">${rpgSnap.stats.map(st => `<div><div class="rpg-stat-row"><span>${e(st.label)}</span><span>${st.value}%</span></div><div class="rpg-bar"><div style="width:${st.value}%;background:${st.color || '#ff5866'}"></div></div></div>`).join('')}</div>
        ${rpgSnap.chips.length ? `<div class="rpg-chips">${rpgSnap.chips.map(c => `<span>[${e(c)}]</span>`).join('')}</div>` : ''}
        <div class="rpg-note">${e(rpgSnap.statusNote)}</div>`;
    }
    rpgEl.querySelector('.rpg-status')!.textContent = rpgInFlight ? 'Scanning scene…' : rpgSnap ? `${rpgSnap.route}` : 'Standby';
  }

  function schedulePhone() {
    clearTimeout(phoneTimer);
    if (destroyed || currentMode() !== 'phone' || pausedPhone || !hasConnection() || !options.visible() || document.hidden) return;
    const ms = Math.max(10, options.settings()?.phoneInterval ?? 30) * 1000;
    phoneTimer = setTimeout(() => { void burst('phone', 'periodic'); }, ms);
  }

  async function burst(mode: 'phone' | 'ost' | 'rpg', reason: 'periodic' | 'message' | 'manual' = 'manual', messageId?: string) {
    if (destroyed || !options.hasChat() || !hasConnection()) return;
    const reqEpoch = epoch;
    if (mode === 'phone') {
      if (phoneInFlight) return;
      phoneInFlight = true; renderPhone();
      try {
        const res = await options.rpc<{ channel: string; messages: PhoneMessage[] } | null>('phoneTick', { reason, ...(messageId ? { messageId } : {}) });
        if (destroyed || reqEpoch !== epoch || !res) return;
        phoneChannel = res.channel || phoneChannel;
        const seen = new Set(phoneMsgs.map(m => m.id));
        for (const m of res.messages) if (!seen.has(m.id)) phoneMsgs = [...phoneMsgs.slice(-79), m];
        options.onPatch?.({ phoneChannel, phoneMessages: phoneMsgs.slice(-20) });
        renderPhone();
      } catch (err) {
        if (!destroyed && reqEpoch === epoch) options.error(`KazzPhone: ${(err as Error).message}`);
      } finally {
        if (reqEpoch === epoch) { phoneInFlight = false; renderPhone(); schedulePhone(); }
      }
      return;
    }
    if (mode === 'ost') {
      if (ostInFlight) return;
      ostInFlight = true; renderOst();
      try {
        const track = await options.rpc<SceneTrack | null>('ostTick');
        if (destroyed || reqEpoch !== epoch || !track) return;
        ostTrack = track;
        options.onPatch?.({ ostTrack });
        audio.update(track.mood, track.bpm);
        renderOst();
      } catch (err) {
        if (!destroyed && reqEpoch === epoch) options.error(`Scene OST: ${(err as Error).message}`);
      } finally {
        if (reqEpoch === epoch) { ostInFlight = false; renderOst(); }
      }
      return;
    }
    if (rpgInFlight) return;
    rpgInFlight = true; renderRpg();
    try {
      const snap = await options.rpc<RpgSnapshot | null>('rpgTick');
      if (destroyed || reqEpoch !== epoch || !snap) return;
      rpgSnap = snap;
      options.onPatch?.({ rpgSnapshot: snap });
      renderRpg();
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.error(`RPG HUD: ${(err as Error).message}`);
    } finally {
      if (reqEpoch === epoch) { rpgInFlight = false; renderRpg(); }
    }
  }

  phoneEl.querySelector('.ph-pause')!.addEventListener('click', () => {
    pausedPhone = !pausedPhone;
    if (pausedPhone) clearTimeout(phoneTimer); else schedulePhone();
    renderPhone();
  });
  phoneEl.querySelector('.ph-burst')!.addEventListener('click', () => { void burst('phone', 'manual'); });
  ostEl.querySelector('.ost-burst')!.addEventListener('click', () => { void burst('ost', 'manual'); });
  rpgEl.querySelector('.rpg-burst')!.addEventListener('click', () => { void burst('rpg', 'manual'); });
  for (const el of screens) {
    el.querySelector('[class$="-cfg"]')!.addEventListener('click', () => options.openMenu('twitch'));
    el.querySelector('[class$="-open"]')!.addEventListener('click', () => options.openMenu('home'));
  }

  phoneEl.querySelector('.ph-form')!.addEventListener('submit', async ev => {
    ev.preventDefault();
    const inp = phoneEl.querySelector<HTMLInputElement>('.ph-input')!;
    const text = inp.value.trim();
    if (!text || destroyed || !options.hasChat()) return;
    inp.value = '';
    const reqEpoch = epoch;
    try {
      const res = await options.rpc<{ channel: string; messages: PhoneMessage[] }>('phoneSay', { text });
      if (destroyed || reqEpoch !== epoch || !res) return;
      phoneChannel = res.channel || phoneChannel;
      const seen = new Set(phoneMsgs.map(m => m.id));
      for (const m of res.messages) if (!seen.has(m.id)) phoneMsgs = [...phoneMsgs.slice(-79), m];
      renderPhone();
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.error((err as Error).message);
    }
  });

  function sync(view?: View) {
    const mode = currentMode();
    const active = options.hasChat();
    petButton.hidden = !active || mode !== 'mascot';
    phoneEl.hidden = !active || mode !== 'phone';
    ostEl.hidden = !active || mode !== 'ost';
    rpgEl.hidden = !active || mode !== 'rpg';
    if (mode !== 'ost' && audio.isPlaying()) audio.stop();

    if (view) {
      lastSize = { width: view.state.settings.twitchWidth, height: view.state.settings.twitchHeight };
      phoneMsgs = view.state.phoneMessages || [];
      phoneChannel = view.state.phoneChannel || 'Cast Backstage';
      ostTrack = view.state.ostTrack ?? null;
      rpgSnap = view.state.rpgSnapshot ?? null;
      if (ostTrack && audio.isPlaying()) audio.update(ostTrack.mood, ostTrack.bpm);
    }

    if (mode === 'phone') {
      syncSize(); renderPhone();
      if (!phoneMsgs.length && !phoneInFlight && !pausedPhone && hasConnection() && options.visible()) void burst('phone', 'periodic');
      else schedulePhone();
    } else {
      clearTimeout(phoneTimer); phoneTimer = undefined;
    }
    if (mode === 'ost') {
      syncSize(); renderOst();
      if (!ostTrack && !ostInFlight && hasConnection() && options.visible()) void burst('ost', 'periodic');
    }
    if (mode === 'rpg') {
      syncSize(); renderRpg();
      if (!rpgSnap && !rpgInFlight && hasConnection() && options.visible()) void burst('rpg', 'periodic');
    }
  }

  return {
    sync,
    syncSize,
    burst,
    onStoryActivity(messageId?: string) {
      const m = currentMode();
      if (m !== 'phone' || pausedPhone || !options.settings()?.phoneTriggerOnMessage || !hasConnection() || document.hidden) return;
      clearTimeout(eventTimer);
      eventTimer = setTimeout(() => { void burst('phone', 'message', messageId); }, 160);
    },
    reset() {
      ++epoch;
      clearTimeout(phoneTimer); clearTimeout(eventTimer);
      phoneInFlight = false; ostInFlight = false; rpgInFlight = false;
      phoneMsgs = []; ostTrack = null; rpgSnap = null; pausedPhone = false;
      audio.stop();
      void options.rpc('cancelWidget').catch(() => {});
      renderPhone(); renderOst(); renderRpg();
    },
    destroy() {
      destroyed = true; ++epoch;
      clearTimeout(phoneTimer); clearTimeout(eventTimer);
      drags.forEach(d => d.destroy());
      resizers.forEach(r => r.destroy());
      audio.destroy();
    },
  };
}
