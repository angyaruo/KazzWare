import { escapeHTML as e, type ViewState } from './shared';

export type ChatStream = { conversationId: string; user: string; text: string };

export const CHAT_CSS = `
.chat-layout {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Top compact session strip */
.chat-session {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-left: 2px solid var(--coral);
  border-radius: 9px;
  flex-shrink: 0;
}
.chat-session-info {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.chat-session strong {
  font: 700 12px/1 var(--mono);
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--paper);
  white-space: nowrap;
}
.chat-session-info > span {
  font: 500 11px/1.2 var(--mono);
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.chat-actions {
  display: flex;
  gap: 5px;
  align-items: center;
  flex-shrink: 0;
  pointer-events: auto;
}
.chat-icon {
  min-height: 28px;
  height: 28px;
  width: 28px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--paper);
  font: 600 16px/1 var(--mono);
}
.chat-icon:hover:enabled, .chat-icon:focus-visible {
  border-color: var(--coral);
  background: rgba(255, 88, 102, 0.14);
}
.chat-options { position: relative; }
.chat-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 8;
  width: 168px;
  padding: 5px;
  background: rgba(11, 13, 19, 0.96);
  backdrop-filter: blur(18px);
  border: 1px solid var(--coral-hairline);
  border-radius: 9px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
}
.chat-popover button {
  display: block;
  width: 100%;
  min-height: 34px;
  text-align: left;
  font-size: 12px;
  padding: 7px 9px;
  border: 0;
  border-radius: 6px;
  background: none;
}
.chat-popover button:hover:enabled {
  background: rgba(255, 88, 102, 0.15);
  box-shadow: none;
}

/* Spacious middle transcript */
.transcript {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 110px;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 88, 102, 0.45) transparent;
  padding: 4px 4px 6px 0;
}
.bubble {
  pointer-events: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: rgba(255, 255, 255, 0.035);
  color: var(--paper);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-left: 2px solid var(--coral);
  border-radius: 3px 11px 11px 11px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.58;
  margin-right: 18px;
  flex-shrink: 0;
}
.bubble.user {
  margin: 0 0 0 26px;
  background: rgba(182, 216, 234, 0.11);
  color: #f3f7fb;
  border-color: rgba(182, 216, 234, 0.25);
  border-left: 1px solid rgba(182, 216, 234, 0.25);
  border-right: 2px solid var(--ice);
  border-radius: 11px 3px 11px 11px;
}
.speaker {
  display: block;
  font: 700 9px/1 var(--mono);
  letter-spacing: .1em;
  color: var(--coral-bright);
  margin-bottom: 5px;
}
.bubble.user .speaker { color: var(--ice); }

.chat-pending { display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; }
.chat-pending[hidden], .typing[hidden] { display: none; }
.typing { color: var(--muted); font-style: italic; }
.typing-dots { display: inline-flex; padding-left: 2px; }
.typing-dots i { font-style: normal; animation: typing-dot 1.2s ease-in-out infinite; }
.typing-dots i:nth-child(2) { animation-delay: .16s; }
.typing-dots i:nth-child(3) { animation-delay: .32s; }
@keyframes typing-dot {
  0%, 70%, 100% { opacity: .3; transform: translateY(0); }
  35% { opacity: 1; transform: translateY(-3px); }
}

.chat-empty {
  margin: auto 0;
  background: rgba(255, 255, 255, 0.02);
  padding: 18px 14px;
  border: 1px dashed rgba(255, 255, 255, 0.14);
  border-radius: 11px;
  text-align: center;
}
.chat-empty strong { display: block; font-size: 13.5px; color: #fff; }
.chat-empty p { font-size: 12px; color: var(--muted); margin: 4px 0 0; }

/* Inline conversation drawers */
.chat-manager, .reset-chat-confirm {
  pointer-events: auto;
  flex-shrink: 0;
  background: rgba(12, 15, 22, 0.94);
  border: 1px solid var(--coral-hairline);
  border-radius: 10px;
  padding: 11px 12px;
}
.chat-manager-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.chat-manager small { font-size: 10.5px; color: var(--muted); margin-top: 2px; }
.saved-chats { max-height: 170px; overflow: auto; margin-top: 8px; scrollbar-width: thin; }
.saved-chat {
  display: flex;
  gap: 6px;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 5px 0;
}
.open-conversation {
  flex: 1;
  min-width: 0;
  text-align: left;
  border: 0;
  background: none;
  padding: 5px 6px;
  min-height: 36px;
}
.open-conversation:hover:enabled { background: rgba(255, 255, 255, 0.05); box-shadow: none; }
.open-conversation strong {
  display: block;
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.open-conversation small { display: block; margin-top: 2px; font-size: 10.5px; }
.delete-conversation { flex-shrink: 0; font-size: 16px; }
.saved-chats p, .reset-chat-confirm p { font-size: 12px; line-height: 1.5; }
.reset-chat-confirm .row { margin-top: 10px; }
.reset-chat-confirm button { min-height: 32px; font-size: 12px; }
.reset-chat-confirm .confirm-reset-chat { border-color: var(--coral); color: var(--coral-bright); }

/* Docked bottom composer with compact leaning Kazz */
.chat-composer-block {
  position: relative;
  flex-shrink: 0;
  margin-top: 0;
}
.chat-perch {
  position: relative;
  height: 30px;
  pointer-events: none;
  z-index: 2;
}
.chat-perch img {
  position: absolute;
  right: 8px;
  bottom: -8px;
  width: 84px;
  height: 70px;
  object-fit: contain;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.65));
}
.chat-compose {
  position: relative;
  pointer-events: auto;
  background: rgba(14, 17, 25, 0.85);
  border: 1px solid rgba(255, 88, 102, 0.34);
  border-radius: 11px;
  padding: 8px 10px 7px;
  box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.25);
}
.chat-compose > label {
  font: 600 9.5px/1 var(--mono);
  letter-spacing: .09em;
  color: var(--ice);
}
.chat-compose textarea {
  margin-top: 5px;
  min-height: 44px;
  max-height: 120px;
  padding: 7px 10px;
  font: 13.5px/1.45 system-ui, -apple-system, sans-serif;
  border-color: rgba(255, 255, 255, 0.11);
  background: rgba(7, 8, 12, 0.68);
  resize: vertical;
}
.chat-compose-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 7px;
}
.chat-compose-footer .send {
  margin: 0;
  min-height: 30px;
  padding: 4px 14px;
  font-size: 12px;
  flex-shrink: 0;
}
.reply-length-controls { position: relative; min-width: 0; }
.reply-length-toggle {
  font: 500 10.5px/1 var(--mono);
  color: var(--muted);
  border: 1px solid rgba(255, 255, 255, 0.13);
  padding: 5px 9px;
  min-height: 28px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 7px;
}
.reply-length-popover {
  position: absolute;
  left: 0;
  bottom: calc(100% + 6px);
  z-index: 7;
  width: 236px;
  max-width: calc(100vw - 56px);
  padding: 11px;
  background: rgba(11, 13, 19, 0.96);
  backdrop-filter: blur(18px);
  border: 1px solid var(--coral-hairline);
  border-radius: 10px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.6);
  pointer-events: auto;
}
.reply-length-popover > strong { display: block; font-size: 12.5px; margin-bottom: 8px; }
.reply-presets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  margin-bottom: 10px;
}
.reply-presets button {
  font-size: 11px;
  min-height: 30px;
  padding: 4px 6px;
  background: rgba(255, 255, 255, 0.04);
}
.reply-presets button[aria-pressed=true] {
  background: var(--coral);
  color: #090a0e;
  border-color: var(--coral);
  font-weight: 750;
}
.reply-length-popover label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}
.reply-length-popover input { width: 86px; min-height: 32px; font-size: 13px; padding: 4px 8px; margin-top: 0; }
.reply-length-popover small { font-size: 10px; margin-top: 6px; }
.reply-length-popover .save-reply-length { display: block; margin: 9px 0 0 auto; min-height: 28px; font-size: 11px; padding: 4px 10px; }
.reply-limit-note {
  display: block;
  white-space: normal;
  font: 10px/1.4 var(--mono);
  color: var(--muted);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  margin-top: 8px;
  padding-top: 5px;
}
.chat-disclaimer {
  pointer-events: auto;
  display: block;
  font: 10px/1.3 var(--mono);
  color: var(--muted);
  margin: 0;
  padding: 0 2px;
  flex-shrink: 0;
}

.chat-layout:has(.chat-manager:not([hidden])),
.chat-layout:has(.reset-chat-confirm:not([hidden])) {
  height: auto;
  min-height: 100%;
}
.chat-layout:has(.chat-manager:not([hidden])) .transcript,
.chat-layout:has(.reset-chat-confirm:not([hidden])) .transcript {
  flex: none;
  max-height: 180px;
}

@media (max-height: 550px) {
  .chat-layout { height: auto; min-height: 100%; }
  .transcript { flex: none; max-height: 150px; }
}
@container kazz (max-width: 340px) {
  .chat-perch { height: 38px; }
  .chat-perch img { width: 82px; height: 70px; right: 4px; }
  .chat-compose textarea { font-size: 16px; }
  .bubble { margin-right: 8px; }
  .bubble.user { margin-left: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .typing-dots i { animation: none; }
}
`;

type ChatUI = {
  state: ViewState;
  illustration: string;
  draft: string;
  stream?: ChatStream;
  busy(): boolean;
  draftChanged(text: string): void;
  submit(text: string): void;
  saveReplyLength(words: number): Promise<boolean>;
  action(action: string, data?: Record<string, unknown>): Promise<boolean>;
};

export function paintChatStream(root: HTMLElement, stream?: ChatStream) {
  const transcript = root.querySelector<HTMLElement>('.transcript');
  const pending = root.querySelector<HTMLElement>('.chat-pending');
  if (!transcript || !pending || !stream) return;
  const follow = transcript.scrollHeight - transcript.clientHeight - transcript.scrollTop < 72;
  pending.hidden = false;
  root.querySelector<HTMLElement>('.chat-empty')?.setAttribute('hidden', '');
  pending.querySelector('.pending-user')!.textContent = stream.user;
  pending.querySelector('.stream-text')!.textContent = stream.text;
  pending.querySelector<HTMLElement>('.typing')!.hidden = !!stream.text;
  if (follow) transcript.scrollTop = transcript.scrollHeight;
}

export function mountChat(root: HTMLElement, ui: ChatUI) {
  const { state } = ui;
  root.innerHTML = `<div class="chat-layout">
    <div class="chat-session">
      <div class="chat-session-info"><strong>Chat</strong><span title="${e(state.conversation.title)}">${e(state.conversation.title)}</span></div>
      <div class="chat-actions">
        <button class="new-kazz-chat chat-icon" aria-label="New chat with Kazz" title="New chat · saves this conversation" data-mutate>+</button>
        <div class="chat-options"><button class="chat-more chat-icon" aria-label="More chat options" aria-expanded="false" aria-controls="kazz-chat-options" title="More chat options">…</button><div id="kazz-chat-options" class="chat-popover" hidden><button class="manage-chats">Manage chats</button><button class="clear-chat" data-mutate>Clear history</button></div></div>
      </div>
    </div>
    <section class="chat-manager" aria-label="Saved Kazz chats" hidden><div class="chat-manager-heading"><strong>Saved chats</strong><button class="close-manager chat-icon" aria-label="Close saved chats">×</button></div><small>Saved within this roleplay · ${state.conversations.length} / 50</small><div class="saved-chats">${[...state.conversations].sort((a, b) => b.updatedAt - a.updatedAt).map(c => `<div class="saved-chat"><button class="open-conversation" data-id="${e(c.id)}" data-mutate><strong>${e(c.title)}</strong><small>${new Date(c.updatedAt).toLocaleString()} · ${c.turnCount} messages</small></button><button class="delete-conversation chat-icon" data-id="${e(c.id)}" aria-label="Delete ${e(c.title)}" title="Delete saved chat" data-mutate>×</button></div>`).join('') || '<p>No saved chats yet. + saves this conversation and opens a fresh one.</p>'}</div></section>
    <section class="reset-chat-confirm" role="group" aria-label="Confirm clearing chat history" hidden><p></p><div class="row"><button class="confirm-reset-chat" data-mutate>Clear history</button><button class="cancel-reset-chat">Cancel</button></div></section>
    <div class="transcript" role="log" aria-label="Conversation with Kazz" tabindex="0">${state.turns.map(t => `<div class="bubble ${t.role}"><span class="speaker">${t.role === 'user' ? 'YOU' : 'KAZZ'}</span>${e(t.content)}${t.wordLimit ? `<small class="reply-limit-note">Shortened to ${t.wordLimit} words</small>` : ''}</div>`).join('') || '<div class="chat-empty"><strong>I’m listening.</strong><p>Ask Kazz to search history, edit a message, or talk through the plot.</p></div>'}<div class="chat-pending" hidden><div class="bubble user"><span class="speaker">YOU</span><span class="pending-user"></span></div><div class="bubble assistant" aria-live="off"><span class="speaker">KAZZ</span><span class="typing" role="status" aria-label="Kazz is typing">Kazz is typing<span class="typing-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span><span class="stream-text"></span></div></div></div>
    <div class="chat-composer-block">
      <div class="chat-perch"><img draggable="false" src="${ui.illustration}" alt="Kazz leaning on your direct line"></div>
      <form class="chat-compose"><label for="kazz-ask">YOUR DIRECT LINE</label><textarea id="kazz-ask" class="ask" placeholder="Alright, Kazz…" maxlength="8000">${e(ui.draft)}</textarea><div class="chat-compose-footer"><div class="reply-length-controls"><button class="reply-length-toggle" type="button" aria-label="Chat reply length" aria-expanded="false" aria-controls="kazz-reply-length" data-mutate>${state.settings.chatMaxWords ? `${state.settings.chatMaxWords} words max` : 'No word cap'} ▴</button><div id="kazz-reply-length" class="reply-length-popover" role="group" aria-label="Chat reply length options" hidden><strong>Reply length</strong><div class="reply-presets">${[[40, 'Brief'], [80, 'Chat'], [200, 'Detailed'], [0, 'No cap']].map(([words, label]) => `<button type="button" data-reply-words="${words}" aria-pressed="${state.settings.chatMaxWords === words}" data-mutate>${label}</button>`).join('')}</div><label for="kazz-reply-words">Max words<input id="kazz-reply-words" class="reply-words" type="number" min="0" max="2000" step="1" required value="${state.settings.chatMaxWords}"></label><small>0 = no word cap. Token cutoff still applies.</small><button class="save-reply-length primary" type="button" data-mutate>Set limit</button></div></div><button class="primary send" type="submit" data-mutate>Send ↗</button></div></form>
    </div>
    <small class="chat-disclaimer">Private Kazz chat · message edits keep Undo.</small>
  </div>`;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const on = (selector: string, action: () => void) => get(selector).addEventListener('click', action);
  const options = get('.chat-popover'), more = get<HTMLButtonElement>('.chat-more'), manager = get('.chat-manager'), confirm = get('.reset-chat-confirm');
  const lengths = get('.reply-length-popover'), lengthToggle = get<HTMLButtonElement>('.reply-length-toggle');
  function closeLengths() { lengths.hidden = true; lengthToggle.setAttribute('aria-expanded', 'false'); }
  on('.reply-length-toggle', () => { if (ui.busy()) return; closeOptions(); lengths.hidden = !lengths.hidden; lengthToggle.setAttribute('aria-expanded', String(!lengths.hidden)); });
  root.querySelectorAll<HTMLButtonElement>('[data-reply-words]').forEach(b => b.addEventListener('click', () => { if (!ui.busy()) void ui.saveReplyLength(Number(b.dataset.replyWords)); }));
  on('.save-reply-length', () => { const words = get<HTMLInputElement>('.reply-words'); if (!ui.busy() && words.reportValidity()) void ui.saveReplyLength(Number(words.value)); });
  get('.reply-words').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); get('.save-reply-length').click(); } });
  let deleteId: string | undefined;
  function closeOptions() { options.hidden = true; more.setAttribute('aria-expanded', 'false'); }
  function hideConfirm() { confirm.hidden = true; deleteId = undefined; }
  function showConfirm(id?: string) {
    if (ui.busy()) return;
    closeOptions(); deleteId = id; confirm.hidden = false;
    get('.reset-chat-confirm p').textContent = id ? 'Delete this saved Kazz conversation? This cannot be undone. Your current conversation stays open.' : 'Clear this Kazz conversation’s history? This cannot be undone. Saved chats, roleplay messages, notes and Undo stay saved.';
    get('.confirm-reset-chat').textContent = id ? 'Delete saved chat' : 'Clear history';
    get('.cancel-reset-chat').focus();
  }
  on('.chat-more', () => { closeLengths(); options.hidden = !options.hidden; more.setAttribute('aria-expanded', String(!options.hidden)); });
  on('.new-kazz-chat', () => { if (!ui.busy()) void ui.action('newConversation'); });
  on('.manage-chats', () => { closeOptions(); hideConfirm(); manager.hidden = false; get('.close-manager').focus(); });
  on('.close-manager', () => { manager.hidden = true; hideConfirm(); more.focus(); });
  on('.clear-chat', () => showConfirm());
  on('.cancel-reset-chat', () => { hideConfirm(); more.focus(); });
  on('.confirm-reset-chat', () => { if (!ui.busy()) void ui.action(deleteId ? 'deleteConversation' : 'resetChat', deleteId ? { id: deleteId } : {}); });
  root.querySelectorAll<HTMLButtonElement>('.open-conversation').forEach(b => b.addEventListener('click', () => { if (!ui.busy()) void ui.action('switchConversation', { id: b.dataset.id }); }));
  root.querySelectorAll<HTMLButtonElement>('.delete-conversation').forEach(b => b.addEventListener('click', () => showConfirm(b.dataset.id)));
  root.onclick = event => { const target = event.target as Element; if (!target.closest('.chat-options')) closeOptions(); if (!target.closest('.reply-length-controls')) closeLengths(); };
  root.onkeydown = event => { if (event.key === 'Escape' && !lengths.hidden) { closeLengths(); lengthToggle.focus(); event.stopPropagation(); } else if (event.key === 'Escape' && (!options.hidden || !confirm.hidden || !manager.hidden)) { closeOptions(); hideConfirm(); manager.hidden = true; more.focus(); event.stopPropagation(); } };
  get<HTMLTextAreaElement>('.ask').addEventListener('input', ev => ui.draftChanged((ev.target as HTMLTextAreaElement).value));
  get('form').addEventListener('submit', event => { event.preventDefault(); const text = get<HTMLTextAreaElement>('.ask').value; if (!ui.busy() && text.trim()) ui.submit(text); });
  paintChatStream(root, ui.stream);
  get('.transcript').scrollTop = get('.transcript').scrollHeight;
}
