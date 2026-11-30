import { emptyStory, type StoryState, type StoryView } from './story-types';
export const CHANNEL = 'kazzware.v1';
export type Range = { start: number; end: number };
export type Message = { id: string; content: string; name: string; is_user: boolean; swipe_id: number; index_in_chat: number };
export type ThemeName = 'coral' | 'violet' | 'ice' | 'amber';
export type WidgetMode = 'mascot' | 'twitch' | 'phone' | 'ost' | 'rpg';
export type TwitchMood = 'chaotic' | 'shippers' | 'backseat' | 'chill';
export type TwitchMessage = { id: string; author: string; badge?: string; color?: string; text: string; at: number; own?: boolean };
export type TwitchPrediction = { id: string; question: string; yesLabel: string; noLabel: string; yesPct: number; pool: number; status: 'open' | 'yes' | 'no'; resolutionNote?: string; at: number };
export type TwitchAlert = { id: string; kind: 'bits' | 'sub' | 'gift'; author: string; amount: string; text: string; at: number };
export type PhoneMessage = { id: string; sender: string; handle?: string; color?: string; text: string; at: number; own?: boolean };
export type SceneTrack = { id: string; title: string; artist: string; album: string; bpm: number; mood: string; accent: string; commentary: string; at: number };
export type RpgStat = { label: string; value: number; color?: string };
export type RpgSnapshot = { route: string; risk: string; stats: RpgStat[]; chips: string[]; affinityName?: string; affinityHearts?: number; statusNote: string; at: number };
export type NewsItem = { id: string; tag: string; headline: string; at: number };
export type TrophyRarity = 'common' | 'rare' | 'unhinged';
export type Trophy = { id: string; title: string; description: string; icon: string; rarity: TrophyRarity; unlockedAt: number; triggerId?: string };
export type ChoiceCard = { id: string; label: string; vibe: string; draft: string; wildcard?: boolean };
export type GalleryFormat = 'random' | 'forum' | 'thread' | 'wiki' | 'fic' | 'video';
export type Settings = { connectionId: string; maxOutputTokens: number; chatMaxWords: number; slop: string[]; wholeWords: boolean; workshopOnly: boolean; galleryEnabled: boolean; commentaryEnabled: boolean; commentaryDuration: number; commentaryWidth: number; commentaryInterval: number; theme: ThemeName; widgetMode: WidgetMode; twitchEnabled: boolean; twitchInterval: number; twitchTriggerOnMessage: boolean; twitchWidth: number; twitchHeight: number; twitchMood: TwitchMood; twitchPredictions: boolean; twitchAlerts: boolean; twitchVtuber: boolean; twitchToCommentary: boolean; phoneInterval: number; phoneTriggerOnMessage: boolean; ostAutoUpdate: boolean; ostAudioEnabled: boolean; rpgAutoUpdate: boolean; tickerEnabled: boolean; trophiesEnabled: boolean; choicesEnabled: boolean; mobilePeek: boolean; widgetStyle: 'auto' | 'peeking' | 'floating'; interval: number; format: GalleryFormat; contextMessages: number; mascotSize: number; autoName: boolean; nameInterval: number; timelineAuto: boolean; timelineInject: boolean; spoilersEnabled: boolean };
export type GalleryReply = { id: string; author: string; handle?: string; flair?: string; score?: number; timestamp?: string; body: string };
export type Post = { id: string; author: string; handle?: string; flair?: string; score?: number; timestamp?: string; title: string; body: string; replies?: GalleryReply[] };
export type GalleryPage = { id: string; title: string; format: 'forum' | 'thread' | 'wiki' | 'fic' | 'video'; community?: string; subtitle?: string; tags?: string[]; infobox?: { label: string; value: string }[]; posts: Post[]; createdAt: number; throughMessage: string; votes: string[]; comments: { id: string; postId: string; body: string; author: string }[] };
export type Undo = { id: string; label: string; messageId: string; before: string; after: string; swipe: number; createdAt: number; status: 'prepared' | 'applied' | 'undone' };
export type Turn = { role: 'user' | 'assistant'; content: string; at: number; wordLimit?: number };
export type ConversationInfo = { id: string; title: string; createdAt: number; updatedAt: number };
export type Conversation = ConversationInfo & { turns: Turn[] };
export type Summary = { id: string; text: string; throughMessage: string; messages: number; createdAt: number };
export type State = { version: 1; story: StoryState; settings: Settings; undo: Undo[]; turns: Turn[]; conversation: ConversationInfo; conversations: Conversation[]; summaries: Summary[]; pages: GalleryPage[]; counted: string[]; commented: string[]; commentaryCount: number; count: number; lorebooks: { id: string; name: string; createdAt: number }[]; twitchMessages: TwitchMessage[]; twitchViewers: number; twitchAlerts: TwitchAlert[]; twitchPrediction: TwitchPrediction | null; twitchVtuberLine: string; phoneMessages: PhoneMessage[]; phoneChannel: string; ostTrack: SceneTrack | null; rpgSnapshot: RpgSnapshot | null; newsItems: NewsItem[]; trophies: Trophy[]; choices: ChoiceCard[] };
export type ViewState = Omit<State, 'undo' | 'pages' | 'story' | 'conversations' | 'twitchMessages' | 'twitchAlerts' | 'phoneMessages' | 'newsItems' | 'trophies' | 'choices'> & { conversations: (ConversationInfo & { turnCount: number })[]; story: StoryView; undo: Omit<Undo, 'before' | 'after'>[]; pages: Omit<GalleryPage, 'posts' | 'votes' | 'comments' | 'infobox' | 'subtitle' | 'tags'>[]; twitchMessages: TwitchMessage[]; twitchAlerts: TwitchAlert[]; phoneMessages: PhoneMessage[]; newsItems: NewsItem[]; trophies: Trophy[]; choices: ChoiceCard[] };
export type View = { state: ViewState; chatName: string; messages: Message[]; totalMessages: number; connections: { id: string; name: string; model: string; provider: string }[] };
export type Request = { channel: typeof CHANNEL; client: string; binding: string; id: string; chatId: string | null; action: string; data?: Record<string, unknown> };
export type Reply = { channel: typeof CHANNEL; client: string; binding: string; id: string; ok?: boolean; result?: unknown; error?: string; progress?: string; stream?: { conversationId: string; text: string } };
export const DEFAULTS: Settings = { connectionId: '', maxOutputTokens: 8192, chatMaxWords: 80, slop: ['a shiver ran down', 'a testament to', 'couldn’t help but', 'could not help but', 'orbs'], wholeWords: true, workshopOnly: false, galleryEnabled: false, commentaryEnabled: false, commentaryDuration: 14, commentaryWidth: 280, commentaryInterval: 1, theme: 'coral', widgetMode: 'mascot', twitchEnabled: false, twitchInterval: 15, twitchTriggerOnMessage: true, twitchWidth: 300, twitchHeight: 360, twitchMood: 'chaotic', twitchPredictions: true, twitchAlerts: true, twitchVtuber: true, twitchToCommentary: true, phoneInterval: 30, phoneTriggerOnMessage: true, ostAutoUpdate: true, ostAudioEnabled: false, rpgAutoUpdate: true, tickerEnabled: false, trophiesEnabled: false, choicesEnabled: false, mobilePeek: true, widgetStyle: 'auto', interval: 5, format: 'random', contextMessages: 30, mascotSize: 110, autoName: false, nameInterval: 20, timelineAuto: false, timelineInject: false, spoilersEnabled: false };
export function emptyState(): State { return { version: 1, story: emptyStory(), settings: { ...DEFAULTS, slop: [...DEFAULTS.slop] }, undo: [], turns: [], conversation: { id: 'initial', title: 'New conversation', createdAt: Date.now(), updatedAt: Date.now() }, conversations: [], summaries: [], pages: [], counted: [], commented: [], commentaryCount: 0, count: 0, lorebooks: [], twitchMessages: [], twitchViewers: 1240, twitchAlerts: [], twitchPrediction: null, twitchVtuberLine: '', phoneMessages: [], phoneChannel: 'Cast Backstage', ostTrack: null, rpgSnapshot: null, newsItems: [], trophies: [], choices: [] }; }
export function string(value: unknown, name: string, max = 8000): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`${name} must contain 1–${max} characters.`);
  return value;
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.');
  return value as Record<string, unknown>;
}
export function integer(value: unknown, min: number, max: number): number {
  if (!Number.isInteger(value) || Number(value) < min || Number(value) > max) throw new Error(`Expected a whole number between ${min} and ${max}.`);
  return Number(value);
}
export function settings(value: unknown): Settings {
  const v = object(value);
  if (typeof v.connectionId !== 'string' || v.connectionId.length > 200 || !Array.isArray(v.slop) || v.slop.length > 300) throw new Error('Invalid connection or phrase list (maximum 300 phrases).');
  if (typeof v.wholeWords !== 'boolean' || typeof v.galleryEnabled !== 'boolean' || (v.commentaryEnabled !== undefined && typeof v.commentaryEnabled !== 'boolean')) throw new Error('Invalid toggle.');
  for (const key of ['workshopOnly', 'autoName', 'timelineAuto', 'timelineInject', 'spoilersEnabled', 'mobilePeek', 'twitchEnabled', 'twitchTriggerOnMessage', 'twitchPredictions', 'twitchAlerts', 'twitchVtuber', 'twitchToCommentary', 'phoneTriggerOnMessage', 'ostAutoUpdate', 'ostAudioEnabled', 'rpgAutoUpdate', 'tickerEnabled', 'trophiesEnabled', 'choicesEnabled']) if (v[key] !== undefined && typeof v[key] !== 'boolean') throw new Error('Invalid toggle.');
  if (v.widgetStyle !== undefined && !['auto', 'peeking', 'floating'].includes(String(v.widgetStyle))) throw new Error('Unknown widget style.');
  if (v.theme !== undefined && !['coral', 'violet', 'ice', 'amber'].includes(String(v.theme))) throw new Error('Unknown theme.');
  if (v.widgetMode !== undefined && !['mascot', 'twitch', 'phone', 'ost', 'rpg'].includes(String(v.widgetMode))) throw new Error('Unknown widget mode.');
  if (v.twitchMood !== undefined && !['chaotic', 'shippers', 'backseat', 'chill'].includes(String(v.twitchMood))) throw new Error('Unknown Twitch mood.');
  if (!['random', 'forum', 'thread', 'wiki', 'fic', 'video'].includes(String(v.format))) throw new Error('Unknown gallery format.');
  let widgetMode: WidgetMode = (v.widgetMode as WidgetMode | undefined) ?? (v.twitchEnabled ? 'twitch' : 'mascot');
  if (v.twitchEnabled === true && widgetMode === 'mascot') widgetMode = 'twitch';
  if (v.twitchEnabled === false && widgetMode === 'twitch') widgetMode = 'mascot';
  const twitchEnabled = widgetMode === 'twitch';
  return {
    connectionId: v.connectionId,
    maxOutputTokens: integer(v.maxOutputTokens ?? 8192, 256, 32768),
    chatMaxWords: integer(v.chatMaxWords ?? 80, 0, 2000),
    slop: [...new Set(v.slop.map(x => string(x, 'Phrase', 200).trim()))],
    wholeWords: v.wholeWords,
    workshopOnly: v.workshopOnly === true,
    galleryEnabled: v.galleryEnabled,
    commentaryEnabled: v.commentaryEnabled === true,
    commentaryDuration: v.commentaryDuration === 0 ? 0 : integer(v.commentaryDuration ?? 14, 3, 120),
    commentaryWidth: integer(v.commentaryWidth ?? 280, 200, 400),
    commentaryInterval: integer(v.commentaryInterval ?? 1, 1, 50),
    theme: (v.theme as ThemeName | undefined) ?? 'coral',
    widgetMode,
    twitchEnabled,
    twitchInterval: integer(v.twitchInterval ?? 15, 5, 300),
    twitchTriggerOnMessage: v.twitchTriggerOnMessage !== false,
    twitchWidth: integer(v.twitchWidth ?? 300, 240, 480),
    twitchHeight: integer(v.twitchHeight ?? 360, 220, 580),
    twitchMood: (v.twitchMood as TwitchMood | undefined) ?? 'chaotic',
    twitchPredictions: v.twitchPredictions !== false,
    twitchAlerts: v.twitchAlerts !== false,
    twitchVtuber: v.twitchVtuber !== false,
    twitchToCommentary: v.twitchToCommentary !== false,
    phoneInterval: integer(v.phoneInterval ?? 30, 10, 300),
    phoneTriggerOnMessage: v.phoneTriggerOnMessage !== false,
    ostAutoUpdate: v.ostAutoUpdate !== false,
    ostAudioEnabled: v.ostAudioEnabled === true,
    rpgAutoUpdate: v.rpgAutoUpdate !== false,
    tickerEnabled: v.tickerEnabled === true,
    trophiesEnabled: v.trophiesEnabled === true,
    choicesEnabled: v.choicesEnabled === true,
    mobilePeek: v.mobilePeek !== false,
    widgetStyle: v.widgetStyle as Settings['widgetStyle'] ?? (v.mobilePeek === false ? 'floating' : 'auto'),
    interval: integer(v.interval, 1, 100),
    format: v.format as Settings['format'],
    contextMessages: integer(v.contextMessages, 5, 100),
    mascotSize: integer(v.mascotSize, 70, 180),
    autoName: v.autoName === true,
    nameInterval: integer(v.nameInterval ?? 20, 10, 50),
    timelineAuto: v.timelineAuto === true,
    timelineInject: v.timelineInject === true,
    spoilersEnabled: v.spoilersEnabled === true,
  };
}
export function parseJSON(text: string): Record<string, unknown> {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return object(JSON.parse(cleaned)); } catch { throw new Error('The model returned an invalid response. Nothing was applied; try again or choose another connection.'); }
}
export function replaceRange(source: string, range: Range, replacement: string): string {
  integer(range.start, 0, source.length); integer(range.end, range.start + 1, source.length);
  for (const pos of [range.start, range.end]) {
    if (pos > 0 && /[\uD800-\uDBFF]/.test(source[pos - 1]) && /[\uDC00-\uDFFF]/.test(source[pos] || '')) throw new Error('Selection splits a Unicode character. Reselect the text.');
  }
  return source.slice(0, range.start) + replacement + source.slice(range.end);
}
export function uniqueRange(source: string, selected: string): Range | undefined {
  if (!selected) return;
  const start = source.indexOf(selected);
  if (start < 0 || source.indexOf(selected, start + 1) >= 0) return;
  return { start, end: start + selected.length };
}
/** Textareas normalize CRLF and bare CR to LF; map their UTF-16 offsets back to source. */
export function textareaRange(source: string, start: number, end: number): Range {
  const offset = (position: number) => {
    let displayed = 0, original = 0;
    while (original < source.length && displayed < position) {
      if (source[original] === '\r' && source[original + 1] === '\n') original++;
      original++; displayed++;
    }
    return original;
  };
  return { start: offset(start), end: offset(end) };
}
export function textareaOffset(source: string, offset: number): number { return source.slice(0, offset).replace(/\r\n?/g, '\n').length; }
export function slopHits(text: string, phrases: string[], wholeWords: boolean): { phrase: string; count: number }[] {
  return phrases.map(phrase => {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = wholeWords ? `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])` : escaped;
    return { phrase, count: Array.from(text.matchAll(new RegExp(pattern, 'giu'))).length };
  }).filter(x => x.count > 0);
}
export function escapeHTML(text: string): string { return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!); }
export function messageView(m: Message): Message { return { id: m.id, content: m.content, name: m.name, is_user: m.is_user, swipe_id: m.swipe_id, index_in_chat: m.index_in_chat }; }
export function sameMessage(m: Message | undefined, content: string, swipe: number): boolean { return !!m && m.content === content && m.swipe_id === swipe; }
