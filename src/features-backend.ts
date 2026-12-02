import {
  integer,
  object,
  parseJSON,
  string,
  type ChoiceCard,
  type GalleryPage,
  type NewsItem,
  type PhoneMessage,
  type RpgSnapshot,
  type RpgStat,
  type SceneTrack,
  type State,
  type Trophy,
  type TrophyRarity,
  type TwitchAlert,
  type TwitchMessage,
  type TwitchPrediction,
} from './shared';

export type FeatureJob = {
  state: State;
  live(): void;
  save(): Promise<void>;
  uuid(): Promise<string>;
  context(through?: string): Promise<unknown>;
  model(instruction: string, data: unknown, tokens?: number): Promise<string>;
};

const PALETTE = ['#ff5866', '#9147ff', '#00f593', '#1d9bf0', '#ffaa00', '#ff69b4', '#58e6d9', '#f97316'];
const BADGES = new Set(['MOD', 'VIP', 'SUB', 'KAZZ', 'BOT', 'OG']);
const RARITIES = new Set<TrophyRarity>(['common', 'rare', 'unhinged']);

const optStr = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const hexColor = (v: unknown, fallback: string) =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim() : fallback;
const boundedInt = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fallback;

export function galleryFormatGuide(format: GalleryPage['format']): string {
  switch (format) {
    case 'forum':
      return 'Reddit thread: community like "r/AmITheAsshole" or a fitting subreddit, subtitle (subreddit blurb), tags (flairs like "NTA", "Update"), infobox (2-4 community stats like Members, Online, Verdict), and 2-5 detailed posts where each post has realistic replies debating the drama with OP or each other.';
    case 'thread':
      return 'Social media feed: community/topic header, subtitle (trending context), tags (2-5 hashtags), infobox (2-3 trending metrics), and 3-6 rich posts with display author, @handle, flair (e.g. "Shipper", "Quote", "Liveblog"), score (likes), timestamp, and nested replies/quote-reactions.';
    case 'wiki':
      return 'Unofficial fandom wiki: community (e.g. "Blackwater Wiki"), subtitle (editorial/dispute notice), tags (2-5 wiki Categories), infobox (3-6 key-value character/location/event facts), and 3-6 detailed encyclopedia sections (posts) with section title, editor author, flair (e.g. "Canon", "[citation needed]", "Disputed"), encyclopedic body, and Talk-page replies.';
    case 'fic':
      return 'AO3 fanfic work: community (fandom category like "Blackwater Lighthouse — Original RP"), subtitle (AO3 work summary written by an obsessed fan), tags (4-6 classic AO3 tags like "Slow Burn", "Mutual Pining", "Only One Key", "No Beta We Die Like Keepers"), infobox (3-5 AO3 metadata fields like Rating, Category, Words, Chapters), and 1-3 prose scenes/chapters (posts) with chapter title, author username, flair (author note), prose snippet, and unhinged enthusiastic reader comments in replies.';
    case 'video':
      return 'YouTube video essay / breakdown page: title (punchy clickable video essay title), community (channel name like "midnight lore tv"), subtitle (video description summarizing the drama), tags (3-5 timestamp chapters like "00:00 Intro", "06:12 The Stairs", "14:40 Red Flags"), infobox (Views and Duration like "18:42"), and 3-6 viewer comments (posts) with @handle, optional timestamp title, flair ("Pinned by author"), like counts, and replies.';
  }
}

export async function runTwitchTick(job: FeatureJob, data: Record<string, unknown>) {
  if (job.state.settings.workshopOnly || !job.state.settings.twitchEnabled) return null;
  const context = await job.context(typeof data.messageId === 'string' ? data.messageId : undefined);
  const moodGuide: Record<string, string> = {
    chaotic: 'Fast-paced unhinged Twitch chatters: jokes, panic, shipping, emotes (KEKW, PogChamp, monkaS, OMEGALUL, CatJam, NotLikeThis, ICANT, modCheck), and an occasional Kazz cameo (badge "KAZZ").',
    shippers: 'Feral shippers screaming over every glance, tension, and subtext; delusional theories, heart reactions, PogChamp, Sadge, CatJam.',
    backseat: 'Overconfident backseating chatters yelling advice at the characters, calling out red flags, PepeHands, NotLikeThis, modCheck.',
    chill: 'Cozy late-night viewers vibing with the story, comfy reactions, thoughtful hype, LUL, Clap, PogChamp.',
  };
  const recentStream = job.state.twitchMessages.slice(-12).map(m => `${m.author}${m.own ? ' [BROADCASTER]' : ''}: ${m.text}`);
  const reason = typeof data.reason === 'string' ? data.reason : 'periodic';
  const s = job.state.settings;
  const openPred = job.state.twitchPrediction?.status === 'open' ? job.state.twitchPrediction : null;

  const extras: string[] = [];
  if (s.twitchPredictions) {
    extras.push(openPred
      ? `Optional "prediction": {"yesPct":0-100,"pool":42000,"resolve":"open|yes|no","resolutionNote":"short celebratory/riot note"} to update odds or settle the open bet "${openPred.question}".`
      : `Optional "prediction": {"question":"WILL HE...?","yesLabel":"YES","noLabel":"NO","yesPct":65,"pool":25000} if there is suspense worth betting channel points on.`);
  }
  if (s.twitchAlerts) {
    extras.push('Optional "alert": {"kind":"bits|sub|gift","author":"username","amount":"500 Bits|Tier 1 Sub|5 Gifted Subs","text":"short dono message reacting to the scene"} occasionally.');
  }
  if (s.twitchVtuber) {
    extras.push('Include "vtuberLine": Kazz\'s short 1-sentence (<130 chars) VTuber cam reaction roasting viewers or reacting to the beat.');
  }

  const raw = await job.model(
    `Generate a live Twitch stream chat reaction wave (4-7 short realistic viewer chat lines) reacting in real time to this roleplay scene. Mood: ${moodGuide[s.twitchMood] || moodGuide.chaotic}. Trigger: ${reason}. React to the latest roleplay beat (and recent stream chatters/broadcaster if present) without repeating prior lines, advancing the story, or pretending to edit anything. Return JSON {"viewers": 1420, "messages": [{"author":"...","badge":"MOD|VIP|SUB|KAZZ|","color":"#...","text":"..."}]${extras.length ? ', ...' : ''}}. ${extras.join(' ')} Keep each chat message punchy (1-22 words). Plain text only.`,
    { context, recentStream, openPrediction: openPred },
    1200,
  );
  job.live();
  if (!job.state.settings.twitchEnabled) return null;
  const parsed = parseJSON(raw);
  if (!Array.isArray(parsed.messages) || !parsed.messages.length) throw new Error('Twitch chat returned no messages.');

  const now = Date.now();
  const added: TwitchMessage[] = [];
  for (const rawMsg of parsed.messages.slice(0, 8)) {
    try {
      const m = object(rawMsg);
      const author = typeof m.author === 'string' ? m.author.trim().replace(/\s+/g, '').slice(0, 32) : '';
      const text = typeof m.text === 'string' ? m.text.trim().slice(0, 280) : '';
      if (!author || !text) continue;
      const rawBadge = typeof m.badge === 'string' ? m.badge.trim().toUpperCase() : '';
      const badge = BADGES.has(rawBadge) ? rawBadge : undefined;
      const color = hexColor(m.color, PALETTE[(author.length + added.length) % PALETTE.length]);
      added.push({ id: await job.uuid(), author, ...(badge ? { badge } : {}), color, text, at: now + added.length });
    } catch { /* Skip malformed item. */ }
  }
  if (!added.length) throw new Error('Twitch chat returned no valid messages.');

  let alert: TwitchAlert | undefined;
  if (s.twitchAlerts && parsed.alert && typeof parsed.alert === 'object' && !Array.isArray(parsed.alert)) {
    try {
      const a = object(parsed.alert);
      const rawKind = String(a.kind || 'bits');
      const kind: TwitchAlert['kind'] = rawKind === 'sub' || rawKind === 'gift' ? rawKind : 'bits';
      const author = optStr(a.author, 32);
      const amount = optStr(a.amount, 40) || (kind === 'bits' ? '500 Bits' : 'Tier 1 Sub');
      const text = optStr(a.text, 200);
      if (author && text) {
        alert = { id: await job.uuid(), kind, author, amount, text, at: now };
        job.state.twitchAlerts = [...job.state.twitchAlerts.slice(-9), alert];
      }
    } catch { /* Ignore invalid alert. */ }
  }

  let prediction: TwitchPrediction | null = job.state.twitchPrediction;
  if (s.twitchPredictions && parsed.prediction && typeof parsed.prediction === 'object' && !Array.isArray(parsed.prediction)) {
    try {
      const p = object(parsed.prediction);
      if (openPred) {
        const resolve = String(p.resolve || 'open');
        const nextStatus: TwitchPrediction['status'] = resolve === 'yes' || resolve === 'no' ? resolve : 'open';
        prediction = {
          ...openPred,
          yesPct: boundedInt(p.yesPct, 5, 95, openPred.yesPct),
          pool: boundedInt(p.pool, openPred.pool, 9_999_999, openPred.pool + 1500),
          status: nextStatus,
          ...(nextStatus !== 'open' && optStr(p.resolutionNote, 120) ? { resolutionNote: optStr(p.resolutionNote, 120) } : {}),
        };
      } else {
        const question = optStr(p.question, 90);
        if (question) {
          prediction = {
            id: await job.uuid(),
            question,
            yesLabel: optStr(p.yesLabel, 24) || 'BELIEVERS',
            noLabel: optStr(p.noLabel, 24) || 'DOUBTERS',
            yesPct: boundedInt(p.yesPct, 10, 90, 58),
            pool: boundedInt(p.pool, 500, 9_999_999, 24_500),
            status: 'open',
            at: now,
          };
        }
      }
      job.state.twitchPrediction = prediction;
    } catch { /* Ignore malformed prediction. */ }
  }

  if (s.twitchVtuber && typeof parsed.vtuberLine === 'string' && parsed.vtuberLine.trim()) {
    job.state.twitchVtuberLine = parsed.vtuberLine.trim().slice(0, 140);
  }

  const viewers = boundedInt(parsed.viewers, 12, 999_999, job.state.twitchViewers);
  job.state.twitchViewers = viewers;
  job.state.twitchMessages = [...job.state.twitchMessages.slice(-(80 - added.length)), ...added];
  await job.save();
  return { viewers, messages: added, prediction, alert, vtuberLine: job.state.twitchVtuberLine };
}

export async function runPhoneTick(job: FeatureJob, data: Record<string, unknown>) {
  if (job.state.settings.workshopOnly || job.state.settings.widgetMode !== 'phone') return null;
  const context = await job.context(typeof data.messageId === 'string' ? data.messageId : undefined);
  const recent = job.state.phoneMessages.slice(-12).map(m => `${m.sender}${m.own ? ' [YOU/DIRECTOR]' : ''}: ${m.text}`);
  const reason = typeof data.reason === 'string' ? data.reason : 'periodic';
  const raw = await job.model(
    `Generate 2-4 off-camera group-chat texts (a fictional behind-the-scenes "Cast Group Chat" where characters from the roleplay + Kazz break the fourth wall between takes). Texting style: casual lowercase, quick banter, teasing about awkward dialogue or tension in the scene, responding to recent messages if any. Trigger: ${reason}. Never claim edits or push canon story forward. Return JSON {"channel":"group name","messages":[{"sender":"Name","handle":"@tag","color":"#...","text":"..."}]}. Plain text only.`,
    { context, recent },
    900,
  );
  job.live();
  if (job.state.settings.widgetMode !== 'phone') return null;
  const parsed = parseJSON(raw);
  if (!Array.isArray(parsed.messages) || !parsed.messages.length) throw new Error('Backstage phone returned no messages.');

  const now = Date.now();
  const added: PhoneMessage[] = [];
  for (const rawMsg of parsed.messages.slice(0, 6)) {
    try {
      const m = object(rawMsg);
      const sender = optStr(m.sender, 36);
      const text = optStr(m.text, 280);
      if (!sender || !text) continue;
      added.push({
        id: await job.uuid(),
        sender,
        handle: optStr(m.handle, 32),
        color: hexColor(m.color, PALETTE[(sender.length + added.length) % PALETTE.length]),
        text,
        at: now + added.length,
      });
    } catch { /* Skip malformed item. */ }
  }
  if (!added.length) throw new Error('Backstage phone returned no valid messages.');
  const channel = optStr(parsed.channel, 40) || job.state.phoneChannel || 'Cast Backstage';
  job.state.phoneChannel = channel;
  job.state.phoneMessages = [...job.state.phoneMessages.slice(-(80 - added.length)), ...added];
  await job.save();
  return { channel, messages: added };
}

export async function runOstTick(job: FeatureJob): Promise<SceneTrack> {
  const context = await job.context();
  const raw = await job.model(
    'Curate ONE fictional soundtrack ("Scene OST") matching the exact emotional vibe and pacing of the current roleplay beat. Return JSON {"title":"...","artist":"...","album":"...","bpm":112,"mood":"...","accent":"#...","commentary":"short 1-sentence Kazz liner note"} ONLY.',
    { context, previousTrack: job.state.ostTrack },
    512,
  );
  job.live();
  const parsed = parseJSON(raw);
  const track: SceneTrack = {
    id: await job.uuid(),
    title: string(parsed.title, 'Track title', 90),
    artist: optStr(parsed.artist, 80) || 'The Midnight Ensemble',
    album: optStr(parsed.album, 80) || 'Unauthorized Bootleg OST',
    bpm: boundedInt(parsed.bpm, 55, 185, 114),
    mood: optStr(parsed.mood, 40) || 'Atmospheric Tension',
    accent: hexColor(parsed.accent, '#ff5866'),
    commentary: optStr(parsed.commentary, 180) || 'Put this on while they keep stalling.',
    at: Date.now(),
  };
  job.state.ostTrack = track;
  await job.save();
  return track;
}

export async function runRpgTick(job: FeatureJob): Promise<RpgSnapshot> {
  const context = await job.context();
  const raw = await job.model(
    'Analyze the current roleplay scene like a cyberpunk visual-novel / dating-sim HUD. Return JSON {"route":"route label","risk":"LOW|MEDIUM|HIGH|CRITICAL","affinityName":"main character","affinityHearts":0-5,"stats":[{"label":"Tension","value":0-100,"color":"#..."},... 3-4 stats],"chips":["STATUS CHIP 1","STATUS CHIP 2"],"statusNote":"short wry status note"} ONLY.',
    { context, previous: job.state.rpgSnapshot },
    700,
  );
  job.live();
  const parsed = parseJSON(raw);
  const rawStats = Array.isArray(parsed.stats) ? parsed.stats.slice(0, 5) : [];
  const stats: RpgStat[] = [];
  for (const s of rawStats) {
    try {
      const o = object(s);
      const label = optStr(o.label, 24);
      if (!label) continue;
      stats.push({
        label,
        value: boundedInt(o.value, 0, 100, 50),
        color: hexColor(o.color, PALETTE[stats.length % PALETTE.length]),
      });
    } catch { /* Skip malformed gauge. */ }
  }
  if (!stats.length) {
    stats.push({ label: 'Tension', value: 72, color: '#ff5866' }, { label: 'Trust', value: 44, color: '#b6d8ea' });
  }
  const chips = Array.isArray(parsed.chips)
    ? parsed.chips.map(c => optStr(c, 28)).filter((x): x is string => !!x).slice(0, 5)
    : [];
  const snap: RpgSnapshot = {
    route: optStr(parsed.route, 50) || 'UNKNOWN ROUTE',
    risk: optStr(parsed.risk, 20)?.toUpperCase() || 'ELEVATED',
    stats,
    chips,
    ...(optStr(parsed.affinityName, 40) ? { affinityName: optStr(parsed.affinityName, 40) } : {}),
    affinityHearts: boundedInt(parsed.affinityHearts, 0, 5, 3),
    statusNote: optStr(parsed.statusNote, 160) || 'Read between the lines before hitting send.',
    at: Date.now(),
  };
  job.state.rpgSnapshot = snap;
  await job.save();
  return snap;
}

export async function runTickerTick(job: FeatureJob): Promise<NewsItem[]> {
  const context = await job.context();
  const recent = job.state.newsItems.slice(-6).map(n => n.headline);
  const raw = await job.model(
    'Write 2-3 deadpan breaking-news chyron headlines reacting humorously to the current roleplay scene without revealing unseen spoilers or advancing the plot. Return JSON {"items":[{"tag":"BREAKING|LIVE|UPDATE|ALERT","headline":"..."}]} ONLY.',
    { context, recent },
    512,
  );
  job.live();
  const parsed = parseJSON(raw);
  if (!Array.isArray(parsed.items)) throw new Error('News ticker returned invalid items.');
  const now = Date.now();
  const added: NewsItem[] = [];
  for (const item of parsed.items.slice(0, 4)) {
    try {
      const v = object(item);
      const headline = optStr(v.headline, 160);
      if (!headline) continue;
      added.push({
        id: await job.uuid(),
        tag: (optStr(v.tag, 16) || 'BREAKING').toUpperCase(),
        headline,
        at: now + added.length,
      });
    } catch { /* Skip malformed item. */ }
  }
  if (!added.length) throw new Error('News ticker returned no valid headlines.');
  job.state.newsItems = [...job.state.newsItems.slice(-(20 - added.length)), ...added];
  await job.save();
  return added;
}

export async function runTrophyTick(job: FeatureJob, triggerId?: string): Promise<Trophy | null> {
  const context = await job.context(triggerId);
  const existing = job.state.trophies.map(t => t.title);
  const raw = await job.model(
    'Judge whether the latest roleplay beat earns a playful video-game Achievement / Trophy (funny, dramatic, or unhinged milestone). Do NOT duplicate existing trophy titles. Return JSON {"unlock":true|false,"title":"...","description":"short unlock criteria (<110 chars)","icon":"single emoji like 🏆 or 🔑","rarity":"common|rare|unhinged"} ONLY.',
    { context, existing },
    400,
  );
  job.live();
  const parsed = parseJSON(raw);
  if (parsed.unlock === false) return null;
  const title = optStr(parsed.title, 60);
  if (!title || existing.some(e => e.toLowerCase() === title.toLowerCase())) return null;
  const rawRarity = String(parsed.rarity || 'rare');
  const rarity: TrophyRarity = RARITIES.has(rawRarity as TrophyRarity) ? (rawRarity as TrophyRarity) : 'rare';
  const trophy: Trophy = {
    id: await job.uuid(),
    title,
    description: optStr(parsed.description, 140) || 'Survived another chaotic turn in the scene.',
    icon: optStr(parsed.icon, 8) || '🏆',
    rarity,
    unlockedAt: Date.now(),
    ...(triggerId ? { triggerId } : {}),
  };
  job.state.trophies = [...job.state.trophies.slice(-39), trophy];
  await job.save();
  return trophy;
}

export async function runChoicesTick(job: FeatureJob): Promise<ChoiceCard[]> {
  const context = await job.context();
  const raw = await job.model(
    'Propose 3 distinct playable response drafts for {{user}} to send next in this roleplay (grounded in the immediate moment; first two fit the scene, third is a mischievous/dramatic wildcard marked "wildcard":true). Return JSON {"choices":[{"label":"3-4 words","vibe":"tone tag","draft":"1-3 sentence in-character action/dialogue draft","wildcard":false}, ...]} ONLY.',
    { context },
    900,
  );
  job.live();
  const parsed = parseJSON(raw);
  if (!Array.isArray(parsed.choices) || !parsed.choices.length) throw new Error('Choice generator returned no suggestions.');
  const cards: ChoiceCard[] = [];
  for (const item of parsed.choices.slice(0, 4)) {
    try {
      const v = object(item);
      const label = optStr(v.label, 36);
      const draft = optStr(v.draft, 800);
      if (!label || !draft) continue;
      cards.push({
        id: await job.uuid(),
        label,
        vibe: optStr(v.vibe, 24) || (v.wildcard === true ? 'Wildcard' : 'In-scene'),
        draft,
        ...(v.wildcard === true ? { wildcard: true } : {}),
      });
    } catch { /* Skip malformed card. */ }
  }
  if (!cards.length) throw new Error('Choice generator returned no valid options.');
  job.state.choices = cards;
  await job.save();
  return cards;
}

export async function runFxPulse(job: FeatureJob, messageId?: string) {
  const s = job.state.settings;
  if (s.workshopOnly) return null;
  const needOst = s.widgetMode === 'ost' && s.ostAutoUpdate;
  const needRpg = s.widgetMode === 'rpg' && s.rpgAutoUpdate;
  const needNews = s.tickerEnabled;
  const needTrophy = s.trophiesEnabled;
  const needChoices = s.choicesEnabled;
  if (!needOst && !needRpg && !needNews && !needTrophy && !needChoices) return null;

  const context = await job.context(messageId);
  const spec: string[] = [];
  if (needOst) spec.push('"ost":{"title":"...","artist":"...","album":"...","bpm":112,"mood":"...","accent":"#...","commentary":"..."}');
  if (needRpg) spec.push('"rpg":{"route":"...","risk":"LOW|MEDIUM|HIGH|CRITICAL","affinityName":"...","affinityHearts":3,"stats":[{"label":"Tension","value":75,"color":"#ff5866"}],"chips":["..."],"statusNote":"..."}');
  if (needNews) spec.push('"news":[{"tag":"BREAKING","headline":"..."}]');
  if (needTrophy) spec.push('"trophy":{"unlock":true|false,"title":"...","description":"...","icon":"🏆","rarity":"common|rare|unhinged"}');
  if (needChoices) spec.push('"choices":[{"label":"...","vibe":"...","draft":"...","wildcard":false}]');

  const raw = await job.model(
    `Generate a batched Scene FX snapshot reacting to the latest roleplay turn without progressing the story. Return ONE JSON object containing keys: {${spec.join(', ')}}. Avoid duplicating existing trophy titles.`,
    { context, existingTrophies: job.state.trophies.map(t => t.title), recentHeadlines: job.state.newsItems.slice(-4).map(n => n.headline) },
    1800,
  );
  job.live();
  const parsed = parseJSON(raw);
  const now = Date.now();
  let trophyUnlocked: Trophy | null = null;
  let newsAdded: NewsItem[] = [];

  if (needOst && parsed.ost && typeof parsed.ost === 'object' && !Array.isArray(parsed.ost)) {
    const o = object(parsed.ost);
    const title = optStr(o.title, 90);
    if (title) {
      job.state.ostTrack = {
        id: await job.uuid(),
        title,
        artist: optStr(o.artist, 80) || 'The Midnight Ensemble',
        album: optStr(o.album, 80) || 'Scene Score',
        bpm: boundedInt(o.bpm, 55, 185, 114),
        mood: optStr(o.mood, 40) || 'Moody',
        accent: hexColor(o.accent, '#ff5866'),
        commentary: optStr(o.commentary, 180) || 'Fit the lighting.',
        at: now,
      };
    }
  }

  if (needRpg && parsed.rpg && typeof parsed.rpg === 'object' && !Array.isArray(parsed.rpg)) {
    const r = object(parsed.rpg);
    const stats: RpgStat[] = Array.isArray(r.stats)
      ? r.stats.slice(0, 5).map((item, i): RpgStat | null => {
          try {
            const st = object(item);
            const label = optStr(st.label, 24);
            return label ? { label, value: boundedInt(st.value, 0, 100, 50), color: hexColor(st.color, PALETTE[i % PALETTE.length]) } : null;
          } catch { return null; }
        }).filter((x): x is RpgStat => !!x)
      : [];
    if (stats.length) {
      job.state.rpgSnapshot = {
        route: optStr(r.route, 50) || 'MAIN ROUTE',
        risk: optStr(r.risk, 20)?.toUpperCase() || 'TENSE',
        stats,
        chips: Array.isArray(r.chips) ? r.chips.map(c => optStr(c, 28)).filter((x): x is string => !!x).slice(0, 5) : [],
        ...(optStr(r.affinityName, 40) ? { affinityName: optStr(r.affinityName, 40) } : {}),
        affinityHearts: boundedInt(r.affinityHearts, 0, 5, 3),
        statusNote: optStr(r.statusNote, 160) || 'Play your cards carefully.',
        at: now,
      };
    }
  }

  if (needNews && Array.isArray(parsed.news)) {
    for (const rawItem of parsed.news.slice(0, 3)) {
      try {
        const v = object(rawItem);
        const headline = optStr(v.headline, 160);
        if (headline) newsAdded.push({ id: await job.uuid(), tag: (optStr(v.tag, 16) || 'BREAKING').toUpperCase(), headline, at: now + newsAdded.length });
      } catch { /* Skip malformed item. */ }
    }
    if (newsAdded.length) job.state.newsItems = [...job.state.newsItems.slice(-(20 - newsAdded.length)), ...newsAdded];
  }

  if (needTrophy && parsed.trophy && typeof parsed.trophy === 'object' && !Array.isArray(parsed.trophy)) {
    try {
      const tr = object(parsed.trophy);
      const title = optStr(tr.title, 60);
      const exists = title && job.state.trophies.some(t => t.title.toLowerCase() === title.toLowerCase());
      if (tr.unlock !== false && title && !exists) {
        const rawR = String(tr.rarity || 'rare');
        trophyUnlocked = {
          id: await job.uuid(),
          title,
          description: optStr(tr.description, 140) || 'Scene milestone unlocked.',
          icon: optStr(tr.icon, 8) || '🏆',
          rarity: RARITIES.has(rawR as TrophyRarity) ? (rawR as TrophyRarity) : 'rare',
          unlockedAt: now,
          ...(messageId ? { triggerId: messageId } : {}),
        };
        job.state.trophies = [...job.state.trophies.slice(-39), trophyUnlocked];
      }
    } catch { /* Skip malformed trophy. */ }
  }

  if (needChoices && Array.isArray(parsed.choices)) {
    const nextChoices: ChoiceCard[] = [];
    for (const item of parsed.choices.slice(0, 4)) {
      try {
        const c = object(item);
        const label = optStr(c.label, 36);
        const draft = optStr(c.draft, 800);
        if (label && draft) nextChoices.push({ id: await job.uuid(), label, vibe: optStr(c.vibe, 24) || (c.wildcard === true ? 'Wildcard' : 'In-scene'), draft, ...(c.wildcard === true ? { wildcard: true } : {}) });
      } catch { /* Skip malformed choice. */ }
    }
    if (nextChoices.length) job.state.choices = nextChoices;
  }

  await job.save();
  return {
    ostTrack: job.state.ostTrack,
    rpgSnapshot: job.state.rpgSnapshot,
    newsAdded,
    trophyUnlocked,
    choices: job.state.choices,
  };
}
