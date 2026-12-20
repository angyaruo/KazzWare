import { describe, expect, test } from 'bun:test';
import { CHANNEL, type View } from '../src/shared';
import { deferred, fake, until } from './fake';
describe('editing and durable Undo', () => {
  test('applies immediately, with exact surroundings and durable undo', async () => {
    const f = fake(); await f.ready(); const before = f.messages.get('chat-a')![0].content;
    f.outputs.push('{"replacement":"eyes"}');
    const reply = await f.request('edit', { ...f.editData(), range: { start: 20, end: 24 } });
    expect(reply.ok).toBe(true); expect(f.updates).toHaveLength(1);
    expect(f.updates[0].content).toBe(before.slice(0, 20) + 'eyes' + before.slice(24));
    expect(f.state().undo[0].status).toBe('applied');
    expect((await f.request('undo', { undoId: f.state().undo[0].id })).ok).toBe(true);
    expect(f.messages.get('chat-a')![0].content).toBe(before);
  });
  test('rejects stale source and switched swipe before model call', async () => {
    const f = fake(); await f.ready(); const data = f.editData(); f.messages.get('chat-a')![0].swipe_id = 1;
    expect((await f.request('edit', data)).ok).toBe(false); expect(f.modelInputs).toHaveLength(0); expect(f.updates).toHaveLength(0);
  });
  test('preserves a manual edit made while the model runs', async () => {
    const f = fake(); await f.ready(); const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('{"replacement":"new"}');
    const work = f.request('edit', f.editData()); await until(() => f.modelInputs.length === 1);
    f.messages.get('chat-a')![0].content = 'Manual revision'; gate.resolve();
    expect((await work).ok).toBe(false); expect(f.updates).toHaveLength(0);
  });
  test('refuses Undo over a newer manual edit', async () => {
    const f = fake(); await f.ready(); f.outputs.push('{"replacement":"New wording"}'); await f.request('edit', f.editData());
    f.messages.get('chat-a')![0].content = 'Manual revision';
    expect((await f.request('undo', { undoId: f.state().undo[0].id })).error).toContain('newer work is untouched'); expect(f.updates).toHaveLength(1);
  });
  test('does not write a message if the write-ahead journal fails', async () => {
    const f = fake(); await f.ready(); f.outputs.push('{"replacement":"New wording"}'); f.failNextSave();
    expect((await f.request('edit', f.editData())).ok).toBe(false); expect(f.updates).toHaveLength(0);
  });
  test('can Undo a write whose final storage save failed', async () => {
    const f = fake(); await f.ready(); const before = f.messages.get('chat-a')![0].content; f.outputs.push('{"replacement":"New wording"}'); f.failNextSave(2);
    expect((await f.request('edit', f.editData())).ok).toBe(false); expect(f.state().undo[0].status).toBe('prepared');
    expect((await f.request('undo', { undoId: f.state().undo[0].id })).ok).toBe(true); expect(f.messages.get('chat-a')![0].content).toBe(before);
  });
  test('rejects malformed, truncated, and still-sloppy model responses', async () => {
    const f = fake(); await f.ready(); f.outputs.push('Oops'); expect((await f.request('edit', f.editData())).ok).toBe(false);
    f.outputs.push('{"replacement":"orbs"}'); expect((await f.request('edit', { ...f.editData(), mode: 'deslop' })).ok).toBe(false);
    f.outputs.push('{"replacement":"eyes"}'); f.setFinish('length'); expect((await f.request('edit', f.editData())).ok).toBe(false); expect(f.updates).toHaveLength(0);
  });
});
describe('request isolation', () => {
  test('late startup requests cannot cancel an edit or rebind a previous chat', async () => {
    const f = fake(); await f.ready();
    const active = { binding: 'client-a:3' };
    await f.request('bind', {}, { ...active, id: 'start' });
    const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('{"replacement":"New wording"}');
    const edit = f.request('edit', f.editData(), active);
    await until(() => f.modelInputs.length === 1);
    await f.request('bind', {}, { ...active, id: 'start' });
    await f.request('bind', {}, { binding: 'client-a:1', chatId: 'chat-b' });
    gate.resolve();
    expect((await edit).ok).toBe(true);
    expect(f.updates).toHaveLength(1);
    expect((await f.request('load', {}, active)).ok).toBe(true);
  });
  test('a delayed result cannot mutate the old or new chat after switching', async () => {
    const f = fake(); await f.ready(); const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('{"replacement":"new"}');
    const work = f.request('edit', f.editData()); await until(() => f.modelInputs.length === 1); await f.switchChat('chat-b'); gate.resolve();
    expect((await work).ok).toBe(false); expect(f.updates).toHaveLength(0);
  });
  test('explicit cancellation prevents an unfinished edit', async () => {
    const f = fake(); await f.ready(); const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('{"replacement":"new"}');
    const work = f.request('edit', f.editData()); await until(() => f.modelInputs.length === 1); await f.request('cancel'); gate.resolve();
    expect((await work).ok).toBe(false); expect(f.updates).toHaveLength(0);
  });
  test('replayed request IDs do not repeat model calls or writes', async () => {
    const f = fake(); await f.ready(); f.outputs.push('{"replacement":"New wording"}'); const data = f.editData();
    await f.request('edit', data, { id: 'same-id' }); await f.request('edit', data, { id: 'same-id' }); expect(f.modelInputs).toHaveLength(1); expect(f.updates).toHaveLength(1);
  });
  test('other users and spoofed frontend sessions cannot borrow a binding', async () => {
    const f = fake(); await f.ready();
    expect((await f.request('bind', {}, {}, 'bob', 'bob-session')).ok).toBe(false);
    const count = f.replies.length; await f.request('load', {}, {}, 'alice', 'other-session'); expect(f.replies).toHaveLength(count);
  });
  test('model calls use the chosen connection and never expose connection secrets', async () => {
    const f = fake(); await f.ready(); f.outputs.push('{"replacement":"New wording"}'); const reply = await f.request('edit', f.editData());
    expect(f.modelInputs[0]).toMatchObject({ connection_id: 'connection', userId: 'alice', type: 'quiet' }); expect(JSON.stringify(reply)).not.toContain('NEVER-EXPOSE');
    expect(JSON.stringify(f.modelInputs)).not.toContain('NEVER-EXPOSE');
  });
});
describe('notebook, assistant, fandom', () => {
  test('gallery is opt-in, deduplicates events across clients and persists comments', async () => {
    const f = fake(); await f.ready(); expect((await f.request('gallery')).ok).toBe(false);
    await f.request('settings', { settings: { ...f.state().settings, galleryEnabled: true, interval: 1 } });
    f.outputs.push('{"title":"The Lighthouse Discourse","community":"r/Blackwater","subtitle":"Key drama","tags":["NTA"],"infobox":[{"label":"Members","value":"12k"}],"posts":[{"author":"fan","flair":"NTA","score":55,"timestamp":"1h ago","title":"AITA?","body":"He waited.","replies":[{"author":"other","body":"Definitely NTA."}]}]}');
    await f.request('tick', { generationType: 'swipe', messageId: 'm1' }); expect(f.modelInputs).toHaveLength(0);
    await f.request('tick', { generationType: 'normal', messageId: 'm1' });
    await f.request('bind', {}, { client: 'other-client', binding: 'other' }, 'alice', 'other-session');
    await f.request('tick', { generationType: 'normal', messageId: 'm1' }, { client: 'other-client', binding: 'other' }, 'alice', 'other-session'); expect(f.modelInputs).toHaveLength(1);
    const page = f.state().pages[0];
    expect(page.community).toBe('r/Blackwater');
    expect(page.posts[0].replies?.[0].body).toBe('Definitely NTA.');
    await f.request('react', { pageId: page.id, postId: page.posts[0].id, kind: 'comment', text: '<script>hello</script>' });
    expect(f.state().pages[0].comments[0].body).toBe('<script>hello</script>'); expect(f.updates).toHaveLength(0);
  });
  test('summary covers all chunks and lorebook attachment preserves metadata', async () => {
    const f = fake(); await f.ready(); f.messages.get('chat-a')![0].content = 'A'.repeat(25000);
    f.outputs.push('Part one.', 'Full summary.', '{"name":"Lighthouse lore","entries":[{"title":"Lighthouse","keys":["lighthouse"],"content":"A haunted light."}]}');
    expect((await f.request('lorebook')).ok).toBe(true); expect(f.modelInputs).toHaveLength(3);
    expect(f.state().summaries[0].text).toBe('Full summary.'); expect(f.books).toHaveLength(2);
    expect(f.chats.get('chat-a')!.metadata).toMatchObject({ custom: true, chat_world_book_ids: ['existing', 'new-book'] });
  });
  test('assistant searches old chat messages and keeps its own transcript separate', async () => {
    const f = fake(); await f.ready(); f.outputs.push('{"action":"search","query":"orbs"}', '{"action":"answer","text":"Found it in Elias’s first message."}');
    const reply = await f.request('ask', { text: 'Find the orbs line.' }); expect(reply.ok).toBe(true);
    expect(f.state().turns).toHaveLength(2); expect(f.updates).toHaveLength(0); expect(JSON.stringify(f.modelInputs[1])).toContain('m1');
  });
  test('no chat or unbound actions cannot operate', async () => {
    const f = fake(); expect((await f.request('edit', f.editData())).ok).toBe(false); await f.switchChat(null);
    expect((await f.request('gallery')).result).toBeNull(); expect(f.modelInputs).toHaveLength(0);
  });
});


test('automatic fandom anchors and context stop at the triggering message even if more replies arrive', async () => {
  const f = fake(); await f.ready(); await f.request('settings', { settings: { ...f.state().settings, galleryEnabled: true, interval: 1 } });
  f.messages.get('chat-a')!.push({ ...f.messages.get('chat-a')![0], id: 'future', content: 'FUTURE SPOILER', index_in_chat: 1 });
  const gate = deferred(); f.setGate(() => gate.promise);
  f.outputs.push('{"title":"Old drama","posts":[{"author":"fan","title":"Wait","body":"The key."}]}');
  const work = f.request('tick', { generationType: 'normal', messageId: 'm1' }); await until(() => f.modelInputs.length === 1);
  f.messages.get('chat-a')!.push({ ...f.messages.get('chat-a')![0], id: 'newest', index_in_chat: 2 }); gate.resolve();
  expect((await work).ok).toBe(true); expect(f.state().pages[0].throughMessage).toBe('m1');
  expect(JSON.stringify(f.modelInputs[0])).not.toContain('FUTURE SPOILER');
});


test('commentary is off for older storage, bounded, deduplicated across clients, and uses the selected connection', async () => {
  const f = fake(); await f.ready();
  delete (f.state().settings as { commentaryEnabled?: boolean }).commentaryEnabled;
  delete (f.state() as { commented?: string[] }).commented;
  const data = { messageId: 'm1', expected: f.messages.get('chat-a')![0].content, swipe: 0 };
  expect((await f.request('commentary', data)).result).toBeNull(); expect(f.modelInputs).toHaveLength(0);
  f.state().settings.commentaryEnabled = true; f.outputs.push('Kazz: "' + 'word '.repeat(60) + '"\nAnother line that must never appear.');
  const reply = await f.request('commentary', data); expect(reply.ok).toBe(true);
  const line = reply.result as string; expect(Array.from(line).length).toBeLessThanOrEqual(160); expect(line.split(/\s+/).length).toBeLessThanOrEqual(18); expect(line).not.toContain('\n');
  expect((f.modelInputs[0] as { connection_id: string }).connection_id).toBe('connection');
  await f.request('bind', {}, { client: 'client-b', binding: 'binding-b' }, 'alice', 'session-b');
  expect((await f.request('commentary', data, { client: 'client-b', binding: 'binding-b' }, 'alice', 'session-b')).result).toBeNull();
  expect(f.modelInputs).toHaveLength(1); expect(f.updates).toHaveLength(0); expect(f.state().turns).toHaveLength(0); expect(f.state().count).toBe(0);
});

test('commentary rejects stale swipes and discards results when a newer message arrives', async () => {
  const f = fake(); await f.ready(); f.state().settings.commentaryEnabled = true;
  const message = f.messages.get('chat-a')![0], data = { messageId: 'm1', expected: message.content, swipe: 0 };
  expect((await f.request('commentary', { ...data, swipe: 4 })).result).toBeNull(); expect(f.modelInputs).toHaveLength(0);
  const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('A stale opinion.');
  const pending = f.request('commentary', data); await until(() => f.modelInputs.length === 1);
  f.messages.get('chat-a')!.push({ ...message, id: 'm-new', content: 'New action.', index_in_chat: 1 });
  gate.resolve(); expect((await pending).result).toBeNull();
  expect((await f.request('commentary', data)).result).toBeNull(); expect(f.modelInputs).toHaveLength(1);
});

test('commentary frequency counts unique messages/swipes once, skips provider calls, and resets on preference changes', async () => {
  const f = fake(); await f.ready();
  await f.request('settings', { settings: { ...f.state().settings, commentaryEnabled: true, commentaryInterval: 3 } });
  const message = f.messages.get('chat-a')![0];
  const tick = () => f.request('commentary', { messageId: message.id, expected: message.content, swipe: message.swipe_id });
  expect((await tick()).result).toBeNull(); await tick(); expect(f.state().commentaryCount).toBe(1);
  message.swipe_id++; message.content = 'Another possibility.'; expect((await tick()).result).toBeNull(); expect(f.modelInputs).toHaveLength(0);
  message.swipe_id++; message.content = 'Third possibility.'; f.outputs.push('Three terrible options. Impressive.'); expect((await tick()).result).toContain('Three'); expect(f.state().commentaryCount).toBe(0);
  await tick(); expect(f.modelInputs).toHaveLength(1);
  message.content = 'Changed again.'; await tick(); expect(f.state().commentaryCount).toBe(1);
  await f.request('settings', { settings: { ...f.state().settings, commentaryInterval: 2 } }); expect(f.state().commentaryCount).toBe(0);
  expect(f.updates).toHaveLength(0);
});

test('failed commentary events are consumed once and chat changes cancel pending commentary', async () => {
  const f = fake(); await f.ready(); f.state().settings.commentaryEnabled = true;
  const message = f.messages.get('chat-a')![0], data = { messageId: 'm1', expected: message.content, swipe: 0 };
  expect((await f.request('commentary', data)).ok).toBe(false);
  expect((await f.request('commentary', data)).result).toBeNull(); expect(f.modelInputs).toHaveLength(1);
  message.swipe_id = 1; message.content = 'Another swipe.';
  const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('You should never see this.');
  const pending = f.request('commentary', { ...data, swipe: 1, expected: message.content }); await until(() => f.modelInputs.length === 2);
  await f.switchChat('chat-b'); gate.resolve(); expect((await pending).ok).toBe(false); expect(f.updates).toHaveLength(0);
});


test('clearing Kazz history clears only its persisted turns and starts the next request without them', async () => {
  const f = fake(); await f.ready();
  f.outputs.push('{"action":"answer","text":"OLD KAZZ DIALOGUE"}');
  await f.request('ask', { text: 'OLD USER REQUEST' });
  f.state().summaries.push({ id: 'note', text: 'Continuity note', throughMessage: 'm1', messages: 1, createdAt: 1 });
  f.state().undo.push({ id: 'undo', label: 'Edit', messageId: 'm1', before: 'Before', after: 'After', swipe: 0, createdAt: 1, status: 'applied' });
  const before = structuredClone(f.state()); const other = { ...structuredClone(before), turns: [{ role: 'user' as const, content: 'Other chat turn', at: 1 }] };
  f.store.set('alice/chats/chat-b.json', other);
  const modelCalls = f.modelInputs.length;
  expect((await f.request('resetChat')).ok).toBe(true);
  expect(f.state()).toEqual({ ...before, turns: [], conversation: { ...before.conversation, title: 'New conversation', updatedAt: f.state().conversation.updatedAt } });
  expect(f.state('chat-b')).toEqual(other); expect(f.modelInputs).toHaveLength(modelCalls);
  expect(f.updates).toHaveLength(0); expect(f.books).toHaveLength(0);
  f.outputs.push('{"action":"answer","text":"Fresh answer"}'); await f.request('ask', { text: 'New question' });
  const input = JSON.stringify(f.modelInputs.at(-1));
  expect(input).not.toContain('OLD KAZZ DIALOGUE'); expect(input).not.toContain('OLD USER REQUEST');
  expect(input).toContain('Continuity note'); expect(input).toContain('orbs');
  expect((await f.request('load')).result).toMatchObject({ state: { turns: [{ content: 'New question' }, { content: 'Fresh answer' }] } });
});

test('failed conversation reset leaves saved turns intact; queued reset retires a pending reply', async () => {
  const f = fake(); await f.ready(); f.state().turns.push({ role: 'user', content: 'Saved request', at: 1 });
  f.failNextSave(); expect((await f.request('resetChat')).ok).toBe(false);
  expect(f.state().turns).toEqual([{ role: 'user', content: 'Saved request', at: 1 }]);
  const gate = deferred(); f.setGate(() => gate.promise); f.outputs.push('{"action":"answer","text":"Late answer"}');
  const ask = f.request('ask', { text: 'Waiting question' }); await until(() => f.modelInputs.length === 1);
  const reset = f.request('resetChat'); gate.resolve();
  expect((await ask).ok).toBe(true); expect((await reset).ok).toBe(true);
  expect((await f.request('load')).result).toMatchObject({ state: { turns: [] } });
});


test('stored legacy widget preferences migrate without changing saved chat data', async () => {
  const f = fake(); await f.ready(); Reflect.deleteProperty(f.state().settings, 'widgetStyle'); f.state().settings.mobilePeek = false;
  f.state().turns.push({ role: 'user', content: 'Keep this conversation', at: 1 });
  const response = await f.request('load'); expect(response.result).toMatchObject({ state: { settings: { widgetStyle: 'floating' }, turns: [{ content: 'Keep this conversation' }] } });
  const migrated = { ...f.state().settings, widgetStyle: 'floating' as const };
  await f.request('settings', { settings: { ...migrated, widgetStyle: 'peeking' } });
  expect(f.state().settings.widgetStyle).toBe('peeking'); expect(f.state().turns[0].content).toBe('Keep this conversation');
  expect(f.modelInputs).toHaveLength(0); expect(f.updates).toHaveLength(0);
});

test('twitch chat is opt-in, validates generated messages, supports broadcaster chat, and isolates cancellation', async () => {
  const f = fake(); await f.ready();
  expect((await f.request('twitchTick', { reason: 'manual' })).result).toBeNull();
  expect(f.modelInputs).toHaveLength(0);
  await f.request('settings', { settings: { ...f.state().settings, twitchEnabled: true, twitchMood: 'shippers' } });
  f.outputs.push('{"viewers":2450,"messages":[{"author":"mod_kazz","badge":"MOD","color":"#00f593","text":"they are standing SO close KEKW"},{"author":"shipper99","badge":"INVALID","text":"kiss already PogChamp"}]}');
  const tick = await f.request('twitchTick', { reason: 'message' });
  expect(tick.ok).toBe(true);
  expect(f.state().twitchViewers).toBe(2450);
  expect(f.state().twitchMessages).toHaveLength(2);
  expect(f.state().twitchMessages[0].badge).toBe('MOD');
  expect(f.state().twitchMessages[1].badge).toBeUndefined();
  const say = await f.request('twitchSay', { text: 'calm down chat' });
  expect(say.ok).toBe(true);
  expect(f.state().twitchMessages.at(-1)).toMatchObject({ author: 'You', badge: 'LIVE', own: true, text: 'calm down chat' });
  await f.request('twitchClear');
  expect(f.state().twitchMessages).toHaveLength(0);
  const gate = deferred(); f.setGate(() => gate.promise);
  f.outputs.push('{"viewers":3000,"messages":[{"author":"late","text":"stale"}]}');
  const inflight = f.request('twitchTick', { reason: 'periodic' });
  await until(() => f.modelInputs.length === 2);
  await f.request('cancelTwitch'); gate.resolve();
  expect((await inflight).ok).toBe(false);
  expect(f.state().twitchMessages).toHaveLength(0);
});

test('Twitch Stream Pack predictions, alerts, VTuber caption, and commentary cross-feed work end to end', async () => {
  const f = fake(); await f.ready();
  await f.request('settings', { settings: { ...f.state().settings, twitchEnabled: true, commentaryEnabled: true, twitchToCommentary: true } });
  f.outputs.push('{"viewers":1950,"messages":[{"author":"fan1","badge":"VIP","text":"NO WAY KEKW"}],"prediction":{"question":"Will he open it?","yesLabel":"OPENS","noLabel":"CHICKENS OUT","yesPct":72,"pool":31000},"alert":{"kind":"bits","author":"keystan","amount":"500 Bits","text":"check the lock"},"vtuberLine":"chat is unhinged tonight"}');
  const tick = (await f.request('twitchTick', { reason: 'manual' })).result as { prediction: { status: string }; alert: { author: string }; vtuberLine: string };
  expect(tick.prediction.status).toBe('open');
  expect(tick.alert.author).toBe('keystan');
  expect(tick.vtuberLine).toContain('unhinged');
  const settled = (await f.request('twitchResolvePrediction', { status: 'yes' })).result as { status: string };
  expect(settled.status).toBe('yes');
  f.outputs.push('Chat is right lol.');
  const comm = (await f.request('commentary', { messageId: 'm1', expected: f.messages.get('chat-a')![0].content, swipe: 0 })).result;
  expect(comm).toBe('Chat is right lol.');
  expect(JSON.stringify(f.modelInputs.at(-1))).toContain('NO WAY KEKW');
});

test('KazzPhone, OST, RPG HUD, Ticker, Trophy deduplication, Choices, and batched fxPulse operate safely', async () => {
  const f = fake(); await f.ready();
  await f.request('settings', { settings: { ...f.state().settings, widgetMode: 'phone', tickerEnabled: true, trophiesEnabled: true, choicesEnabled: true } });
  f.outputs.push('{"channel":"Cast DMs","messages":[{"sender":"Elias","handle":"@keeper","color":"#b6d8ea","text":"stop reading my stage directions"}]}');
  expect((await f.request('phoneTick', { reason: 'manual' })).ok).toBe(true);
  await f.request('phoneSay', { text: 'never' });
  expect(f.state().phoneMessages).toHaveLength(2);
  await f.request('phoneClear');
  expect(f.state().phoneMessages).toHaveLength(0);

  f.outputs.push('{"title":"Brass Key Nocturne","artist":"Midnight Keepers","album":"OST","bpm":118,"mood":"Tension","accent":"#ff5866","commentary":"Spooky stairs"}');
  expect((await f.request('ostTick')).result).toMatchObject({ title: 'Brass Key Nocturne', bpm: 118 });

  f.outputs.push('{"route":"SLOW BURN","risk":"HIGH","affinityName":"Elias","affinityHearts":4,"stats":[{"label":"Tension","value":88,"color":"#ff5866"}],"chips":["LOCKED DOOR"],"statusNote":"Keep pushing"}');
  expect((await f.request('rpgTick')).result).toMatchObject({ route: 'SLOW BURN', risk: 'HIGH' });

  f.outputs.push('{"news":[{"tag":"BREAKING","headline":"Key still missing"}],"trophy":{"unlock":true,"title":"Not Tonight","description":"Held the key","icon":"🔑","rarity":"rare"},"choices":[{"label":"Ask softly","vibe":"Calm","draft":"Tell me.","wildcard":false}]}');
  const pulse = (await f.request('fxPulse', { messageId: 'm1' })).result as { trophyUnlocked: { title: string } };
  expect(pulse.trophyUnlocked.title).toBe('Not Tonight');
  expect(f.state().newsItems).toHaveLength(1);
  expect(f.state().choices).toHaveLength(1);
  f.outputs.push('{"unlock":true,"title":"Not Tonight","description":"Dup","icon":"🔑","rarity":"rare"}');
  expect((await f.request('trophyTick')).result).toBeNull();
  expect(f.state().trophies).toHaveLength(1);

  // Workshop-only mode mutes background Playground ticks while preserving saved widgets/trophies.
  await f.request('settings', { settings: { ...f.state().settings, workshopOnly: true, twitchEnabled: true, commentaryEnabled: true, galleryEnabled: true } });
  expect((await f.request('twitchTick', { reason: 'manual' })).result).toBeNull();
  expect((await f.request('fxPulse', { messageId: 'm1' })).result).toBeNull();
  expect((await f.request('commentary', { messageId: 'm1', expected: f.messages.get('chat-a')![0].content, swipe: 0 })).result).toBeNull();
  expect((await f.request('gallery')).ok).toBe(false);
  expect(f.state().trophies).toHaveLength(1);
});
