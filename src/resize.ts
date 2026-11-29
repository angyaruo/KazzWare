import type { SpindleFloatWidgetHandle } from 'lumiverse-spindle-types';

export type PanelDimensions = { width: number; height: number };

/** Corner drag & keyboard resizing for the floating KazzWare panel. */
export function resizable(
  handle: HTMLElement,
  widget: Pick<SpindleFloatWidgetHandle, 'root' | 'getPosition'>,
  current: () => PanelDimensions,
  bounds: () => { minWidth: number; minHeight: number; maxWidth: number; maxHeight: number },
  onResize: (size: PanelDimensions, committed: boolean) => void,
  onReset: () => void,
) {
  let gesture: { id: number; x: number; y: number; start: PanelDimensions; scale: number } | undefined;
  const scale = () => {
    const width = widget.root.offsetWidth;
    return width ? widget.root.getBoundingClientRect().width / width || 1 : 1;
  };
  const clamp = (width: number, height: number): PanelDimensions => {
    const b = bounds();
    return {
      width: Math.round(Math.max(b.minWidth, Math.min(width, b.maxWidth))),
      height: Math.round(Math.max(b.minHeight, Math.min(height, b.maxHeight))),
    };
  };
  const cancel = () => {
    const id = gesture?.id; gesture = undefined; delete handle.dataset.resizing;
    if (id !== undefined && handle.hasPointerCapture?.(id)) handle.releasePointerCapture(id);
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || event.isPrimary === false || gesture) return;
    event.preventDefault(); event.stopPropagation();
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, start: current(), scale: scale() };
    handle.dataset.resizing = '';
    handle.setPointerCapture?.(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    if (event.cancelable) event.preventDefault();
    const dx = (event.clientX - gesture.x) / gesture.scale;
    const dy = (event.clientY - gesture.y) / gesture.scale;
    onResize(clamp(gesture.start.width + dx, gesture.start.height + dy), false);
  };
  const finish = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = (event.clientX - gesture.x) / gesture.scale;
    const dy = (event.clientY - gesture.y) / gesture.scale;
    const next = clamp(gesture.start.width + dx, gesture.start.height + dy);
    cancel();
    onResize(next, true);
  };
  const key = (event: KeyboardEvent) => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!delta) return;
    event.preventDefault(); event.stopPropagation();
    const step = event.shiftKey ? 48 : 24, size = current();
    onResize(clamp(size.width + delta[0] * step, size.height + delta[1] * step), true);
  };
  const dblclick = (event: MouseEvent) => { event.stopPropagation(); onReset(); };
  handle.addEventListener('pointerdown', down);
  handle.addEventListener('dblclick', dblclick);
  handle.addEventListener('keydown', key);
  handle.addEventListener('lostpointercapture', cancel);
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  window.addEventListener('blur', cancel);
  return {
    cancel,
    destroy() {
      cancel();
      handle.removeEventListener('pointerdown', down);
      handle.removeEventListener('dblclick', dblclick);
      handle.removeEventListener('keydown', key);
      handle.removeEventListener('lostpointercapture', cancel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', cancel);
    },
  };
}
