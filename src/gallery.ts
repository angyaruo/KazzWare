import { escapeHTML as e, type GalleryPage, type GalleryReply, type Post } from './shared';

const formatCount = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);
const initials = (name: string) => (name.replace(/^[@ru]\/?/, '').trim()[0] || '?').toUpperCase();

function allReplies(page: GalleryPage, post: Post): (GalleryReply & { own?: boolean })[] {
  const modelReplies = (post.replies || []).map(r => ({ ...r, own: false }));
  const userComments = page.comments.filter(c => c.postId === post.id).map(c => ({
    id: c.id, author: c.author, flair: 'You', timestamp: 'just now', body: c.body, score: 1, own: true,
  }));
  return [...modelReplies, ...userComments];
}

function renderReplyForm(postId: string, label: string, cta: string) {
  return `<form data-comment="${e(postId)}" hidden><label>${label}<textarea maxlength="2000" placeholder="Add to the thread…" required></textarea></label><div class="form-actions"><button type="button" data-submit>${cta}</button></div></form>`;
}

function renderReddit(page: GalleryPage): string {
  const sub = page.community?.replace(/^r\//i, '') || 'plotjudgement';
  const stats = page.infobox?.length ? page.infobox : [
    { label: 'Members', value: '48.2k' },
    { label: 'Online', value: '1.3k' },
  ];
  const posts = page.posts.map((post, idx) => {
    const voted = page.votes.includes(post.id);
    const baseScore = post.score ?? (420 - idx * 95);
    const score = Math.max(0, baseScore + (voted ? 1 : 0));
    const author = post.author.replace(/^u\//i, '');
    const replies = allReplies(page, post);
    const flair = post.flair || (idx === 0 ? 'Discussion' : 'Comment');
    return `<article class="rd-post">
      <div class="rd-meta">
        <span class="rd-ava">${e(initials(author))}</span>
        <span class="rd-user">u/${e(author)}</span>
        <span class="rd-dot">•</span>
        <span class="rd-time">${e(post.timestamp || `${idx + 1}h ago`)}</span>
        <span class="rd-flair">${e(flair)}</span>
      </div>
      ${post.title ? `<h2>${e(post.title)}</h2>` : ''}
      <p class="rd-body">${e(post.body)}</p>
      <div class="rd-actions">
        <button class="rd-pill rd-vote" data-vote="${e(post.id)}" aria-pressed="${voted}"><span class="rd-up">▲</span> <span>${formatCount(score)}</span></button>
        <button class="rd-pill" data-reply="${e(post.id)}">💬 ${replies.length} Comment${replies.length === 1 ? '' : 's'}</button>
        <span class="rd-pill rd-static">↗ Share</span>
      </div>
      ${renderReplyForm(post.id, 'Comment as u/You', 'Comment')}
      ${replies.length ? `<div class="rd-tree">${replies.map((r, rIdx) => {
        const rUser = r.author.replace(/^u\//i, '');
        const rScore = r.score ?? Math.max(3, 84 - rIdx * 19);
        return `<div class="rd-comment ${r.own ? 'own' : ''}">
          <div class="rd-c-head">
            <span class="rd-c-ava">${e(initials(rUser))}</span>
            <b>u/${e(rUser)}</b>
            ${r.flair ? `<span class="rd-c-flair">${e(r.flair)}</span>` : ''}
            <span class="rd-time">• ${e(r.timestamp || `${(rIdx + 1) * 14}m ago`)}</span>
          </div>
          <p>${e(r.body)}</p>
          <div class="rd-c-foot">▲ ${formatCount(rScore)}</div>
        </div>`;
      }).join('')}</div>` : ''}
    </article>`;
  }).join('');

  return `
    <header class="rd-nav">
      <div class="rd-brand">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ff4500"/><circle cx="8.5" cy="13" r="1.4" fill="#fff"/><circle cx="15.5" cy="13" r="1.4" fill="#fff"/><path d="M8.5 16.2c1 1.1 2.2 1.5 3.5 1.5s2.5-.4 3.5-1.5" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M12 7.5 13.4 4.5l3.1.7" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="17.2" cy="5.4" r="1.2" fill="#fff"/></svg>
        <span>reddit</span>
      </div>
      <div class="rd-search">r/${e(sub)}</div>
      <span class="rd-join">Joined</span>
    </header>
    <section class="rd-hero">
      <div class="rd-sub-row">
        <div class="rd-sub-ico">r/</div>
        <div>
          <div class="rd-sub-name">r/${e(sub)}</div>
          <div class="rd-sub-stats">${stats.map(s => `<span><b>${e(s.value)}</b> ${e(s.label)}</span>`).join(' · ')}</div>
        </div>
      </div>
      <h1>${e(page.title)}</h1>
      ${page.subtitle ? `<p class="rd-sub-desc">${e(page.subtitle)}</p>` : ''}
      ${page.tags?.length ? `<div class="rd-tags">${page.tags.map(t => `<span>${e(t)}</span>`).join('')}</div>` : ''}
    </section>
    <div class="rd-sort"><span>Sort by: <b>Best</b> ▾</span><span>Fictional · ${new Date(page.createdAt).toISOString().slice(0, 10)}</span></div>
    <main class="rd-feed">${posts}</main>`;
}

function renderSocial(page: GalleryPage): string {
  const topic = page.community || '#FandomFeed';
  const tags = page.tags?.length ? page.tags : ['LiveThread', 'Theory'];
  const posts = page.posts.map((post, idx) => {
    const voted = page.votes.includes(post.id);
    const likes = (post.score ?? (310 - idx * 60)) + (voted ? 1 : 0);
    const reposts = Math.max(4, Math.round(likes * 0.24));
    const views = formatCount(Math.max(400, likes * 14));
    const handle = post.handle?.startsWith('@') ? post.handle : `@${(post.handle || post.author).replace(/^@/, '').replace(/\s+/g, '_').toLowerCase()}`;
    const replies = allReplies(page, post);
    return `<article class="tw-post">
      <div class="tw-col-ava">
        <div class="tw-ava">${e(initials(post.author))}</div>
        ${replies.length ? '<div class="tw-line"></div>' : ''}
      </div>
      <div class="tw-col-body">
        <div class="tw-head">
          <b class="tw-name">${e(post.author)}</b>
          <svg class="tw-check" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1d9bf0"/><path d="m8.5 12.2 2.3 2.3 4.8-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="tw-handle">${e(handle)}</span>
          <span class="tw-time">· ${e(post.timestamp || `${(idx + 1) * 18}m`)}</span>
          ${post.flair ? `<span class="tw-flair">${e(post.flair)}</span>` : ''}
        </div>
        ${post.title ? `<div class="tw-topic">${e(post.title)}</div>` : ''}
        <p class="tw-text">${e(post.body)}</p>
        <div class="tw-actions">
          <button class="tw-btn" data-reply="${e(post.id)}">💬 <span>${replies.length}</span></button>
          <span class="tw-btn tw-static">↻ <span>${formatCount(reposts)}</span></span>
          <button class="tw-btn tw-like" data-vote="${e(post.id)}" aria-pressed="${voted}">${voted ? '♥' : '♡'} <span>${formatCount(likes)}</span></button>
          <span class="tw-btn tw-static">📊 <span>${views}</span></span>
        </div>
        ${renderReplyForm(post.id, `Replying to ${e(handle)}`, 'Reply')}
        ${replies.length ? `<div class="tw-replies">${replies.map((r, rIdx) => {
          const rHandle = r.handle?.startsWith('@') ? r.handle : `@${(r.handle || r.author).replace(/^@/, '').replace(/\s+/g, '_').toLowerCase()}`;
          return `<div class="tw-reply ${r.own ? 'own' : ''}">
            <div class="tw-r-ava">${e(initials(r.author))}</div>
            <div class="tw-r-body">
              <div class="tw-head"><b>${e(r.author)}</b><span class="tw-handle">${e(rHandle)}</span><span class="tw-time">· ${e(r.timestamp || `${rIdx + 3}m`)}</span>${r.flair ? `<span class="tw-flair">${e(r.flair)}</span>` : ''}</div>
              <p>${e(r.body)}</p>
            </div>
          </div>`;
        }).join('')}</div>` : ''}
      </div>
    </article>`;
  }).join('');

  return `
    <header class="tw-topbar">
      <div class="tw-tabs"><span class="active">For you</span><span>Following</span><span>${e(topic)}</span></div>
      <div class="tw-trending">
        <div class="tw-trend-title">${e(page.title)}</div>
        ${page.subtitle ? `<p class="tw-trend-sub">${e(page.subtitle)}</p>` : ''}
        <div class="tw-tags">${tags.map(t => `<span>${e(t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`)}</span>`).join('')}</div>
      </div>
    </header>
    <main class="tw-feed">${posts}</main>`;
}

function renderWiki(page: GalleryPage): string {
  const site = page.community || 'Blackwater Wiki';
  const infobox = page.infobox?.length ? page.infobox : [
    { label: 'Status', value: 'Ongoing / Disputed' },
    { label: 'Source', value: 'Current Roleplay Log' },
    { label: 'Updated', value: new Date(page.createdAt).toISOString().slice(0, 10) },
  ];
  const categories = page.tags?.length ? page.tags : ['Lore', 'Unverified Claims', 'Fandom Archive'];
  const toc = page.posts.map((p, i) => `<a href="#sec-${i + 1}"><span>${i + 1}</span> ${e(p.title || `Section ${i + 1}`)}</a>`).join('');

  const sections = page.posts.map((post, idx) => {
    const voted = page.votes.includes(post.id);
    const score = (post.score ?? (18 - idx * 3)) + (voted ? 1 : 0);
    const replies = allReplies(page, post);
    return `<section class="wk-sec" id="sec-${idx + 1}">
      <div class="wk-h2-row">
        <h2>${e(post.title || `Section ${idx + 1}`)}</h2>
        <div class="wk-sec-tools">
          <button class="wk-link-btn" data-reply="${e(post.id)}">[talk / edit]</button>
          <button class="wk-link-btn wk-vote" data-vote="${e(post.id)}" aria-pressed="${voted}">${voted ? '★ Endorsed' : '☆ Endorse'} (${score})</button>
        </div>
      </div>
      <div class="wk-byline">Last edited by <b>${e(post.author)}</b>${post.timestamp ? ` · ${e(post.timestamp)}` : ''}${post.flair ? ` · <span class="wk-cite">${e(post.flair)}</span>` : ''}</div>
      <p class="wk-body">${e(post.body)}</p>
      ${renderReplyForm(post.id, 'Add Talk page note', 'Publish note')}
      ${replies.length ? `<div class="wk-talk"><div class="wk-talk-head">Talk & Editor Notes (${replies.length})</div>${replies.map(r => `<div class="wk-note ${r.own ? 'own' : ''}"><b>${e(r.author)}</b>${r.flair ? ` <span class="wk-cite">${e(r.flair)}</span>` : ''}${r.timestamp ? ` <span class="wk-time">(${e(r.timestamp)})</span>` : ''}: ${e(r.body)}</div>`).join('')}</div>` : ''}
    </section>`;
  }).join('');

  return `
    <header class="wk-bar">
      <div class="wk-logo"><span>W</span><b>${e(site)}</b></div>
      <div class="wk-search">Search ${e(site)}…</div>
    </header>
    <div class="wk-tabs"><span class="active">Article</span><span>Talk</span><span class="wk-tab-right">Read · View source · History</span></div>
    <main class="wk-page">
      <h1>${e(page.title)}</h1>
      <div class="wk-from">From ${e(site)}, the unofficial archive</div>
      <div class="wk-notice"><b>Editorial notice:</b> ${e(page.subtitle || 'This article documents active roleplay events. Several claims remain disputed on the Talk page.')}</div>
      <aside class="wk-infobox" aria-label="Article infobox">
        <div class="wk-info-head">${e(page.title)}</div>
        <table>${infobox.map(row => `<tr><th>${e(row.label)}</th><td>${e(row.value)}</td></tr>`).join('')}</table>
      </aside>
      <nav class="wk-toc" aria-label="Contents"><b>Contents</b><div>${toc}</div></nav>
      ${sections}
      <footer class="wk-cats"><b>Categories:</b> ${categories.map(c => `<span>${e(c)}</span>`).join('')}</footer>
    </main>`;
}

function renderFic(page: GalleryPage): string {
  const fandom = page.community || 'Original Work / Roleplay AU';
  const tags = page.tags?.length ? page.tags : ['Slow Burn', 'Unreliable Narrator', 'Mutual Pining', 'Missing Scene'];
  const stats = page.infobox?.length ? page.infobox : [
    { label: 'Rating', value: 'Teen And Up' },
    { label: 'Words', value: '3,420' },
    { label: 'Chapters', value: `${page.posts.length}/${page.posts.length}` },
  ];
  const baseKudos = 148 + page.votes.length;
  const chapters = page.posts.map((post, idx) => {
    const voted = page.votes.includes(post.id);
    const kudosCount = (post.score ?? (86 + idx * 14)) + (voted ? 1 : 0);
    const replies = allReplies(page, post);
    return `<article class="ao-chapter">
      <div class="ao-ch-head">
        <h2>${e(post.title || `Chapter ${idx + 1}`)}</h2>
        <span>by <b>${e(post.author)}</b>${post.flair ? ` · <em>${e(post.flair)}</em>` : ''}</span>
      </div>
      <div class="ao-prose">${e(post.body)}</div>
      <div class="ao-actions">
        <button class="ao-btn ao-kudos" data-vote="${e(post.id)}" aria-pressed="${voted}">${voted ? '♥ Kudos Left!' : '♡ Kudos'} (${formatCount(kudosCount)})</button>
        <button class="ao-btn" data-reply="${e(post.id)}">Comments (${replies.length})</button>
      </div>
      ${renderReplyForm(post.id, 'Comment as Guest Reader', 'Comment')}
      ${replies.length ? `<div class="ao-comments">${replies.map(r => `<div class="ao-comment ${r.own ? 'own' : ''}">
        <div class="ao-c-meta"><b>${e(r.author)}</b>${r.flair ? ` <span>(${e(r.flair)})</span>` : ''} · <span class="ao-time">${e(r.timestamp || 'recent')}</span></div>
        <p>${e(r.body)}</p>
      </div>`).join('')}</div>` : ''}
    </article>`;
  }).join('');

  return `
    <header class="ao-top">
      <div class="ao-logo"><b>AO3</b> <span>Archive of Kazz</span></div>
      <div class="ao-links"><span>Fandoms</span><span>Browse</span><span>Fictional</span></div>
    </header>
    <main class="ao-wrap">
      <dl class="ao-meta">
        ${stats.map(s => `<div class="ao-row"><dt>${e(s.label)}:</dt><dd>${e(s.value)}</dd></div>`).join('')}
        <div class="ao-row"><dt>Fandom:</dt><dd class="ao-tag-solid">${e(fandom)}</dd></div>
        <div class="ao-row"><dt>Additional Tags:</dt><dd class="ao-tags">${tags.map(t => `<span>${e(t)}</span>`).join('')}</dd></div>
        <div class="ao-row"><dt>Stats:</dt><dd>Published: ${new Date(page.createdAt).toISOString().slice(0, 10)} · Kudos: <b>${formatCount(baseKudos)}</b></dd></div>
      </dl>
      <div class="ao-work-head">
        <h1>${e(page.title)}</h1>
        <div class="ao-byline">Fictional derivative work based on active RP</div>
        ${page.subtitle ? `<blockquote class="ao-summary"><b>Summary:</b> ${e(page.subtitle)}</blockquote>` : ''}
      </div>
      ${chapters}
    </main>`;
}

function renderVideo(page: GalleryPage): string {
  const channel = page.community || 'midnight lore tv';
  const tags = page.tags?.length ? page.tags : ['00:00 Intro', '04:15 Red Flags', '11:30 Unhinged Theory'];
  const stats = page.infobox?.length ? page.infobox : [
    { label: 'Views', value: '142K' },
    { label: 'Duration', value: '18:42' },
  ];
  const duration = stats.find(s => /dur|len|time/i.test(s.label))?.value || '18:42';
  const views = stats.find(s => /view|watch/i.test(s.label))?.value || '142K';
  const comments = page.posts.map((post, idx) => {
    const voted = page.votes.includes(post.id);
    const likes = (post.score ?? (540 - idx * 110)) + (voted ? 1 : 0);
    const handle = post.handle?.startsWith('@') ? post.handle : `@${(post.handle || post.author).replace(/^@/, '').replace(/\s+/g, '_').toLowerCase()}`;
    const replies = allReplies(page, post);
    return `<article class="yt-comment">
      <div class="yt-ava">${e(initials(post.author))}</div>
      <div class="yt-c-body">
        <div class="yt-c-head">
          ${post.flair ? `<span class="yt-pin">${e(post.flair)}</span>` : ''}
          <b>${e(handle)}</b>
          <span class="yt-time">${e(post.timestamp || `${idx + 2} hours ago`)}</span>
        </div>
        ${post.title ? `<div class="yt-c-ts">${e(post.title)}</div>` : ''}
        <p>${e(post.body)}</p>
        <div class="yt-c-actions">
          <button class="yt-icon-btn" data-vote="${e(post.id)}" aria-pressed="${voted}">👍 <span>${formatCount(likes)}</span></button>
          <button class="yt-icon-btn" data-reply="${e(post.id)}">Reply (${replies.length})</button>
        </div>
        ${renderReplyForm(post.id, 'Add a comment…', 'Comment')}
        ${replies.length ? `<div class="yt-replies">${replies.map(r => `<div class="yt-reply ${r.own ? 'own' : ''}"><b>${e(r.author)}</b>${r.timestamp ? ` <span>${e(r.timestamp)}</span>` : ''}: ${e(r.body)}</div>`).join('')}</div>` : ''}
      </div>
    </article>`;
  }).join('');

  return `
    <header class="yt-top">
      <div class="yt-brand"><span>▶</span><b>KazzTube</b></div>
      <div class="yt-search">${e(page.title.slice(0, 32))}…</div>
    </header>
    <section class="yt-player" aria-label="Video player preview">
      <div class="yt-thumb-bg"></div>
      <div class="yt-hook">${e(page.title.toUpperCase())}</div>
      <div class="yt-play-circle" aria-hidden="true">▶</div>
      <div class="yt-dur">${e(duration)}</div>
      <div class="yt-scrubber"><div class="yt-scrubber-fill"></div></div>
    </section>
    <main class="yt-main">
      <h1>${e(page.title)}</h1>
      <div class="yt-ch-row">
        <div class="yt-ch-ava">${e(initials(channel))}</div>
        <div class="yt-ch-meta"><b>${e(channel)}</b><span>${e(views)} views · Fictional clip</span></div>
        <span class="yt-sub-pill">Subscribed</span>
      </div>
      <div class="yt-desc">
        ${page.subtitle ? `<p>${e(page.subtitle)}</p>` : ''}
        <div class="yt-chapters">${tags.map(t => `<span>${e(t)}</span>`).join('')}</div>
      </div>
      <div class="yt-sec-head">${page.posts.length} Comments & Timestamps</div>
      <div class="yt-feed">${comments}</div>
    </main>`;
}

/** Model prose is data. Only this trusted controller can run inside the host sandbox. */
export function galleryHTML(page: GalleryPage): string {
  const content = page.format === 'forum'
    ? renderReddit(page)
    : page.format === 'thread'
      ? renderSocial(page)
      : page.format === 'fic'
        ? renderFic(page)
        : page.format === 'video'
          ? renderVideo(page)
          : renderWiki(page);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(page.title)}</title><style>
*{box-sizing:border-box}[hidden]{display:none!important}
html{scrollbar-width:thin;scrollbar-color:#ff586665 transparent}
::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#ff586665;border-radius:4px}::-webkit-scrollbar-track{background:transparent}
body{margin:0;font:13.5px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;overflow-wrap:anywhere}
button{cursor:pointer;font:inherit}button:disabled{opacity:.5;cursor:wait}
textarea{display:block;width:100%;min-height:76px;margin:6px 0 8px;padding:8px 10px;border-radius:8px;font:14px/1.45 inherit;resize:vertical}
form{margin:10px 0 6px}label{display:block;font-size:11.5px;font-weight:600}.form-actions{display:flex;justify-content:flex-end}
[data-submit]{border:0;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700}

/* ===== REDDIT (forum) ===== */
body.forum{background:#0b1416;color:#d7dadc}
.forum textarea{background:#121b1e;color:#eef2f4;border:1px solid #343536}.forum [data-submit]{background:#ff4500;color:#fff}
.rd-nav{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:8px 12px;background:#11191c;border-bottom:1px solid #263136}
.rd-brand{display:flex;align-items:center;gap:6px;font:800 15px/1 system-ui;color:#fff;letter-spacing:-.3px}
.rd-search{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#222c30;color:#a8b5ba;padding:5px 11px;border-radius:999px;font-size:12px}
.rd-join{background:#0079d3;color:#fff;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px}
.rd-hero{padding:12px 12px 10px;background:linear-gradient(180deg,#1c2b31,#11191c);border-bottom:1px solid #263136}
.rd-sub-row{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.rd-sub-ico{width:34px;height:34px;border-radius:50%;background:#ff4500;color:#fff;font:800 15px/34px system-ui;text-align:center;flex-shrink:0;border:2px solid #fff}
.rd-sub-name{font:700 13px/1.2 system-ui;color:#fff}.rd-sub-stats{font-size:11px;color:#8fa1a8;margin-top:2px}.rd-sub-stats b{color:#d7dadc}
.rd-hero h1{font:700 17px/1.25 system-ui;color:#fff;margin:2px 0 5px}
.rd-sub-desc{font-size:12px;color:#b2c0c6;margin:0 0 8px}
.rd-tags{display:flex;flex-wrap:wrap;gap:5px}.rd-tags span{font-size:10.5px;padding:2px 8px;border-radius:999px;background:#222c30;color:#d7dadc;border:1px solid #344147}
.rd-sort{display:flex;justify-content:space-between;padding:7px 12px;font-size:11px;color:#818384;border-bottom:1px solid #1e272b}
.rd-feed{padding:8px 10px 18px;display:flex;flex-direction:column;gap:10px}
.rd-post{background:#121b1e;border:1px solid #263136;border-radius:12px;padding:11px 12px}
.rd-meta{display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:11.5px;color:#8fa1a8;margin-bottom:6px}
.rd-ava,.rd-c-ava{width:20px;height:20px;border-radius:50%;background:#2b3a40;color:#eef2f4;font:700 10px/20px system-ui;text-align:center;flex-shrink:0}
.rd-user{font-weight:700;color:#d7dadc}.rd-flair{background:#ff450026;color:#ff8a65;border:1px solid #ff450055;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px}
.rd-post h2{font:700 15px/1.3 system-ui;color:#fff;margin:0 0 6px}
.rd-body{margin:0;white-space:pre-wrap;font-size:13px;line-height:1.55;color:#d7dadc}
.rd-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
.rd-pill{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:999px;background:#222c30;color:#d7dadc;padding:5px 10px;font-size:11.5px;font-weight:700;min-height:30px}
.rd-pill:hover{background:#2c383d}.rd-vote[aria-pressed=true]{background:#ff4500;color:#fff}.rd-static{opacity:.8;cursor:default}
.rd-tree{margin-top:11px;padding-left:10px;border-left:2px solid #2e3b40;display:flex;flex-direction:column;gap:9px}
.rd-comment{padding:2px 0}.rd-comment.own{background:#ff450012;padding:6px 8px;border-radius:8px}
.rd-c-head{display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:11px;margin-bottom:3px}
.rd-c-head b{color:#eef2f4}.rd-c-flair{font-size:9.5px;font-weight:700;background:#222c30;color:#8ecae6;padding:1px 6px;border-radius:4px}.rd-time{color:#818384}
.rd-comment p{margin:0;font-size:12.5px;line-height:1.48;color:#cdd4d7;white-space:pre-wrap}
.rd-c-foot{margin-top:3px;font-size:10.5px;font-weight:700;color:#818384}

/* ===== SOCIAL THREAD (X / Bluesky) ===== */
body.thread{background:#000;color:#e7e9ea}
.thread textarea{background:#0b0e12;color:#e7e9ea;border:1px solid #2f3336}.thread [data-submit]{background:#1d9bf0;color:#fff}
.tw-topbar{position:sticky;top:0;z-index:3;background:rgba(0,0,0,.88);backdrop-filter:blur(12px);border-bottom:1px solid #2f3336}
.tw-tabs{display:flex;gap:16px;padding:10px 14px 0;font-size:13px;font-weight:700;color:#71767b;border-bottom:1px solid #2f3336}
.tw-tabs span{padding-bottom:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tw-tabs span.active{color:#e7e9ea;border-bottom:3px solid #1d9bf0}
.tw-trending{padding:9px 14px;background:#090b0e}
.tw-trend-title{font:800 14px/1.25 system-ui;color:#fff}.tw-trend-sub{margin:3px 0 6px;font-size:11.5px;color:#8b98a5}
.tw-tags{display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;color:#1d9bf0;font-weight:600}
.tw-feed{display:flex;flex-direction:column}
.tw-post{display:flex;gap:10px;padding:12px 14px;border-bottom:1px solid #2f3336}
.tw-col-ava{display:flex;flex-direction:column;align-items:center;width:36px;flex-shrink:0}
.tw-ava,.tw-r-ava{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#1d9bf0,#7856ff);color:#fff;font:700 14px/34px system-ui;text-align:center}
.tw-r-ava{width:24px;height:24px;font-size:11px;line-height:24px;background:#2f3336;flex-shrink:0}
.tw-line{flex:1;width:2px;background:#2f3336;margin-top:6px;border-radius:2px}
.tw-col-body{flex:1;min-width:0}
.tw-head{display:flex;align-items:center;flex-wrap:wrap;gap:4px;font-size:12.5px}
.tw-name{color:#e7e9ea}.tw-check{vertical-align:middle}.tw-handle,.tw-time{color:#71767b;font-size:12px}
.tw-flair{margin-left:auto;font-size:10px;padding:1px 7px;border-radius:999px;background:#1d9bf022;color:#71c9f8;border:1px solid #1d9bf044}
.tw-topic{margin:5px 0 3px;font-weight:700;font-size:13.5px;color:#fff}
.tw-text{margin:4px 0 8px;white-space:pre-wrap;font-size:13.5px;line-height:1.48;color:#e7e9ea}
.tw-actions{display:flex;justify-content:space-between;max-width:300px;margin-top:4px}
.tw-btn{display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;color:#71767b;padding:4px 6px;border-radius:999px;font-size:12px;min-height:28px}
.tw-btn:hover{color:#1d9bf0;background:#1d9bf01a}.tw-like:hover,.tw-like[aria-pressed=true]{color:#f91880;background:#f918801a}.tw-static{cursor:default}.tw-static:hover{color:#71767b;background:transparent}
.tw-replies{margin-top:10px;display:flex;flex-direction:column;gap:9px;padding-top:8px;border-top:1px solid #1d2023}
.tw-reply{display:flex;gap:8px}.tw-reply.own{background:#1d9bf012;padding:6px 8px;border-radius:8px}
.tw-r-body{flex:1;min-width:0}.tw-r-body p{margin:3px 0 0;font-size:12.5px;line-height:1.44;color:#d6d9db;white-space:pre-wrap}

/* ===== ENCYCLOPEDIA WIKI (wiki) ===== */
body.wiki{background:#f8f9fa;color:#202122;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
.wiki textarea{background:#fff;color:#202122;border:1px solid #a2a9b1}.wiki [data-submit]{background:#3366cc;color:#fff;border-radius:4px}
.wk-bar{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#fff;border-bottom:1px solid #c8ccd1}
.wk-logo{display:flex;align-items:center;gap:7px;font:700 13px/1.1 Georgia,serif;color:#000}
.wk-logo span{width:24px;height:24px;border-radius:50%;background:#202122;color:#fff;font:700 13px/24px Georgia,serif;text-align:center}
.wk-search{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid #a2a9b1;background:#f8f9fa;color:#72777d;padding:4px 9px;border-radius:2px;font-size:11.5px}
.wk-tabs{display:flex;align-items:center;gap:12px;padding:6px 12px 0;background:#f8f9fa;border-bottom:1px solid #a2a9b1;font-size:11.5px;color:#3366cc}
.wk-tabs span{padding-bottom:6px}.wk-tabs span.active{color:#202122;font-weight:700;border-bottom:2px solid #202122}.wk-tab-right{margin-left:auto;color:#54595d;font-size:10.5px}
.wk-page{background:#fff;padding:12px 14px 20px}
.wk-page h1{font:400 23px/1.2 Georgia,'Times New Roman',serif;color:#000;margin:0;padding-bottom:5px;border-bottom:1px solid #a2a9b1}
.wk-from{font-size:11px;color:#54595d;margin:4px 0 10px}
.wk-notice{background:#fbfbfb;border:1px solid #a2a9b1;border-left:5px solid #fc3;padding:8px 10px;font-size:11.5px;line-height:1.45;margin-bottom:12px}
.wk-infobox{border:1px solid #a2a9b1;background:#f8f9fa;margin:0 0 12px;font-size:12px}
.wk-info-head{background:#2c4a52;color:#fff;font-weight:700;text-align:center;padding:6px 8px;font-size:12.5px}
.wk-infobox table{width:100%;border-collapse:collapse}.wk-infobox th,.wk-infobox td{text-align:left;padding:5px 8px;border-top:1px solid #eaecf0;vertical-align:top}.wk-infobox th{width:36%;color:#54595d;font-weight:700}
.wk-toc{display:inline-block;min-width:190px;max-width:100%;background:#f8f9fa;border:1px solid #a2a9b1;padding:8px 11px;margin-bottom:12px;font-size:12px}
.wk-toc b{display:block;text-align:center;margin-bottom:5px}.wk-toc a{display:block;color:#3366cc;text-decoration:none;padding:1px 0}.wk-toc a span{color:#202122}
.wk-sec{margin:14px 0 0}
.wk-h2-row{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:6px;border-bottom:1px solid #a2a9b1;padding-bottom:3px;margin-bottom:6px}
.wk-h2-row h2{font:400 17px/1.25 Georgia,'Times New Roman',serif;color:#000;margin:0}
.wk-sec-tools{display:flex;gap:6px}.wk-link-btn{border:0;background:none;color:#3366cc;padding:2px 4px;font-size:11px;min-height:24px}.wk-link-btn:hover{text-decoration:underline}.wk-vote[aria-pressed=true]{color:#14866d;font-weight:700}
.wk-byline{font-size:11px;color:#54595d;margin-bottom:6px}.wk-cite{color:#3366cc;font-weight:600}
.wk-body{margin:0;white-space:pre-wrap;font-size:13px;line-height:1.6;color:#202122}
.wk-talk{margin-top:9px;background:#f0f5fa;border:1px solid #c8d8e8;border-left:3px solid #3366cc;padding:7px 10px;font-size:12px}
.wk-talk-head{font-weight:700;font-size:11px;color:#2a4b8d;margin-bottom:4px}.wk-note{padding:3px 0;color:#202122}.wk-note.own{background:#fff8d6;padding:4px 6px;border-radius:3px}.wk-time{color:#54595d;font-size:11px}
.wk-cats{margin-top:16px;background:#f8f9fa;border:1px solid #a2a9b1;padding:7px 10px;font-size:11.5px;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.wk-cats span{color:#3366cc;background:#fff;border:1px solid #c8ccd1;padding:1px 7px;border-radius:2px}

/* ===== AO3 ARCHIVE (fic) ===== */
body.fic{background:#f7f5f2;color:#2a2a2a;font-family:Georgia,'Times New Roman',serif}
.fic textarea{background:#fff;color:#222;border:1px solid #bbb}.fic [data-submit]{background:#900;color:#fff;border-radius:3px}
.ao-top{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#900;color:#fff;font-family:system-ui,sans-serif}
.ao-logo{display:flex;align-items:center;gap:8px;font-size:13px}.ao-logo b{background:#fff;color:#900;padding:1px 6px;border-radius:2px;font-weight:900}
.ao-links{display:flex;gap:10px;font-size:11px;opacity:.9}
.ao-wrap{padding:12px}
.ao-meta{margin:0 0 12px;padding:10px 12px;background:#fff;border:1px solid #ccc;box-shadow:inset 0 0 0 1px #eee;font-family:system-ui,sans-serif;font-size:12px}
.ao-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:5px}.ao-row:last-child{margin-bottom:0}
.ao-row dt{font-weight:700;color:#444;min-width:105px}.ao-row dd{margin:0;color:#222;flex:1;min-width:160px}
.ao-tag-solid{font-weight:700;color:#900}.ao-tags{display:flex;flex-wrap:wrap;gap:6px}
.ao-tags span{border-bottom:1px dotted #666;padding-bottom:1px;color:#222}
.ao-work-head{text-align:center;margin:14px 0 16px}.ao-work-head h1{margin:0 0 4px;font-size:21px;color:#111}
.ao-byline{font-size:11.5px;color:#666;font-family:system-ui,sans-serif}
.ao-summary{margin:10px auto 0;padding:8px 12px;text-align:left;background:#fff;border-left:3px solid #900;font-size:12.5px;line-height:1.5;color:#333}
.ao-chapter{background:#fff;border:1px solid #ddd;padding:13px 14px;margin-bottom:12px}
.ao-ch-head{border-bottom:1px solid #ddd;padding-bottom:6px;margin-bottom:10px}.ao-ch-head h2{margin:0 0 3px;font-size:17px;color:#111}
.ao-ch-head span{font-family:system-ui,sans-serif;font-size:11.5px;color:#666}
.ao-prose{white-space:pre-wrap;font-size:14px;line-height:1.72;color:#222}
.ao-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid #eee;font-family:system-ui,sans-serif}
.ao-btn{border:1px solid #bbb;background:#eee;color:#222;padding:5px 11px;border-radius:3px;font-size:12px;font-weight:700}
.ao-btn:hover{background:#e2e2e2}.ao-kudos[aria-pressed=true]{background:#900;color:#fff;border-color:#900}
.ao-comments{margin-top:10px;border-top:1px dashed #ccc;padding-top:8px;font-family:system-ui,sans-serif;display:flex;flex-direction:column;gap:8px}
.ao-comment{background:#f7f5f2;border:1px solid #ddd;padding:8px 10px;font-size:12px}.ao-comment.own{border-left:3px solid #900}
.ao-c-meta{color:#444;margin-bottom:3px;font-size:11px}.ao-time{color:#777}.ao-comment p{margin:0;line-height:1.48;white-space:pre-wrap}

/* ===== YOUTUBE VIDEO ESSAY (video) ===== */
body.video{background:#0f0f0f;color:#f1f1f1}
.video textarea{background:#181818;color:#f1f1f1;border:1px solid #303030}.video [data-submit]{background:#3ea6ff;color:#0f0f0f}
.yt-top{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#0f0f0f;border-bottom:1px solid #272727}
.yt-brand{display:flex;align-items:center;gap:6px;font:800 14px/1 system-ui}.yt-brand span{background:#ff0033;color:#fff;padding:2px 6px;border-radius:5px;font-size:10px}
.yt-search{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#1a1a1a;border:1px solid #303030;border-radius:999px;padding:4px 11px;font-size:11.5px;color:#aaa}
.yt-player{position:relative;height:148px;background:radial-gradient(circle at 25% 25%,rgba(255,60,80,.34),rgba(18,22,32,.96) 70%);display:flex;align-items:center;justify-content:center;padding:14px 18px;border-bottom:1px solid #272727;overflow:hidden}
.yt-thumb-bg{position:absolute;inset:0;background:repeating-linear-gradient(-45deg,transparent,transparent 14px,rgba(255,255,255,.03) 14px,rgba(255,255,255,.03) 15px)}
.yt-hook{position:relative;z-index:1;max-width:84%;text-align:center;font:900 17px/1.12 Impact,'Arial Narrow',sans-serif;letter-spacing:.6px;color:#fff;text-shadow:0 3px 16px rgba(0,0,0,.95)}
.yt-play-circle{position:absolute;z-index:2;bottom:14px;left:12px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,.78);border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;font-size:11px;padding-left:2px}
.yt-dur{position:absolute;right:10px;bottom:14px;background:rgba(0,0,0,.85);padding:2px 6px;border-radius:4px;font:700 10.5px ui-monospace,monospace}
.yt-scrubber{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.22)}.yt-scrubber-fill{width:64%;height:100%;background:#ff0033}
.yt-main{padding:11px 12px 18px}
.yt-main h1{font:700 16px/1.3 system-ui;color:#fff;margin:0 0 10px}
.yt-ch-row{display:flex;align-items:center;gap:9px;margin-bottom:10px}
.yt-ch-ava,.yt-ava{width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#ff4e6a,#6b4cff);color:#fff;font:700 13px/32px system-ui;text-align:center;flex-shrink:0}
.yt-ava{width:28px;height:28px;font-size:11px;line-height:28px;background:#2a2a2a}
.yt-ch-meta{flex:1;min-width:0}.yt-ch-meta b{display:block;font-size:13px}.yt-ch-meta span{font-size:11px;color:#aaa}
.yt-sub-pill{background:#f1f1f1;color:#0f0f0f;padding:5px 12px;border-radius:999px;font-size:11.5px;font-weight:700}
.yt-desc{background:#212121;border-radius:10px;padding:9px 11px;font-size:12px;color:#ddd;margin-bottom:12px}.yt-desc p{margin:0 0 6px}
.yt-chapters{display:flex;flex-wrap:wrap;gap:6px}.yt-chapters span{background:#2c2c2c;color:#3ea6ff;padding:2px 7px;border-radius:4px;font:600 10.5px ui-monospace,monospace}
.yt-sec-head{font:700 13px/1.2 system-ui;margin-bottom:10px;color:#fff}
.yt-feed{display:flex;flex-direction:column;gap:11px}
.yt-comment{display:flex;gap:9px}.yt-c-body{flex:1;min-width:0}
.yt-c-head{display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:11.5px;margin-bottom:3px}.yt-time{color:#aaa}
.yt-pin{background:#272727;color:#ddd;font-size:9.5px;padding:1px 6px;border-radius:4px;font-weight:700}
.yt-c-ts{display:inline-block;margin-bottom:3px;color:#3ea6ff;font:600 11px ui-monospace,monospace}
.yt-c-body p{margin:0;font-size:12.5px;line-height:1.45;color:#e5e5e5;white-space:pre-wrap}
.yt-c-actions{display:flex;gap:8px;margin-top:5px}
.yt-icon-btn{border:0;background:transparent;color:#aaa;padding:3px 7px;border-radius:999px;font-size:11.5px}.yt-icon-btn:hover,.yt-icon-btn[aria-pressed=true]{background:#272727;color:#fff}
.yt-replies{margin-top:7px;padding-left:8px;border-left:2px solid #2a2a2a;display:flex;flex-direction:column;gap:5px;font-size:12px;color:#ccc}.yt-reply.own{color:#fff}
</style></head><body class="${page.format}">${content}<script>
document.addEventListener('click',function(event){var target=event.target.closest('button');if(!target)return;if(target.dataset.vote){window.spindleSandbox.postMessage({kind:'vote',postId:target.dataset.vote});target.disabled=true;}if(target.hasAttribute('data-submit'))submitComment(target.closest('form'));if(target.dataset.reply){var form=target.closest('article,section').querySelector('form');form.hidden=!form.hidden;if(!form.hidden)form.querySelector('textarea').focus();}});
function submitComment(form){var input=form.querySelector('textarea');if(!input.value.trim())return;window.spindleSandbox.postMessage({kind:'comment',postId:form.dataset.comment,text:input.value});form.querySelector('[data-submit]').disabled=true;}document.addEventListener('submit',function(event){if(!event.target.dataset.comment)return;event.preventDefault();submitComment(event.target);});
</script></body></html>`;
}
