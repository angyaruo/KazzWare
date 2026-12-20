import { frontendIdentity, nativeIdentity, STARTUP_DELAYS } from './identity';
import { typingBubble } from './typing-bubble';
import { mountChat, paintChatStream, CHAT_CSS, type ChatStream } from './chat-ui';
import type { SpindleFrontendContext, SpindleSandboxFrameHandle } from 'lumiverse-spindle-types';
import cover from '../assets/kazz-cover.png';
import { mascotLayout } from './mascot-layout';
import { renderFeatureControls } from './feature-controls';
import { icon } from './icons';
import perched from '../assets/kazz-perched.png';
import working from '../assets/kazz-working.png';
import listening from '../assets/kazz-listening.png';
import wink from '../assets/kazz-wink.png';
import curled from '../assets/kazz-curled.png';
import { CHANNEL, escapeHTML as e, object, slopHits, type GalleryPage, type Message, type Range, type Reply, type Settings, type ThemeName, type View, type WidgetMode } from './shared';
import { galleryHTML } from './gallery';
import { CSS } from './style';
import { FONT_CSS } from './fonts';
import { THEME_LIST, applyThemeVars } from './themes';
import { messageInView } from './message-targeting';
import { draggable } from './drag';
import { resizable, type PanelDimensions } from './resize';
import { positioned, openBeside } from './float-position';
import { commentary } from './commentary';
import { mountMerger, renderTimeline, STORY_CSS, type StoryUI } from './story-ui';
import { nativeRange } from './native-selection';
import { selectionPrompt } from './selection-prompt';
import { inlineGallery } from './inline-gallery';
import { createTwitchController, renderTwitchMessageHTML, renderTwitchTab, TWITCH_CSS } from './twitch-ui';
import { createScreenWidgets, WIDGET_SCREENS_CSS } from './widget-screens';
import { createToysController, renderArcadeTab } from './toys-ui';

type Tab = 'home' | 'edit' | 'slop' | 'chat' | 'gallery' | 'twitch' | 'arcade' | 'notebook' | 'settings' | 'timeline' | 'swipes' | 'commentary' | 'naming';
type Realm = 'toolkit' | 'playground';
type SizePreset = 'compact' | 'standard' | 'wide';

const SIZE_PRESETS: Record<SizePreset, PanelDimensions> = {
  compact: { width: 390, height: 530 },
  standard: { width: 450, height: 620 },
  wide: { width: 580, height: 720 },
};
const PRESET_ORDER: SizePreset[] = ['compact', 'standard', 'wide'];
const SIZE_STORAGE_KEY = 'kazzware:panel-size';
const REALM_STORAGE_KEY = 'kazzware:realm';

const TOOLKIT_TABS: Tab[] = ['chat', 'edit', 'timeline', 'swipes', 'slop', 'notebook', 'naming'];
const PLAYGROUND_TABS: Tab[] = ['gallery', 'twitch', 'arcade', 'commentary'];

const TAB_LABELS: Record<Tab, string> = {
  home: '← Home',
  chat: 'Chat',
  edit: 'Editor',
  timeline: 'Summary+',
  swipes: 'Swipes',
  slop: 'De-slop',
  notebook: 'Notebook',
  naming: 'Names',
  gallery: 'Gallery',
  twitch: 'Screens',
  arcade: 'Arcade',
  commentary: 'Commentary',
  settings: 'Settings',
};

function readSavedRealm(): Realm {
  try {
    return window.localStorage?.getItem(REALM_STORAGE_KEY) === 'playground' ? 'playground' : 'toolkit';
  } catch {
    return 'toolkit';
  }
}

function writeSavedRealm(realm: Realm) {
  try { window.localStorage?.setItem(REALM_STORAGE_KEY, realm); } catch { /* Ignore restricted storage. */ }
}

const HALO_SVG = `<svg class="hud-halo-svg" viewBox="0 0 240 240" aria-hidden="true">
  <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,.11)" stroke-width="1" stroke-dasharray="3 6"/>
  <circle cx="120" cy="120" r="88" fill="none" stroke="rgba(182,216,234,.20)" stroke-width="1"/>
  <path d="M44 74 A90 90 0 0 1 196 74" fill="none" stroke="rgba(255,88,102,.48)" stroke-width="1.3"/>
  <path d="M52 174 A90 90 0 0 0 188 174" fill="none" stroke="rgba(255,88,102,.32)" stroke-width="1"/>
  <path d="M6 120h16M218 120h16M120 4v10" fill="none" stroke="rgba(255,88,102,.45)" stroke-width="1"/>
  <circle cx="44" cy="74" r="2.5" fill="#eef2f7"/>
  <circle cx="196" cy="74" r="2.5" fill="#ff5866"/>
  <circle cx="32" cy="120" r="2" fill="#b6d8ea"/>
  <circle cx="208" cy="120" r="2" fill="#b6d8ea"/>
  <circle cx="52" cy="174" r="2.2" fill="#ff5866"/>
  <circle cx="188" cy="174" r="2.2" fill="#eef2f7"/>
</svg>`;

const RESIZE_SVG = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M11 3v8H3M11 7l-4 4"/></svg>`;

function readSavedSize(): { preset: SizePreset; custom?: PanelDimensions } {
  try {
    const raw = window.localStorage?.getItem(SIZE_STORAGE_KEY);
    if (!raw) return { preset: 'standard' };
    const parsed = JSON.parse(raw) as { preset?: string; width?: number; height?: number };
    const preset: SizePreset = parsed.preset === 'compact' || parsed.preset === 'wide' ? parsed.preset : 'standard';
    if (typeof parsed.width === 'number' && typeof parsed.height === 'number' && Number.isFinite(parsed.width) && Number.isFinite(parsed.height)) {
      return { preset, custom: { width: parsed.width, height: parsed.height } };
    }
    return { preset };
  } catch {
    return { preset: 'standard' };
  }
}

function writeSavedSize(preset: SizePreset, custom?: PanelDimensions) {
  try {
    window.localStorage?.setItem(SIZE_STORAGE_KEY, JSON.stringify(custom ? { preset, ...custom } : { preset }));
  } catch { /* Ignore restricted storage. */ }
}

export function setup(ctx: SpindleFrontendContext): () => void {
  const stateAPI = ctx.state;
  if (!stateAPI) return startupNotice(ctx, 'Update Lumiverse to 1.3.0 or newer and reload. KazzWare needs the frontend state API.');
  let client = '';
  let startup: AbortController | undefined;
  let connectionError = '';
  let sequence = 0;
  const nextId = () => `${client}:${++sequence}`;
  const disposers: (() => void)[] = [];
  let binding = ''; let chatId: string | null = null;
  let destroyed = false; let opened = false; let tab: Tab = 'home'; let view: View | undefined;
  let target: Message | undefined; let range: Range | undefined; let selectionRequest = 0;
  let following = true; let picking = false; let followTimer: ReturnType<typeof setTimeout> | undefined; let autoPending = ''; let autoToken = 0;
  let marked: Element | null = null; let hovered: Element | null = null;
  let chatStream: ChatStream | undefined;
  let direction = ''; let askDraft = ''; let slopDraft: string | undefined; let settingsDraft: Settings | undefined;
  let timelineShown = 30; let commentaryDraft: Partial<Settings> = {}, namingDraft: Partial<Settings> = {}, twitchDraft: Partial<Settings> = {};
  let expandSettingsTuning = false;
  let pageId = ''; let frame: SpindleSandboxFrameHandle | undefined; let status = 'Open a chat to wake Kazz.'; let error = false; let busy = 0;

  const savedSize = readSavedSize();
  let realm: Realm = readSavedRealm();
  let sizePreset: SizePreset = savedSize.preset;
  let customSize: PanelDimensions | undefined = savedSize.custom;

  const pending = new Map<string, { resolve: (result: unknown) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout>; stream?: (stream: NonNullable<Reply['stream']>) => void }>();
  let mascot: ReturnType<typeof positioned>;
  try {
    mascot = positioned(ctx.ui.createFloatWidget({ width: 110, height: 110, initialPosition: { x: Math.max(0, window.innerWidth - 125), y: Math.max(0, window.innerHeight - 245) }, snapToEdge: false, chromeless: true, touchScrollMode: 'native', tooltip: 'KazzWare · your in-chat accomplice' }), 110, 110);
  } catch (error) {
    if (!(error instanceof Error && error.message.includes('PERMISSION_DENIED:ui_panels'))) throw error;
    return startupNotice(ctx, 'Grant KazzWare the UI Panels permission in Extensions, then restart KazzWare and refresh Lumiverse.');
  }
  const initialDims = customSize ?? SIZE_PRESETS[sizePreset];
  let panelWidth = Math.min(initialDims.width, window.innerWidth - 16);
  let panelHeight = Math.min(initialDims.height, window.innerHeight - 24);
  const panel = positioned(ctx.ui.createFloatWidget({ width: panelWidth, height: panelHeight, initialPosition: { x: Math.max(8, window.innerWidth - panelWidth - 24), y: 12 }, snapToEdge: false, chromeless: true, touchScrollMode: 'native', tooltip: 'KazzWare' }), panelWidth, panelHeight);
  // Font faces live in the document so they resolve inside both shadow roots.
  const fontStyle = document.createElement('style'); fontStyle.dataset.kazzwareFont = ''; fontStyle.textContent = FONT_CSS + `
    /* Lumiverse wraps a float root in content + widget divs. Scope this to our
       marked panel only; transparent gaps must reach the native chat. */
    div:has(> div > [data-kazzware-surface]), div:has(> [data-kazzware-surface]) { pointer-events:none!important; touch-action:auto!important; box-shadow:none!important }
    [data-kazzware-target] { outline:1.5px dashed rgba(182,216,234,.78)!important; outline-offset:-3px }
    [data-kazzware-candidate] { outline:2px solid #ff5866!important; outline-offset:-3px; cursor:crosshair!important }
  `;
  document.head.append(fontStyle); disposers.push(() => fontStyle.remove());
  for (const widget of [mascot, panel]) { widget.root.style.width = '100%'; widget.root.style.height = '100%'; }
  panel.root.dataset.kazzwareSurface = '';
  panel.root.style.pointerEvents = 'none';
  panel.root.style.userSelect = 'text';
  panel.root.style.touchAction = 'pan-y';

  const petRoot = mascot.root.attachShadow({ mode: 'open' });
  petRoot.innerHTML = `<style>${CSS}${TWITCH_CSS}${WIDGET_SCREENS_CSS}</style><button class="mascot" aria-label="Open KazzWare"><img draggable="false" alt="Kazz, a silver-haired cyber-scorpion companion"><span class="dot"></span></button><section class="twitch-screen" aria-label="Live Twitch chat" hidden></section><section class="alt-screen phone-screen" aria-label="KazzPhone backstage group chat" hidden></section><section class="alt-screen ost-screen" aria-label="Scene OST player" hidden></section><section class="alt-screen rpg-screen" aria-label="RPG scene radar" hidden></section>`;
  const petButton = petRoot.querySelector('button')!; const petImage = petRoot.querySelector('img')!;
  const twitchScreen = petRoot.querySelector<HTMLElement>('.twitch-screen')!;
  const phoneScreen = petRoot.querySelector<HTMLElement>('.phone-screen')!;
  const ostScreen = petRoot.querySelector<HTMLElement>('.ost-screen')!;
  const rpgScreen = petRoot.querySelector<HTMLElement>('.rpg-screen')!;

  const root = panel.root.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}${STORY_CSS}${CHAT_CSS}${TWITCH_CSS}</style><section class="shell" data-screen="home" aria-label="KazzWare">
    <header class="top">
      <div class="title" role="button" tabindex="0" aria-label="Move KazzWare menu; drag or use arrow keys" title="Drag to move · arrow keys also work">
        <div class="brand-line"><span class="hazard" aria-hidden="true">☣</span><span class="brand">KAZZWARE<em>.exe</em></span><span class="badge">FRIENDLY MALWARE</span></div>
        <time class="system-clock"></time>
        <div class="chat-name"></div>
      </div>
      <div class="top-actions">
        <button class="hud-btn hud-resize" aria-label="Cycle window size" title="Cycle window size">${icon('resize')}</button>
        <button class="hud-btn quick-settings" aria-label="Connection settings" title="Settings">${icon('settings')}</button>
        <button class="hud-btn icon close" aria-label="Close KazzWare" title="Close">×</button>
      </div>
    </header>
    <nav aria-label="KazzWare sections"></nav>
    <main class="body"></main>
    <footer class="status" role="status" aria-live="polite">
      <span></span>
      <button class="cancel-pick" hidden>Cancel pick</button>
      <button class="cancel" hidden>Stop</button>
      <button class="resize-handle" type="button" aria-label="Resize KazzWare window; drag corner or use arrow keys" title="Drag corner to resize · double-click to reset">${RESIZE_SVG}</button>
    </footer>
  </section>`;

  const clock = root.querySelector<HTMLTimeElement>('.system-clock')!;
  const tickClock = () => {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = now.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  tickClock();
  const clockTimer = setInterval(() => { if (opened) tickClock(); }, 1000);
  disposers.push(() => clearInterval(clockTimer));

  const body = root.querySelector<HTMLElement>('.body')!;
  const nav = root.querySelector('nav')!;
  const statusBox = root.querySelector<HTMLElement>('.status')!;
  const resizeHandle = root.querySelector<HTMLButtonElement>('.resize-handle')!;
  const resizePresetBtn = root.querySelector<HTMLButtonElement>('.hud-resize')!;

  const launcher = mascotLayout(mascot, petButton, petImage, () => view?.state.settings);
  const petDrag = draggable(petButton, mascot, launcher.settled);
  const panelDrag = draggable(root.querySelector<HTMLElement>('.title')!, panel);
  const panelResize = resizable(
    resizeHandle,
    panel,
    () => ({ width: panelWidth, height: panelHeight }),
    () => {
      const vh = window.visualViewport?.height || window.innerHeight;
      const pos = panel.getPosition();
      return {
        minWidth: Math.min(330, window.innerWidth - 16),
        minHeight: Math.min(380, vh - 24),
        maxWidth: Math.max(330, Math.min(760, window.innerWidth - Math.max(8, pos.x) - 8)),
        maxHeight: Math.max(380, Math.min(860, vh - Math.max(8, pos.y) - 8)),
      };
    },
    (dims, committed) => {
      customSize = dims;
      panelWidth = dims.width;
      panelHeight = dims.height;
      panel.setSize(dims.width, dims.height);
      if (committed) {
        writeSavedSize(sizePreset, customSize);
        notify(`Window resized to ${dims.width}×${dims.height}.`);
        if (tab === 'settings') render();
      }
    },
    () => {
      customSize = undefined;
      sizePreset = 'standard';
      writeSavedSize(sizePreset);
      resize();
      notify('Window size reset to Standard.');
      if (tab === 'settings') render();
    },
  );
  let artDrags: ReturnType<typeof draggable>[] = [];
  disposers.push(() => { petDrag.destroy(); panelDrag.destroy(); panelResize.destroy(); for (const drag of artDrags) drag.destroy(); });

  body.addEventListener('pointerdown', event => event.stopPropagation());
  nav.addEventListener('pointerdown', event => event.stopPropagation());

  const notify = (text: string, failed = false) => { status = text; error = failed; paintStatus(); };
  function paintStatus() {
    statusBox.querySelector('span')!.textContent = status; statusBox.classList.toggle('error', error);
    thinker.sync();
    petButton.classList.toggle('busy', busy > 0);
    if (tab === 'home') {
      const hero = body.querySelector<HTMLImageElement>('.orbit-kazz');
      const coreTag = body.querySelector<HTMLElement>('.hud-core-tag');
      if (hero) hero.src = busy > 0 ? working : perched;
      if (coreTag) { coreTag.textContent = busy > 0 ? 'SYS // PROCESSING' : realm === 'playground' ? 'SYS // PLAYGROUND' : 'SYS // WORKSHOP'; coreTag.classList.toggle('busy', busy > 0); }
    }
    mascot.setVisible(!!chatId && !opened);
    (statusBox.querySelector('.cancel-pick') as HTMLButtonElement).hidden = !picking;
    (statusBox.querySelector('.cancel') as HTMLButtonElement).hidden = busy === 0;
    resizePresetBtn.title = `Window size: ${customSize ? `${panelWidth}×${panelHeight}` : sizePreset} (click to cycle)`;
    body.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('[data-mutate],.pick-message,.follow-target,.messages').forEach(control => {
      control.disabled = busy > 0 || (control.matches('.merge-now') && body.querySelectorAll('.merge-form input:checked').length < 2) || (control.matches('.assess-future') && !view?.state.settings.spoilersEnabled);
    });
  }

  function rpc<T = unknown>(action: string, data: Record<string, unknown> = {}, stream?: (stream: NonNullable<Reply['stream']>) => void): Promise<T> {
    if (destroyed) return Promise.reject(new Error('KazzWare closed.'));
    if (!client || !binding || (!view && action !== 'bind' && action !== 'cancel')) return Promise.reject(new Error('KazzWare is still connecting.'));
    const id = nextId();
    const request = { channel: CHANNEL, client, binding, chatId, id, action, data };
    return new Promise<T>((resolve, reject) => {
      const delays = action === 'bind' && chatId ? [...STARTUP_DELAYS] : [610_000];
      function send() {
        const delay = delays.shift();
        if (!delay) {
          pending.delete(id);
          reject(new Error(action === 'bind' ? 'Lumiverse did not answer. Check your connection and try again.' : 'Kazz did not receive a response. Reload to check completed changes.'));
          return;
        }
        const timer = setTimeout(send, delay);
        pending.set(id, { resolve: result => resolve(result as T), reject, timer, stream });
        try { ctx.sendToBackend(request); }
        catch (error) { clearTimeout(timer); pending.delete(id); reject(error); }
      }
      send();
    });
  }

  disposers.push(ctx.onBackendMessage(payload => {
    let reply: Reply; try { reply = object(payload) as unknown as Reply; } catch { return; }
    if (reply.channel !== CHANNEL || reply.client !== client || reply.binding !== binding || destroyed) return;
    const request = pending.get(reply.id); if (!request) return;
    if (reply.stream) { request.stream?.(reply.stream); return; }
    if (reply.progress) { notify(reply.progress); return; }
    clearTimeout(request.timer); pending.delete(reply.id);
    reply.ok ? request.resolve(reply.result) : request.reject(new Error(reply.error || 'KazzWare request failed.'));
  }));

  async function run(action: string, data: Record<string, unknown> = {}, success = 'Done. Your changes are saved.', stream?: (stream: NonNullable<Reply['stream']>) => void) {
    if (action === 'settings' && !(data.settings as Settings)?.commentaryEnabled) chatter.pause();
    const origin = binding; busy++; paintStatus(); notify('Working…');
    try {
      const result = await rpc<View | null>(action, data, stream);
      if (origin !== binding || destroyed) return false;
      if (action === 'ask') { chatStream = undefined; thinker.sync(); }
      if (result) { view = result; await refreshTarget(); if (origin !== binding) return false; render(); }
      notify(success); return true;
    } catch (err) {
      if (origin === binding && !destroyed) {
        if (action === 'ask') { chatStream = undefined; thinker.sync(); }
        notify(err instanceof Error ? err.message : 'Something went wrong.', true);
        if (action === 'bind') { connectionError = status; render(); return false; }
        try { const refreshed = await rpc<View>('load'); if (origin === binding) { view = refreshed; await refreshTarget(); if (origin === binding) render(); } } catch { /* Preserve the original error. */ }
      }
      return false;
    } finally { if (origin === binding) { busy = Math.max(0, busy - 1); paintStatus(); scheduleFollow(); } }
  }

  async function refreshTarget() {
    if (!target) return;
    const origin = binding, id = target.id;
    try {
      const current = await rpc<Message>('message', { messageId: id });
      if (origin === binding && target?.id === id && (current.content !== target.content || current.swipe_id !== target.swipe_id)) {
        if (range) { target = undefined; range = undefined; direction = ''; }
        else target = current;
      }
    } catch { if (origin === binding && target?.id === id) { target = undefined; range = undefined; } }
  }

  function applySizePreset(preset: SizePreset) {
    sizePreset = preset;
    customSize = undefined;
    writeSavedSize(sizePreset);
    resize();
    if (tab === 'settings') render();
    paintStatus();
  }

  function setRealm(next: Realm) {
    const allowed: Realm = view?.state.settings.workshopOnly ? 'toolkit' : next;
    realm = allowed;
    writeSavedRealm(allowed);
  }

  function renderNav() {
    const workshopOnly = !!view?.state.settings.workshopOnly;
    const list = realm === 'playground' && !workshopOnly ? PLAYGROUND_TABS : TOOLKIT_TABS;
    const other: Realm = realm === 'toolkit' ? 'playground' : 'toolkit';
    const realmBtn = workshopOnly
      ? ''
      : `<button class="nav-realm" type="button" data-switch-realm="${other}" title="${other === 'playground' ? 'Switch to Playground (Fun & FX)' : 'Switch to Toolkit (Chat & Craft)'}">${other === 'playground' ? 'Playground ⚡' : 'Toolkit 🛠'}</button>`;
    nav.innerHTML = [`<button data-tab="home">${TAB_LABELS.home}</button>`, ...list.map(key => `<button data-tab="${key}">${TAB_LABELS[key]}</button>`), `<button data-tab="settings">${TAB_LABELS.settings}</button>`, realmBtn].join('');
  }

  function show(next: Tab = tab) {
    if (view?.state.settings.workshopOnly && PLAYGROUND_TABS.includes(next)) {
      next = 'home';
      setRealm('toolkit');
      notify('Disable Workshop-only mode in Settings to open Playground features.');
    } else if (TOOLKIT_TABS.includes(next)) {
      setRealm('toolkit');
    } else if (PLAYGROUND_TABS.includes(next)) {
      setRealm('playground');
    }
    const changed = next !== tab;
    stopPicking();
    tab = next;
    tickClock();
    resize();
    const screenActive = !view?.state.settings.workshopOnly && (view?.state.settings.twitchEnabled || (view?.state.settings.widgetMode && view.state.settings.widgetMode !== 'mascot'));
    const launcherWidth = screenActive ? (mascot.root.offsetWidth || view!.state.settings.twitchWidth) : launcher.width();
    if (!opened) openBeside(mascot, panel, panelWidth, panelHeight, launcherWidth);
    opened = true;
    panel.setVisible(!!chatId);
    render();
    if (changed) body.scrollTop = 0;
    scheduleFollow();
  }

  function hide() {
    panelDrag.cancel(); panelResize.cancel(); for (const drag of artDrags) drag.cancel();
    stopPicking(); opened = false; invalidateSelection(); clearTimeout(followTimer);
    markTarget(); panel.setVisible(false); paintStatus();
    twitch.sync(view);
    screens.sync(view);
    toys.sync(view);
    const mode = view?.state.settings.workshopOnly ? 'mascot' : (view?.state.settings.widgetMode ?? (view?.state.settings.twitchEnabled ? 'twitch' : 'mascot'));
    if (mode === 'twitch') petRoot.querySelector<HTMLElement>('.twitch-open')?.focus();
    else if (mode === 'phone') petRoot.querySelector<HTMLElement>('.ph-open')?.focus();
    else if (mode === 'ost') petRoot.querySelector<HTMLElement>('.ost-open')?.focus();
    else if (mode === 'rpg') petRoot.querySelector<HTMLElement>('.rpg-open')?.focus();
    else petButton.focus();
  }

  petButton.addEventListener('click', () => opened ? hide() : show());
  root.querySelector('.close')!.addEventListener('click', hide);
  root.querySelector('.quick-settings')!.addEventListener('click', () => show('settings'));
  resizePresetBtn.addEventListener('click', () => {
    const next = customSize ? 'standard' : PRESET_ORDER[(PRESET_ORDER.indexOf(sizePreset) + 1) % PRESET_ORDER.length];
    applySizePreset(next);
    notify(`Window size: ${next}.`);
  });
  root.querySelector('.cancel-pick')!.addEventListener('click', () => { stopPicking(); notify('Pick cancelled. Your previous target is unchanged.'); scheduleFollow(); });
  root.querySelector('.cancel')!.addEventListener('click', () => { void rpc('cancel').catch(() => {}); notify('Stopping…'); });
  nav.addEventListener('click', ev => {
    const button = (ev.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.switchRealm) { setRealm(button.dataset.switchRealm as Realm); show('home'); return; }
    if (button.dataset.tab) show(button.dataset.tab as Tab);
  });
  root.addEventListener('keydown', ev => { if ((ev as KeyboardEvent).key === 'Escape') hide(); });

  const inputAction = ctx.ui.registerInputBarAction({ id: 'kazzware-open', label: 'KazzWare', subtitle: 'Your in-chat accomplice', iconUrl: cover });
  disposers.push(inputAction.onClick(() => show())); disposers.push(() => inputAction.destroy());

  function resetWidgetPosition() {
    petDrag.cancel(); panelDrag.cancel(); panelResize.cancel(); for (const drag of artDrags) drag.cancel();
    launcher.reset();
    const screenActive = !view?.state.settings.workshopOnly && (view?.state.settings.twitchEnabled || (view?.state.settings.widgetMode && view.state.settings.widgetMode !== 'mascot'));
    if (screenActive && view) {
      const vh = window.visualViewport?.height || window.innerHeight;
      mascot.moveTo(Math.max(8, window.innerWidth - view.state.settings.twitchWidth - 24), Math.max(8, vh - view.state.settings.twitchHeight - 24));
      twitch.syncSize(); screens.syncSize();
    }
    panel.moveTo(Math.max(8, window.innerWidth - panelWidth - 24), 24);
    hide(); notify(screenActive ? 'Floating widget screen reset.' : 'Kazz is back beside the chat.');
  }

  if (ctx.registerMessageAction) {
    const action = ctx.registerMessageAction({ id: 'kazzware-edit', label: 'Send to Kazz', onClick: id => { void selectMessage(id); } });
    disposers.push(() => action.destroy());
  }

  async function selectMessage(id: string, highlighted = '', automatic = false) {
    if (busy || !chatId || !view || (automatic && (!following || picking))) return;
    const destination: Tab = picking && ['swipes', 'timeline'].includes(tab) ? tab : 'edit';
    if (!automatic) {
      stopPicking(); pinTarget();
      if (target?.id !== id) { target = undefined; range = undefined; direction = ''; show(destination); notify('Fetching the selected message…'); }
    }
    const origin = binding, sequence = ++selectionRequest;
    try {
      const message = await rpc<Message>('message', { messageId: id });
      if (origin !== binding || sequence !== selectionRequest || destroyed || busy || (automatic && (!following || !opened || picking))) return;
      if (target?.id !== id) direction = '';
      target = message; range = highlighted ? nativeRange(message.content, highlighted) : undefined;
      if (highlighted && !range) { target = undefined; show(destination); notify('Cannot match this highlight uniquely. Select a smaller passage in the native message.', true); return; }
      if (automatic) { if (['edit', 'swipes'].includes(tab)) render(); paintTarget(); paintStatus(); return; }
      show(destination); paintTarget();
      body.querySelector<HTMLButtonElement>('.pick-message')?.focus();
      notify(range ? 'Only the highlighted native text will change.' : 'Message selected. Edits apply immediately; Undo stays available.');
    } catch (err) { if (origin === binding && sequence === selectionRequest && !destroyed) notify((err as Error).message, true); }
  }

  function markTarget() {
    marked?.removeAttribute('data-kazzware-target'); marked = null;
    if (opened && ['edit', 'swipes', 'timeline'].includes(tab) && !picking && target && ctx.dom.findMessageElement) {
      marked = ctx.dom.findMessageElement(target.id); marked?.setAttribute('data-kazzware-target', '');
    }
  }
  function paintTarget() {
    const description = target ? `#${target.index_in_chat + 1} · ${target.name}` : 'No message in view';
    body.querySelectorAll<HTMLElement>('.target-name').forEach(el => { el.textContent = description; el.dataset.messageId = target?.id || ''; });
    body.querySelectorAll<HTMLButtonElement>('.follow-target').forEach(el => { el.textContent = following ? '◎ Following' : '⌖ Pinned'; el.title = following ? 'Following message in view · click to pin' : 'Target pinned · click to follow view'; el.setAttribute('aria-pressed', String(following)); });
    markTarget();
  }
  function invalidateSelection() { ++selectionRequest; ++autoToken; autoPending = ''; }
  function pinTarget() { following = false; invalidateSelection(); clearTimeout(followTimer); paintTarget(); }
  function scheduleFollow() {
    markTarget();
    clearTimeout(followTimer);
    if (!opened || !view || !following || busy || picking || destroyed || !ctx.dom.listMessageElements) return;
    followTimer = setTimeout(() => {
      if (!opened || !following || busy || picking || destroyed) return;
      const id = messageInView(ctx.dom); markTarget();
      if (!id) { invalidateSelection(); target = undefined; range = undefined; if (['edit', 'swipes'].includes(tab)) render(); paintTarget(); return; }
      if (autoPending && autoPending !== id) invalidateSelection();
      if (id === target?.id || id === autoPending) return;
      autoPending = id;
      const token = ++autoToken;
      void selectMessage(id, '', true).finally(() => { if (token === autoToken) autoPending = ''; });
    }, 220);
  }
  function stopPicking() {
    picking = false; root.querySelector('.shell')!.classList.remove('picking');
    hovered?.removeAttribute('data-kazzware-candidate'); hovered = null; paintStatus(); markTarget();
  }
  function startPicking() {
    if (busy) return;
    invalidateSelection(); clearTimeout(followTimer); picking = true;
    root.querySelector('.shell')!.classList.add('picking'); markTarget();
    notify('Tap a message in the chat. Esc cancels.');
    (root.querySelector('.cancel-pick') as HTMLButtonElement).focus();
  }
  function targetControls() {
    return `<div class="target-tools"><div class="target-readout"><span class="target-name"></span><span>TARGET</span></div><div class="row"><button class="pick-message">↖ Pick</button><button class="follow-target" aria-pressed="${following}"></button></div></div>`;
  }
  function wireTargetControls() {
    button('.pick-message', startPicking);
    button('.follow-target', () => {
      if (busy) return;
      if (following) { pinTarget(); notify('Target pinned. Scroll wherever you like.'); }
      else { following = true; direction = ''; range = undefined; invalidateSelection(); render(); scheduleFollow(); notify('Following the message in view. Edit directions pin it automatically.'); }
    });
    paintTarget();
  }

  const ownEvent = (event: Event) => event.composedPath().includes(panel.root) || event.composedPath().includes(mascot.root) || event.composedPath().some(node => node instanceof Element && node.hasAttribute('data-kazzware-owned'));
  const pickClick = (event: MouseEvent) => {
    if (!picking || ownEvent(event) || !(event.target instanceof Element)) return;
    const id = ctx.dom.getMessageId(event.target); if (!id) return;
    event.preventDefault(); event.stopImmediatePropagation();
    void selectMessage(id);
  };
  const hoverPick = (event: PointerEvent) => {
    if (!picking) return;
    const id = !ownEvent(event) && event.target instanceof Element ? ctx.dom.getMessageId(event.target) : null;
    const element = id && ctx.dom.findMessageElement ? ctx.dom.findMessageElement(id) : null;
    if (hovered !== element) { hovered?.removeAttribute('data-kazzware-candidate'); hovered = element; hovered?.setAttribute('data-kazzware-candidate', ''); }
  };
  const cancelPick = (event: KeyboardEvent) => { if (picking && event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); stopPicking(); notify('Pick cancelled.'); scheduleFollow(); } };
  const nativeScroll = (event: Event) => { if (!ownEvent(event)) scheduleFollow(); };
  document.addEventListener('click', pickClick, true); document.addEventListener('pointermove', hoverPick, true);
  document.addEventListener('keydown', cancelPick, true); document.addEventListener('scroll', nativeScroll, true);
  const observer = new window.MutationObserver(() => { scheduleFollow(); syncGallery(); }); observer.observe(document.body, { childList: true, subtree: true });
  disposers.push(() => {
    clearTimeout(followTimer); observer.disconnect(); marked?.removeAttribute('data-kazzware-target'); hovered?.removeAttribute('data-kazzware-candidate');
    document.removeEventListener('click', pickClick, true); document.removeEventListener('pointermove', hoverPick, true);
    document.removeEventListener('keydown', cancelPick, true); document.removeEventListener('scroll', nativeScroll, true);
  });

  const inline = inlineGallery(ctx.dom, id => rpc<GalleryPage | null>('page', { pageId: id }), async data => {
    if (busy) return false;
    return run('react', data, 'Saved in your fictional fandom.');
  });
  function syncGallery() { inline.sync(view?.state.pages || [], !!view?.state.settings.galleryEnabled && !view?.state.settings.workshopOnly && !!chatId); }
  disposers.push(() => inline.clear());
  const chatter = commentary(ctx, mascot.root, { settings: () => view?.state.settings, enabled: () => !!view?.state.settings.commentaryEnabled && !view?.state.settings.workshopOnly && !!chatId, chatId: () => chatId, visible: () => !!chatId && !opened && !chatStream, rpc, error: text => notify(text, true) });
  disposers.push(() => chatter.destroy());
  const thinker = typingBubble(ctx, mascot.root, { active: () => !!chatStream, visible: () => !!chatId && !opened, width: () => view?.state.settings.commentaryWidth });
  disposers.push(() => thinker.destroy());
  let liveTwitchMessages: import('./shared').TwitchMessage[] = [];
  const saveScreenDims = (dims: PanelDimensions) => {
    if (!view) return;
    void run('settings', { settings: { ...view.state.settings, twitchWidth: dims.width, twitchHeight: dims.height } }, `Screen widget resized to ${dims.width}×${dims.height}.`);
  };
  const twitch = createTwitchController({
    widget: mascot,
    screen: twitchScreen,
    petButton,
    vtuberAvatar: curled,
    visible: () => !!chatId && !opened,
    hasChat: () => !!chatId,
    settings: () => view?.state.settings,
    rpc,
    openMenu(nextTab = 'home') { show(nextTab); },
    saveDimensions: saveScreenDims,
    onUpdate(messages) {
      liveTwitchMessages = messages;
      if (tab === 'twitch') {
        const feed = body.querySelector('.twitch-preview-feed');
        const count = body.querySelector('.twitch-preview-head span:last-child');
        if (feed) { feed.innerHTML = messages.slice(-12).map(renderTwitchMessageHTML).join('') || '<span class="muted">No stream chat yet.</span>'; feed.scrollTop = feed.scrollHeight; }
        if (count) count.textContent = `${messages.length} lines`;
      }
    },
    error: text => notify(text, true),
  });
  disposers.push(() => twitch.destroy());
  const screens = createScreenWidgets({
    widget: mascot,
    phoneEl: phoneScreen,
    ostEl: ostScreen,
    rpgEl: rpgScreen,
    petButton,
    visible: () => !!chatId && !opened,
    hasChat: () => !!chatId,
    settings: () => view?.state.settings,
    rpc,
    openMenu(nextTab = 'home') { show(nextTab); },
    saveDimensions: saveScreenDims,
    onPatch(patch) {
      if (!view) return;
      if (patch.phoneChannel !== undefined) view.state.phoneChannel = patch.phoneChannel;
      if (patch.phoneMessages) view.state.phoneMessages = patch.phoneMessages;
      if (patch.ostTrack !== undefined) view.state.ostTrack = patch.ostTrack;
      if (patch.rpgSnapshot !== undefined) view.state.rpgSnapshot = patch.rpgSnapshot;
    },
    error: text => notify(text, true),
  });
  disposers.push(() => screens.destroy());
  const toys = createToysController({
    ctx,
    hasChat: () => !!chatId,
    opened: () => opened,
    settings: () => view?.state.settings,
    rpc,
    openArcade() { show('arcade'); },
    notify,
    refreshView(patch) {
      if (view && patch) {
        if (patch.newsItems) view.state.newsItems = patch.newsItems;
        if (patch.trophies) view.state.trophies = patch.trophies;
        if (patch.choices) view.state.choices = patch.choices;
        if (patch.ostTrack !== undefined) view.state.ostTrack = patch.ostTrack;
        if (patch.rpgSnapshot !== undefined) view.state.rpgSnapshot = patch.rpgSnapshot;
        if (patch.ostTrack !== undefined || patch.rpgSnapshot !== undefined) screens.sync(view);
      }
      if (tab === 'arcade') render();
    },
  });
  disposers.push(() => toys.destroy());
  const applyTheme = (theme: ThemeName = 'coral') => {
    applyThemeVars(panel.root, theme);
    applyThemeVars(mascot.root, theme);
    document.querySelectorAll('[data-kazzware-owned]').forEach(el => applyThemeVars(el, theme));
    toys.applyTheme(theme);
  };
  const prompt = selectionPrompt(ctx.dom, {
    available: () => !!chatId && !!view && !busy && !destroyed && !picking,
    load: id => rpc<Message>('message', { messageId: id }), pin: pinTarget,
    open(message, selectedRange, text) { target = message; range = selectedRange; direction = text; pinTarget(); show('edit'); },
    async edit(message, selectedRange, text) {
      target = message; range = selectedRange; direction = text; pinTarget();
      const previousUndo = view?.state.undo.at(-1)?.id;
      const ok = await run('edit', { messageId: message.id, expected: message.content, swipe: message.swipe_id, direction: text, mode: 'reform', range: selectedRange }, 'Selection edited. Undo is available.');
      const latest = view?.state.undo.at(-1);
      return { ok, undoId: ok && latest?.id !== previousUndo ? latest?.id : undefined, error: status };
    },
    undo: id => run('undo', { undoId: id }, 'Undone. Original wording restored.'),
  });
  disposers.push(() => prompt.destroy());

  const resize = (event?: Event) => {
    panel.setFullscreen(false);
    const targetDims = customSize ?? SIZE_PRESETS[sizePreset];
    const desiredHeight = tab === 'home' && !customSize ? Math.min(targetDims.height, 438) : targetDims.height;
    const vh = window.visualViewport?.height || window.innerHeight;
    const width = Math.max(Math.min(330, window.innerWidth - 16), Math.min(targetDims.width, window.innerWidth - 16));
    const height = Math.max(160, Math.min(desiredHeight, vh - 24));
    panelWidth = width; panelHeight = height; panel.setSize(width, height); launcher.sync(!!event); twitch.syncSize(); screens.syncSize();
    const pos = panel.getPosition();
    panel.moveTo(Math.max(8, Math.min(pos.x, window.innerWidth - width - 8)), Math.max(8, Math.min(pos.y, vh - height - 8)));
    scheduleFollow();
  };
  window.addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize);
  disposers.push(() => { window.removeEventListener('resize', resize); window.visualViewport?.removeEventListener('resize', resize); });
  const heartbeat = setInterval(() => { if (view) void rpc('heartbeat').catch(() => {}); }, 45_000); disposers.push(() => clearInterval(heartbeat));

  async function connect() {
    const attempt = new AbortController();
    startup = attempt;
    notify('Connecting to this chat…');
    try {
      if (!client) {
        const id = nativeIdentity(ctx) ?? await frontendIdentity(ctx, attempt.signal);
        if (attempt.signal.aborted) return;
        client = id;
      }
      binding = nextId();
      await run('bind', {}, 'Kazz is here. Pick a message or ask a favor.');
    } catch (err) {
      if (attempt.signal.aborted) return;
      connectionError = err instanceof Error ? err.message : 'Could not connect to Lumiverse.';
      notify(connectionError, true);
      render();
    } finally {
      if (startup === attempt) startup = undefined;
    }
  }

  function changeChat(value: unknown) {
    const next = value && typeof value === 'object' && 'chatId' in value ? (value as { chatId: string | null }).chatId : null;
    if (next === chatId && (view || startup)) return;
    startup?.abort();
    connectionError = '';
    prompt.reset(); chatter.reset(); twitch.reset(); screens.reset(); toys.reset(); liveTwitchMessages = []; inline.clear(); petDrag.cancel(); panelDrag.cancel(); panelResize.cancel();
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(new Error('Chat changed.')); } pending.clear();
    stopPicking(); following = true; invalidateSelection(); clearTimeout(followTimer);
    binding = ''; chatId = next; view = undefined; target = undefined; range = undefined; direction = ''; askDraft = ''; chatStream = undefined; slopDraft = undefined; settingsDraft = undefined; pageId = ''; timelineShown = 30; commentaryDraft = {}; namingDraft = {}; twitchDraft = {}; busy = 0;
    frame?.destroy(); frame = undefined; mascot.setVisible(!!chatId); panel.setVisible(!!chatId && opened); inputAction.setEnabled(!!chatId);
    render();
    if (chatId) void connect();
    else {
      if (client) { binding = nextId(); void rpc('bind').catch(() => {}); }
      notify('Open a chat to wake Kazz.');
    }
  }
  disposers.push(stateAPI.subscribe('chat.active', changeChat));
  disposers.push(ctx.events.on('GENERATION_ENDED', payload => {
    const event = payload as { chatId?: string; messageId?: string; generationType?: string; error?: unknown };
    if (event.chatId === chatId && !view?.state.settings.workshopOnly && view?.state.settings.galleryEnabled && event.messageId && event.generationType === 'normal' && !event.error) void run('tick', { messageId: event.messageId, generationType: event.generationType }, 'Peanut Gallery is up to date.');
  }));

  const storyUI: StoryUI = {
    view: () => view!, target: () => target, busy: () => busy > 0, pin: pinTarget, run, rpc, notify,
    jump(id) { const element = ctx.dom.findMessageElement?.(id); if (element) element.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); else notify('That source is not mounted. Scroll back in the native chat to find it.', true); },
  };
  const autoStory = (id: string, countNew: boolean) => {
    if (!chatId || !view || ![view.state.settings.autoName, view.state.settings.timelineAuto, view.state.settings.spoilersEnabled].some(Boolean)) return;
    void run('storyTick', { messageId: id, countNew }, 'Kazz’s story notes are up to date.');
  };
  disposers.push(ctx.events.on('MESSAGE_SENT', payload => { const event = payload as { chatId?: string; message?: Message }; if (event.chatId === chatId && event.message?.content.trim()) { autoStory(event.message.id, true); if (!view?.state.settings.workshopOnly) { twitch.onStoryActivity(event.message.id); screens.onStoryActivity(event.message.id); } } }));
  disposers.push(ctx.events.on('GENERATION_ENDED', payload => { const event = payload as { chatId?: string; messageId?: string; generationType?: string; error?: unknown }; if (event.chatId === chatId && event.messageId && !event.error && ['normal', 'continue', 'regenerate', 'swipe', 'impersonate'].includes(event.generationType || 'normal')) { autoStory(event.messageId, event.generationType === 'normal' || event.generationType === 'impersonate'); if (!view?.state.settings.workshopOnly) { twitch.onStoryActivity(event.messageId); screens.onStoryActivity(event.messageId); toys.onStoryActivity(event.messageId); } } }));
  for (const eventName of ['MESSAGE_SWIPED', 'SWIPE_EDITED', 'MESSAGE_EDITED'] as const) disposers.push(ctx.events.on(eventName, payload => { const event = payload as { chatId?: string; message?: Message }; if (event.chatId === chatId && event.message?.content.trim()) { autoStory(event.message.id, false); if (!view?.state.settings.workshopOnly) { twitch.onStoryActivity(event.message.id); screens.onStoryActivity(event.message.id); } } }));

  function button(selector: string, handler: () => void) { body.querySelector(selector)?.addEventListener('click', handler); }
  function heading(code: string, title: string, tag: string) {
    return `<div class="section-head"><div>${code ? `<div class="eyebrow">${code}</div>` : ''}<h2>${title}</h2></div>${tag ? `<span class="badge">${tag}</span>` : ''}</div>`;
  }

  function render() {
    body.onclick = null; body.onkeydown = null;
    if (view?.state.settings.workshopOnly) {
      realm = 'toolkit';
      if (PLAYGROUND_TABS.includes(tab)) tab = 'home';
    }
    resize();
    for (const drag of artDrags) drag.destroy(); artDrags = [];
    syncGallery(); chatter.sync();
    frame?.destroy(); frame = undefined;
    markTarget();
    const shell = root.querySelector<HTMLElement>('.shell')!;
    shell.dataset.screen = tab;
    shell.dataset.realm = realm;
    root.querySelector('.chat-name')!.textContent = view?.chatName || 'Current chat';
    renderNav();
    nav.querySelectorAll('button').forEach(b => {
      const active = b.dataset.tab === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-current', active ? 'page' : 'false');
      if (active && typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    if (!view) {
      body.innerHTML = connectionError
        ? `<div class="empty"><p role="alert">${e(connectionError)}</p><button type="button" class="primary retry-bind">Reconnect</button></div>`
        : '<p class="empty">Connecting to this chat…</p>';
      button('.retry-bind', () => changeChat({ chatId }));
      twitch.sync(undefined); screens.sync(undefined); toys.sync(undefined); paintStatus(); return;
    }
    applyTheme(view.state.settings.theme);
    launcher.sync();
    twitch.sync(view);
    screens.sync(view);
    toys.sync(view);
    if (tab === 'home') renderHome();
    if (tab === 'edit') renderEditor();
    if (tab === 'slop') renderSlop();
    if (tab === 'chat') renderChat();
    if (tab === 'gallery') renderGallery();
    if (tab === 'twitch') renderTwitchTab(body, storyUI, twitchDraft, draft => { twitchDraft = draft; }, {
      burst: (mode?: WidgetMode) => {
        if (mode === 'phone' || mode === 'ost' || mode === 'rpg') void screens.burst(mode, 'manual');
        else twitch.burst('manual');
      },
      clear: (clearTarget?: 'twitch' | 'phone') => {
        if (clearTarget === 'phone') void run('phoneClear', {}, 'KazzPhone chat cleared.');
        else void run('twitchClear', {}, 'Twitch stream chat cleared.');
      },
      liveMessages: () => liveTwitchMessages.length ? liveTwitchMessages : view!.state.twitchMessages,
    });
    if (tab === 'arcade') renderArcadeTab(body, storyUI, toys);
    if (tab === 'notebook') renderNotebook();
    if (tab === 'settings') renderSettings();
    if (tab === 'commentary') renderFeatureControls(body, storyUI, tab, commentaryDraft, draft => { commentaryDraft = draft; });
    if (tab === 'naming') renderFeatureControls(body, storyUI, tab, namingDraft, draft => { namingDraft = draft; });
    if (tab === 'swipes') { body.innerHTML = heading('REWRITE TOOL', 'Swipe merger', '') + targetControls(); wireTargetControls(); mountMerger(body, storyUI); body.querySelector('details')!.open = true; }
    if (tab === 'timeline') { renderTimeline(body, storyUI, timelineShown, () => { timelineShown += 30; render(); }); body.insertAdjacentHTML('afterbegin', targetControls()); wireTargetControls(); }
    if (!['home', 'chat'].includes(tab)) { const sheet = document.createElement('div'); sheet.className = 'workbench'; sheet.append(...Array.from(body.childNodes)); body.append(sheet); }
    body.querySelectorAll<HTMLImageElement>('.orbit-kazz,.chat-perch img,.off-duty').forEach(art => { art.draggable = false; art.style.pointerEvents = 'auto'; art.style.cursor = 'grab'; artDrags.push(draggable(art, panel)); });
    paintTarget(); paintStatus();
  }

  function renderHome() {
    const s = view!.state.settings;
    const workshopOnly = !!s.workshopOnly;
    if (workshopOnly) realm = 'toolkit';
    const fxCount = [s.tickerEnabled, s.trophiesEnabled, s.choicesEnabled].filter(Boolean).length;
    const shard = (key: Tab, label: string, tier: 'tier-core' | 'tier-tool' | 'tier-tweak', opts?: { iconKey?: string; light?: boolean; on?: boolean; presetMode?: WidgetMode }) => {
      const ico = icon(opts?.iconKey || key);
      const lightHTML = opts?.light ? `<i class="feature-light ${opts.on ? 'on' : ''}" aria-label="${opts.on ? 'On' : 'Off'}"></i>` : '';
      const modeAttr = opts?.presetMode ? ` data-preset-mode="${opts.presetMode}"` : '';
      return `<button class="shard ${tier} shard-${key}" data-go="${key}"${modeAttr}><span class="shard-ico">${ico}</span><span class="shard-label">${label}</span>${lightHTML}</button>`;
    };

    const realmSwitch = workshopOnly
      ? `<div class="realm-switch-wrap"><div class="realm-workshop-badge"><span>🛠 WORKSHOP ONLY · FUN HIDDEN</span><button type="button" class="quiet-btn realm-cfg">Settings</button></div></div>`
      : `<div class="realm-switch-wrap"><div class="realm-switch" role="group" aria-label="KazzWare mode"><button type="button" class="realm-pill" data-realm="toolkit" aria-pressed="${realm === 'toolkit'}">🛠 Toolkit</button><button type="button" class="realm-pill" data-realm="playground" aria-pressed="${realm === 'playground'}">⚡ Playground</button></div></div>`;

    const leftWing = realm === 'playground'
      ? [
          shard('gallery', 'Gallery', 'tier-core', { light: true, on: s.galleryEnabled }),
          shard('twitch', 'Twitch Chat', 'tier-core', { light: true, on: s.widgetMode === 'twitch', presetMode: 'twitch' }),
          shard('twitch', 'KazzPhone', 'tier-tool', { iconKey: 'phone', light: true, on: s.widgetMode === 'phone', presetMode: 'phone' }),
        ].join('')
      : [
          shard('edit', 'Editor', 'tier-core'),
          shard('swipes', 'Swipes', 'tier-tool'),
          shard('slop', 'De-slop', 'tier-tool'),
        ].join('');

    const rightWing = realm === 'playground'
      ? [
          shard('arcade', 'Arcade', 'tier-core', { light: true, on: fxCount > 0 }),
          shard('twitch', 'Scene OST', 'tier-tool', { iconKey: 'ost', light: true, on: s.widgetMode === 'ost', presetMode: 'ost' }),
          shard('twitch', 'RPG HUD', 'tier-tool', { iconKey: 'rpg', light: true, on: s.widgetMode === 'rpg', presetMode: 'rpg' }),
        ].join('')
      : [
          shard('chat', 'Chat', 'tier-core'),
          shard('timeline', 'Summary+', 'tier-core'),
          shard('notebook', 'Notebook', 'tier-tool'),
        ].join('');

    const dock = realm === 'playground'
      ? [
          shard('commentary', 'Commentary', 'tier-tweak', { light: true, on: s.commentaryEnabled }),
          ...(s.widgetMode !== 'mascot'
            ? [`<button type="button" class="shard tier-tweak shard-restore" data-restore-mascot><span class="shard-ico">↺</span><span class="shard-label">Restore Mascot</span></button>`]
            : []),
        ].join('')
      : [
          shard('naming', 'Chat names', 'tier-tweak', { light: true, on: s.autoName }),
        ].join('');

    const coreLabel = busy > 0 ? 'SYS // PROCESSING' : realm === 'playground' ? 'SYS // PLAYGROUND' : 'SYS // WORKSHOP';
    body.innerHTML = `${realmSwitch}<div class="orbit">
      <div class="hud-halo" aria-hidden="true">${HALO_SVG}</div>
      <div class="hud-wing hud-wing-left">${leftWing}</div>
      <div class="hud-core">
        <img draggable="false" class="orbit-kazz" src="${busy > 0 ? working : perched}" alt="Kazz perched on his mechanical tail">
        <span class="hud-core-tag ${busy > 0 ? 'busy' : ''}">${coreLabel}</span>
      </div>
      <div class="hud-wing hud-wing-right">${rightWing}</div>
      <div class="hud-dock">${dock}</div>
    </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-realm]').forEach(b => b.addEventListener('click', () => {
      setRealm(b.dataset.realm as Realm);
      render();
      paintStatus();
    }));
    body.querySelector('.realm-cfg')?.addEventListener('click', () => show('settings'));
    body.querySelector('[data-restore-mascot]')?.addEventListener('click', () => {
      if (busy > 0) return;
      void run('settings', { settings: { ...s, widgetMode: 'mascot', twitchEnabled: false } }, 'Kazz mascot restored.');
    });
    body.querySelectorAll<HTMLButtonElement>('[data-go]').forEach(b => b.addEventListener('click', () => {
      const preset = b.dataset.presetMode as WidgetMode | undefined;
      if (preset) twitchDraft = { ...twitchDraft, widgetMode: preset, twitchEnabled: preset === 'twitch' };
      show(b.dataset.go as Tab);
    }));
  }

  function renderEditor() {
    body.innerHTML = `${heading('PRECISION EDIT', 'Editor', range ? 'SELECTION' : 'MESSAGE')}${targetControls()}
      <div class="tier-hero">
        ${target ? `${range ? `<div class="range" role="status">✂ Selection · ${range.end - range.start} characters only</div> <button class="quiet-btn clear-range" style="margin-bottom:8px">Use whole message</button>` : '<p class="muted" style="font-size:12px;margin-bottom:8px">Highlight prose directly in the chat to edit just one passage, or rewrite the whole message below.</p>'}
        <label class="field" style="margin-top:0">Your direction<textarea class="direction" placeholder="Shorten this. Keep the tension, lose the weather report.">${e(direction)}</textarea></label>
        <div class="row"><button class="primary apply" data-mutate>Edit now</button><button class="deslop" data-mutate>De-slop now</button></div>
        <small>Edits the same narrative moment unless you ask to advance the plot.</small>` : '<div class="empty" style="margin:0">Pick a native message or highlight a passage in the chat.</div>'}
      </div>
      <h3 style="margin-top:18px">Undo history · latest 20 edits</h3>
      ${[...view!.state.undo].reverse().map(u => `<div class="history"><strong>${e(u.label)}</strong><p>${new Date(u.createdAt).toLocaleString()} · ${u.status === 'prepared' ? 'Recovery record — check current message' : u.status}</p><button class="quiet-btn" data-undo="${e(u.id)}" data-mutate ${u.status === 'undone' ? 'hidden' : ''}>Undo this edit</button></div>`).join('') || '<p class="empty">No Kazz edits in this chat yet.</p>'}`;
    wireTargetControls();
    if (target) {
      body.querySelector<HTMLTextAreaElement>('.direction')!.addEventListener('focus', pinTarget);
      body.querySelector<HTMLTextAreaElement>('.direction')!.addEventListener('input', ev => { pinTarget(); direction = (ev.target as HTMLTextAreaElement).value; });
      button('.clear-range', () => { range = undefined; render(); });
      const edit = (mode: string) => { pinTarget(); if (target) void run('edit', { messageId: target.id, expected: target.content, swipe: target.swipe_id, direction, mode, range }, mode === 'deslop' && !slopHits(range ? target.content.slice(range.start, range.end) : target.content, view!.state.settings.slop, view!.state.settings.wholeWords).length ? 'No banned phrases found.' : 'Edit completed. Undo is below if wording changed.'); };
      button('.apply', () => edit('reform')); button('.deslop', () => edit('deslop'));
    }
    mountMerger(body, storyUI);
    body.querySelectorAll<HTMLButtonElement>('[data-undo]').forEach(b => b.addEventListener('click', () => { void run('undo', { undoId: b.dataset.undo }, 'Undone. Previous wording restored.'); }));
  }

  function renderSlop() {
    body.innerHTML = `${heading('FILTER BLACKLIST', 'De-slop', 'EXACT MATCH')}
      <div class="tier-hero">
        <p class="muted" style="font-size:12px;margin-bottom:8px">One word or phrase per line. Case-insensitive literal matching.</p>
        <label class="field" style="margin-top:0">Banned phrases<textarea class="phrases" style="min-height:210px" maxlength="60300">${e(slopDraft ?? view!.state.settings.slop.join('\n'))}</textarea></label>
        <div class="row"><button class="primary save-slop" data-mutate>Save list</button><button class="scan">Scan selected message</button></div>
      </div>
      <div class="hits field"></div>
      <details class="tweak-group" open>
        <summary>Matching rules</summary>
        <label class="check" style="margin:4px 0 8px"><input class="whole" type="checkbox" ${view!.state.settings.wholeWords ? 'checked' : ''}>Match whole words / phrase boundaries</label>
        <div class="note" style="margin:6px 0 0">De-slop rewrites coherently, then scans the result again. If banned wording remains, the original stays intact.</div>
      </details>`;
    body.querySelector('.phrases')!.addEventListener('input', ev => { slopDraft = (ev.target as HTMLTextAreaElement).value; });
    const phrases = () => body.querySelector<HTMLTextAreaElement>('.phrases')!.value.split(/\r?\n/).map(p => p.trim()).filter(Boolean);
    button('.save-slop', () => { const next = { ...view!.state.settings, slop: phrases(), wholeWords: body.querySelector<HTMLInputElement>('.whole')!.checked }; slopDraft = undefined; void run('settings', { settings: next }, 'Eviction list saved for this chat.'); });
    button('.scan', () => { const hits = target ? slopHits(target.content, phrases(), body.querySelector<HTMLInputElement>('.whole')!.checked) : []; body.querySelector('.hits')!.textContent = !target ? 'Select a message in Editor first.' : hits.length ? hits.map(h => `${h.phrase} × ${h.count}`).join('\n') : 'Clean. No matches in the selected source.'; });
  }

  function renderChat() {
    const conversationId = view!.state.conversation.id;
    mountChat(body, {
      state: view!.state, illustration: listening, draft: askDraft, stream: chatStream,
      busy: () => busy > 0, draftChanged: text => { askDraft = text; },
      saveReplyLength: words => run('replyLength', { words }, words ? `Kazz’s Chat replies: up to ${words} words.` : 'Chat word limit off. The output-token cutoff still applies.'),
      async action(action, data = {}) {
        const origin = binding;
        const ok = await run(action, { ...data, conversationId }, action === 'newConversation' ? (view!.state.turns.length ? 'Fresh chat. Your previous conversation is saved.' : 'Fresh Kazz chat opened.') : action === 'switchConversation' ? 'Saved conversation opened.' : action === 'deleteConversation' ? 'Saved Kazz chat deleted.' : 'This Kazz conversation’s history is cleared.');
        if (ok && origin === binding) { askDraft = ''; if (tab === 'chat') { render(); body.querySelector<HTMLTextAreaElement>('.ask')?.focus(); } }
        return ok;
      },
      submit(text) {
        askDraft = ''; chatStream = { conversationId, user: text, text: '' }; render();
        void run('ask', { text, conversationId }, 'Kazz has replied.', stream => {
          if (stream.conversationId !== conversationId || !chatStream || chatStream.conversationId !== conversationId || typeof stream.text !== 'string' || stream.text.length > 20_000) return;
          chatStream.text = stream.text;
          if (tab === 'chat') paintChatStream(body, chatStream);
        });
      },
    });
  }

  function renderGallery() {
    const state = view!.state; const page = state.pages.find(p => p.id === pageId) || state.pages.at(-1); pageId = page?.id || '';
    const formatOptions = [['random', 'Surprise me'], ['forum', 'Reddit forum'], ['thread', 'Social thread'], ['wiki', 'Fandom wiki'], ['fic', 'AO3 fanfic'], ['video', 'YouTube video']].map(([key, label]) => `<option value="${key}" ${key === state.settings.format ? 'selected' : ''}>${label}</option>`).join('');
    body.innerHTML = `${heading('FICTIONAL FANDOM', 'Peanut Gallery', state.settings.galleryEnabled ? 'ONLINE' : 'PAUSED')}
      <label class="check feature-toggle"><span>Let the fandom comment beneath messages</span><input class="enabled" type="checkbox" role="switch" ${state.settings.galleryEnabled ? 'checked' : ''}></label>
      <div class="row" style="justify-content:space-between;margin-bottom:10px">
        <small style="margin:0">Every ${state.settings.interval} normal replies · ${state.count} / ${state.settings.interval} counted</small>
        <button class="gallery-settings quiet-btn">Configure</button>
      </div>
      <div class="tier-card" style="margin-top:0">
        <div class="story-fields" style="align-items:end">
          <label style="margin:0">Format<select class="gallery-format">${formatOptions}</select></label>
          <button class="primary generate" data-mutate ${state.settings.galleryEnabled ? '' : 'hidden'} style="min-height:40px">Fresh drama</button>
        </div>
        <label class="field" style="margin-bottom:0">Saved pages<select class="pages"><option value="">${state.pages.length ? 'Choose a page…' : 'No pages yet'}</option>${[...state.pages].reverse().map(p => `<option value="${e(p.id)}" ${p.id === pageId ? 'selected' : ''}>${e(p.title)} (${p.format})</option>`).join('')}</select></label>
      </div>
      ${page ? '<div class="holo-feed"><div class="holo-feed-bar"><span>KAZZNET // LOCAL FEED</span><span>● FICTIONAL</span></div><div class="screen"></div></div>' : `<div class="gallery-empty"><img class="off-duty" src="${wink}" alt="Kazz lounging off duty"><p>The internet in your pocket is suspiciously quiet.</p><small>Enable the fandom above and tap Fresh drama.</small></div>`}`;
    body.querySelector('.enabled')!.addEventListener('change', ev => { const galleryEnabled = (ev.target as HTMLInputElement).checked; void run('settings', { settings: { ...state.settings, galleryEnabled } }, galleryEnabled ? 'The fandom is awake.' : 'Peanut Gallery paused. Saved pages remain.'); });
    body.querySelector('.gallery-format')!.addEventListener('change', ev => { const format = (ev.target as HTMLSelectElement).value as Settings['format']; void run('settings', { settings: { ...state.settings, format } }, `Gallery format set to ${format}.`); });
    button('.generate', () => { pageId = ''; void run('gallery', {}, 'Fresh drama has arrived.'); });
    button('.gallery-settings', () => { expandSettingsTuning = true; show('settings'); });
    body.querySelector('.pages')!.addEventListener('change', ev => { pageId = (ev.target as HTMLSelectElement).value; render(); });
    if (page) {
      const framePageId = page.id, origin = binding, screen = body.querySelector('.screen')!;
      void rpc<GalleryPage | null>('page', { pageId: framePageId }).then(fullPage => {
        if (!fullPage || origin !== binding || tab !== 'gallery' || !root.contains(screen)) return;
        frame = ctx.dom.createSandboxFrame({ html: galleryHTML(fullPage), autoResize: false, minHeight: 350, initialHeight: 490, maxHeight: 540 });
        frame.element.title = 'Fictional Peanut Gallery page'; screen.append(frame.element);
        frame.onMessage(payload => {
          let data: Record<string, unknown>; try { data = object(payload); } catch { return; }
          if (!['vote', 'comment'].includes(String(data.kind)) || typeof data.postId !== 'string' || !fullPage.posts.some(p => p.id === data.postId)) return;
          void run('react', { pageId: framePageId, kind: data.kind, postId: data.postId, text: data.text }, 'Saved in your fictional fandom.');
        });
      }).catch(err => { if (origin === binding) notify((err as Error).message, true); });
    }
  }

  function renderNotebook() {
    body.innerHTML = `${heading('ARCHIVE & LORE', 'Notebook', `${view!.state.summaries.length} / 10`)}
      <div class="tier-hero">
        <p class="muted" style="font-size:12px;margin-bottom:10px">Rolling summaries cover the whole chat. Generated lorebooks attach directly to this roleplay in Lumiverse.</p>
        <div class="row"><button class="primary summarize" data-mutate>Summarize chat</button><button class="lorebook" data-mutate>Create lorebook</button></div>
        <small>Long chats require several model calls. Stop cancels unfinished work.</small>
      </div>
      ${[...view!.state.summaries].reverse().map(s => `<details class="history"><summary>${s.messages} messages · ${new Date(s.createdAt).toLocaleString()}</summary><div class="summary">${e(s.text)}</div></details>`).join('') || '<div class="empty">No summaries yet.</div>'}
      <h3 style="margin-top:18px">Created lorebooks</h3>
      ${view!.state.lorebooks.map(b => `<div class="history"><strong>${e(b.name)}</strong><p>ID: ${e(b.id)}</p><small>Manage entries in Lumiverse’s lorebook editor.</small></div>`).join('') || '<p class="empty">No lorebooks created by Kazz yet.</p>'}`;
    button('.summarize', () => { void run('summary', {}, 'Full-chat summary saved in the notebook.'); });
    button('.lorebook', () => { void run('lorebook', {}, 'Lorebook created and attached to this chat.'); });
    const summaries = [...view!.state.summaries].reverse();
    body.querySelectorAll<HTMLDetailsElement>('details').forEach((details, index) => {
      details.addEventListener('toggle', () => {
        if (!details.open) return;
        const origin = binding;
        void rpc<string>('summaryContent', { summaryId: summaries[index].id }).then(text => { if (origin === binding && root.contains(details)) details.querySelector('.summary')!.textContent = text; }).catch(err => { if (origin === binding) notify((err as Error).message, true); });
      });
    });
  }

  function renderSettings() {
    const s = settingsDraft || view!.state.settings;
    const openTuning = expandSettingsTuning;
    expandSettingsTuning = false;
    body.innerHTML = `${heading('SYSTEM CONFIG', 'Settings', 'PER CHAT')}<p class="muted" style="font-size:12px;margin-bottom:10px">Saved separately for each roleplay.</p>
      <div class="tier-hero">
        <label class="field" style="margin:0">Kazz’s connection<select class="connection"><option value="">Choose a connection…</option>${view!.connections.map(c => `<option value="${e(c.id)}" ${c.id === s.connectionId ? 'selected' : ''}>${e(c.name)} · ${e(c.model)}</option>`).join('')}</select></label>
        <small>Your roleplay connection stays separate. Kazz never sees API keys.</small>
      </div>
      <div class="tier-card">
        <label class="check feature-toggle" style="margin:0 0 8px"><span>Workshop-only mode (hide Playground & fun toys)</span><input class="workshop-only" type="checkbox" role="switch" ${s.workshopOnly ? 'checked' : ''}></label>
        <small style="margin-bottom:10px">Keeps only genuine writing, continuity, and chat tools visible. Playground widgets and Trophy Case stay safely saved.</small>
        <fieldset style="margin-top:0"><legend>HUD color theme</legend><div class="segments hud-themes" aria-label="HUD theme">${THEME_LIST.map(t => `<button type="button" data-theme="${t.id}" aria-pressed="${s.theme === t.id}"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${t.swatch};margin-right:5px"></span>${t.label}</button>`).join('')}</div></fieldset>
        <fieldset style="margin-top:10px"><legend>Window size</legend><div class="segments window-sizes" aria-label="Window size">${(['compact', 'standard', 'wide'] as SizePreset[]).map(preset => `<button type="button" data-panel-size="${preset}" aria-pressed="${!customSize && sizePreset === preset}">${preset[0].toUpperCase() + preset.slice(1)}</button>`).join('')}</div><small>${customSize ? `Custom size: ${panelWidth}×${panelHeight}. Drag the bottom-right grip anytime.` : 'Drag the bottom-right grip on any tool screen to resize freely.'}</small></fieldset>
        <fieldset class="widget-style-field"><legend>Widget style</legend><div class="segments widget-styles" aria-label="Widget style">${[['auto', 'Auto'], ['peeking', 'Peeking'], ['floating', 'Floating']].map(([key, label]) => `<button type="button" data-widget-style="${key}" aria-pressed="${s.widgetStyle === key}">${label}</button>`).join('')}</div><small>${s.widgetMode !== 'mascot' ? `Screen mode (${s.widgetMode}) is replacing Kazz’s launcher widget (configure in Twitch tab).` : 'Auto peeks on small screens. Drag the peeker to either edge.'}</small></fieldset>
        <label class="field" style="margin-bottom:4px">Mascot size (<output class="size-value">${s.mascotSize}</output> px)<input class="size" type="range" min="70" max="180" value="${s.mascotSize}"></label>
        <div class="row" style="margin-top:10px"><button type="button" class="quiet-btn recover-widget">Reset widget position</button><button type="button" class="quiet-btn reset-panel-size">Reset window size</button></div>
      </div>
      <details class="tweak-group settings-tuning" ${openTuning ? 'open' : ''}>
        <summary>Model, context & gallery tuning</summary>
        <div class="story-fields">
          <label class="field" style="margin:0">Chat max words<input class="chat-max-words" type="number" min="0" max="2000" step="1" value="${s.chatMaxWords}"></label>
          <label class="field" style="margin:0">Output cutoff (tokens)<input class="max-output-tokens" type="number" min="256" max="32768" step="1" value="${s.maxOutputTokens}"></label>
        </div>
        <small>0 = no word cap (also beside Send in Chat). Token cutoff (256–32,768) covers reasoning & JSON.</small>
        <div class="story-fields" style="margin-top:10px">
          <label class="field" style="margin:0">Working context (5–100)<input class="context" type="number" min="5" max="100" value="${s.contextMessages}"></label>
          <label class="field" style="margin:0">Gallery interval<input class="interval" type="number" min="1" max="100" value="${s.interval}"></label>
        </div>
        <label class="field" style="margin-bottom:4px">Gallery format<select class="format">${[['random', 'Surprise me'], ['forum', 'AITA / discussion forum'], ['thread', 'Fandom social thread'], ['wiki', 'Unofficial wiki'], ['fic', 'AO3 fanfic'], ['video', 'YouTube video essay']].map(([key, label]) => `<option value="${key}" ${key === s.format ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      </details>
      <div class="row" style="margin-top:14px"><button class="primary save-settings" data-mutate>Save settings</button><button class="quiet-btn reload-state">Reload</button></div>
      <div class="note">Only context needed for the task goes to your chosen connection.</div>`;

    const read = (): Settings => ({
      ...view!.state.settings,
      workshopOnly: body.querySelector<HTMLInputElement>('.workshop-only')!.checked,
      theme: (body.querySelector<HTMLButtonElement>('[data-theme][aria-pressed=true]')?.dataset.theme as ThemeName | undefined) ?? view!.state.settings.theme,
      chatMaxWords: Number(body.querySelector<HTMLInputElement>('.chat-max-words')!.value),
      maxOutputTokens: Number(body.querySelector<HTMLInputElement>('.max-output-tokens')!.value),
      widgetStyle: body.querySelector<HTMLButtonElement>('[data-widget-style][aria-pressed=true]')!.dataset.widgetStyle as Settings['widgetStyle'],
      connectionId: body.querySelector<HTMLSelectElement>('.connection')!.value,
      contextMessages: Number(body.querySelector<HTMLInputElement>('.context')!.value),
      interval: Number(body.querySelector<HTMLInputElement>('.interval')!.value),
      format: body.querySelector<HTMLSelectElement>('.format')!.value as Settings['format'],
      mascotSize: Number(body.querySelector<HTMLInputElement>('.size')!.value),
    });
    body.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach(btn => btn.addEventListener('click', () => {
      const nextTheme = btn.dataset.theme as ThemeName;
      body.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyTheme(nextTheme);
      settingsDraft = read();
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-panel-size]').forEach(btn => btn.addEventListener('click', () => {
      const preset = btn.dataset.panelSize as SizePreset;
      applySizePreset(preset);
      notify(`Window size: ${preset}.`);
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-widget-style]').forEach(btn => btn.addEventListener('click', () => {
      body.querySelectorAll<HTMLButtonElement>('[data-widget-style]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      settingsDraft = read();
    }));
    body.querySelector<HTMLInputElement>('.size')!.addEventListener('input', ev => {
      body.querySelector('.size-value')!.textContent = (ev.target as HTMLInputElement).value;
    });
    body.querySelectorAll('input,select').forEach(input => input.addEventListener('input', () => { settingsDraft = read(); }));
    button('.save-settings', () => { const next = read(); settingsDraft = undefined; void run('settings', { settings: next }, 'Settings saved for this chat.'); });
    button('.recover-widget', resetWidgetPosition);
    button('.reset-panel-size', () => { applySizePreset('standard'); notify('Window size reset to Standard.'); });
    button('.reload-state', () => { settingsDraft = undefined; void run('load', {}, 'Reloaded.'); });
  }

  panel.setVisible(false); mascot.setVisible(false); resize(); ctx.ready(); changeChat(stateAPI.get('chat.active'));
  return () => {
    if (destroyed) return;
    startup?.abort();
    void rpc('cancel').catch(() => {}); destroyed = true;
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(new Error('KazzWare unloaded.')); } pending.clear();
    for (const dispose of disposers.reverse()) dispose(); frame?.destroy(); mascot.destroy(); panel.destroy();
  };
}

function startupNotice(ctx: SpindleFrontendContext, message: string) {
  const action = ctx.ui.registerInputBarAction({ id: 'kazzware-open', label: 'KazzWare', subtitle: 'Setup required', iconUrl: cover });
  const off = action.onClick(() => {
    ctx.ui.showModal({ title: 'KazzWare setup' }).root.textContent = message;
  });
  ctx.ready();
  return () => { off(); action.destroy(); };
}
