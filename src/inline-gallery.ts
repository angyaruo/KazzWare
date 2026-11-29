import type { SpindleDOMHelper, SpindleSandboxFrameHandle } from 'lumiverse-spindle-types';
import { escapeHTML as e, object, type GalleryPage, type ViewState } from './shared';
import { galleryHTML } from './gallery';

const STYLE = `:host{display:block;margin:16px 0 4px;color:#eef2f7;font:13.5px/1.5 system-ui,-apple-system,sans-serif;isolation:isolate}*{box-sizing:border-box}[hidden]{display:none!important}button{cursor:pointer;font:600 12.5px/1.35 system-ui,-apple-system,sans-serif;color:#eef2f7;background:linear-gradient(135deg,rgba(16,18,25,.82),rgba(8,10,14,.88));border:1px solid rgba(182,216,234,.28);border-left:2px solid #ff5866;box-shadow:0 6px 18px rgba(0,0,0,.32);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:9px;padding:9px 13px;text-align:left;min-height:40px;max-width:100%;overflow-wrap:anywhere;transition:border-color .15s,box-shadow .15s}button:hover{border-color:#ff5866;box-shadow:0 0 16px rgba(255,88,102,.24)}button:focus-visible{outline:2px solid #ff5866;outline-offset:3px}small{display:block;color:#b6d8ea;font:600 9.5px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.08em}strong{display:block;margin-top:3px;color:#fff}.feed{margin-top:10px;background:rgba(8,10,14,.86);border:1px solid rgba(182,216,234,.28);padding:8px;max-width:520px;border-radius:10px;backdrop-filter:blur(16px)}.feed iframe{display:block;width:100%;border:0;border-radius:6px}.status{margin:6px 0;color:#939ead;font:11.5px/1.4 ui-monospace,Consolas,monospace}.reload{margin-top:8px;min-height:32px;padding:5px 10px;font-size:11.5px;border-left:1px solid rgba(255,255,255,.14);box-shadow:none}`;
type Entry = { wrapper: Element; shadow: ShadowRoot; page: ViewState['pages'][number]; open: boolean; sequence: number; frame?: SpindleSandboxFrameHandle };

export function inlineGallery(dom: SpindleDOMHelper, load: (id: string) => Promise<GalleryPage | null>, react: (data: Record<string, unknown>) => Promise<boolean>) {
  const entries = new Map<string, Entry>();
  async function expand(entry: Entry) {
    const sequence = ++entry.sequence;
    entry.frame?.destroy(); entry.frame = undefined;
    const status = entry.shadow.querySelector('.status')!;
    status.textContent = 'Tuning into the local drama…';
    try {
      const page = await load(entry.page.id);
      if (entries.get(entry.page.id) !== entry || !entry.open || sequence !== entry.sequence) return;
      if (!page) throw new Error('This saved page is no longer available.');
      const frame = dom.createSandboxFrame({ html: galleryHTML(page), autoResize: false, minHeight: 350, initialHeight: 440, maxHeight: 440 });
      entry.frame = frame; frame.element.title = 'Fictional Peanut Gallery page';
      entry.shadow.querySelector('.screen')!.append(frame.element); status.textContent = '';
      frame.onMessage(async payload => {
        if (entries.get(page.id) !== entry || !entry.open || sequence !== entry.sequence) return;
        let data: Record<string, unknown>; try { data = object(payload); } catch { return; }
        if (!['vote', 'comment'].includes(String(data.kind)) || !page.posts.some(p => p.id === data.postId)) return;
        status.textContent = 'Saving…';
        const ok = await react({ pageId: page.id, kind: data.kind, postId: data.postId, text: data.text });
        if (entries.get(page.id) !== entry || !entry.open || sequence !== entry.sequence) return;
        if (ok) await expand(entry); else status.textContent = 'Could not save. Kazz may be busy; try again.';
      });
    } catch (error) { if (entries.get(entry.page.id) === entry && sequence === entry.sequence) status.textContent = (error as Error).message; }
  }
  function retire(id: string, entry: Entry) { ++entry.sequence; entry.frame?.destroy(); dom.uninject(entry.wrapper); entries.delete(id); }
  return {
    sync(pages: ViewState['pages'], enabled: boolean) {
      for (const [id, entry] of entries) if (!enabled || !pages.some(page => page.id === id && page.throughMessage === entry.page.throughMessage)) retire(id, entry);
      if (!enabled) return;
      for (const page of pages) {
        if (entries.has(page.id)) continue;
        const message = dom.findMessageElement(page.throughMessage); if (!message) continue;
        const wrapper = dom.inject(message, '', 'beforeend'); wrapper.setAttribute('data-kazzware-owned', 'gallery');
        const shadow = wrapper.attachShadow({ mode: 'open' });
        shadow.innerHTML = `<style>${STYLE}</style><button class="toggle" aria-expanded="false"><small>KAZZNET // PEANUT GALLERY · ${e(page.format.toUpperCase())}</small><strong>${e(page.title)} ↗</strong></button><section class="feed" hidden><div class="status" role="status"></div><div class="screen"></div><button class="reload">Reload page</button></section>`;
        const entry: Entry = { wrapper, shadow, page, open: false, sequence: 0 }; entries.set(page.id, entry);
        wrapper.addEventListener('pointerdown', event => event.stopPropagation());
        wrapper.addEventListener('click', event => event.stopPropagation());
        shadow.querySelector('.toggle')!.addEventListener('click', () => {
          entry.open = !entry.open; shadow.querySelector('.toggle')!.setAttribute('aria-expanded', String(entry.open));
          (shadow.querySelector('.feed') as HTMLElement).hidden = !entry.open;
          if (entry.open) void expand(entry); else { ++entry.sequence; entry.frame?.destroy(); entry.frame = undefined; }
        });
        shadow.querySelector('.reload')!.addEventListener('click', () => { void expand(entry); });
      }
    },
    clear() { for (const [id, entry] of entries) retire(id, entry); },
  };
}
