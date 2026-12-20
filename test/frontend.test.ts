import { afterEach, expect, test } from 'bun:test';
import { JSDOM } from 'jsdom';
import type { SpindleFrontendContext } from 'lumiverse-spindle-types';
import { setup } from '../src/frontend';
import { deferred, fake, until } from './fake';
const cleanups: (() => void)[] = [];
afterEach(() => { while (cleanups.length) cleanups.pop()!(); });
async function harness(plainHTTP = false, options: { native?: boolean; noUUID?: boolean; drop?: 'identity' | 'bind' | 'all'; failBind?: boolean } = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, url: plainHTTP ? 'http://192.0.2.1:7860' : 'https://lumiverse.test' });
  // The in-process fake backend shares globals with jsdom; retain its WebCrypto digest.
  Object.defineProperty(dom.window.crypto, 'subtle', { value: globalThis.crypto.subtle });
  // jsdom does not enforce secure-context restrictions; match a browser on LAN HTTP.
  if (plainHTTP) {
    Object.defineProperty(dom.window.crypto, 'randomUUID', { value: undefined });
    Object.defineProperty(dom.window.crypto, 'getRandomValues', { value: undefined });
  }
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, Node: dom.window.Node, Element: dom.window.Element, crypto: dom.window.crypto })) { previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, value }); }
  cleanups.push(() => { dom.window.close(); for (const [key, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key); } });
  const f = fake(); await f.ready();
  if (options.noUUID) f.api.host.capabilities['uuid-v1'] = 0;
  const listeners = new Set<(payload: unknown) => void>();
  const onBackend = (payload: unknown) => listeners.forEach(listener => listener(payload));
  let stateCallback: (value: unknown) => void = () => {}; const eventCallbacks = new Map<string, Set<(value: unknown) => void>>();
  let messageAction: (id: string) => void = () => {}; let inputAction: () => void = () => {}; let ready = false; let subscriptions = 0;
  const widgets: { root: HTMLElement; visible: boolean; destroyed: boolean; width: number; height: number; x: number; y: number }[] = [];
  const requests: { action: string; data: Record<string, unknown>; id: string; client: string; binding: string }[] = [];
  const sub = () => { subscriptions++; return () => subscriptions--; };
  let holdMessages = false; const held: unknown[] = [];
  const startupReplies: unknown[] = [];
  const deliverBackend = (payload: unknown) => { if (!ready) startupReplies.push(payload); else onBackend(payload); };
  f.api.sendToFrontend = payload => { f.replies.push(payload); if (holdMessages && requests.find(r => r.id === payload.id)?.action === 'message') held.push(payload); else deliverBackend(payload); };
  let draftText = '';
  const ctx = {
    frontendSessionId: 'ui-session',
    host: { capabilities: { 'frontend-uuid-v1': options.native ? 1 : 0 } },
    uuid: { v4: () => 'ffffffff-ffff-4fff-8fff-ffffffffffff' },
    composer: {
      getState: () => ({ mounted: true, chatId: 'chat-a', text: draftText }),
      onChange: () => () => {},
      setText: (text: string) => { draftText = text; },
      insertText: (text: string) => { draftText += text; },
      focus: () => {},
    },
    deferReady() {}, ready() { ready = true; for (const payload of startupReplies.splice(0)) onBackend(payload); },
    onBackendMessage(callback: typeof onBackend) { listeners.add(callback); const off = sub(); return () => { listeners.delete(callback); off(); }; },
    sendToBackend(payload: Parameters<typeof f.service.receive>[0]) {
      const request = payload as typeof requests[number];
      requests.push(request);
      if (options.drop === 'all' || (request.action === options.drop && requests.filter(r => r.action === request.action).length === 1)) return;
      if (options.failBind && request.action === 'bind') throw new Error('Disconnected');
      void f.service.receive(payload, 'alice', 'ui-session');
    },
    ui: {
      createFloatWidget(options: { width: number; height: number }) { const w = { root: dom.window.document.createElement('div'), visible: false, destroyed: false, x: 8, y: 8, ...options }; dom.window.document.body.append(w.root); widgets.push(w); return { ...w, root: w.root, setFullscreen(v: boolean) { w.root.dataset.fullscreen = String(v); }, setVisible(v: boolean) { w.visible = v; }, setSize(width: number, height: number) { w.width = width; w.height = height; }, getPosition() { return { x: w.x, y: w.y }; }, moveTo(x: number, y: number) { w.x = x; w.y = y; }, destroy() { w.destroyed = true; w.root.remove(); } }; },
      registerInputBarAction() { return { onClick(callback: () => void) { inputAction = callback; return sub(); }, setEnabled() {}, destroy() {} }; },
    },
    registerMessageAction(options: { onClick: (id: string) => void }) { messageAction = options.onClick; return { destroy() {} }; },
    state: { get() { return { chatId: 'chat-a' }; }, subscribe(_key: string, callback: typeof stateCallback) { stateCallback = callback; return sub(); } },
    events: { on(event: string, callback: (value: unknown) => void) { const listeners = eventCallbacks.get(event) || new Set(); listeners.add(callback); eventCallbacks.set(event, listeners); const unsubscribe = sub(); return () => { listeners.delete(callback); unsubscribe(); }; } },
    dom: {
      createElement(tag: string) { return dom.window.document.createElement(tag); },
      inject(target: Element, html: string) { const wrapper = dom.window.document.createElement('div'); wrapper.innerHTML = html; target.append(wrapper); return wrapper; },
      uninject(element: Element) { element.remove(); },
      getMessageId(el: Element) { return el.closest('[data-native-id]')?.getAttribute('data-native-id') ?? null; },
      findMessageElement(id: string) { return dom.window.document.querySelector(`[data-native-id="${id}"]`); },
      listMessageElements() { return Array.from(dom.window.document.querySelectorAll('[data-native-id]')).map(element => ({ messageId: element.getAttribute('data-native-id')!, element })); },
      createSandboxFrame() { return { element: dom.window.document.createElement('iframe'), onMessage() {}, destroy() {} }; }
    },
  };
  const teardown = await setup(ctx as unknown as SpindleFrontendContext); cleanups.push(teardown);
  const root = widgets[1].root.shadowRoot!;
  const click = (selector: string) => { const element = root.querySelector<HTMLButtonElement>(selector); if (!element) throw new Error(`Missing ${selector}`); element.click(); };
  if (!options.noUUID && !options.drop && !options.failBind) await until(() => root.querySelector('.chat-name')?.textContent === 'The Lighthouse');
  function native(id: string, content: string, top: number, height = 200) {
    const messages = f.messages.get('chat-a')!;
    if (!messages.some(m => m.id === id)) messages.push({ ...messages[0], id, content, index_in_chat: messages.length });
    const element = dom.window.document.createElement('article'); element.dataset.nativeId = id; element.innerHTML = '<p></p><button>Native action</button>'; element.querySelector('p')!.textContent = messages.find(m => m.id === id)!.content;
    const move = (next: number) => { top = next; };
    element.getBoundingClientRect = () => ({ top, bottom: top + height, left: 50, right: 650, width: 600, height, x: 50, y: top, toJSON() {} });
    dom.window.document.body.append(element); return { element, move };
  }
  async function highlight(id: string, start: number, end: number) {
    const p = dom.window.document.querySelector(`[data-native-id="${id}"] p`)!;
    const selection = dom.window.getSelection()!, range = dom.window.document.createRange(); range.setStart(p.firstChild!, start); range.setEnd(p.firstChild!, end);
    selection.removeAllRanges(); selection.addRange(range); dom.window.document.dispatchEvent(new dom.window.Event('selectionchange'));
    await new Promise(resolve => setTimeout(resolve, 190));
    return dom.window.document.querySelector('[data-kazzware-owned=selection]')!.shadowRoot!;
  }
  return { f, dom, root, widgets, requests, highlight, click, teardown, native, held, draft: () => draftText, hold: () => { holdMessages = true; }, release: () => { holdMessages = false; for (const reply of held.splice(0)) onBackend(reply); }, open: () => inputAction(), get ready() { return ready; }, get subscriptions() { return subscriptions; }, select: (id: string) => messageAction(id), switch: (id: string | null) => stateCallback({ chatId: id }), event: (payload: unknown, event = 'GENERATION_ENDED') => eventCallbacks.get(event)?.forEach(fn => fn(payload)) };
}

test('native UUID connects over HTTP without a backend identity round trip', async () => {
  const h = await harness(true, { native: true });
  expect(h.requests.some(r => r.action === 'identity')).toBe(false);
  expect(h.requests.find(r => r.action === 'bind')?.client).toBe('ffffffff-ffff-4fff-8fff-ffffffffffff');
  expect(h.widgets[0].visible).toBe(true);
  h.open(); expect(h.widgets[1].visible).toBe(true);
});

test('both controls survive a missing host UUID helper and can reconnect after recovery', async () => {
  const h = await harness(true, { noUUID: true });
  expect(h.widgets[0].visible).toBe(true);
  h.open(); expect(h.widgets[1].visible).toBe(true);
  await until(() => !!h.root.querySelector('.retry-bind'));
  expect(h.root.querySelector('.body')!.textContent).toContain('Update Lumiverse');
  expect(h.requests.map(r => r.action)).toEqual(['identity']);
  h.f.api.host.capabilities['uuid-v1'] = 1;
  h.click('.retry-bind');
  await until(() => h.root.querySelector('.chat-name')?.textContent === 'The Lighthouse');
  expect(h.root.querySelector('.retry-bind')).toBeNull();
});

for (const action of ['identity', 'bind'] as const) {
  test(`a lost ${action} is retried while both controls stay usable`, async () => {
    const h = await harness(true, { native: action === 'bind', drop: action });
    expect(h.widgets[0].visible).toBe(true);
    h.open(); expect(h.widgets[1].visible).toBe(true);
    expect(h.root.querySelector('.body')!.textContent).toContain('Connecting');
    await new Promise(resolve => setTimeout(resolve, 1550));
    await until(() => h.root.querySelector('.chat-name')?.textContent === 'The Lighthouse');
    const attempts = h.requests.filter(r => r.action === action);
    expect(attempts).toHaveLength(2);
    expect(attempts[0]).toEqual(attempts[1]);
    expect(h.f.modelInputs).toHaveLength(0);
  });
}

test('a failed bind skips the long load timeout and supports manual retry', async () => {
  const options = { native: true, failBind: true };
  const h = await harness(false, options);
  h.open();
  await until(() => !!h.root.querySelector('.retry-bind'));
  expect(h.requests.map(r => r.action)).toEqual(['bind']);
  options.failBind = false;
  h.click('.retry-bind');
  await until(() => h.root.querySelector('.chat-name')?.textContent === 'The Lighthouse');
  expect(h.requests.filter(r => r.action === 'bind')).toHaveLength(2);
  expect(h.requests.some(r => r.action === 'load')).toBe(false);
});

test('a delayed bind response cannot replace the newly opened chat', async () => {
  const h = await harness(true, { native: true, drop: 'bind' });
  h.switch('chat-b');
  await until(() => h.root.querySelector('.chat-name')?.textContent === 'Other chat');
  h.held.push({ ...h.requests[0], ok: false, error: 'Old reply' });
  h.release();
  await Promise.resolve();
  expect(h.root.querySelector('.chat-name')?.textContent).toBe('Other chat');
  expect(h.root.querySelector('.retry-bind')).toBeNull();
});

test('chat switches and teardown cancel in-flight startup retries', async () => {
  const h = await harness(true, { drop: 'all' });
  h.switch('chat-b');
  expect(h.requests.map(r => r.action)).toEqual(['identity', 'identity']);
  h.teardown();
  expect(h.subscriptions).toBe(0);
  await new Promise(resolve => setTimeout(resolve, 1550));
  expect(h.requests).toHaveLength(2);
});

test('denied UI Panels permission leaves an actionable chat input button', () => {
  const dom = new JSDOM();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: dom.window });
  cleanups.push(() => { dom.window.close(); if (previous) Object.defineProperty(globalThis, 'window', previous); else Reflect.deleteProperty(globalThis, 'window'); });
  let open = () => {}, removed = false;
  const root = { textContent: '' };
  const teardown = setup({
    state: {}, ready() {}, ui: {
      createFloatWidget() { throw new Error('PERMISSION_DENIED:ui_panels'); },
      registerInputBarAction() { return { onClick(fn: typeof open) { open = fn; return () => {}; }, destroy() { removed = true; } }; },
      showModal() { return { root }; },
    },
  } as unknown as SpindleFrontendContext);
  open(); expect(root.textContent).toContain('UI Panels');
  teardown(); expect(removed).toBe(true);
});

test('plain HTTP without randomUUID starts the mascot, both menu actions, and chat switching', async () => {
  const h = await harness(true);
  expect(globalThis.crypto.randomUUID).toBeUndefined(); expect(globalThis.crypto.getRandomValues).toBeUndefined();
  const identity = h.requests.find(r => r.action === 'bind')!.client;
  expect(h.f.uuidCalls).toContain(identity);
  expect(identity).toMatch(/^[0-9a-f-]{36}$/);
  expect(h.ready).toBe(true); expect(h.widgets).toHaveLength(2);
  expect(h.widgets[0].visible).toBe(true); expect(h.widgets[1].visible).toBe(false);
  h.widgets[0].root.shadowRoot!.querySelector('button')!.click(); expect(h.widgets[1].visible).toBe(true);
  h.click('.close'); expect(h.widgets[1].visible).toBe(false);
  h.open(); expect(h.widgets[1].visible).toBe(true);
  h.select('m1'); await until(() => !!h.root.querySelector('.direction'));
  expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m1');
  const firstBind = h.requests.find(r => r.action === 'bind')!;
  h.switch('chat-b'); await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat');
  const lastBind = h.requests.filter(r => r.action === 'bind').at(-1)!;
  expect(lastBind.client).toBe(firstBind.client); expect(lastBind.binding).not.toBe(firstBind.binding);
  expect(new Set(h.requests.map(r => r.id)).size).toBe(h.requests.length);
  h.switch(null); expect(h.widgets.every(w => !w.visible)).toBe(true);
  h.teardown(); expect(h.widgets.every(w => w.destroyed)).toBe(true); expect(h.subscriptions).toBe(0);
});

test('native highlight opens a direct editor, applies only the selection, and undoes it', async () => {
  const h = await harness(); expect(h.ready).toBe(true); expect(h.widgets[0].visible).toBe(true);
  h.native('m1', '', 250);
  const popup = await h.highlight('m1', 20, 24);
  expect(h.widgets[1].visible).toBe(false);
  const direction = popup.querySelector<HTMLInputElement>('input')!; direction.value = 'Make this plainer'; direction.dispatchEvent(new h.dom.window.Event('input'));
  h.f.outputs.push('{"replacement":"eyes"}'); popup.querySelector<HTMLButtonElement>('.apply')!.click();
  await until(() => h.f.updates.length === 1 && !popup.querySelector<HTMLButtonElement>('.undo')!.hidden);
  expect(h.requests.find(r => r.action === 'edit')!.data.range).toEqual({ start: 20, end: 24 });
  expect(h.f.updates[0].content).toBe('He watched the pale eyes. Then he waited.');
  expect(h.root.querySelector('.raw')).toBeNull();
  popup.querySelector<HTMLButtonElement>('.undo')!.click(); await until(() => h.f.updates.length === 2); expect(h.f.messages.get('chat-a')![0].content).toContain('orbs');
});
test('UI chat switch clears old prose immediately and ignores its late response', async () => {
  const h = await harness(); h.select('m1'); await until(() => !!h.root.querySelector('.direction'));
  const d = h.root.querySelector<HTMLTextAreaElement>('.direction')!; d.value = 'Shorten'; d.dispatchEvent(new h.dom.window.Event('input'));
  const gate = deferred(); h.f.setGate(() => gate.promise); h.f.outputs.push('{"replacement":"Delayed edit"}'); h.click('.apply'); await until(() => h.f.modelInputs.length === 1);
  h.switch('chat-b'); expect(h.root.textContent).not.toContain('orbs'); gate.resolve();
  await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat'); expect(h.f.updates).toHaveLength(0);
  h.switch(null); expect(h.widgets.every(w => !w.visible)).toBe(true);
});
test('settings persist the selected connection and teardown removes resources', async () => {
  const h = await harness(); h.click('[data-tab=settings]');
  expect(h.dom.window.document.querySelectorAll('[data-kazzware-font]')).toHaveLength(1);
  const interval = h.root.querySelector<HTMLInputElement>('.interval')!; interval.value = '3'; interval.dispatchEvent(new h.dom.window.Event('input')); h.click('.save-settings');
  await until(() => h.f.state().settings.interval === 3); expect(h.f.state().settings.connectionId).toBe('connection');
  h.teardown(); expect(h.widgets.every(w => w.destroyed)).toBe(true); expect(h.subscriptions).toBe(0);
  expect(h.dom.window.document.querySelectorAll('[data-kazzware-font]')).toHaveLength(0);
});
test('narrow screens keep a smaller floating surface that can be moved', async () => {
  const h = await harness(); Object.defineProperty(h.dom.window, 'innerWidth', { value: 390, configurable: true });
  h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  expect(h.widgets[1].root.dataset.fullscreen).toBe('false'); expect(h.widgets[1].width).toBeCloseTo(374); expect(h.widgets[1].height).toBeLessThanOrEqual(688); expect(h.widgets[0].root.dataset.fullscreen).toBeUndefined();
});
test('highlight-only UI edits preserve CRLF outside the selected text', async () => {
  const h = await harness(); h.f.messages.get('chat-a')![0].content = 'First\r\nold\r\nlast';
  h.native('m1', '', 250); const popup = await h.highlight('m1', 7, 10);
  popup.querySelector<HTMLButtonElement>('.more')!.click();
  expect(h.root.querySelector('.range')!.textContent).toContain('3 characters only');
  const input = h.root.querySelector<HTMLTextAreaElement>('.direction')!; input.value = 'Replace'; input.dispatchEvent(new h.dom.window.Event('input'));
  h.f.outputs.push('{"replacement":"new"}'); h.click('.apply'); await until(() => h.f.updates.length === 1);
  expect(h.f.updates[0].content).toBe('First\r\nnew\r\nlast');
});

const settleView = () => new Promise(resolve => setTimeout(resolve, 280));
test('follow view settles on the reading line and typing pins the message through scroll and generation', async () => {
  const h = await harness(); const first = h.native('m1', '', 250); const second = h.native('m3', 'Second message.', 850);
  h.open(); h.click('[data-tab=edit]'); await settleView();
  expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m1');
  expect(first.element.hasAttribute('data-kazzware-target')).toBe(true);
  first.move(-300); second.move(250); h.dom.window.document.dispatchEvent(new h.dom.window.Event('scroll')); await settleView();
  expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m3');
  expect(first.element.hasAttribute('data-kazzware-target')).toBe(false);
  const input = h.root.querySelector<HTMLTextAreaElement>('.direction')!; input.value = 'Make it short'; input.dispatchEvent(new h.dom.window.Event('input'));
  expect(h.root.querySelector('.follow-target')!.getAttribute('aria-pressed')).toBe('false');
  first.move(250); second.move(850); h.dom.window.document.dispatchEvent(new h.dom.window.Event('scroll')); await settleView();
  expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m3');
  const gate = deferred(); h.f.setGate(() => gate.promise); h.f.outputs.push('{"replacement":"Short."}'); h.click('.apply');
  await until(() => h.f.modelInputs.length === 1); expect(h.root.querySelector<HTMLButtonElement>('.pick-message')!.disabled).toBe(true);
  gate.resolve(); await until(() => h.f.updates.length === 1); expect(h.f.updates[0].id).toBe('m3');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.follow-target')!.disabled);
  h.click('.follow-target'); await settleView();
  expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m1'); expect(h.root.querySelector<HTMLTextAreaElement>('.direction')!.value).toBe('');
});

test('native picking consumes only the chosen click, Escape cancels, and teardown removes markers/listeners', async () => {
  const h = await harness(); const first = h.native('m1', '', 250); const second = h.native('m3', 'Pick me.', 600);
  let nativeClicks = 0; const nativeButton = second.element.querySelector('button')!; nativeButton.addEventListener('click', () => nativeClicks++);
  h.open(); h.click('[data-go=edit]'); await settleView(); h.click('.pick-message');
  expect(h.root.querySelector('.shell')!.classList.contains('picking')).toBe(true);
  nativeButton.click(); await until(() => h.root.querySelector<HTMLElement>('.target-name')?.dataset.messageId === 'm3');
  expect(nativeClicks).toBe(0); expect(h.root.querySelector('.follow-target')!.getAttribute('aria-pressed')).toBe('false');
  h.click('.pick-message'); h.dom.window.document.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(h.root.querySelector('.shell')!.classList.contains('picking')).toBe(false); expect(h.widgets[1].visible).toBe(true);
  nativeButton.click(); expect(nativeClicks).toBe(1);
  h.click('.pick-message'); h.switch(null); expect(h.dom.window.document.querySelector('[data-kazzware-target]')).toBeNull();
  h.teardown(); nativeButton.click(); expect(nativeClicks).toBe(2); expect(first.element.hasAttribute('data-kazzware-target')).toBe(false);
});

test('late follow responses cannot replace a pinned target or leak into another chat', async () => {
  const h = await harness(); const first = h.native('m1', '', 250); const second = h.native('m3', 'Later message.', 850);
  h.open(); h.click('[data-tab=edit]'); await settleView();
  h.hold(); first.move(-300); second.move(250); h.dom.window.document.dispatchEvent(new h.dom.window.Event('scroll')); await settleView(); expect(h.held.length).toBe(1);
  const input = h.root.querySelector<HTMLTextAreaElement>('.direction')!; input.value = 'Stay here'; input.dispatchEvent(new h.dom.window.Event('input'));
  h.release(); await settleView(); expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m1');
  h.hold(); h.click('.follow-target'); await settleView(); expect(h.held.length).toBe(1);
  h.switch('chat-b'); first.element.remove(); second.element.remove(); h.release();
  await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat');
  expect(h.root.querySelector('.direction')).toBeNull(); expect(h.dom.window.document.querySelector('[data-kazzware-target]')).toBeNull();
});

test('changing a manual target clears the old editor while loading; missing visible messages clear a followed target', async () => {
  const h = await harness(); const first = h.native('m1', '', 250); h.native('m3', 'New target.', 900);
  h.open(); h.click('[data-tab=edit]'); await settleView(); h.hold(); h.select('m3');
  expect(h.root.querySelector('.direction')).toBeNull(); await until(() => h.held.length === 1); h.release();
  await until(() => h.root.querySelector<HTMLElement>('.target-name')?.dataset.messageId === 'm3');
  h.click('.follow-target'); await settleView(); expect(h.root.querySelector<HTMLElement>('.target-name')!.dataset.messageId).toBe('m1');
  first.element.remove(); await settleView(); expect(h.root.querySelector('.direction')).toBeNull();
  expect(h.root.querySelector('.target-name')!.textContent).toBe('No message in view');
});

test('cancelling a pick resumes following even when the earlier selection reply is still pending', async () => {
  const h = await harness(); h.native('m1', '', 250); h.hold(); h.open(); h.click('[data-go=edit]'); await settleView(); expect(h.held.length).toBe(1);
  h.click('.pick-message'); h.click('.cancel-pick'); await settleView(); expect(h.held.length).toBe(2);
  h.release(); await until(() => h.root.querySelector('.target-name')!.textContent === '#1 · Elias');
  expect(h.root.querySelector('.follow-target')!.getAttribute('aria-pressed')).toBe('true');
});

test('scrolling back to the loaded message invalidates a slower reply for the message passed over', async () => {
  const h = await harness(); const first = h.native('m1', '', 250); const second = h.native('m3', 'Scrolled past.', 850);
  h.open(); h.click('[data-go=edit]'); await settleView(); h.hold(); first.move(-300); second.move(250);
  h.dom.window.document.dispatchEvent(new h.dom.window.Event('scroll')); await settleView(); expect(h.held.length).toBe(1);
  first.move(250); second.move(850); h.dom.window.document.dispatchEvent(new h.dom.window.Event('scroll')); await settleView();
  h.release(); await settleView(); expect(h.root.querySelector('.target-name')!.textContent).toBe('#1 · Elias');
  expect(first.element.hasAttribute('data-kazzware-target')).toBe(true);
});


test('ambiguous native highlights never fall back to a whole-message edit; closing can be followed by a new selection', async () => {
  const h = await harness(); h.f.messages.get('chat-a')![0].content = 'echo and echo'; h.native('m1', '', 250);
  const popup = await h.highlight('m1', 0, 4);
  expect(popup.querySelector('.feedback')!.textContent).toContain('Cannot match');
  expect(popup.querySelector<HTMLButtonElement>('.apply')!.disabled).toBe(true);
  expect(popup.querySelector<HTMLButtonElement>('.more')!.disabled).toBe(true);
  expect(h.requests.some(r => r.action === 'edit')).toBe(false);
  popup.querySelector<HTMLButtonElement>('.close')!.click();
  expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!.hidden).toBe(true);
  await h.highlight('m1', 5, 8); expect(popup.querySelector<HTMLButtonElement>('.more')!.disabled).toBe(false);
  h.switch('chat-b'); expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!.hidden).toBe(true);
});

test('a late highlight lookup cannot reopen the prompt after a chat change or dismissal', async () => {
  const h = await harness(); h.native('m1', '', 250); h.hold();
  const popup = await h.highlight('m1', 20, 24); expect(h.held.length).toBe(1);
  popup.querySelector<HTMLButtonElement>('.close')!.click(); h.release();
  expect(popup.querySelector<HTMLButtonElement>('.more')!.disabled).toBe(true);
  expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!.hidden).toBe(true);
  h.hold(); await h.highlight('m1', 3, 10); h.switch('chat-b'); h.release();
  await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat');
  expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!.hidden).toBe(true);
  h.teardown(); expect(h.dom.window.document.querySelector('[data-kazzware-owned=selection]')).toBeNull();
});

test('a stale native highlight refuses an edit when the underlying swipe or text changed', async () => {
  const h = await harness(); h.native('m1', '', 250); const popup = await h.highlight('m1', 20, 24);
  h.f.messages.get('chat-a')![0].content = 'Manually changed';
  const input = popup.querySelector<HTMLInputElement>('input')!; input.value = 'Replace'; input.dispatchEvent(new h.dom.window.Event('input'));
  popup.querySelector<HTMLButtonElement>('.apply')!.click();
  await until(() => popup.querySelector('.feedback')!.classList.contains('error'));
  expect(h.f.updates).toHaveLength(0); expect(h.f.modelInputs).toHaveLength(0);
});

test('refreshing a changed message retires a transferred highlight instead of widening it', async () => {
  const h = await harness(); h.native('m1', '', 250); const popup = await h.highlight('m1', 20, 24);
  popup.querySelector<HTMLButtonElement>('.more')!.click(); expect(h.root.querySelector('.range')!.textContent).toContain('4 characters only');
  h.f.messages.get('chat-a')![0].content = 'A newer manual version';
  h.click('[data-tab=settings]'); h.click('.reload-state');
  await until(() => h.root.querySelector('.status')!.textContent!.includes('Reloaded.'));
  h.click('[data-tab=edit]'); expect(h.root.querySelector('.apply')).toBeNull(); expect(h.root.querySelector('.direction')).toBeNull();
});

test('extending a native highlight across messages discards the earlier partial selection', async () => {
  const h = await harness(); const a = h.native('m1', '', 250), b = h.native('m3', 'Another message', 600);
  await h.highlight('m1', 20, 24);
  const range = h.dom.window.document.createRange(); range.setStart(a.element.querySelector('p')!.firstChild!, 0); range.setEnd(b.element.querySelector('p')!.firstChild!, 7);
  const selection = h.dom.window.getSelection()!; selection.removeAllRanges(); selection.addRange(range);
  h.dom.window.document.dispatchEvent(new h.dom.window.Event('selectionchange'));
  expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!.hidden).toBe(true);
  expect(h.requests.some(r => r.action === 'edit')).toBe(false);
});


test('selection surface waits through a held mouse/touch gesture and debounces keyboard changes', async () => {
  const h = await harness(); const message = h.native('m1', '', 250);
  const portal = document.querySelector<HTMLElement>('[data-kazzware-owned=selection]')!;
  message.element.dispatchEvent(new h.dom.window.MouseEvent('pointerdown', { bubbles: true, button: 0 }));
  await h.highlight('m1', 0, 2); expect(portal.hidden).toBe(true);
  await h.highlight('m1', 0, 10); expect(portal.hidden).toBe(true);
  expect(h.requests.filter(r => r.action === 'message')).toHaveLength(0);
  h.dom.window.dispatchEvent(new h.dom.window.Event('pointerup'));
  expect(portal.hidden).toBe(true); await new Promise(r => setTimeout(r, 190));
  expect(portal.hidden).toBe(false); expect(portal.shadowRoot!.querySelector('.quote')!.textContent).toBe('He watched');
  // A fresh keyboard selection is hidden immediately and appears only after settling.
  const selection = h.dom.window.getSelection()!, range = selection.getRangeAt(0); range.setEnd(message.element.querySelector('p')!.firstChild!, 15);
  document.dispatchEvent(new h.dom.window.Event('selectionchange'));
  expect(portal.hidden).toBe(true);
  await new Promise(r => setTimeout(r, 80)); range.setEnd(message.element.querySelector('p')!.firstChild!, 24);
  document.dispatchEvent(new h.dom.window.Event('selectionchange'));
  await new Promise(r => setTimeout(r, 100)); expect(portal.hidden).toBe(true);
  await new Promise(r => setTimeout(r, 90)); expect(portal.hidden).toBe(false);
  expect(portal.shadowRoot!.querySelector('.quote')!.textContent).toBe('He watched the pale orbs');
  message.element.dispatchEvent(new h.dom.window.MouseEvent('pointerdown', { bubbles: true }));
  h.dom.window.dispatchEvent(new h.dom.window.Event('pointercancel'));
  await new Promise(r => setTimeout(r, 190)); expect(portal.hidden).toBe(true);
});

test('opening beside a moved mascot preserves its position through navigation and close/reopen', async () => {
  const h = await harness(), pet = h.widgets[0], panel = h.widgets[1];
  const button = pet.root.shadowRoot!.querySelector('button')!;
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }));
  const original = { x: pet.x, y: pet.y }; button.click();
  expect(panel.x).toBe(original.x + 110 + 12); expect(panel.y).toBeGreaterThanOrEqual(8);
  h.click('[data-tab=settings]'); expect({ x: pet.x, y: pet.y }).toEqual(original);
  const position = { x: panel.x, y: panel.y }; h.click('[data-tab=chat]'); expect({ x: panel.x, y: panel.y }).toEqual(position);
  h.click('.close'); expect({ x: pet.x, y: pet.y }).toEqual(original);
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  button.click(); expect(panel.x).toBe(original.x + 40 + 110 + 12); expect(pet.x).toBe(original.x + 40);
});

async function enableCommentary(h: Awaited<ReturnType<typeof harness>>) {
  h.open(); h.click('[data-realm=playground]'); h.click('[data-go=commentary]');
  const checkbox = h.root.querySelector<HTMLInputElement>('.commentary-enabled')!; checkbox.checked = true;
  h.click('.save-commentary'); await until(() => h.f.state().settings.commentaryEnabled);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-commentary')!.disabled); h.click('.close');
}
test('home separates Toolkit tools from Playground fun across switcher, nav, and Settings', async () => {
  const h = await harness(); h.open();
  const shell = h.root.querySelector<HTMLElement>('.shell')!;
  expect(shell.dataset.realm).toBe('toolkit');
  expect(h.root.querySelectorAll('.orbit [data-go]')).toHaveLength(7);
  expect(h.root.querySelector('[data-go=twitch]')).toBeNull();
  expect(h.root.querySelector('nav [data-tab=gallery]')).toBeNull();
  h.click('[data-go=naming]'); expect(h.root.querySelector('.name-now')).not.toBeNull();
  h.click('.quick-settings'); expect(h.root.querySelector('.auto-name')).toBeNull(); expect(h.root.querySelector('.commentary-enabled')).toBeNull();

  // Switch to Playground realm and verify entertainment-only HUD + nav scoping.
  h.click('[data-tab=home]'); h.click('[data-realm=playground]');
  expect(shell.dataset.realm).toBe('playground');
  expect(h.root.querySelectorAll('.orbit [data-go]')).toHaveLength(7);
  expect(h.root.querySelector('[data-go=edit]')).toBeNull();
  expect(h.root.querySelector('nav [data-tab=slop]')).toBeNull();
  h.click('[data-go=commentary]'); expect(h.root.querySelector('.commentary-enabled')).not.toBeNull();

  // Switch back cleanly via nav realm button into Toolkit and test swipes.
  h.click('.nav-realm'); expect(shell.dataset.realm).toBe('toolkit');
  h.click('[data-go=swipes]'); expect(h.root.querySelector<HTMLDetailsElement>('.merge-drawer')!.open).toBe(true);
  const native = h.native('m1', '', 250); h.click('.pick-message'); native.element.querySelector('p')!.click();
  await until(() => h.root.querySelector<HTMLElement>('.target-name')?.dataset.messageId === 'm1');
  expect(shell.dataset.screen).toBe('swipes');
});

test('mobile peeker docks after a drag and preserves the desktop launcher position', async () => {
  const h = await harness(), pet = h.widgets[0], button = pet.root.shadowRoot!.querySelector('button')!;
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  const desktop = { x: pet.x, y: pet.y };
  Object.defineProperty(h.dom.window, 'innerWidth', { value: 390, configurable: true });
  h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  expect(pet.width).toBe(110); expect(pet.height).toBe(110); expect(button.classList.contains('peek')).toBe(true);
  const pointer = (type: string, x: number, y: number) => new h.dom.window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  button.dispatchEvent(pointer('pointerdown', 340, 400)); h.dom.window.dispatchEvent(pointer('pointermove', 30, 300)); h.dom.window.dispatchEvent(pointer('pointerup', 30, 300));
  expect(pet.x).toBe(8); expect(button.classList.contains('peek-left')).toBe(true);
  const dockedY = pet.y; button.click(); h.click('[data-realm=playground]'); h.click('[data-go=commentary]'); h.click('.close'); expect(pet.y).toBe(dockedY); expect(pet.x).toBe(8);
  Object.defineProperty(h.dom.window, 'innerWidth', { value: 1024, configurable: true }); h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  expect({ x: pet.x, y: pet.y }).toEqual(desktop); expect(pet.width).toBe(110); expect(button.classList.contains('peek')).toBe(false);
});

test('commentary preferences persist; until-closed survives skipped events and timed bubbles expire', async () => {
  const h = await harness(); h.open(); h.click('[data-realm=playground]'); h.click('[data-go=commentary]');
  h.root.querySelector<HTMLInputElement>('.commentary-enabled')!.checked = true;
  h.root.querySelector<HTMLInputElement>('.commentary-interval')!.value = '2';
  h.click('[data-duration="0"]'); h.click('[data-width="360"]'); h.click('.save-commentary');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-commentary')!.disabled);
  expect(h.f.state().settings.commentaryDuration).toBe(0); expect(h.f.state().settings.commentaryWidth).toBe(360); expect(h.f.state().settings.commentaryInterval).toBe(2);
  h.click('.close'); const message = h.f.messages.get('chat-a')![0];
  const event = () => h.event({ chatId: 'chat-a', message, action: 'navigated' }, 'MESSAGE_SWIPED');
  event(); await settleView(); expect(h.f.modelInputs).toHaveLength(0);
  message.swipe_id++; message.content = 'The light turns.'; h.f.outputs.push('Somebody should unplug that thing.'); event();
  const portal = document.querySelector<HTMLElement>('[data-kazzware-owned=commentary]')!;
  await until(() => !portal.hidden); expect(portal.style.width).toContain('360px');
  message.swipe_id++; message.content = 'He waits.'; event(); await settleView(); expect(portal.hidden).toBe(false); expect(h.f.modelInputs).toHaveLength(1);
  h.open(); h.click('[data-tab=commentary]'); h.click('[data-duration="14"]');
  h.root.querySelector<HTMLInputElement>('.commentary-duration')!.value = '3'; h.click('.save-commentary');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-commentary')!.disabled); h.click('.close');
  await new Promise(resolve => setTimeout(resolve, 3100)); expect(portal.hidden).toBe(true);
}, 10000);
test('opt-in commentary handles messages and swipes without opening the menu or writing to chat', async () => {
  const h = await harness(); const event = { chatId: 'chat-a', messageId: 'm1', generationType: 'normal' };
  h.event(event); await settleView(); expect(h.f.modelInputs).toHaveLength(0);
  await enableCommentary(h); h.f.outputs.push('Well, that is suspicious as hell.');
  h.event(event); await until(() => h.f.modelInputs.length === 1);
  const portal = document.querySelector<HTMLElement>('[data-kazzware-owned=commentary]')!;
  await until(() => !portal.hidden); expect(portal.textContent).toBe('');
  expect(portal.shadowRoot!.querySelector('span')!.textContent).toContain('suspicious');
  expect(h.widgets[1].visible).toBe(false); expect(h.f.updates).toHaveLength(0);
  h.event({ chatId: 'chat-a', message: h.f.messages.get('chat-a')![0] }, 'MESSAGE_SENT'); await settleView();
  expect(h.f.modelInputs).toHaveLength(1);
  portal.shadowRoot!.querySelector('button')!.click(); expect(portal.hidden).toBe(true);
  h.event(event); await settleView(); expect(portal.hidden).toBe(true);
  const message = h.f.messages.get('chat-a')![0]; message.swipe_id = 1; message.content = 'The door opened.';
  h.f.outputs.push('Doors. Always a terrible idea.');
  h.event({ chatId: 'chat-a', message, action: 'navigated' }, 'MESSAGE_SWIPED');
  await until(() => h.f.modelInputs.length === 2); await until(() => !portal.hidden);
  expect(portal.shadowRoot!.querySelector('span')!.textContent).toContain('Doors.');
  h.event({ ...event, generationType: 'quiet' }); h.event({ ...event, error: 'Failed' });
  await settleView(); expect(h.f.modelInputs).toHaveLength(2);
});

test('switching commentary off cancels its pending response and prevents a late bubble', async () => {
  const h = await harness(); await enableCommentary(h);
  const gate = deferred(); h.f.setGate(() => gate.promise); h.f.outputs.push('Too late.');
  h.event({ chatId: 'chat-a', messageId: 'm1', generationType: 'swipe' });
  await until(() => h.f.modelInputs.length === 1);
  h.open(); h.click('[data-tab=commentary]'); h.root.querySelector<HTMLInputElement>('.commentary-enabled')!.checked = false; h.click('.save-commentary');
  expect((h.f.modelInputs[0] as { signal: AbortSignal }).signal.aborted).toBe(true);
  gate.resolve(); await until(() => !h.f.state().settings.commentaryEnabled); h.click('.close');
  await settleView(); expect(document.querySelector<HTMLElement>('[data-kazzware-owned=commentary]')!.hidden).toBe(true);
  h.event({ chatId: 'chat-a', messageId: 'm1', generationType: 'normal' }); await settleView(); expect(h.f.modelInputs).toHaveLength(1);
});


test('swipe merger UI requires two selections and creates a new swipe with accessible Undo', async () => {
  const h = await harness(); const m = h.f.messages.get('chat-a')![0]; m.swipes = [m.content, 'He returns the key.']; m.swipe_dates = [100, 200];
  h.select('m1'); await until(() => !!h.root.querySelector('.direction'));
  h.click('.load-swipes'); await until(() => !!h.root.querySelector('.merge-form'));
  const form = h.root.querySelector<HTMLFormElement>('.merge-form')!, submit = h.root.querySelector<HTMLButtonElement>('.merge-now')!;
  expect(submit.disabled).toBe(true);
  const choices = form.querySelectorAll<HTMLInputElement>('input[type=checkbox]'); choices[0].checked = true; choices[0].dispatchEvent(new h.dom.window.Event('change', { bubbles: true })); expect(submit.disabled).toBe(true);
  choices[1].checked = true; choices[1].dispatchEvent(new h.dom.window.Event('change', { bubbles: true })); expect(submit.disabled).toBe(false);
  h.f.outputs.push('{"replacement":"He waits, then returns the key."}'); form.dispatchEvent(new h.dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => m.swipes!.length === 3); await until(() => !!h.root.querySelector('[data-merge-undo]'));
  expect(m.swipes!.slice(0, 2)).toEqual(['He watched the pale orbs. Then he waited.', 'He returns the key.']);
  await until(() => !h.root.querySelector<HTMLButtonElement>('[data-merge-undo]')!.disabled); h.click('[data-merge-undo]'); await until(() => m.swipes!.length === 2);
});

test('Summary+ edits timeline notes, saves planned beats, and keeps injection opt-in', async () => {
  const h = await harness(); h.native('m1', '', 250); h.select('m1'); await until(() => !!h.root.querySelector('.direction')); h.click('[data-tab=timeline]');
  expect(h.root.querySelector<HTMLInputElement>('.timeline-inject')!.checked).toBe(false);
  h.f.outputs.push('{"summary":"Elias watches and waits.","storyDate":"","storyTime":"","location":"","characters":"Elias"}'); h.click('.summarize-one');
  await until(() => !!h.root.querySelector('[data-entry]')); await until(() => !h.root.querySelector<HTMLButtonElement>('.summarize-one')!.disabled);
  expect(h.root.querySelector('.memory-date')!.textContent).toContain('DATE UNKNOWN');
  const form = h.root.querySelector<HTMLFormElement>('[data-entry]')!; form.querySelector<HTMLTextAreaElement>('[name=summary]')!.value = 'The user corrected this note.';
  form.dispatchEvent(new h.dom.window.Event('submit', { bubbles: true, cancelable: true })); await until(() => h.f.state().story.timeline[0].manual);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.summarize-one')!.disabled);
  const future = h.root.querySelector<HTMLFormElement>('.new-spoiler')!; future.querySelector<HTMLTextAreaElement>('[name=text]')!.value = '<img src=x onerror=alert(1)> A letter arrives.';
  future.dispatchEvent(new h.dom.window.Event('submit', { bubbles: true, cancelable: true })); await until(() => !!h.root.querySelector('.future-beat'));
  expect(h.root.querySelector('.future-beat img')).toBeNull(); expect(h.f.state().story.spoilers[0].afterMessages).toBeNull(); expect(h.f.state().settings.spoilersEnabled).toBe(false);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.summarize-one')!.disabled);
  const inject = h.root.querySelector<HTMLInputElement>('.timeline-inject')!; inject.checked = true; inject.dispatchEvent(new h.dom.window.Event('change'));
  await until(() => h.f.state().settings.timelineInject); expect(h.f.updates).toHaveLength(0);
});

test('namer settings save the interval and manual naming exposes title Undo', async () => {
  const h = await harness(); h.open(); h.click('[data-tab=naming]');
  h.root.querySelector<HTMLInputElement>('.auto-name')!.checked = true; h.root.querySelector<HTMLInputElement>('.name-interval')!.value = '30'; h.click('.save-naming');
  await until(() => h.f.state().settings.nameInterval === 30); expect(h.f.state().settings.autoName).toBe(true);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.name-now')!.disabled); h.f.outputs.push('{"name":"The Lighthouse Keeps Its Secrets"}'); h.click('.name-now');
  await until(() => !!h.root.querySelector('[data-name-undo]')); expect(h.root.querySelector('.chat-name')!.textContent).toBe('The Lighthouse Keeps Its Secrets');
  await until(() => !h.root.querySelector<HTMLButtonElement>('[data-name-undo]')!.disabled); h.click('[data-name-undo]'); await until(() => h.f.chats.get('chat-a')!.name === 'The Lighthouse');
});

test('Summary+ automation follows completed replies, swipe navigation and native edits without counting them as new titles', async () => {
  const h = await harness(); h.f.state().settings.timelineAuto = true; h.f.state().settings.autoName = true;
  h.open(); h.click('[data-tab=settings]'); h.click('.reload-state');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-settings')!.disabled); h.click('[data-tab=naming]');
  expect(h.root.querySelector<HTMLInputElement>('.auto-name')!.checked).toBe(true);
  const m = h.f.messages.get('chat-a')![0];
  h.f.outputs.push('{"name":"The Lighthouse Watches"}', '{"summary":"He waits.","storyDate":"","storyTime":"","location":"","characters":""}');
  h.event({ chatId: 'chat-a', messageId: m.id, generationType: 'normal' });
  await until(() => h.f.state().story.timeline.length === 1);
  m.swipe_id = 1; m.content = 'He leaves.'; h.f.outputs.push('{"summary":"He leaves.","storyDate":"","storyTime":"","location":"","characters":""}');
  h.event({ chatId: 'chat-a', message: m }, 'MESSAGE_SWIPED');
  await until(() => h.f.state().story.timeline[0].summary === 'He leaves.');
  m.content = 'He returns.'; h.f.outputs.push('{"summary":"He returns.","storyDate":"","storyTime":"","location":"","characters":""}');
  h.event({ chatId: 'chat-a', message: m }, 'MESSAGE_EDITED');
  await until(() => h.f.state().story.timeline[0].summary === 'He returns.');
  expect(h.f.state().story.nameCount).toBe(0); expect(h.f.state().story.names).toHaveLength(1);
  h.event({ chatId: 'chat-a', messageId: m.id, generationType: 'quiet' });
  await settleView(); expect(h.f.modelInputs).toHaveLength(4);
});


test('plus saves a chat, Manage reopens it, and clearing requires a separate confirmation', async () => {
  const h = await harness(); h.f.state().turns.push({ role: 'assistant', content: 'Old reply', at: 1 });
  h.open(); h.click('[data-tab=settings]'); h.click('.reload-state');
  await until(() => h.root.querySelector('.status')!.textContent!.includes('Reloaded.')); h.click('[data-tab=chat]');
  const draft = h.root.querySelector<HTMLTextAreaElement>('.ask')!;
  draft.value = 'Unsent draft'; draft.dispatchEvent(new h.dom.window.Event('input'));
  h.click('.new-kazz-chat');
  await until(() => !!h.root.querySelector('.chat-empty'));
  expect(h.f.state().conversations[0].turns[0].content).toBe('Old reply');
  expect(h.root.querySelector<HTMLTextAreaElement>('.ask')!.value).toBe('');
  h.click('.chat-more'); expect(h.root.querySelector<HTMLElement>('.chat-popover')!.hidden).toBe(false);
  h.click('.manage-chats'); expect(h.root.querySelector<HTMLElement>('.chat-manager')!.hidden).toBe(false);
  h.click('.open-conversation'); await until(() => h.root.querySelector('.transcript')!.textContent!.includes('Old reply'));
  h.click('.chat-more'); h.click('.clear-chat');
  expect(h.root.querySelector<HTMLElement>('.reset-chat-confirm')!.hidden).toBe(false);
  expect(h.root.activeElement?.className).toBe('cancel-reset-chat');
  h.click('.cancel-reset-chat'); expect(h.requests.some(r => r.action === 'resetChat')).toBe(false);
  expect(h.f.state().turns[0].content).toBe('Old reply');
  h.click('.chat-more'); h.click('.clear-chat'); h.click('.confirm-reset-chat');
  await until(() => !!h.root.querySelector('.chat-empty'));
  expect(h.f.state().turns).toHaveLength(0); expect(h.f.updates).toHaveLength(0);
  h.click('.chat-more'); h.click('.clear-chat'); h.switch('chat-b');
  await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat');
  expect(h.root.querySelector<HTMLElement>('.reset-chat-confirm')!.hidden).toBe(true);
});

test('Chat shows typing, streams plain text before completion, and ignores late replies after a roleplay switch', async () => {
  const h = await harness(); h.open(); h.click('[data-tab=chat]');
  const thinking = deferred(), tokens = deferred(); h.f.setGate(() => thinking.promise);
  const answer = JSON.stringify({ action: 'answer', text: 'Hello <script>bad()</script> Operator' });
  h.f.outputs.push(answer); h.f.stream(['{"action":"answer","text":"Hello <script>bad()</script>', ' Operator"}'], i => i === 0 ? tokens.promise : Promise.resolve());
  const input = h.root.querySelector<HTMLTextAreaElement>('.ask')!; input.value = 'Hi Kazz'; input.dispatchEvent(new h.dom.window.Event('input')); h.click('.send');
  await until(() => h.f.modelInputs.length === 1);
  expect(h.root.querySelector<HTMLElement>('.chat-pending')!.hidden).toBe(false);
  expect(h.root.querySelector<HTMLElement>('.typing')!.hidden).toBe(false);
  expect(h.root.querySelector<HTMLButtonElement>('.new-kazz-chat')!.disabled).toBe(true);
  thinking.resolve(); await until(() => h.root.querySelector('.stream-text')!.textContent!.includes('<script>'));
  expect(h.root.querySelector('.stream-text script')).toBeNull();
  expect(h.root.querySelector<HTMLElement>('.typing')!.hidden).toBe(true);
  expect(h.f.state().turns).toHaveLength(1);
  h.click('.close');
  const typingPortal = h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=typing]')!;
  expect(typingPortal.hidden).toBe(false); expect(typingPortal.shadowRoot!.textContent).toContain('Kazz is typing');
  h.switch('chat-b'); tokens.resolve();
  expect(typingPortal.hidden).toBe(true);
  await until(() => h.root.querySelector('.chat-name')!.textContent === 'Other chat');
  await settleView(); expect(h.root.querySelector('.transcript')!.textContent).not.toContain('Hello');
  expect(h.f.state('chat-a').turns.filter(t => t.role === 'assistant')).toHaveLength(0);
});

test('cut-off streaming reply is removed; cutoff setting is saved and sent to the chosen connection', async () => {
  const h = await harness(); h.open(); h.click('[data-tab=settings]');
  const cutoff = h.root.querySelector<HTMLInputElement>('.max-output-tokens')!; cutoff.value = '512'; cutoff.dispatchEvent(new h.dom.window.Event('input'));
  h.click('.save-settings'); await until(() => h.f.state().settings.maxOutputTokens === 512);
  await settleView(); h.click('[data-tab=chat]'); const gate = deferred();
  h.f.outputs.push('{"action":"answer","text":"Partial reply"}'); h.f.setFinish('length');
  h.f.stream(['{"action":"answer","text":"Partial'], () => gate.promise);
  const ask = h.root.querySelector<HTMLTextAreaElement>('.ask')!; ask.value = 'Hi'; ask.dispatchEvent(new h.dom.window.Event('input')); h.click('.send');
  await until(() => h.root.querySelector('.stream-text')!.textContent === 'Partial');
  gate.resolve(); await until(() => h.root.querySelector('.status')!.textContent!.includes('cut short'));
  await until(() => h.root.querySelector<HTMLElement>('.chat-pending')!.hidden);
  expect(h.root.querySelector('.transcript')!.textContent).not.toContain('Partial');
  expect(h.f.modelInputs.at(-1)).toMatchObject({ parameters: { max_tokens: 512 } });
});

test('Reset widget position restores an off-screen mascot and keeps mobile peeking and chat data', async () => {
  const h = await harness(), pet = h.widgets[0];
  const button = pet.root.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  pet.x = 5000; pet.y = 5000;
  h.open(); h.click('.quick-settings'); h.click('.recover-widget');
  expect(pet.visible).toBe(true); expect(h.widgets[1].visible).toBe(false);
  expect(pet.x).toBeLessThan(h.dom.window.innerWidth); expect(pet.y).toBeLessThan(h.dom.window.innerHeight);
  expect(h.widgets).toHaveLength(2); expect(h.f.state().settings.connectionId).toBe('connection'); expect(h.f.updates).toHaveLength(0);
  Object.defineProperty(h.dom.window, 'innerWidth', { value: 390, configurable: true }); h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  h.open(); h.click('.recover-widget'); expect(pet.width).toBe(110); expect(pet.height).toBe(110); expect(pet.x).toBe(272);
  expect(button.classList.contains('peek')).toBe(true);
});


test('completed stream becomes one saved reply and removes both typing indicators', async () => {
  const h = await harness(); h.open(); h.click('[data-tab=chat]'); const gate = deferred();
  const answer = '{"action":"answer","text":"Complete reply"}'; h.f.outputs.push(answer);
  h.f.stream(['{"action":"answer","text":"Complete', ' reply"}'], i => i === 0 ? gate.promise : Promise.resolve());
  const ask = h.root.querySelector<HTMLTextAreaElement>('.ask')!; ask.value = 'Hi'; ask.dispatchEvent(new h.dom.window.Event('input')); h.click('.send');
  await until(() => h.root.querySelector('.stream-text')!.textContent === 'Complete');
  gate.resolve(); await until(() => h.root.querySelector('.status')!.textContent!.includes('Kazz has replied'));
  expect(h.root.querySelector<HTMLElement>('.chat-pending')!.hidden).toBe(true);
  expect(h.root.querySelectorAll('.transcript>.assistant')).toHaveLength(1);
  expect(h.root.querySelector('.transcript>.assistant')!.textContent).toBe('KAZZComplete reply');
  expect(h.dom.window.document.querySelector<HTMLElement>('[data-kazzware-owned=typing]')!.hidden).toBe(true);
  expect(h.root.querySelector<HTMLButtonElement>('.new-kazz-chat')!.disabled).toBe(false);
});


test('reply length presets and custom Enter save beside Send without submitting or losing the draft', async () => {
  const h = await harness(); h.open(); h.click('[data-tab=chat]');
  const ask = h.root.querySelector<HTMLTextAreaElement>('.ask')!; ask.value = 'Unsent question'; ask.dispatchEvent(new h.dom.window.Event('input'));
  h.click('.reply-length-toggle'); expect(h.root.querySelector<HTMLElement>('.reply-length-popover')!.hidden).toBe(false);
  h.click('[data-reply-words="40"]'); await until(() => h.root.querySelector('.reply-length-toggle')!.textContent!.includes('40 words'));
  expect(h.root.querySelector<HTMLTextAreaElement>('.ask')!.value).toBe('Unsent question');
  h.click('.reply-length-toggle'); const custom = h.root.querySelector<HTMLInputElement>('.reply-words')!; custom.value = '7';
  custom.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await until(() => h.root.querySelector('.reply-length-toggle')!.textContent!.includes('7 words'));
  expect(h.requests.some(r => r.action === 'ask')).toBe(false); expect(h.f.modelInputs).toHaveLength(0);
  h.click('.reply-length-toggle'); h.root.querySelector<HTMLInputElement>('.reply-words')!.value = '2001'; h.click('.save-reply-length');
  expect(h.f.state().settings.chatMaxWords).toBe(7);
  h.click('[data-reply-words="0"]'); await until(() => h.root.querySelector('.reply-length-toggle')!.textContent!.includes('No word cap'));
  h.click('.quick-settings'); expect(h.root.querySelector<HTMLInputElement>('.chat-max-words')!.value).toBe('0');
});

test('capped replies show their limit as metadata without changing the saved dialogue', async () => {
  const h = await harness(); h.f.state().settings.chatMaxWords = 2;
  h.open(); h.click('.quick-settings'); h.click('.reload-state'); await until(() => h.root.querySelector('.status')!.textContent!.includes('Reloaded.'));
  h.click('[data-tab=chat]'); h.f.outputs.push('{"action":"answer","text":"One two three four."}');
  const ask = h.root.querySelector<HTMLTextAreaElement>('.ask')!; ask.value = 'Hey'; ask.dispatchEvent(new h.dom.window.Event('input')); h.click('.send');
  await until(() => h.root.querySelector('.reply-limit-note')?.textContent === 'Shortened to 2 words');
  expect(h.f.state().turns.at(-1)?.content).toBe('One two…');
  expect(h.f.state().turns.at(-1)?.content).not.toContain('Shortened');
});


test('widget style overrides the device, restores each pose position and scales the complete peeker', async () => {
  const h = await harness(), pet = h.widgets[0], button = pet.root.shadowRoot!.querySelector('button')!;
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  const floatingPosition = { x: pet.x, y: pet.y };
  h.open(); h.click('.quick-settings'); h.click('[data-widget-style=peeking]'); h.click('.save-settings');
  await until(() => h.f.state().settings.widgetStyle === 'peeking'); await settleView();
  expect(button.classList.contains('peek')).toBe(true);
  expect(pet.width).toBe(110); expect(pet.height).toBe(110); expect(pet.x).toBe(h.dom.window.innerWidth - 118);
  expect(pet.root.shadowRoot!.querySelector('img')!.src).toContain('kazz-peek.png');
  h.click('.close');
  button.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true })); const peekY = pet.y;
  h.open(); h.click('.quick-settings'); h.click('[data-widget-style=floating]'); h.click('.save-settings');
  await until(() => h.f.state().settings.widgetStyle === 'floating'); await settleView();
  expect(button.classList.contains('peek')).toBe(false); expect({ x: pet.x, y: pet.y }).toEqual(floatingPosition);
  Object.defineProperty(h.dom.window, 'innerWidth', { value: 390, configurable: true }); h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  expect(button.classList.contains('peek')).toBe(false); expect(pet.width).toBe(110);
  h.click('[data-widget-style=peeking]'); const size = h.root.querySelector<HTMLInputElement>('.size')!; size.value = '150'; size.dispatchEvent(new h.dom.window.Event('input'));
  h.click('.save-settings'); await until(() => h.f.state().settings.mascotSize === 150); await settleView();
  expect(button.classList.contains('peek')).toBe(true); expect(pet.width).toBe(150); expect(pet.height).toBe(150);
  expect(pet.x).toBe(232); expect(pet.y).toBe(peekY);
  expect(pet.x + pet.width).toBeLessThanOrEqual(382);
  h.click('[data-widget-style=auto]'); h.click('.save-settings'); await until(() => h.f.state().settings.widgetStyle === 'auto'); await settleView();
  expect(button.classList.contains('peek')).toBe(true);
  Object.defineProperty(h.dom.window, 'innerWidth', { value: 1024, configurable: true }); h.dom.window.dispatchEvent(new h.dom.window.Event('resize'));
  expect(button.classList.contains('peek')).toBe(false); expect(pet.root.shadowRoot!.querySelector('img')!.src).toContain('kazz-curled.png');
  expect(h.widgets).toHaveLength(2); expect(h.f.updates).toHaveLength(0); expect(h.f.modelInputs).toHaveLength(0);
});

test('window size presets, corner resizing, and direct workspace navigation work cleanly', async () => {
  const h = await harness(), panel = h.widgets[1];
  h.open();
  expect(panel.width).toBe(450);
  h.click('.hud-resize'); expect(panel.width).toBe(580);
  h.click('.hud-resize'); expect(panel.width).toBe(390);
  h.click('.hud-resize'); expect(panel.width).toBe(450);
  h.click('[data-realm=playground]'); h.click('[data-go=gallery]'); expect(h.root.querySelector<HTMLElement>('.shell')!.dataset.screen).toBe('gallery');
  h.click('.gallery-settings'); expect(h.root.querySelector<HTMLElement>('.shell')!.dataset.screen).toBe('settings');
  expect(h.root.querySelector<HTMLDetailsElement>('.settings-tuning')!.open).toBe(true);
  h.click('[data-panel-size=wide]'); expect(panel.width).toBe(580);
  const grip = h.root.querySelector<HTMLButtonElement>('.resize-handle')!;
  grip.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  expect(panel.width).toBe(628);
  h.click('.reset-panel-size'); expect(panel.width).toBe(450);
  h.click('.nav-realm'); h.click('[data-go=chat]'); expect(h.root.querySelector<HTMLElement>('.shell')!.dataset.screen).toBe('chat');
});

test('twitch chat replaces Kazz launcher with a live screen widget, reacts to messages, and restores mascot when off', async () => {
  const h = await harness(), pet = h.widgets[0];
  const petRoot = pet.root.shadowRoot!;
  const petBtn = petRoot.querySelector<HTMLButtonElement>('button.mascot')!;
  const screen = petRoot.querySelector<HTMLElement>('.twitch-screen')!;
  expect(petBtn.hidden).toBe(false); expect(screen.hidden).toBe(true);
  h.open(); h.click('[data-realm=playground]'); h.click('[data-go=twitch]');
  expect(h.root.querySelector<HTMLElement>('.shell')!.dataset.screen).toBe('twitch');
  h.f.outputs.push('{"viewers":1580,"messages":[{"author":"stream_fan","badge":"SUB","text":"<script>x=1</script>WHO IS KNOCKING KEKW"}]}');
  h.root.querySelector<HTMLInputElement>('.twitch-enabled')!.checked = true;
  h.click('[data-tw-sec="30"]');
  h.click('.save-twitch');
  await until(() => h.f.state().settings.twitchEnabled && h.f.state().settings.twitchInterval === 30);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-twitch')!.disabled);
  h.click('.close');
  expect(pet.visible).toBe(true); expect(petBtn.hidden).toBe(true); expect(screen.hidden).toBe(false);
  expect(pet.width).toBe(300); expect(pet.height).toBe(360);
  await until(() => screen.querySelectorAll('.twitch-msg').length === 1);
  expect(screen.querySelector('.twitch-log script')).toBeNull();
  expect(screen.querySelector('.tw-emote')!.textContent).toBe('KEKW');
  expect(screen.querySelector('.twitch-viewers')!.textContent).toContain('1.6k');
  // Broadcaster input sends a LIVE message directly into the widget.
  const sayInput = screen.querySelector<HTMLInputElement>('.twitch-say-input')!;
  sayInput.value = 'stay tuned chat';
  screen.querySelector<HTMLFormElement>('.twitch-say-form')!.dispatchEvent(new h.dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => screen.querySelectorAll('.twitch-msg').length === 2);
  expect(screen.querySelector('.twitch-msg.own')!.textContent).toContain('stay tuned chat');
  // Real-time roleplay generation triggers a new reaction wave when unpaused.
  h.f.outputs.push('{"viewers":1820,"messages":[{"author":"chatter2","text":"monkaS run"}]}');
  h.event({ chatId: 'chat-a', messageId: 'm1', generationType: 'normal' });
  await until(() => screen.querySelectorAll('.twitch-msg').length === 3);
  // Pausing stops subsequent event waves; turning Twitch chat off restores Kazz mascot.
  screen.querySelector<HTMLButtonElement>('.twitch-pause')!.click();
  h.event({ chatId: 'chat-a', messageId: 'm1', generationType: 'normal' });
  await settleView();
  expect(screen.querySelectorAll('.twitch-msg')).toHaveLength(3);
  screen.querySelector<HTMLButtonElement>('.twitch-config')!.click();
  expect(h.root.querySelector<HTMLElement>('.shell')!.dataset.screen).toBe('twitch');
  h.root.querySelector<HTMLInputElement>('.twitch-enabled')!.checked = false;
  h.click('.save-twitch');
  await until(() => !h.f.state().settings.twitchEnabled);
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-twitch')!.disabled);
  h.click('.close');
  expect(petBtn.hidden).toBe(false); expect(screen.hidden).toBe(true);
  expect(pet.width).toBe(110); expect(pet.height).toBe(110);
});

test('themes, swap-in screens (Phone, OST, RPG), and Arcade toys (Ticker, Trophies, Choice composer drafting) work cohesively', async () => {
  const h = await harness(), pet = h.widgets[0], panel = h.widgets[1], petRoot = pet.root.shadowRoot!;
  // Theme preset updates CSS variables cleanly and persists.
  h.open(); h.click('.quick-settings');
  h.click('[data-theme=violet]');
  expect(panel.root.style.getPropertyValue('--coral')).toBe('#a970ff');
  h.click('.save-settings'); await until(() => h.f.state().settings.theme === 'violet');
  expect(pet.root.style.getPropertyValue('--coral')).toBe('#a970ff');

  // Swap into KazzPhone backstage chat without adding extra widgets (navigate via Playground realm).
  h.click('[data-tab=home]'); h.click('[data-realm=playground]'); h.click('[data-tab=twitch]');
  h.f.outputs.push('{"channel":"Cast Backstage","messages":[{"sender":"Elias","handle":"@keeper","color":"#b6d8ea","text":"why is the staircase so tall"}]}');
  h.click('[data-wmode=phone]'); h.click('.save-twitch');
  await until(() => h.f.state().settings.widgetMode === 'phone');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-twitch')!.disabled);
  h.click('.close');
  const phoneEl = petRoot.querySelector<HTMLElement>('.phone-screen')!;
  expect(phoneEl.hidden).toBe(false); expect(h.widgets).toHaveLength(2);
  await until(() => phoneEl.textContent!.includes('why is the staircase so tall'));

  // Swap into Scene OST and toggle audio playback safely in headless env.
  h.f.outputs.push('{"title":"Brass Key Nocturne","artist":"Midnight Keepers","album":"OST","bpm":120,"mood":"Tension","accent":"#a970ff","commentary":"Moody stairs."}');
  h.open(); h.click('[data-tab=twitch]'); h.click('[data-wmode=ost]'); h.click('.save-twitch');
  await until(() => h.f.state().settings.widgetMode === 'ost');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-twitch')!.disabled);
  h.click('.close');
  const ostEl = petRoot.querySelector<HTMLElement>('.ost-screen')!;
  expect(ostEl.hidden).toBe(false);
  await until(() => ostEl.textContent!.includes('Brass Key Nocturne'));
  ostEl.querySelector<HTMLButtonElement>('.ost-audio-toggle')!.click();
  expect(ostEl.textContent).toContain('SYNTH ON');

  // Swap into RPG Scene HUD.
  h.f.outputs.push('{"route":"STAIRWELL ROUTE","risk":"HIGH","affinityName":"Elias","affinityHearts":4,"stats":[{"label":"Tension","value":91,"color":"#a970ff"}],"chips":["KEY HELD"],"statusNote":"Don’t blink."}');
  h.open(); h.click('[data-tab=twitch]'); h.click('[data-wmode=rpg]'); h.click('.save-twitch');
  await until(() => h.f.state().settings.widgetMode === 'rpg');
  await until(() => !h.root.querySelector<HTMLButtonElement>('.save-twitch')!.disabled);
  h.click('.close');
  const rpgEl = petRoot.querySelector<HTMLElement>('.rpg-screen')!;
  expect(rpgEl.hidden).toBe(false);
  await until(() => rpgEl.textContent!.includes('STAIRWELL ROUTE'));

  // Enable Ticker, Trophies, and Choices in Arcade and draft a choice into the host composer.
  h.open(); h.click('[data-tab=arcade]');
  for (const cls of ['.fx-ticker', '.fx-trophies', '.fx-choices']) {
    const inp = h.root.querySelector<HTMLInputElement>(cls)!;
    inp.checked = true; inp.dispatchEvent(new h.dom.window.Event('change'));
    await until(() => !h.root.querySelector<HTMLButtonElement>('.fx-pulse-btn')!.disabled);
  }
  h.f.outputs.push('{"news":[{"tag":"BREAKING","headline":"Keeper still clutches brass key"}],"trophy":{"unlock":true,"title":"Stairwell Standoff","description":"Reached Act I","icon":"🔑","rarity":"rare"},"choices":[{"label":"Demand key","vibe":"Bold","draft":"Hand me the brass key now.","wildcard":false}]}');
  h.click('.fx-pulse-btn');
  await until(() => h.f.state().trophies.length === 1);
  h.click('.close');
  const ticker = document.querySelector<HTMLElement>('[data-kazzware-owned=ticker]')!;
  const trophyToast = document.querySelector<HTMLElement>('[data-kazzware-owned=trophy]')!;
  const choicesBar = document.querySelector<HTMLElement>('[data-kazzware-owned=choices]')!;
  expect(ticker.hidden).toBe(false);
  expect(ticker.shadowRoot!.textContent).toContain('Keeper still clutches brass key');
  expect(trophyToast.hidden).toBe(false);
  expect(trophyToast.shadowRoot!.textContent).toContain('Stairwell Standoff');
  expect(choicesBar.hidden).toBe(false);
  choicesBar.shadowRoot!.querySelector<HTMLButtonElement>('[data-choice-id]')!.click();
  choicesBar.shadowRoot!.querySelector<HTMLButtonElement>('.ch-draft')!.click();
  expect(h.draft()).toBe('Hand me the brass key now.');

  // Enabling Workshop-only mode hides Playground UI & mutes fun widgets/portals without erasing saved prefs.
  h.open(); h.click('.quick-settings');
  h.root.querySelector<HTMLInputElement>('.workshop-only')!.checked = true;
  h.click('.save-settings'); await until(() => h.f.state().settings.workshopOnly);
  expect(h.root.querySelector('[data-realm=playground]')).toBeNull();
  expect(h.root.querySelector('.nav-realm')).toBeNull();
  h.click('.close');
  expect(petRoot.querySelector<HTMLButtonElement>('button.mascot')!.hidden).toBe(false);
  expect(rpgEl.hidden).toBe(true);
  expect(ticker.hidden).toBe(true);
  expect(choicesBar.hidden).toBe(true);
  expect(pet.width).toBe(110); expect(pet.height).toBe(110);

  // Turning Workshop-only mode back off restores saved RPG widget & Playground overlays cleanly.
  h.open(); h.click('.quick-settings');
  h.root.querySelector<HTMLInputElement>('.workshop-only')!.checked = false;
  h.click('.save-settings'); await until(() => !h.f.state().settings.workshopOnly);
  expect(h.root.querySelector('.nav-realm')).not.toBeNull();
  h.click('.close');
  expect(rpgEl.hidden).toBe(false);
  expect(ticker.hidden).toBe(false);
  expect(choicesBar.hidden).toBe(false);
});
