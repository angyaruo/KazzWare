import type { SpindleFrontendContext } from 'lumiverse-spindle-types';

/** A local activity indicator; never generates commentary or writes a chat turn. */
export function typingBubble(ctx: SpindleFrontendContext, anchor: HTMLElement, options: { active(): boolean; visible(): boolean; width(): number | undefined }) {
  const portal = ctx.dom.createElement('div'); portal.dataset.kazzwareOwned = 'typing'; portal.hidden = true;
  Object.assign(portal.style, { position: 'fixed', zIndex: '2147482901', pointerEvents: 'auto' });
  const root = portal.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>:host{color:#eef2f7;font:500 13.5px/1.5 system-ui,-apple-system,sans-serif}*{box-sizing:border-box}.speech{position:relative;padding:11px 34px 11px 13px;background:linear-gradient(150deg,rgba(16,18,25,.90),rgba(8,10,14,.94));border:1px solid var(--coral-hairline,rgba(255,88,102,.42));border-left:3px solid var(--coral,#ff5866);border-radius:11px;box-shadow:0 12px 30px rgba(0,0,0,.55),0 0 18px var(--coral-soft,rgba(255,88,102,.12));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}small{display:block;font:700 9.5px ui-monospace,Consolas,monospace;color:var(--coral-bright,#ff7c87);margin-bottom:4px;letter-spacing:.09em}i{display:inline-block;font-style:normal;animation:dot 1.2s ease-in-out infinite}i:nth-child(2){animation-delay:.16s}i:nth-child(3){animation-delay:.32s}button{position:absolute;right:2px;top:2px;width:28px;height:30px;background:none;border:0;color:#939ead;font-size:19px;border-radius:7px;cursor:pointer}button:hover{color:#fff;background:var(--coral-soft,rgba(255,88,102,.16))}button:focus-visible{outline:2px solid var(--coral,#ff5866);outline-offset:-2px}@keyframes dot{0%,70%,100%{opacity:.3;transform:translateY(0)}35%{opacity:1;transform:translateY(-3px)}}@media(prefers-reduced-motion:reduce){i{animation:none}}</style><div class="speech"><small>KAZZ</small><span role="status" aria-label="Kazz is typing">Kazz is typing<span aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span><button aria-label="Dismiss typing indicator">×</button></div>`;
  document.body.append(portal);
  let animation = 0, active = false, dismissed = false;
  function position() {
    portal.hidden = !active || dismissed || !options.visible();
    if (!portal.hidden) {
      portal.style.width = `min(${options.width() || 280}px, calc(100vw - 16px))`;
      const rect = anchor.getBoundingClientRect(), viewport = window.visualViewport;
      const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0, width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
      const box = portal.getBoundingClientRect();
      portal.style.left = `${Math.max(left + 8, Math.min(rect.left + rect.width / 2 - box.width / 2, left + width - box.width - 8))}px`;
      const y = rect.top - box.height - 12 < top + 8 ? rect.bottom + 12 : rect.top - box.height - 12;
      portal.style.top = `${Math.max(top + 8, Math.min(y, top + height - box.height - 8))}px`;
    }
    if (active) animation = window.requestAnimationFrame(position);
  }
  root.querySelector('button')!.addEventListener('click', () => { dismissed = true; portal.hidden = true; });
  return {
    sync() {
      const next = options.active();
      if (!next) dismissed = false;
      active = next; window.cancelAnimationFrame(animation); position();
    },
    destroy() { active = false; window.cancelAnimationFrame(animation); portal.remove(); },
  };
}
