import type { SpindleFrontendContext } from 'lumiverse-spindle-types';
import { applyThemeVars } from './themes';
import {
  escapeHTML as e,
  type ChoiceCard,
  type NewsItem,
  type RpgSnapshot,
  type SceneTrack,
  type Settings,
  type ThemeName,
  type Trophy,
  type View,
} from './shared';
import type { StoryUI } from './story-ui';

const PORTAL_CSS = `
:host {
  font: 500 12.5px/1.4 system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: #eef2f7;
  --coral: #ff5866;
  --coral-bright: #ff7c87;
  --coral-soft: rgba(255, 88, 102, 0.16);
  --ice: #b6d8ea;
  --mono: ui-monospace, Consolas, monospace;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button { cursor: pointer; font: inherit; color: inherit; }

.tk-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid rgba(182, 216, 234, 0.34);
  background: linear-gradient(120deg, rgba(11, 13, 20, 0.90), rgba(16, 18, 28, 0.94));
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.52), 0 0 18px var(--coral-soft);
  max-width: min(680px, calc(100vw - 24px));
}
.tk-brand { font: 800 9.5px/1 var(--mono); color: var(--coral-bright); letter-spacing: .08em; white-space: nowrap; }
.tk-tag { padding: 2px 6px; border-radius: 4px; background: var(--coral); color: #090a0e; font: 800 9px/1 var(--mono); white-space: nowrap; }
.tk-headline { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #fff; font-size: 12px; }
.tk-btns { display: flex; gap: 3px; flex-shrink: 0; }
.tk-btns button { min-height: 22px; width: 22px; height: 22px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.05); font-size: 11px; padding: 0; }
.tk-btns button:hover { border-color: var(--coral); background: var(--coral-soft); }

.tr-toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 13px;
  border-radius: 12px;
  border: 1px solid rgba(255, 214, 102, 0.56);
  border-left: 3px solid var(--coral);
  background: linear-gradient(150deg, rgba(18, 19, 28, 0.95), rgba(9, 10, 15, 0.96));
  backdrop-filter: blur(20px);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62), 0 0 24px var(--coral-soft);
  width: min(320px, calc(100vw - 24px));
  cursor: pointer;
}
.tr-ico { width: 36px; height: 36px; border-radius: 9px; display: grid; place-items: center; background: var(--coral-soft); border: 1px solid var(--coral); font-size: 19px; flex-shrink: 0; }
.tr-copy { flex: 1; min-width: 0; }
.tr-eyebrow { font: 800 9px/1 var(--mono); color: #ffd470; letter-spacing: .07em; margin-bottom: 3px; }
.tr-title { font: 800 13px/1.2 system-ui; color: #fff; }
.tr-desc { font-size: 11.5px; color: #b7c2d0; margin-top: 2px; }
.tr-close { border: 0; background: transparent; color: #939ead; font-size: 17px; padding: 2px 6px; }

.ch-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  max-width: min(620px, calc(100vw - 20px));
}
.ch-preview {
  width: 100%;
  padding: 10px 12px;
  border-radius: 11px;
  border: 1px solid rgba(182, 216, 234, 0.34);
  background: rgba(11, 13, 20, 0.94);
  backdrop-filter: blur(18px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
}
.ch-preview-head { display: flex; justify-content: space-between; font: 700 10px var(--mono); color: var(--ice); margin-bottom: 5px; }
.ch-preview p { margin: 0 0 8px; color: #eef2f7; font-size: 12.5px; line-height: 1.45; white-space: pre-wrap; }
.ch-preview-acts { display: flex; gap: 6px; justify-content: flex-end; }
.ch-preview-acts button { padding: 5px 11px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.06); font-size: 11.5px; font-weight: 700; }
.ch-preview-acts .ch-draft { background: var(--coral); border-color: var(--coral); color: #090a0e; }
.ch-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(10, 12, 19, 0.90);
  backdrop-filter: blur(18px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}
.ch-pill {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(182, 216, 234, 0.25);
  background: rgba(255, 255, 255, 0.05);
  font-size: 11.5px;
  font-weight: 600;
  color: #eef2f7;
}
.ch-pill:hover, .ch-pill[aria-pressed=true] { border-color: var(--coral); background: var(--coral-soft); color: #fff; }
.ch-pill.wild { border-color: var(--coral); color: var(--coral-bright); }
.ch-tool {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  font-size: 11px;
  padding: 0;
}
.ch-tool:hover { border-color: var(--coral); background: var(--coral-soft); }
`;

type FxPatch = {
  newsItems?: NewsItem[];
  trophies?: Trophy[];
  choices?: ChoiceCard[];
  ostTrack?: SceneTrack | null;
  rpgSnapshot?: RpgSnapshot | null;
};

type Options = {
  ctx: SpindleFrontendContext;
  hasChat(): boolean;
  opened(): boolean;
  settings(): Settings | undefined;
  rpc<T>(action: string, data?: Record<string, unknown>): Promise<T>;
  openArcade(): void;
  notify(text: string, failed?: boolean): void;
  refreshView(patch?: FxPatch): void;
};

export function createToysController(options: Options) {
  const { ctx } = options;

  // 1. Breaking News Ticker Portal
  const tickerPortal = ctx.dom.createElement('div');
  tickerPortal.dataset.kazzwareOwned = 'ticker';
  tickerPortal.hidden = true;
  Object.assign(tickerPortal.style, {
    position: 'fixed',
    top: '8px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147482890',
    pointerEvents: 'auto',
  });
  const tickerRoot = tickerPortal.attachShadow({ mode: 'open' });
  tickerRoot.innerHTML = `<style>${PORTAL_CSS}</style><div class="tk-bar"><span class="tk-brand">KAZZNET NEWS</span><span class="tk-tag">LIVE</span><span class="tk-headline">Waiting for headlines…</span><div class="tk-btns"><button class="tk-next" type="button" title="Next headline">▸</button><button class="tk-refresh" type="button" title="Refresh headlines">↻</button><button class="tk-hide" type="button" title="Hide bar">×</button></div></div>`;
  document.body.append(tickerPortal);

  // 2. Trophy Unlock Toast Portal
  const trophyPortal = ctx.dom.createElement('div');
  trophyPortal.dataset.kazzwareOwned = 'trophy';
  trophyPortal.hidden = true;
  Object.assign(trophyPortal.style, {
    position: 'fixed',
    top: '48px',
    right: '12px',
    zIndex: '2147482920',
    pointerEvents: 'auto',
  });
  const trophyRoot = trophyPortal.attachShadow({ mode: 'open' });
  trophyRoot.innerHTML = `<style>${PORTAL_CSS}</style><div class="tr-toast" role="status" aria-live="polite"><div class="tr-ico">🏆</div><div class="tr-copy"><div class="tr-eyebrow">ACHIEVEMENT UNLOCKED</div><div class="tr-title"></div><div class="tr-desc"></div></div><button class="tr-close" type="button" aria-label="Dismiss trophy popup">×</button></div>`;
  document.body.append(trophyPortal);

  // 3. Choice / Wildcard Cards Portal
  const choicesPortal = ctx.dom.createElement('div');
  choicesPortal.dataset.kazzwareOwned = 'choices';
  choicesPortal.hidden = true;
  Object.assign(choicesPortal.style, {
    position: 'fixed',
    bottom: '74px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147482895',
    pointerEvents: 'auto',
  });
  const choicesRoot = choicesPortal.attachShadow({ mode: 'open' });
  choicesRoot.innerHTML = `<style>${PORTAL_CSS}</style><div class="ch-wrap"><div class="ch-preview" hidden><div class="ch-preview-head"><span class="ch-vibe"></span><button class="ch-close-prev" type="button" style="border:0;background:none">×</button></div><p class="ch-draft-text"></p><div class="ch-preview-acts"><button type="button" class="ch-draft">Draft into chat ↗</button>${ctx.composer?.send ? '<button type="button" class="ch-send">Send ▶</button>' : ''}</div></div><div class="ch-bar"><span class="tk-brand">NEXT MOVE</span><div class="ch-list" style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center"></div><button class="ch-tool ch-refresh" type="button" title="New prompt choices">↻</button><button class="ch-tool ch-hide" type="button" title="Hide choices">×</button></div></div>`;
  document.body.append(choicesPortal);

  let destroyed = false;
  let epoch = 0;
  let newsItems: NewsItem[] = [];
  let newsIndex = 0;
  let tickerHidden = false;
  let tickerPaused = false;
  let choices: ChoiceCard[] = [];
  let selectedChoiceId = '';
  let choicesHidden = false;
  let trophies: Trophy[] = [];
  const seenTrophies = new Set<string>();
  let trophyTimer: ReturnType<typeof setTimeout> | undefined;
  let pulseTimer: ReturnType<typeof setTimeout> | undefined;
  let tickerHover = false;

  const rotateTimer = setInterval(() => {
    if (!tickerPaused && !tickerHover && newsItems.length > 1 && !tickerPortal.hidden) {
      newsIndex = (newsIndex + 1) % newsItems.length;
      renderTicker();
    }
  }, 6500);

  function renderTicker() {
    const s = options.settings();
    const enabled = !!s?.tickerEnabled && !s?.workshopOnly && options.hasChat();
    tickerPortal.hidden = !enabled || tickerHidden;
    if (tickerPortal.hidden) return;
    const item = newsItems[newsIndex % Math.max(1, newsItems.length)];
    tickerRoot.querySelector('.tk-tag')!.textContent = item ? item.tag : 'LIVE';
    tickerRoot.querySelector('.tk-headline')!.textContent = item ? item.headline : 'Monitoring scene for breaking headlines…';
  }

  function showTrophyToast(trophy: Trophy) {
    const s = options.settings();
    if (!s?.trophiesEnabled || s?.workshopOnly || !options.hasChat()) return;
    clearTimeout(trophyTimer);
    trophyRoot.querySelector('.tr-ico')!.textContent = trophy.icon || '🏆';
    trophyRoot.querySelector('.tr-eyebrow')!.textContent = `ACHIEVEMENT UNLOCKED · ${trophy.rarity.toUpperCase()}`;
    trophyRoot.querySelector('.tr-title')!.textContent = trophy.title;
    trophyRoot.querySelector('.tr-desc')!.textContent = trophy.description;
    trophyPortal.hidden = false;
    trophyTimer = setTimeout(() => { trophyPortal.hidden = true; }, 6500);
  }

  function draftChoice(card: ChoiceCard, sendNow = false) {
    if (ctx.composer && ctx.composer.getState().mounted) {
      ctx.composer.setText(card.draft);
      ctx.composer.focus();
      if (sendNow && ctx.composer.send) void ctx.composer.send().catch(err => options.notify((err as Error).message, true));
      else options.notify(`Drafted "${card.label}" into chat input.`);
      selectedChoiceId = '';
      renderChoices();
      return;
    }
    if (typeof navigator !== 'undefined') {
      try { void navigator.clipboard?.writeText(card.draft); } catch { /* Ignore clipboard errors. */ }
    }
    options.notify(`Draft ready: "${card.draft.slice(0, 72)}…"`);
  }

  function renderChoices() {
    const s = options.settings();
    const enabled = !!s?.choicesEnabled && !s?.workshopOnly && options.hasChat();
    choicesPortal.hidden = !enabled || choicesHidden || options.opened();
    if (choicesPortal.hidden) return;
    const list = choicesRoot.querySelector<HTMLElement>('.ch-list')!;
    if (!choices.length) {
      list.innerHTML = `<button type="button" class="ch-pill ch-gen">Generate 3 prompt ideas ✨</button>`;
      list.querySelector('.ch-gen')!.addEventListener('click', () => { void burstChoices(); });
    } else {
      list.innerHTML = choices.map(c => `<button type="button" class="ch-pill ${c.wildcard ? 'wild' : ''}" data-choice-id="${e(c.id)}" aria-pressed="${selectedChoiceId === c.id}">${c.wildcard ? '⚡ ' : ''}${e(c.label)}</button>`).join('');
      list.querySelectorAll<HTMLButtonElement>('[data-choice-id]').forEach(btn => btn.addEventListener('click', () => {
        selectedChoiceId = selectedChoiceId === btn.dataset.choiceId ? '' : btn.dataset.choiceId!;
        renderChoices();
      }));
    }
    const preview = choicesRoot.querySelector<HTMLElement>('.ch-preview')!;
    const active = choices.find(c => c.id === selectedChoiceId);
    preview.hidden = !active;
    if (active) {
      preview.querySelector('.ch-vibe')!.textContent = `${active.vibe.toUpperCase()} · ${active.label.toUpperCase()}`;
      preview.querySelector('.ch-draft-text')!.textContent = active.draft;
    }
  }

  tickerPortal.addEventListener('mouseenter', () => { tickerHover = true; });
  tickerPortal.addEventListener('mouseleave', () => { tickerHover = false; });
  tickerRoot.querySelector('.tk-next')!.addEventListener('click', () => {
    if (newsItems.length) { newsIndex = (newsIndex + 1) % newsItems.length; renderTicker(); }
  });
  tickerRoot.querySelector('.tk-refresh')!.addEventListener('click', () => { void burstTicker(); });
  tickerRoot.querySelector('.tk-hide')!.addEventListener('click', () => { tickerHidden = true; renderTicker(); });

  trophyRoot.querySelector('.tr-close')!.addEventListener('click', ev => { ev.stopPropagation(); trophyPortal.hidden = true; });
  trophyRoot.querySelector('.tr-toast')!.addEventListener('click', () => { trophyPortal.hidden = true; options.openArcade(); });

  choicesRoot.querySelector('.ch-close-prev')!.addEventListener('click', () => { selectedChoiceId = ''; renderChoices(); });
  choicesRoot.querySelector('.ch-refresh')!.addEventListener('click', () => { void burstChoices(); });
  choicesRoot.querySelector('.ch-hide')!.addEventListener('click', () => { choicesHidden = true; renderChoices(); });
  choicesRoot.querySelector('.ch-draft')!.addEventListener('click', () => {
    const active = choices.find(c => c.id === selectedChoiceId);
    if (active) draftChoice(active, false);
  });
  choicesRoot.querySelector('.ch-send')?.addEventListener('click', () => {
    const active = choices.find(c => c.id === selectedChoiceId);
    if (active) draftChoice(active, true);
  });

  async function burstTicker() {
    if (destroyed || !options.hasChat()) return;
    const reqEpoch = epoch;
    try {
      const added = await options.rpc<NewsItem[]>('tickerTick');
      if (destroyed || reqEpoch !== epoch || !added?.length) return;
      newsItems = [...newsItems.slice(-(20 - added.length)), ...added];
      newsIndex = Math.max(0, newsItems.length - added.length);
      tickerHidden = false;
      renderTicker();
      options.refreshView({ newsItems: newsItems.slice(-5) });
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.notify((err as Error).message, true);
    }
  }

  async function burstTrophy() {
    if (destroyed || !options.hasChat()) return;
    const reqEpoch = epoch;
    try {
      const unlocked = await options.rpc<Trophy | null>('trophyTick');
      if (destroyed || reqEpoch !== epoch) return;
      if (unlocked) {
        seenTrophies.add(unlocked.id);
        trophies = [...trophies.slice(-39), unlocked];
        showTrophyToast(unlocked);
        options.refreshView({ trophies: trophies.slice(-15) });
      } else {
        options.notify('No new trophy triggered yet.');
      }
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.notify((err as Error).message, true);
    }
  }

  async function burstChoices() {
    if (destroyed || !options.hasChat()) return;
    const reqEpoch = epoch;
    try {
      const next = await options.rpc<ChoiceCard[]>('choicesTick');
      if (destroyed || reqEpoch !== epoch || !next?.length) return;
      choices = next;
      choicesHidden = false;
      renderChoices();
      options.refreshView({ choices });
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.notify((err as Error).message, true);
    }
  }

  async function runPulse(messageId?: string) {
    const s = options.settings();
    if (destroyed || !options.hasChat() || !s?.connectionId || s?.workshopOnly) return;
    if (!s.tickerEnabled && !s.trophiesEnabled && !s.choicesEnabled && !(s.widgetMode === 'ost' && s.ostAutoUpdate) && !(s.widgetMode === 'rpg' && s.rpgAutoUpdate)) return;
    const reqEpoch = epoch;
    try {
      const res = await options.rpc<{
        ostTrack?: SceneTrack | null;
        rpgSnapshot?: RpgSnapshot | null;
        newsAdded?: NewsItem[];
        trophyUnlocked?: Trophy | null;
        choices?: ChoiceCard[];
      } | null>('fxPulse', messageId ? { messageId } : {});
      if (destroyed || reqEpoch !== epoch || !res) return;
      const patch: FxPatch = {};
      if (res.ostTrack !== undefined) patch.ostTrack = res.ostTrack;
      if (res.rpgSnapshot !== undefined) patch.rpgSnapshot = res.rpgSnapshot;
      if (res.newsAdded?.length) {
        newsItems = [...newsItems.slice(-(20 - res.newsAdded.length)), ...res.newsAdded];
        newsIndex = Math.max(0, newsItems.length - res.newsAdded.length);
        renderTicker();
        patch.newsItems = newsItems.slice(-5);
      }
      if (res.choices?.length) {
        choices = res.choices;
        renderChoices();
        patch.choices = choices;
      }
      if (res.trophyUnlocked && !seenTrophies.has(res.trophyUnlocked.id)) {
        seenTrophies.add(res.trophyUnlocked.id);
        trophies = [...trophies.slice(-39), res.trophyUnlocked];
        showTrophyToast(res.trophyUnlocked);
        patch.trophies = trophies.slice(-15);
      }
      options.refreshView(patch);
    } catch (err) {
      if (!destroyed && reqEpoch === epoch) options.notify(`Scene FX: ${(err as Error).message}`, true);
    }
  }

  function applyTheme(theme: ThemeName = 'coral') {
    applyThemeVars(tickerPortal, theme);
    applyThemeVars(trophyPortal, theme);
    applyThemeVars(choicesPortal, theme);
  }

  function sync(view?: View) {
    if (view) {
      applyTheme(view.state.settings.theme);
      newsItems = view.state.newsItems || [];
      choices = view.state.choices || [];
      for (const t of view.state.trophies || []) seenTrophies.add(t.id);
      trophies = view.state.trophies || [];
    }
    if (options.settings()?.workshopOnly) trophyPortal.hidden = true;
    renderTicker();
    renderChoices();
  }

  return {
    sync,
    applyTheme,
    draftChoice,
    burstTicker,
    burstTrophy,
    burstChoices,
    runPulse,
    getNews: () => newsItems,
    getChoices: () => choices,
    getTrophies: () => trophies,
    showBars() { tickerHidden = false; choicesHidden = false; renderTicker(); renderChoices(); },
    onStoryActivity(messageId?: string) {
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => { void runPulse(messageId); }, 220);
    },
    reset() {
      ++epoch;
      clearTimeout(trophyTimer);
      clearTimeout(pulseTimer);
      newsItems = []; choices = []; trophies = []; seenTrophies.clear();
      selectedChoiceId = ''; tickerHidden = false; choicesHidden = false;
      tickerPortal.hidden = true; trophyPortal.hidden = true; choicesPortal.hidden = true;
      void options.rpc('cancelFx').catch(() => {});
    },
    destroy() {
      destroyed = true; ++epoch;
      clearInterval(rotateTimer);
      clearTimeout(trophyTimer);
      clearTimeout(pulseTimer);
      tickerPortal.remove(); trophyPortal.remove(); choicesPortal.remove();
    },
  };
}

export function renderArcadeTab(
  body: HTMLElement,
  ui: StoryUI,
  toys: ReturnType<typeof createToysController>,
) {
  const s = ui.view().state.settings;
  const news = toys.getNews();
  const choices = toys.getChoices();
  const trophies = toys.getTrophies();

  body.innerHTML = `<div class="section-head"><div><div class="eyebrow">FOURTH-WALL FX & REWARDS</div><h2>Arcade & Scene FX</h2></div><span class="badge">${trophies.length} TROPHIES</span></div>
    <div class="tier-hero" style="margin-bottom:12px">
      <div class="row" style="justify-content:space-between">
        <div><strong>Scene Pulse</strong><small style="margin-top:2px">One batched refresh for all active Scene FX.</small></div>
        <button type="button" class="primary fx-pulse-btn" data-mutate>Pulse all FX ✨</button>
      </div>
    </div>

    <div class="tier-card" style="margin-top:0">
      <label class="check feature-toggle" style="margin:0 0 8px"><span>Breaking News Chyron</span><input class="fx-ticker" type="checkbox" role="switch" ${s.tickerEnabled ? 'checked' : ''}></label>
      <div class="row"><button type="button" class="fx-ticker-now">Refresh headlines</button><button type="button" class="quiet-btn fx-ticker-clear" data-mutate>Clear</button></div>
      <div class="stack" style="margin-top:8px">${news.slice(-3).reverse().map(n => `<div class="note" style="margin:0"><b>[${e(n.tag)}]</b> ${e(n.headline)}</div>`).join('') || '<small>No breaking headlines yet.</small>'}</div>
    </div>

    <div class="tier-card">
      <label class="check feature-toggle" style="margin:0 0 8px"><span>Next-Move Choice & Wildcard Cards</span><input class="fx-choices" type="checkbox" role="switch" ${s.choicesEnabled ? 'checked' : ''}></label>
      <div class="row"><button type="button" class="fx-choices-now">Suggest 3 moves</button><button type="button" class="quiet-btn fx-show-bars">Show floating bars</button></div>
      <div class="stack" style="margin-top:8px">${choices.map(c => `<div class="history" style="padding:8px 10px">
        <div class="row" style="justify-content:space-between"><strong>${c.wildcard ? '⚡ ' : ''}${e(c.label)} <span class="badge">${e(c.vibe)}</span></strong><button type="button" class="quiet-btn" data-draft-id="${e(c.id)}">Draft ↗</button></div>
        <p style="margin-top:4px;font-size:12px">${e(c.draft)}</p>
      </div>`).join('') || '<small>Enable cards or tap Suggest 3 moves for playable RP drafts.</small>'}</div>
    </div>

    <div class="tier-card">
      <label class="check feature-toggle" style="margin:0 0 8px"><span>Trophy Case & Unlock Toasts</span><input class="fx-trophies" type="checkbox" role="switch" ${s.trophiesEnabled ? 'checked' : ''}></label>
      <div class="row"><button type="button" class="fx-trophy-now">Check scene for trophy 🏆</button><button type="button" class="quiet-btn fx-trophy-clear" data-mutate>Clear case</button></div>
      <div class="stack" style="margin-top:8px">${[...trophies].reverse().map(t => `<div class="history" style="padding:8px 10px">
        <div class="row"><span>${e(t.icon)}</span><strong>${e(t.title)}</strong><span class="badge">${e(t.rarity.toUpperCase())}</span></div>
        <p style="margin-top:4px;font-size:12px">${e(t.description)}</p>
      </div>`).join('') || '<small>Unlock sarcastic & dramatic roleplay milestones automatically.</small>'}</div>
    </div>`;

  const saveToggle = (patch: Partial<Settings>, msg: string) => {
    void ui.run('settings', { settings: { ...ui.view().state.settings, ...patch } }, msg);
  };
  body.querySelector('.fx-ticker')!.addEventListener('change', ev => saveToggle({ tickerEnabled: (ev.target as HTMLInputElement).checked }, 'News ticker updated.'));
  body.querySelector('.fx-choices')!.addEventListener('change', ev => saveToggle({ choicesEnabled: (ev.target as HTMLInputElement).checked }, 'Choice cards updated.'));
  body.querySelector('.fx-trophies')!.addEventListener('change', ev => saveToggle({ trophiesEnabled: (ev.target as HTMLInputElement).checked }, 'Trophy toasts updated.'));
  body.querySelector('.fx-pulse-btn')!.addEventListener('click', () => { void toys.runPulse(); });
  body.querySelector('.fx-ticker-now')!.addEventListener('click', () => { void toys.burstTicker(); });
  body.querySelector('.fx-choices-now')!.addEventListener('click', () => { void toys.burstChoices(); });
  body.querySelector('.fx-trophy-now')!.addEventListener('click', () => { void toys.burstTrophy(); });
  body.querySelector('.fx-show-bars')!.addEventListener('click', () => { toys.showBars(); });
  body.querySelector('.fx-ticker-clear')!.addEventListener('click', () => { void ui.run('tickerClear', {}, 'News ticker cleared.'); });
  body.querySelector('.fx-trophy-clear')!.addEventListener('click', () => { void ui.run('trophyClear', {}, 'Trophy case cleared.'); });
  body.querySelectorAll<HTMLButtonElement>('[data-draft-id]').forEach(btn => btn.addEventListener('click', () => {
    const card = choices.find(c => c.id === btn.dataset.draftId);
    if (card) toys.draftChoice(card, false);
  }));
}
