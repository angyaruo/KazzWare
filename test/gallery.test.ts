import { expect, test } from 'bun:test';
import { JSDOM } from 'jsdom';
import { galleryHTML } from '../src/gallery';
test('untrusted fandom HTML cannot execute; trusted clicks/comments use a narrow bridge', () => {
  const sent: unknown[] = [];
  const dom = new JSDOM(galleryHTML({ id: 'page', title: '</title><script>window.pwned=1</script>', format: 'forum', createdAt: 0, throughMessage: 'm1', votes: [], comments: [], posts: [{ id: 'post', title: '<img onerror="pwned=1">', author: 'fan', body: '<script>window.pwned=2</script>' }] }), { runScripts: 'dangerously', beforeParse(window) { (window as unknown as { spindleSandbox: unknown }).spindleSandbox = { postMessage: (p: unknown) => sent.push(p) }; } });
  expect((dom.window as unknown as { pwned: unknown }).pwned).toBeUndefined(); expect(dom.window.document.querySelectorAll('script')).toHaveLength(1);
  dom.window.document.querySelector<HTMLButtonElement>('[data-vote]')!.click(); expect(sent[0]).toEqual({ kind: 'vote', postId: 'post' });
  dom.window.document.querySelector<HTMLButtonElement>('[data-reply]')!.click(); expect(dom.window.document.querySelector('form')!.hidden).toBe(false);
  dom.window.document.querySelector('textarea')!.value = 'My hot take';
  const post = dom.window.document.querySelector<HTMLButtonElement>('[data-submit]')!;
  expect(post.type).toBe('button'); // Lumiverse allows scripts but blocks native form submission.
  post.click();
  expect(sent[1]).toEqual({ kind: 'comment', postId: 'post', text: 'My hot take' }); dom.window.close();
});

test('rich gallery pages escape nested metadata and render Reddit, social thread, wiki, AO3 fic, and video essay layouts', () => {
  for (const format of ['forum', 'thread', 'wiki', 'fic', 'video'] as const) {
    const html = galleryHTML({
      id: `page-${format}`,
      title: '<b>Blackwater</b>',
      format,
      community: format === 'forum' ? 'r/Blackwater' : format === 'thread' ? '#Blackwater' : format === 'fic' ? 'Blackwater AU' : format === 'video' ? 'lore tv' : 'Blackwater Wiki',
      subtitle: '<script>bad()</script>Disputed events',
      tags: ['<img src=x>', 'KeyGate'],
      infobox: [{ label: 'Keyholder', value: 'Elias<script>' }],
      createdAt: 0,
      throughMessage: 'm1',
      votes: ['post-1'],
      comments: [{ id: 'c1', postId: 'post-1', author: 'You', body: '<b>User note</b>' }],
      posts: [{
        id: 'post-1',
        author: 'watcher',
        handle: '@watcher',
        flair: 'Theory',
        score: 42,
        timestamp: '1h ago',
        title: 'The Stairwell',
        body: 'Three knocks.',
        replies: [{ id: 'r1', author: 'skeptic', flair: 'Top', score: 9, timestamp: '10m ago', body: '<script>nope()</script>Suspicious.' }],
      }],
    });
    const dom = new JSDOM(html, { runScripts: 'dangerously' });
    expect(dom.window.document.querySelectorAll('script')).toHaveLength(1);
    expect(dom.window.document.body.className).toBe(format);
    expect(dom.window.document.body.textContent).toContain('The Stairwell');
    expect(dom.window.document.body.textContent).toContain('Suspicious.');
    expect(dom.window.document.body.textContent).toContain('User note');
    if (format === 'fic') expect(dom.window.document.body.textContent).toContain('Kudos Left');
    if (format === 'video') expect(dom.window.document.querySelector('.yt-player')).not.toBeNull();
    dom.window.close();
  }
});
