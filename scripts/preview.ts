import { limitReply } from '../src/reply-length';
/** A self-contained preview of the shipped frontend. No Lumiverse or provider requests. */
import { mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { emptyState } from '../src/shared';

const destination = resolve(process.argv[2] || '../KazzWare-preview.html');
const frontend = `data:text/javascript;base64,${Buffer.from(await Bun.file('dist/frontend.js').arrayBuffer()).toString('base64')}`;
const state = emptyState();
state.settings.slop = ['pale orbs', 'a shiver down', 'a dance of'];
state.settings.connectionId = 'demo';
state.settings.galleryEnabled = true;
state.turns = [
  { role: 'user', at: Date.UTC(2026, 9, 24), content: 'What did we establish about the lighthouse?' },
  { role: 'assistant', at: Date.UTC(2026, 9, 24), content: 'Three things: the light turns inland at midnight, Elias has the only key, and somebody keeps replacing the broken glass.\n\nThat last bit? Suspicious as hell. Want me to put it in the notebook?' },
];
state.pages = [
  {
    id: 'page-0',
    format: 'forum',
    community: 'r/AmITheAsshole',
    subtitle: 'AITA for refusing to hand over the only lighthouse key during a storm?',
    tags: ['AITA', 'Lighthouse Drama', 'NTA / ESH'],
    infobox: [{ label: 'Members', value: '84.3k' }, { label: 'Online', value: '2.1k' }, { label: 'Verdict', value: 'ESH' }],
    title: 'AITA for keeping the lighthouse key locked in my coat?',
    createdAt: Date.UTC(2026, 9, 24),
    throughMessage: 'm1',
    votes: [],
    comments: [],
    posts: [
      {
        id: 'post-0-1',
        author: 'definitely_not_elias',
        flair: 'OP · Moral Grey',
        score: 1420,
        timestamp: '3h ago',
        title: 'I was keeping them safe. Mostly.',
        body: 'They stood at the bottom of the stairs demanding the key after the beam started turning inland by itself. Something was literally scraping the floorboards overhead. I locked it for their protection, not because I am hiding what is up there.',
        replies: [
          { id: 'rep-0-1', author: 'lantern_watcher', flair: 'Top 1% Commenter', score: 618, timestamp: '2h ago', body: 'YTA for lying that the light was broken while holding the key in a death grip. Nobody buys "for your own safety" when there are three knocks coming from inside.' },
          { id: 'rep-0-2', author: 'foghorn_enjoyer', flair: 'ESH', score: 245, timestamp: '1h ago', body: 'ESH. Elias is shady as hell, but why did the traveler ignore the literal scraping upstairs and still reach for the doorknob?' },
        ],
      },
      {
        id: 'post-0-2',
        author: 'moth_to_a_bad_idea',
        flair: 'Hot Take',
        score: 389,
        timestamp: '48m ago',
        title: 'Okay, hear me out about the broken glass.',
        body: 'Notice nobody answered who keeps replacing the panes? Both of them are standing in a haunted OSHA violation arguing over a brass key.',
        replies: [
          { id: 'rep-0-3', author: 'salt_and_rust', score: 92, timestamp: '25m ago', body: 'Calling it now: whoever is behind that locked door is the one fixing the glass.' },
        ],
      },
    ],
  },
  {
    id: 'page-1',
    format: 'thread',
    community: '#BlackwaterWatch',
    subtitle: 'Live reaction thread after the stairwell confrontation',
    tags: ['#KeyGate', '#EliasDefenseSquad', '#OpenTheDoor'],
    title: 'The Elias defense squad is in shambles tonight',
    createdAt: Date.UTC(2026, 9, 24),
    throughMessage: 'm3',
    votes: [],
    comments: [],
    posts: [
      {
        id: 'post-1-1',
        author: 'Unreliable Narrator',
        handle: '@unreliable_narrator',
        flair: 'Liveblog',
        score: 2840,
        timestamp: '19m',
        title: 'Wait—did the beam turn inland AGAIN?!',
        body: 'He says the locked door is for protection. He also has the only key, refuses to explain the scraping upstairs, and just told them "let me answer" when three knocks came from the other side. I am connecting extremely inconvenient dots.',
        replies: [
          { id: 'rep-1-1', author: 'Moth', handle: '@moth_to_a_bad_idea', flair: 'Quote', score: 412, timestamp: '12m', body: 'The fog has better communication skills than this man. Still rooting for him, unfortunately.' },
          { id: 'rep-1-2', author: 'Key Truther', handle: '@brass_and_brine', score: 174, timestamp: '6m', body: 'Nobody steps *in front* of a haunted door like that unless they know exactly who is knocking.' },
        ],
      },
      {
        id: 'post-1-2',
        author: 'Lighthouse Apologist',
        handle: '@elias_did_nothing',
        flair: 'Shipper',
        score: 915,
        timestamp: '8m',
        title: '',
        body: 'If holding a key menacingly while whispering "not tonight" is a crime then lock me up too tbh.',
        replies: [
          { id: 'rep-1-3', author: 'KazzAlt', handle: '@not_a_parasite', score: 88, timestamp: '2m', body: 'down catastrophic over a man guarding a haunted stairwell.' },
        ],
      },
    ],
  },
  {
    id: 'page-2',
    format: 'wiki',
    community: 'Blackwater Wiki',
    subtitle: 'This article documents active roleplay events. Details regarding the keeper and the upper door remain disputed.',
    tags: ['Locations', 'Blackwater', 'Mysteries', 'Disputed Canon'],
    infobox: [
      { label: 'Location', value: 'Blackwater Point' },
      { label: 'Keyholder', value: 'Elias' },
      { label: 'Anomalies', value: 'Inland beam; self-repaired panes' },
      { label: 'Upper Door', value: 'Locked (three knocks recorded)' },
    ],
    title: 'Blackwater Lighthouse',
    createdAt: Date.UTC(2026, 9, 24),
    throughMessage: 'm5',
    votes: [],
    comments: [],
    posts: [
      {
        id: 'post-2-1',
        author: 'The Midnight Archives',
        flair: '[citation needed]',
        score: 42,
        timestamp: 'Rev. 48',
        title: 'The Light That Looks Back',
        body: 'Despite Elias claiming the mechanism is broken, the lighthouse beam repeatedly turns inland after midnight. Broken glass panes along the upper gallery are consistently replaced by an unidentified party.',
        replies: [
          { id: 'rep-2-1', author: 'Archivist_K', flair: 'Talk', timestamp: '1h ago', body: 'Reverted unsupported claim that the keeper replaces the glass himself. Source logs only confirm Elias holds the stair key.' },
        ],
      },
      {
        id: 'post-2-2',
        author: 'Stairwell_Watcher',
        flair: 'Disputed',
        score: 29,
        timestamp: 'Rev. 49',
        title: 'The Upper Door Incident',
        body: 'During the confrontation on Day 01 at 23:44–23:47, rhythmic scraping ceased immediately prior to three deliberate knocks from inside the locked room. Elias interposed himself before the threshold.',
        replies: [
          { id: 'rep-2-2', author: 'TravelerNote', flair: 'Talk', timestamp: '22m ago', body: 'Should we split "The Three Knocks" into its own stub once we find out who is behind the door?' },
        ],
      },
    ],
  },
  {
    id: 'page-3',
    format: 'fic',
    community: 'Blackwater Lighthouse — Original RP',
    subtitle: 'Elias keeps the brass key locked inside his coat while three knocks echo from the gallery upstairs. Mutual pining meets terrible lighthouse safety.',
    tags: ['Slow Burn', 'Unreliable Narrator', 'Locked Door', 'Brass Key Metaphor', 'Only One Stairwell'],
    infobox: [{ label: 'Rating', value: 'Teen And Up' }, { label: 'Category', value: 'M/M · F/M' }, { label: 'Words', value: '2,840' }, { label: 'Chapters', value: '2/2' }],
    title: 'Whatever You Hear, Let Me Answer',
    createdAt: Date.UTC(2026, 9, 24),
    throughMessage: 'm4',
    votes: [],
    comments: [],
    posts: [
      {
        id: 'post-3-1',
        author: 'brasskey_archivist',
        flair: 'Author Note: sleep deprived',
        score: 214,
        title: 'Chapter 1: Pale Eye Toward the Shore',
        body: 'The lantern glass was cold again by the time their boots hit the lower landing. Elias did not turn around. He only shifted his weight so his shoulder blocked the narrow gap toward the upper stairwell, fingers still curled tight around the teeth of the key.',
        replies: [
          { id: 'rep-3-1', author: 'salt_and_tears', flair: 'Bookmarker', timestamp: '18m ago', body: 'THE WAY HE STEPPED IN FRONT OF THE DOOR??? i am foaming at the mouth please update yesterday' },
          { id: 'rep-3-2', author: 'kazzware_anon', timestamp: '9m ago', body: 'leaving kudos from my haunted coat pocket rn' },
        ],
      },
    ],
  },
  {
    id: 'page-4',
    format: 'video',
    community: 'midnight lore tv',
    subtitle: 'Breaking down every lie, red flag, and suspiciously clean window pane in Blackwater Lighthouse Episode 1.',
    tags: ['00:00 Intro', '04:12 The Key', '11:45 Three Knocks'],
    infobox: [{ label: 'Views', value: '218K' }, { label: 'Duration', value: '18:42' }],
    title: 'EVERY RED FLAG ELIAS MISSED IN 18 MINUTES',
    createdAt: Date.UTC(2026, 9, 24),
    throughMessage: 'm2',
    votes: [],
    comments: [],
    posts: [
      {
        id: 'post-4-1',
        author: 'Midnight Lore TV',
        handle: '@midnightlore',
        flair: 'Pinned by author',
        score: 3420,
        timestamp: '2 hours ago',
        title: '04:12 — "Not tonight"',
        body: 'Notice how Elias refuses to hand over the key BEFORE the knocking even starts. That means he already knew what was upstairs.',
        replies: [
          { id: 'rep-4-1', author: 'lighthouse_owl', timestamp: '41m ago', body: '11:45 made me pause the video lmao the sheer denial' },
        ],
      },
      {
        id: 'post-4-2',
        author: 'key_truther',
        handle: '@key_truther',
        score: 890,
        timestamp: '1 hour ago',
        title: '14:09 — Who replaces the glass?',
        body: 'Still convinced there is a third person living in the lantern room fixing panes at 3 AM.',
        replies: [],
      },
    ],
  },
];
state.conversation.title = 'The lighthouse clues';
state.summaries = [{ id: 'summary', text: 'The light turns inland at midnight. Elias keeps the only key. The broken panes are repaired by an unknown visitor.', messages: 24, throughMessage: 'm1', createdAt: Date.UTC(2026, 9, 24) }];
const script = String.raw`
const { setup } = await import(FRONTEND_URL);
const state = INITIAL_STATE;
const segmenter = new Intl.Segmenter(undefined, {granularity:'word'});
LIMIT_REPLY
const messages = [{id:'m1',content:'The lighthouse turned its pale eye toward the shore. Elias closed his hand around the key.\n\n"Not tonight," he said. The light found them anyway.',name:'Elias',is_user:false,swipe_id:0,index_in_chat:0}];
messages.push(
  {id:'m2',content:'I stopped at the foot of the stairs. \"You said the light was broken.\"',name:'You',is_user:true,swipe_id:0,index_in_chat:1},
  {id:'m3',content:'Elias looked past me at the window. The beam turned inland again.\n\n\"It is.\" He said it too quietly. Something scraped along the floor above us, slow enough to count.\n\nI watched his hand close around the key.',name:'Elias',is_user:false,swipe_id:0,index_in_chat:2},
  {id:'m4',content:'I held out my hand. \"Give me the key.\"',name:'You',is_user:true,swipe_id:0,index_in_chat:3},
  {id:'m5',content:'For a moment he almost did. Then the scraping stopped.\n\nThree knocks came from the other side of the door. Elias stepped in front of it. \"Whatever you hear, let me answer.\"',name:'Elias',is_user:false,swipe_id:0,index_in_chat:4}
);
for(const m of messages){m.swipes=[m.content,'Elias sets the key on the stair. \"Your choice,\" he says.','He pockets the key and waits for the knocking to stop.'];m.swipe_dates=[100,200,300];}
const sourceHash=m=>JSON.stringify([m.swipe_id,m.content]);
state.story.timeline=[{messageId:'m1',summary:'Elias holds the only key as the light turns inland.',storyDate:'Day 01',storyTime:'23:41',location:'Lighthouse entrance',characters:'Elias, Traveler'},{messageId:'m3',summary:'The light turns again. Something scrapes upstairs.',storyDate:'Day 01',storyTime:'23:44',location:'Stairwell',characters:'Elias, Traveler'},{messageId:'m5',summary:'Three knocks stop the exchange. Elias asks to answer.',storyDate:'Day 01',storyTime:'23:47',location:'Locked upper door',characters:'Elias'}].map((e,i)=>({...e,id:'note-'+i,swipe:0,sourceHash:sourceHash(messages.find(m=>m.id===e.messageId)),createdAt:Date.now(),manual:false}));
state.story.spoilers=[{id:'future-1',text:'The person behind the door knows the traveler’s name.',afterMessages:null,anchor:'m5',status:'planned',reason:'Waiting for a quiet opening in the scene.',createdAt:Date.now()}];
let customTitle='';
let chatGeneration = 0;
let chatId = 'demo-chat', stateListener = () => {}, backendListener = () => {}, inputClick = () => {};
const host = document.querySelector('#stage');
const story = document.querySelector('#story');
const injections = new Map();
const events = new Map();
const commentarySeen = new Set();
function drawStory(){story.replaceChildren(...messages.map(m=>{
  const article=document.createElement('article');article.dataset.previewMessage=m.id;
  const title=document.createElement('h2');title.textContent=m.name+' / '+(m.index_in_chat+1);
  const prose=document.createElement('p');prose.textContent=m.content;
  const action=document.createElement('button');action.textContent='Native action '+(m.index_in_chat+1);action.onclick=()=>{document.querySelector('#native-result').textContent='Native action '+(m.index_in_chat+1)+' clicked'};
  article.append(title,prose,action); for(const [wrapper,id] of injections) if(id===m.id) article.append(wrapper); return article;
}));}
drawStory();
function view(){for(const e of state.story.timeline){const m=messages.find(m=>m.id===e.messageId);e.stale=!m||sourceHash(m)!==e.sourceHash}return {chatName:customTitle || (chatId === 'other-chat' ? 'The last train / sample chat' : 'Blackwater / sample chat'),messages,totalMessages:messages.length,connections:[{id:'demo',name:'Sample connection',model:'Preview only'}],state:{...state,conversations:state.conversations.map(({turns,...info})=>({...info,turnCount:turns.length}))}};}
function reply(req,result){queueMicrotask(() => backendListener({...req,ok:true,result}));}
let frontendReady=false;const startupReplies=[];
function deliverBackend(payload){if(frontendReady)backendListener(payload);else startupReplies.push(payload)}
let twitchWaveIdx = 0;
const TWITCH_WAVES = [
  [
    { author: 'lighthouse_truther', badge: 'MOD', color: '#00f593', text: 'HE SAID THE LIGHT WAS BROKEN AND IT LITERALLY JUST TURNED INLAND modCheck' },
    { author: 'elias_apologist', badge: 'SUB', color: '#9147ff', text: 'he is just protecting them!! let my shady lighthouse man live PogChamp' },
    { author: 'KazzWare', badge: 'KAZZ', color: '#ff5866', text: 'bestie three knocks from inside a locked room is NEVER a good sign KEKW' },
    { author: 'moth_enjoyer', color: '#58e6d9', text: 'DO NOT OPEN THAT DOOR NotLikeThis' },
  ],
  [
    { author: 'brasskey_stan', badge: 'VIP', color: '#ff69b4', text: 'the tension on those stairs tho 👀👀 CatJam' },
    { author: 'chat_backseater', color: '#ffaa00', text: 'grab the key and sprint down the lighthouse rn monkaS' },
    { author: 'salt_and_fog', color: '#1d9bf0', text: 'who keeps replacing the broken glass??? OMEGALUL' },
    { author: 'lurk_goblin', badge: 'SUB', color: '#bf94ff', text: 'if Elias says "let me answer" one more time im screaming ICANT' },
  ],
];
const ctx = {
  frontendSessionId:'preview-document',
  host:{capabilities:{'frontend-uuid-v1':1}},uuid:{v4:()=>'00000000-0000-4000-8000-000000000001'},
  composer:{
    getState(){ const el=document.querySelector('.native-composer input'); return { mounted: !!el, chatId, text: el ? el.value : '' }; },
    onChange(){ return ()=>{}; },
    setText(v){ const el=document.querySelector('.native-composer input'); if(el){ el.value=v; } },
    insertText(v){ const el=document.querySelector('.native-composer input'); if(el){ el.value+=v; } },
    focus(){ document.querySelector('.native-composer input')?.focus(); },
  },
  deferReady(){},ready(){frontendReady=true;for(const payload of startupReplies.splice(0))backendListener(payload)},
  state:{get(){return {chatId}},subscribe(key,fn){stateListener=fn;return ()=>{}}},
  events:{on(name,fn){const set=events.get(name)||new Set();set.add(fn);events.set(name,set);return ()=>set.delete(fn)}},
  onBackendMessage(fn){backendListener=fn;return ()=>{}},
  async sendToBackend(req){
    if(req.action==='identity')return queueMicrotask(()=>deliverBackend({...req,client:'00000000-0000-4000-8000-000000000001'}));
    if(req.action==='cancel')chatGeneration++;
    if(['cancelCommentary','cancelTwitch','cancelWidget','cancelFx','cancel','heartbeat'].includes(req.action)) return reply(req,null);
    if(req.action === 'twitchTick'){
      if(!state.settings.twitchEnabled) return reply(req,null);
      await new Promise(r=>setTimeout(r,240));
      const base = TWITCH_WAVES[twitchWaveIdx++ % TWITCH_WAVES.length];
      const now = Date.now();
      const added = base.map((m,i)=>({...m, id:'tw-'+now+'-'+i, at:now+i}));
      state.twitchViewers = 1280 + (twitchWaveIdx * 47) % 320;
      state.twitchMessages = [...state.twitchMessages.slice(-76), ...added];
      if (state.settings.twitchPredictions && (!state.twitchPrediction || state.twitchPrediction.status !== 'open')) {
        state.twitchPrediction = { id: 'pred-'+now, question: 'Will Elias actually unlock that upper door?', yesLabel: 'UNLOCKS IT', noLabel: 'STALLS AGAIN', yesPct: 68, pool: 42800, status: 'open', at: now };
      } else if (state.twitchPrediction) {
        state.twitchPrediction.yesPct = Math.max(15, Math.min(85, state.twitchPrediction.yesPct + (twitchWaveIdx % 2 ? 7 : -9)));
        state.twitchPrediction.pool += 2400;
      }
      const alert = state.settings.twitchAlerts && twitchWaveIdx % 2 === 1
        ? { id: 'al-'+now, kind: 'bits', author: 'brasskey_stan', amount: '500 Bits', text: 'CHECK HIS COAT POCKETS RIGHT NOW', at: now }
        : undefined;
      if (state.settings.twitchVtuber) state.twitchVtuberLine = twitchWaveIdx % 2 ? 'chat why are y’all defending a locked door lol' : 'three knocks from upstairs?? absolutely not';
      return reply(req,{viewers:state.twitchViewers, messages:added, prediction:state.twitchPrediction, alert, vtuberLine:state.twitchVtuberLine});
    }
    if(req.action === 'twitchResolvePrediction'){
      const st = String(req.data.status || 'clear');
      if (st === 'clear') state.twitchPrediction = null;
      else if (state.twitchPrediction && (st === 'yes' || st === 'no')) state.twitchPrediction = { ...state.twitchPrediction, status: st, resolutionNote: st === 'yes' ? 'BELIEVERS PAID OUT!' : 'DOUBTERS WIN AGAIN!' };
      return reply(req, state.twitchPrediction);
    }
    if(req.action === 'twitchSay'){
      const msg = {id:'tw-you-'+Date.now(), author:'You', badge:'LIVE', color:'#ff5866', text:String(req.data.text||'').slice(0,280), at:Date.now(), own:true};
      state.twitchMessages = [...state.twitchMessages.slice(-79), msg];
      return reply(req,{viewers:state.twitchViewers, messages:[msg]});
    }
    if(req.action === 'twitchClear'){ state.twitchMessages = []; state.twitchAlerts = []; state.twitchPrediction = null; state.twitchVtuberLine = ''; }
    if(req.action === 'phoneTick'){
      const now = Date.now();
      const added = [
        { id: 'ph-'+now+'-1', sender: 'Elias', handle: '@keeper', color: '#b6d8ea', text: 'for the record the script told me to hold that key for ten minutes', at: now },
        { id: 'ph-'+now+'-2', sender: 'Kazz', handle: '@parasite', color: '#ff5866', text: 'sure buddy keep telling yourself there isn’t someone behind door #2', at: now + 1 },
      ];
      state.phoneMessages = [...state.phoneMessages.slice(-78), ...added];
      return reply(req, { channel: state.phoneChannel, messages: added });
    }
    if(req.action === 'phoneSay'){
      const msg = { id: 'ph-you-'+Date.now(), sender: 'You', handle: '@director', color: '#ff5866', text: String(req.data.text||'').slice(0,280), at: Date.now(), own: true };
      state.phoneMessages = [...state.phoneMessages.slice(-79), msg];
      return reply(req, { channel: state.phoneChannel, messages: [msg] });
    }
    if(req.action === 'phoneClear'){ state.phoneMessages = []; }
    if(req.action === 'ostTick'){
      state.ostTrack = { id: 'ost-'+Date.now(), title: 'Salt on the Brass Key', artist: 'The Midnight Keepers', album: 'Blackwater Point OST', bpm: 118, mood: 'Noir Tension', accent: '#ff5866', commentary: 'Low-lit stairs, wet wool coat, zero good decisions.', at: Date.now() };
      return reply(req, state.ostTrack);
    }
    if(req.action === 'rpgTick'){
      state.rpgSnapshot = { route: 'LOCKED STAIRWELL // ACT I', risk: 'HIGH', affinityName: 'Elias', affinityHearts: 4, stats: [{ label: 'Tension', value: 86, color: '#ff5866' }, { label: 'Trust', value: 42, color: '#b6d8ea' }, { label: 'Chaos', value: 64, color: '#a970ff' }], chips: ['HOLDING KEY', 'THREE KNOCKS', 'UNSPOKEN'], statusNote: 'Pressing harder unlocks the truth—or locks him down.', at: Date.now() };
      return reply(req, state.rpgSnapshot);
    }
    if(req.action === 'tickerTick'){
      const now = Date.now();
      const added = [{ id: 'news-'+now, tag: 'BREAKING', headline: 'Local lighthouse keeper still refusing to explain suspicious knocking upstairs at 23:47.', at: now }];
      state.newsItems = [...state.newsItems.slice(-19), ...added];
      return reply(req, added);
    }
    if(req.action === 'tickerClear'){ state.newsItems = []; }
    if(req.action === 'trophyTick'){
      const trophy = { id: 'tr-'+Date.now(), title: 'Not Tonight', description: 'Held onto the only key while three mysterious knocks echoed behind the door.', icon: '🔑', rarity: 'rare', unlockedAt: Date.now() };
      if (!state.trophies.some(t => t.title === trophy.title)) state.trophies.push(trophy);
      return reply(req, trophy);
    }
    if(req.action === 'trophyClear'){ state.trophies = []; }
    if(req.action === 'choicesTick'){
      state.choices = [
        { id: 'c1', label: 'Play it cool', vibe: 'Guarded', draft: 'I kept my hand steady, though my eyes never left the brass key in his palm. "You sound awfully sure of what’s knocking."' },
        { id: 'c2', label: 'Reach for the handle', vibe: 'Bold', draft: '"Move aside, Elias." I took another step up until my sleeve brushed his coat, testing whether he’d actually stop me.' },
        { id: 'c3', label: 'Knock back', vibe: 'Chaos', draft: 'Before he could answer, I reached past his shoulder and knocked three times on the wood myself.', wildcard: true },
      ];
      return reply(req, state.choices);
    }
    if(req.action === 'fxPulse'){
      const now = Date.now();
      const newsAdded = state.settings.tickerEnabled ? [{ id: 'news-'+now, tag: 'LIVE', headline: 'Sources confirm tension on Blackwater stairs reaches critical OSHA violation levels.', at: now }] : [];
      if (newsAdded.length) state.newsItems.push(...newsAdded);
      const trophyUnlocked = state.settings.trophiesEnabled ? { id: 'tr-'+now, title: 'Knock Knock', description: 'Refused to leave well enough alone at midnight.', icon: '🚪', rarity: 'unhinged', unlockedAt: now } : null;
      if (trophyUnlocked && !state.trophies.some(t => t.title === trophyUnlocked.title)) state.trophies.push(trophyUnlocked);
      const choices = state.settings.choicesEnabled ? [
        { id: 'c1', label: 'Play it cool', vibe: 'Guarded', draft: 'I kept my voice low. "Who else even knows that room exists?"' },
        { id: 'c2', label: 'Demand the truth', vibe: 'Confront', draft: '"No more stalling. Put the key in my hand."' },
        { id: 'c3', label: 'Knock back', vibe: 'Wildcard', draft: 'I rapped my knuckles squarely against the wood before he could stop me.', wildcard: true },
      ] : [];
      if (choices.length) state.choices = choices;
      return reply(req, { newsAdded, trophyUnlocked, choices });
    }
    if(req.action === 'commentary'){const key=JSON.stringify(req.data);if(!state.settings.commentaryEnabled||commentarySeen.has(key))return reply(req,null);commentarySeen.add(key);state.commentaryCount++;if(state.commentaryCount<state.settings.commentaryInterval)return reply(req,null);state.commentaryCount=0;return reply(req,"Sure. Knock back. What's the worst that could fucking happen?")}
    if(req.action === 'resetChat'){state.turns=[];state.conversation.title='New conversation'}
    if(req.action === 'newConversation'){if(state.turns.length)state.conversations.push({...state.conversation,turns:structuredClone(state.turns)});state.turns=[];state.conversation={id:String(Date.now()),title:'New conversation',createdAt:Date.now(),updatedAt:Date.now()}}
    if(req.action === 'switchConversation'){const saved=state.conversations.find(c=>c.id===req.data.id);state.conversations=state.conversations.filter(c=>c.id!==req.data.id);if(state.turns.length)state.conversations.push({...state.conversation,turns:structuredClone(state.turns)});const {turns,...info}=saved;state.conversation=info;state.turns=turns}
    if(req.action === 'deleteConversation')state.conversations=state.conversations.filter(c=>c.id!==req.data.id);
    if(req.action === 'message') return reply(req,messages.find(m=>m.id===req.data.messageId));
    if(req.action === 'swipes'){const m=messages.find(m=>m.id===req.data.messageId);return reply(req,{messageId:m.id,active:m.swipe_id,swipes:m.swipes,dates:m.swipe_dates,revision:JSON.stringify(m.swipes)})}
    if(req.action === 'mergeSwipes'){const m=messages.find(m=>m.id===req.data.messageId);state.story.merges.push({id:String(Date.now()),messageId:m.id,before:{swipes:[...m.swipes],dates:[...m.swipe_dates],active:m.swipe_id},createdAt:Date.now(),status:'applied'});m.swipes.push('Elias waited until the knocking stopped, then placed the key on the stair. "Your choice," he said.');m.swipe_dates.push(Date.now()/1000);m.swipe_id=m.swipes.length-1;m.content=m.swipes[m.swipe_id];drawStory()}
    if(req.action === 'undoMerge'){const r=state.story.merges.find(r=>r.id===req.data.id),m=messages.find(m=>m.id===r.messageId);m.swipes=r.before.swipes;m.swipe_dates=r.before.dates;m.swipe_id=r.before.active;m.content=m.swipes[m.swipe_id];r.status='undone';drawStory()}
    if(req.action === 'nameChat'){state.story.names.push({id:String(Date.now()),before:customTitle,after:'Blackwater / The Key and the Knocking',createdAt:Date.now(),status:'applied'});customTitle='Blackwater / The Key and the Knocking'}
    if(req.action === 'undoName'){const r=state.story.names.find(r=>r.id===req.data.id);customTitle=r.before;r.status='undone'}
    if(req.action === 'timelineMessage'||req.action === 'timelineBatch'){const targets=req.action==='timelineMessage'?messages.filter(m=>m.id===req.data.messageId):messages.filter(m=>!state.story.timeline.some(e=>e.messageId===m.id&&!e.stale)).slice(0,10);for(const m of targets){const old=state.story.timeline.find(e=>e.messageId===m.id);state.story.timeline=state.story.timeline.filter(e=>e.messageId!==m.id);state.story.timeline.push({id:old?.id||'note-'+m.id,messageId:m.id,swipe:m.swipe_id,sourceHash:sourceHash(m),summary:m.content.split('\n')[0].slice(0,200),storyDate:'',storyTime:'',location:'Lighthouse',characters:m.name,createdAt:Date.now(),manual:false})}}
    if(req.action === 'timelineSave'){const entry=state.story.timeline.find(e=>e.id===req.data.id);Object.assign(entry,req.data,{manual:true})}
    if(req.action === 'timelineDelete')state.story.timeline=state.story.timeline.filter(e=>e.id!==req.data.id);
    if(req.action === 'spoilerSave'){const old=state.story.spoilers.find(e=>e.id===req.data.id);state.story.spoilers=state.story.spoilers.filter(e=>e.id!==req.data.id);state.story.spoilers.push({...old,...req.data,id:old?.id||'future-'+Date.now(),anchor:old?.anchor||messages.at(-1).id,status:req.data.status||'planned',createdAt:Date.now(),reason:''})}
    if(req.action === 'spoilerDelete')state.story.spoilers=state.story.spoilers.filter(e=>e.id!==req.data.id);
    if(req.action === 'planSpoilers'&&state.settings.spoilersEnabled){const candidate=state.story.spoilers.find(e=>['ready','planned'].includes(e.status)&&(e.afterMessages===null||messages.length-1-messages.findIndex(m=>m.id===e.anchor)>=e.afterMessages));if(candidate){candidate.status='ready';candidate.reason='Sample assessment: a brief mention can fit after the knocking stops.'}}
    if(req.action === 'page') return reply(req,state.pages.find(p=>p.id===req.data.pageId));
    if(req.action === 'summaryContent') return reply(req,state.summaries[0].text);
    if(req.action === 'replyLength')state.settings.chatMaxWords=req.data.words;
    if(req.action === 'settings') state.settings = req.data.settings;
    if(req.action === 'react') {const page=state.pages.find(p=>p.id===req.data.pageId);if(req.data.kind==='vote'){page.votes=page.votes.includes(req.data.postId)?page.votes.filter(id=>id!==req.data.postId):[...page.votes,req.data.postId]}else page.comments.push({id:String(Date.now()),postId:req.data.postId,author:'You',body:req.data.text});}
    if(req.action === 'ask') {
      const generation=++chatGeneration;if(!state.turns.length)state.conversation.title=req.data.text.slice(0,56);state.turns.push({role:'user',content:req.data.text,at:Date.now()});
      const answer='Preview mode, boss. The real me uses your chosen connection. These demo messages stay in this page.';
      await new Promise(r=>setTimeout(r,1000));
      for(let end=4;end<answer.length+4;end+=4){if(generation!==chatGeneration)return backendListener({...req,ok:false,error:'Preview reply stopped.'});backendListener({...req,stream:{conversationId:state.conversation.id,text:limitReply(answer.slice(0,end),state.settings.chatMaxWords).text}});await new Promise(r=>setTimeout(r,45))}
      const limited=limitReply(answer,state.settings.chatMaxWords);state.turns.push({role:'assistant',content:limited.text,at:Date.now(),...(limited.limited?{wordLimit:state.settings.chatMaxWords}:{})});state.conversation.updatedAt=Date.now();
    }
    if(req.action === 'edit') {const message=messages.find(m=>m.id===req.data.messageId),before=message.content, replacement='The light swept ashore. Elias gripped the key. "Not tonight." It found them anyway.';const r=req.data.range;const after=r?before.slice(0,r.start)+'the edited selection'+before.slice(r.end):replacement;state.undo.push({id:String(Date.now()),messageId:message.id,label:'Preview edit',before,after,swipe:0,createdAt:Date.now(),status:'applied'});message.content=after;drawStory();}
    if(req.action === 'undo'){const u=state.undo.find(u=>u.id===req.data.undoId);messages.find(m=>m.id===u.messageId).content=u.before;u.status='undone';drawStory();}
    if(req.action==='summary') state.summaries.push({...state.summaries[0],id:String(Date.now())});
    if(req.action==='lorebook') state.lorebooks.push({id:'demo-book',name:'Blackwater / preview lorebook'});
    reply(req,view());
  },
  ui:{
    createFloatWidget(options){
      const wrap=document.createElement('div');wrap.className=options.width===110?'pet-wrap':'panel-wrap';const content=document.createElement('div');content.className='widget-content';const root=document.createElement('div');content.append(root);wrap.append(content);host.append(wrap);
      let position={...options.initialPosition}; const move=(x,y)=>{x=Math.max(8,Math.min(x,innerWidth-parseFloat(wrap.style.width||'110')-8));y=Math.max(8,Math.min(y,innerHeight-parseFloat(wrap.style.height||'110')-8));position={x,y};wrap.style.left=x+'px';wrap.style.top=y+'px';wrap.style.right='auto';wrap.style.bottom='auto'};move(position.x,position.y);
      const size=(w,h)=>{wrap.style.width=w+'px';wrap.style.height=h+'px'};size(options.width,options.height);const clamp=()=>move(position.x,position.y);window.addEventListener('resize',clamp);clamp();
      return {root,setVisible(v){wrap.hidden=!v},setSize:size,setFullscreen(v){wrap.classList.toggle('fullscreen',v);if(v){wrap.style.width='100%';wrap.style.height='100dvh'}},getPosition(){return position},moveTo:move,destroy(){window.removeEventListener('resize',clamp);wrap.remove()}};
    },
    registerInputBarAction(){return {onClick(fn){inputClick=fn;return ()=>{}},setEnabled(){},destroy(){}}}
  },
  registerMessageAction(){return {destroy(){}}},
  dom:{createElement(tag){return document.createElement(tag)},inject(target,html){const wrapper=document.createElement('div');wrapper.innerHTML=html;target.append(wrapper);injections.set(wrapper,target.dataset.previewMessage);return wrapper},uninject(wrapper){injections.delete(wrapper);wrapper.remove()},getMessageId(el){return el.closest('[data-preview-message]')?.dataset.previewMessage??null},findMessageElement(id){return Array.from(story.children).find(el=>el.dataset.previewMessage===id)??null},listMessageElements(){return Array.from(story.children).map(element=>({messageId:element.dataset.previewMessage,element}))},createSandboxFrame({html,initialHeight}){
    const element=document.createElement('iframe');element.sandbox='allow-scripts';element.style.height=initialHeight+'px';
    element.srcdoc=html.replace('<script>', '<script>window.spindleSandbox={postMessage:function(data){parent.postMessage(data,"*")}};');
    let fn=()=>{};const listener=event=>{if(event.source===element.contentWindow)fn(event.data)};window.addEventListener('message',listener);
    return {element,onMessage(callback){fn=callback},destroy(){window.removeEventListener('message',listener);element.remove()}};
  }}
};
const teardown=await setup(ctx);
document.querySelector('#reopen').onclick=()=>inputClick();
document.querySelector('#switch').onchange=event=>{chatId=event.target.value||null;stateListener({chatId});};
document.querySelector('#comment-demo').onclick=()=>{if(!state.settings.commentaryEnabled){document.querySelector('#native-result').textContent='Open Commentary from the home menu and enable it first.';return;}const m=messages.at(-1);m.swipe_id++;m.content='The knocking stopped. Then something knocked from inside his coat. / Swipe '+m.swipe_id;drawStory();events.get('MESSAGE_SWIPED')?.forEach(fn=>fn({chatId,message:m,action:'navigated'}));document.querySelector('#native-result').textContent='Sample swipe sent. Close the menu to see the widget bubble.';};
document.querySelector('#restart').onclick=()=>location.reload();
inputClick();
window.addEventListener('pagehide',teardown,{once:true});
`;
const body = script.replace('LIMIT_REPLY', limitReply.toString()).replace('FRONTEND_URL', JSON.stringify(frontend)).replace('INITIAL_STATE', JSON.stringify(state));
await mkdir(dirname(destination), { recursive: true });
await Bun.write(destination, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KazzWare / Floating companion preview</title><style>
*{box-sizing:border-box}body{margin:0;background:#24292e;background-image:linear-gradient(#ffffff06 1px,transparent 1px),linear-gradient(90deg,#ffffff06 1px,transparent 1px);background-size:32px 32px;color:#d7e0e5;font:13px/1.5 system-ui,sans-serif}.preview-tools{max-height:calc(100dvh - 60px);overflow:auto;position:fixed;left:28px;top:30px;width:225px;padding:18px;border:1px solid #71818a;background:#13191e}.preview-tools h1{font-size:22px;margin:0 0 10px}.preview-tools p{color:#afbfc8}.preview-tools button,.preview-tools select{display:block;width:100%;padding:10px;margin-top:10px;color:#eaf2f6;background:#26353f;border:1px solid #657d8b;border-radius:4px}.panel-wrap{position:fixed;right:26px;top:12px;max-height:calc(100dvh - 24px);z-index:2}.pet-wrap{position:fixed;bottom:20px;left:275px;z-index:2;max-width:calc(100vw - 16px)}.panel-wrap.fullscreen{inset:0;max-height:100dvh;z-index:2}.widget-content{width:100%;height:100%;pointer-events:auto}.story-shell{position:fixed;left:280px;top:30px;bottom:25px;right:28px;display:flex;flex-direction:column;background:#101319;border:1px solid #3c444e;border-radius:12px}.story-shell>header{padding:15px 22px;border-bottom:1px solid #343a43;color:#869ca9;font:10px monospace}.story-shell output{display:block;color:#bce9f3;margin-top:4px}#story{overflow:auto;flex:1;min-height:0;padding:24px;scrollbar-width:thin}#story article{margin:0 0 28px;padding:24px;border:1px solid #363f4c;border-left:3px solid #777fa7;border-radius:8px;background:#181d24;max-width:700px}#story h2{font-size:13px;color:#bcbcd6;margin:0 0 18px}#story p{white-space:pre-wrap;font:16px/1.8 Georgia,serif;max-width:560px;color:#c7cbd0}#story button{padding:6px 9px;background:#252c36;color:#b9c6d2;border:1px solid #4b5562;font-size:10px;margin-top:16px}.native-composer{padding:15px 22px;border-top:1px solid #3c444e}.native-composer input{background:#202630;color:#eee;padding:12px;width:100%;border:1px solid #52606c;border-radius:7px}.pet-wrap[hidden],.panel-wrap[hidden]{display:none}@media(max-width:900px){.story-shell{left:16px;right:16px;top:150px}.preview-tools{position:relative;left:16px;top:10px;width:calc(100% - 32px);padding:10px;display:flex;gap:8px;align-items:center}.preview-tools{flex-wrap:wrap}.preview-tools button,.preview-tools select{flex:1;min-width:70px}.preview-tools h1{font-size:14px;white-space:nowrap}.preview-tools p{display:none}.preview-tools button,.preview-tools select{font-size:10px;padding:8px;margin:0}.pet-wrap{left:auto;right:12px}}@media(max-width:600px){.story-shell{inset:110px 6px 8px}.preview-tools{left:12px;top:12px;width:calc(100% - 24px)}.pet-wrap{left:auto;right:20px;bottom:30px;z-index:1}}
</style></head><body><aside class="preview-tools"><h1>KazzWare 0.7.7</h1><p>Interactive UI preview. Sample story only. Scroll the chat to test Follow view. Highlight native prose for a quick edit. Open fandom pages beneath messages. Drag Kazz or the menu title. Enable Commentary from Home, close Kazz and tap Sample swipe to test the bubble. No AI calls or saved data.</p><button id="reopen">Open KazzWare</button><select id="switch" aria-label="Sample chat"><option value="demo-chat">Blackwater</option><option value="other-chat">The last train</option><option value="">No active chat</option></select><button id="comment-demo">Sample swipe</button><button id="restart">Reset preview</button></aside><section class="story-shell"><header>BLACKWATER / SAMPLE CHAT <output id="native-result" aria-live="polite"></output></header><div id="story" tabindex="0" aria-label="Native chat preview"></div><div class="native-composer"><input placeholder="Native chat input · click-through test" aria-label="Native chat input"></div></section><div id="stage"></div><script type="module">${body.replaceAll('</script', '<\\/script')}</script></body></html>`);
console.log(`Preview written to ${destination}`);
