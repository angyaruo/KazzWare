import { escapeHTML as e, type Message, type Settings, type View } from './shared';
import type { SwipeSet } from './story-types';

export type StoryUI = {
  view(): View; target(): Message | undefined; busy(): boolean; pin(): void;
  run(action: string, data?: Record<string, unknown>, success?: string): Promise<boolean>;
  rpc<T>(action: string, data?: Record<string, unknown>): Promise<T>;
  notify(text: string, failed?: boolean): void;
  jump(id: string): void;
};
const value = (form: ParentNode, selector: string) => (form.querySelector(selector) as HTMLInputElement | HTMLSelectElement).value;
const field = (label: string, name: string, text: string, max = 120) => `<label class="field">${label}<input name="${name}" value="${e(text)}" maxlength="${max}"></label>`;

export function mountMerger(body: HTMLElement, ui: StoryUI) {
  const container = document.createElement('details'); container.className = 'merge-drawer';
  container.innerHTML = `<summary>⤨ Swipe merger</summary><p class="muted">Keep original swipes intact and synthesize one new active swipe.</p><button class="load-swipes" data-mutate>Open this message’s swipes</button><div class="swipe-source"></div>`;
  body.insertBefore(container, body.querySelector('h3'));
  container.querySelector('button')!.addEventListener('click', async () => {
    const target = ui.target(); if (!target || ui.busy()) { ui.notify('Pick a message in the native chat first.', true); return; }
    ui.pin();
    const load = container.querySelector<HTMLButtonElement>('button')!, source = container.querySelector<HTMLElement>('.swipe-source')!;
    load.disabled = true;
    try {
      const snapshot = await ui.rpc<SwipeSet>('swipes', { messageId: target.id });
      if (!container.isConnected || ui.target()?.id !== target.id) return;
      source.innerHTML = `<p class="muted">${snapshot.swipes.length} swipes · choose at least two</p><form class="merge-form"><div class="swipe-choices">${snapshot.swipes.map((text, index) => `<label class="swipe-choice"><span><input type="checkbox" name="swipe" value="${index}"> SWIPE ${index + 1}${index === snapshot.active ? ' / ACTIVE' : ''}</span><pre>${e(text)}</pre></label>`).join('')}</div><label class="field">What should survive the merge?<textarea name="direction" maxlength="8000" placeholder="Keep swipe 1’s dialogue, swipe 3’s ending… Leave blank to let Kazz handle it."></textarea></label><button class="primary merge-now" disabled data-mutate>Merge into a new swipe</button></form>`;
      const form = source.querySelector('form')!, submit = source.querySelector<HTMLButtonElement>('.merge-now')!;
      const indices = () => Array.from(form.querySelectorAll<HTMLInputElement>('input:checked')).map(input => Number(input.value));
      form.addEventListener('change', () => { submit.disabled = indices().length < 2 || ui.busy(); });
      form.addEventListener('submit', event => {
        event.preventDefault(); if (ui.busy() || indices().length < 2) return;
        if (ui.target()?.id !== snapshot.messageId) { ui.notify('The target changed. Open its swipes again.', true); return; }
        void ui.run('mergeSwipes', { messageId: snapshot.messageId, revision: snapshot.revision, indices: indices(), direction: value(form, '[name=direction]') }, 'Merged into a new swipe. Originals preserved; Undo is below.');
      });
    } catch (error) { ui.notify((error as Error).message, true); }
    finally { load.disabled = false; }
  });
  const records = ui.view().state.story.merges.filter(m => m.status !== 'undone');
  if (records.length) {
    const history = document.createElement('div'); history.className = 'merge-history';
    history.innerHTML = `<h3>Swipe merge Undo</h3>${[...records].reverse().map(m => `<button class="quiet-btn" data-merge-undo="${e(m.id)}" data-mutate>Undo merge · ${new Date(m.createdAt).toLocaleString()}</button>`).join('')}`;
    history.querySelectorAll<HTMLButtonElement>('button').forEach(button => button.addEventListener('click', () => { void ui.run('undoMerge', { id: button.dataset.mergeUndo }, 'Merge undone. Original swipes and selection restored.'); }));
    body.append(history);
  }
}

export function renderTimeline(body: HTMLElement, ui: StoryUI, shown: number, more: () => void) {
  const { story, settings } = ui.view().state, entries = story.timeline.slice(-shown);
  body.innerHTML = `<div class="section-head"><div><div class="eyebrow">CONTINUITY TIMELINE</div><h2>Summary+</h2></div><span class="badge">${story.timeline.length} / 500</span></div>
    <div class="tier-hero">
      <p class="muted" style="margin-bottom:10px">Capture two-line canon notes per message with in-story dates, locations, and cast.</p>
      <div class="row"><button class="primary summarize-one" data-mutate>Summarize selected message</button><button class="fill-timeline" data-mutate>Fill next 10 gaps</button></div>
      <small>Uses Kazz’s selected connection. Each summary is one model call.</small>
    </div>
    <details class="tweak-group timeline-switches">
      <summary>Automation & prompt injection</summary>
      <label class="check"><input class="timeline-auto" type="checkbox" data-mutate ${settings.timelineAuto ? 'checked' : ''}>Summarize new messages automatically</label>
      <label class="check"><input class="timeline-inject" type="checkbox" data-mutate ${settings.timelineInject ? 'checked' : ''}>Include current timeline notes in the roleplay prompt</label>
      <small>Prompt injection requires Lumiverse’s Interceptor permission. Stale notes are excluded.</small>
    </details>
    <div class="memory-timeline">${story.timeline.length > shown ? '<button class="older-notes quiet-btn">↑ Earlier fragments</button>' : ''}${entries.map((entry, index) => `<article class="memory-node ${entry.stale ? 'stale' : ''}" style="--node:${index % 4}"><div class="memory-date"><span>${e(entry.storyDate || 'DATE UNKNOWN')}</span><time>${e(entry.storyTime || 'TIME UNKNOWN')}</time></div><details><summary><span class="memory-summary">${e(entry.summary)}</span><span class="memory-meta">${e([entry.location, entry.characters].filter(Boolean).join(' · ') || 'No extra scene facts')}${entry.stale ? ' · SOURCE CHANGED' : entry.manual ? ' · EDITED' : ''}</span></summary><p class="muted" style="margin-top:8px;font-size:11.5px">Swipe ${entry.swipe + 1} · ${entry.stale ? 'Refresh the summary from the current source before it can be injected.' : 'Current source matched.'}</p><form data-entry="${e(entry.id)}"><label class="field">Summary (up to two lines)<textarea name="summary" maxlength="300" rows="2">${e(entry.summary)}</textarea></label><div class="story-fields">${field('In-story date', 'storyDate', entry.storyDate, 80)}${field('In-story time', 'storyTime', entry.storyTime, 80)}</div>${field('Place', 'location', entry.location)}${field('People', 'characters', entry.characters, 180)}<div class="row"><button class="primary" data-mutate>Save note</button><button type="button" data-refresh="${e(entry.messageId)}" data-mutate>Resummarize</button><button type="button" data-jump="${e(entry.messageId)}">Find source</button><button type="button" class="quiet-btn" data-delete="${e(entry.id)}" data-mutate>Delete</button></div></form></details></article>`).join('') || '<div class="empty">No fragments yet. Pick a native message to start, or fill the first ten gaps.</div>'}</div>
    <section class="future-section">
      <div class="section-head" style="margin-bottom:10px"><div><div class="eyebrow">NOT CANON · FUTURE INTENTION</div><h3>Spoilers ahead</h3></div><span class="badge">${story.spoilers.length}</span></div>
      <label class="check feature-toggle"><span>Let Kazz assess & inject planned events</span><input class="spoilers-enabled" type="checkbox" role="switch" data-mutate ${settings.spoilersEnabled ? 'checked' : ''}></label>
      <p class="muted" style="font-size:12px">“After N messages” is an earliest opportunity. Kazz can defer a beat to protect the current scene.</p>
      <form class="new-spoiler tier-card"><label class="field" style="margin-top:0">Something you want to happen or be mentioned<textarea name="text" maxlength="2000" placeholder="The letter finally reaches her. Let it land after the argument."></textarea></label><div class="story-fields"><label>Timing<select name="timing"><option value="auto">Let Kazz decide</option><option value="after">After N new messages</option></select></label><label>Messages<input name="delay" type="number" min="0" max="1000" value="10"></label></div><div class="row" style="margin-top:12px"><button class="primary" data-mutate>Add future beat</button><button type="button" class="assess-future" data-mutate ${settings.spoilersEnabled ? '' : 'disabled'}>Assess scene now</button></div></form>
      <div class="future-beats">${story.spoilers.map(event => `<details class="future-beat ${event.status}"><summary><span class="badge">${event.status.toUpperCase()}</span> ${e(event.text.slice(0, 100))}</summary><p>${e(event.reason || 'Waiting for a scene assessment.')}</p><form data-spoiler="${e(event.id)}"><label class="field">Future event<textarea name="text" maxlength="2000">${e(event.text)}</textarea></label><div class="story-fields"><label>Timing<select name="timing"><option value="auto" ${event.afterMessages === null ? 'selected' : ''}>Let Kazz decide</option><option value="after" ${event.afterMessages !== null ? 'selected' : ''}>After N new messages</option></select></label><label>Messages<input name="delay" type="number" min="0" max="1000" value="${event.afterMessages ?? 10}"></label></div><label class="field">Status<select name="status">${['planned', 'paused', 'fulfilled'].map(status => `<option ${status === (event.status === 'ready' ? 'planned' : event.status) ? 'selected' : ''}>${status}</option>`).join('')}</select></label><div class="row field"><button class="primary" data-mutate>Save event</button><button type="button" class="quiet-btn" data-remove-spoiler="${e(event.id)}" data-mutate>Delete event</button></div></form></details>`).join('')}</div>
    </section>`;
  const toggle = (selector: string, key: keyof Settings) => body.querySelector<HTMLInputElement>(selector)!.addEventListener('change', event => { void ui.run('settings', { settings: { ...ui.view().state.settings, [key]: (event.target as HTMLInputElement).checked } }, 'Timeline preferences saved for this chat.'); });
  toggle('.timeline-auto', 'timelineAuto'); toggle('.timeline-inject', 'timelineInject'); toggle('.spoilers-enabled', 'spoilersEnabled');
  body.querySelector('.summarize-one')!.addEventListener('click', () => { const messageId = ui.target()?.id; if (!messageId) { ui.notify('Pick or follow a native message first.', true); return; } void ui.run('timelineMessage', { messageId }, 'Message added to Summary+.'); });
  body.querySelector('.fill-timeline')!.addEventListener('click', () => { void ui.run('timelineBatch', {}, 'Next timeline gaps filled.'); });
  body.querySelector('.older-notes')?.addEventListener('click', more);
  body.querySelectorAll<HTMLFormElement>('[data-entry]').forEach(form => form.addEventListener('submit', event => { event.preventDefault(); if (ui.busy()) return; void ui.run('timelineSave', { id: form.dataset.entry, ...Object.fromEntries(['summary', 'storyDate', 'storyTime', 'location', 'characters'].map(key => [key, value(form, `[name=${key}]`)])) }, 'Timeline note saved.'); }));
  body.querySelectorAll<HTMLButtonElement>('[data-refresh]').forEach(b => b.addEventListener('click', () => { void ui.run('timelineMessage', { messageId: b.dataset.refresh }, 'Timeline note refreshed from the current swipe.'); }));
  body.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b => b.addEventListener('click', () => ui.jump(b.dataset.jump!)));
  body.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach(b => b.addEventListener('click', () => { void ui.run('timelineDelete', { id: b.dataset.delete }, 'Timeline note removed.'); }));
  const saveEvent = (form: HTMLFormElement, id?: string) => { if (ui.busy()) return; void ui.run('spoilerSave', { id, text: value(form, '[name=text]'), afterMessages: value(form, '[name=timing]') === 'auto' ? null : Number(value(form, '[name=delay]')), status: id ? value(form, '[name=status]') : 'planned' }, 'Future beat saved. Assess now or wait for the next reply.'); };
  const form = body.querySelector<HTMLFormElement>('.new-spoiler')!; form.addEventListener('submit', event => { event.preventDefault(); saveEvent(form); });
  body.querySelectorAll<HTMLFormElement>('[data-spoiler]').forEach(form => form.addEventListener('submit', event => { event.preventDefault(); saveEvent(form, form.dataset.spoiler); }));
  body.querySelectorAll<HTMLButtonElement>('[data-remove-spoiler]').forEach(b => b.addEventListener('click', () => { void ui.run('spoilerDelete', { id: b.dataset.removeSpoiler }, 'Future beat removed.'); }));
  body.querySelector('.assess-future')!.addEventListener('click', () => { void ui.run('planSpoilers', {}, 'Scene assessed. Ready beats are eligible for prompt injection.'); });
}

export const STORY_CSS = `
.merge-drawer {
  margin: 16px 0 12px;
  border: 1px solid rgba(182, 216, 234, 0.25);
  border-radius: 10px;
  padding: 11px 12px;
  background: rgba(182, 216, 234, 0.03);
}
.merge-drawer > summary {
  font: 700 13px/1.2 var(--mono);
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--ice);
  cursor: pointer;
}
.merge-drawer p { margin: 8px 0 10px; font-size: 12px; }
.swipe-choices {
  display: grid;
  gap: 10px;
  max-height: 360px;
  overflow: auto;
  margin: 12px 0;
  scrollbar-width: thin;
}
.swipe-choice {
  display: block;
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.025);
  padding: 10px 11px;
  cursor: pointer;
}
.swipe-choice:has(input:checked) {
  border-color: var(--coral);
  background: rgba(255, 88, 102, 0.08);
}
.swipe-choice input {
  width: 18px;
  height: 18px;
  min-height: 18px;
  border-radius: 4px;
  vertical-align: middle;
  margin-right: 6px;
}
.swipe-choice input:before { display: none; }
.swipe-choice input:checked:after {
  content: "✓";
  display: block;
  color: var(--coral-bright);
  text-align: center;
  font-size: 13px;
  line-height: 16px;
}
.swipe-choice > span { font: 700 11px var(--mono); color: var(--ice); }
.swipe-choice pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 12.5px/1.58 system-ui, -apple-system, sans-serif;
  margin: 8px 0 0;
  color: var(--paper);
}
.merge-history { display: grid; gap: 7px; margin: 16px 0; }

.story-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.story-fields > * { min-width: 0; }
.story-fields input, .story-fields select { width: 100%; }

/* Canon timeline — ice-silver hairline spine */
.memory-timeline { position: relative; margin: 18px 0 22px; padding-left: 20px; }
.memory-timeline:before {
  content: '';
  position: absolute;
  left: 5px;
  top: 2px;
  bottom: 2px;
  width: 1px;
  background: linear-gradient(var(--ice), rgba(182, 216, 234, 0.25) 85%, transparent);
}
.memory-node { position: relative; margin: 0 0 14px; animation: memory-in .22s ease-out; }
.memory-node:before {
  content: '';
  position: absolute;
  left: -19px;
  top: 13px;
  width: 8px;
  height: 8px;
  transform: rotate(45deg);
  background: var(--ice);
  box-shadow: 0 0 10px rgba(182, 216, 234, 0.55);
}
.memory-date {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font: 600 9.5px var(--mono);
  letter-spacing: .05em;
  color: var(--ice);
  margin-bottom: 5px;
}
.memory-date time { color: var(--muted); }
.memory-node > details {
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.10);
  border-radius: 9px;
}
.memory-node > details>summary { cursor: pointer; list-style: none; }
.memory-node > details>summary::-webkit-details-marker { display: none; }
.memory-summary {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-line;
  font: 13px/1.5 system-ui, -apple-system, sans-serif;
  color: var(--paper);
}
.memory-meta { display: block; margin-top: 5px; font: 500 9.5px/1.4 var(--mono); color: var(--muted); }
.memory-node.stale:before { background: var(--coral); box-shadow: 0 0 10px rgba(255, 88, 102, 0.7); }
.memory-node.stale > details { border-color: rgba(255, 88, 102, 0.35); }
.memory-node.stale .memory-meta { color: var(--coral-bright); }
.memory-node .row { gap: 6px; margin-top: 10px; }
.memory-node button { min-height: 30px; padding: 4px 9px; font-size: 11.5px; }

/* Future intention — coral dashed horizon */
.future-section {
  border-top: 1px dashed rgba(255, 88, 102, 0.45);
  padding-top: 16px;
  margin-top: 8px;
}
.future-section h3 {
  font: 900 22px/1.1 var(--display);
  letter-spacing: .5px;
  color: #fff;
  text-transform: none;
}
.new-spoiler { margin: 12px 0 14px; }
.future-beat {
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-left: 2px solid var(--muted);
  border-radius: 9px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.025);
  margin: 10px 0;
}
.future-beat.ready {
  border-left-color: var(--coral);
  border-color: rgba(255, 88, 102, 0.36);
  background: rgba(255, 88, 102, 0.05);
}
.future-beat.ready .badge { background: rgba(255, 88, 102, 0.22); color: var(--coral-bright); }
.future-beat.fulfilled { opacity: .6; }
.future-beat > summary { cursor: pointer; font-size: 12.5px; font-weight: 500; }
.future-beat .badge { font-size: 9px; margin-right: 4px; }
.future-beat p { font-size: 11.5px; color: var(--muted); margin-top: 6px; }
.name-history { margin-top: 14px; display: grid; gap: 7px; }

@keyframes memory-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .memory-node { animation: none; }
}
`;
