'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from '@carbon/icons-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useI18n } from '@/components/I18n';
import { control } from '@/lib/tracking';

/* What moves by itself on the home page. One choice for the whole page: any pause button stops
   everything. A reader who asks the system for less motion starts paused. */

const REDUCED = '(prefers-reduced-motion: reduce)';
const watchReduced = (notify: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
export const useReducedMotion = () => useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false);

type Autoplay = { playing: boolean; toggle: () => void };
const AutoplayContext = createContext<Autoplay>({ playing: false, toggle: () => {} });
export const useAutoplayState = () => useContext(AutoplayContext);

export function AutoplayProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  const value = useMemo(() => ({ playing, toggle: () => setChoice(!playing) }), [playing]);
  return <AutoplayContext.Provider value={value}>{children}</AutoplayContext.Provider>;
}

/**
 * Calls onTick every `ms` while the block is in view and nobody is using it: never under the mouse,
 * with the keyboard inside it, or in a hidden tab. Returns whether it is running. A new `resetKey`
 * starts the wait again (after a click on a control, for example).
 */
export function useAutoplay(block: RefObject<HTMLElement | null>, ms: number, onTick: () => void, resetKey?: unknown) {
  const { playing } = useAutoplayState();
  const [seen, setSeen] = useState(false);
  const [busy, setBusy] = useState(false);
  const tick = useRef(onTick);
  useEffect(() => { tick.current = onTick; });

  useEffect(() => {
    const node = block.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(node);
    let hover = false;
    const update = () => setBusy(hover || Boolean(node.querySelector(':focus-visible')));
    const enter = (event: PointerEvent) => { if (event.pointerType === 'mouse') { hover = true; update(); } };
    const leave = () => { hover = false; update(); };
    // The focus has moved only once the event is over.
    const focus = () => window.setTimeout(update);
    node.addEventListener('pointerenter', enter);
    node.addEventListener('pointerleave', leave);
    node.addEventListener('focusin', focus);
    node.addEventListener('focusout', focus);
    return () => {
      observer.disconnect();
      node.removeEventListener('pointerenter', enter);
      node.removeEventListener('pointerleave', leave);
      node.removeEventListener('focusin', focus);
      node.removeEventListener('focusout', focus);
    };
  }, [block]);

  const running = playing && seen && !busy;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => { if (!document.hidden) tick.current(); }, ms);
    return () => window.clearInterval(timer);
  }, [running, ms, resetKey]);
  return running;
}

/** Previous, pause and next: the same three round buttons on every block that moves. */
export function CarouselControls({ onPrevious, onNext }: { onPrevious: () => void; onNext: () => void }) {
  const { t } = useI18n();
  const { playing, toggle } = useAutoplayState();
  return (
    <div className="np-controls">
      <button type="button" className="np-round np-round--flip" aria-label={t.previous} onClick={onPrevious} {...control('carousel.previous', 'card')}><ChevronLeft size={16} aria-hidden="true" /></button>
      <button type="button" className="np-round" aria-label={playing ? t.pause : t.play} onClick={toggle} {...control('carousel.pause', 'card')}>{playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}</button>
      <button type="button" className="np-round np-round--flip" aria-label={t.next} onClick={onNext} {...control('carousel.next', 'card')}><ChevronRight size={16} aria-hidden="true" /></button>
    </div>
  );
}
