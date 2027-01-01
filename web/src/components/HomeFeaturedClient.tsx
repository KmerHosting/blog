'use client';

import { useEffect, useRef, useState } from 'react';
import { CarouselControls, useAutoplay, useReducedMotion } from '@/components/Autoplay';
import { useI18n } from '@/components/I18n';
import Swap from '@/components/Swap';
import { control } from '@/lib/tracking';

const WAIT = 6000;

type Props = { ids: string[]; slides: React.ReactNode[]; sides: Record<string, React.ReactNode>; sizers: React.ReactNode[] };
/** `current` is the large article; `around` the articles of the small places: start, end, start, end. */
type View = { current: number; around: number[] };

/** The small places show the four articles after the large one. A place changes only when it has to. */
function viewOf(current: number, count: number, before: number[]): View {
  const wanted = Array.from({ length: Math.min(4, count - 1) }, (_, index) => (current + index + 1) % count);
  const missing = wanted.filter((index) => !before.includes(index));
  return { current, around: before.map((index) => (wanted.includes(index) ? index : (missing.shift() ?? index))) };
}

export default function HomeFeaturedClient({ ids, slides, sides, sizers }: Props) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const count = ids.length;
  const block = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(() => ({ current: 0, around: Array.from({ length: Math.min(4, count - 1) }, (_, index) => index + 1) }));
  const show = (index: number) => setView((now) => (index === now.current ? now : viewOf(index, count, now.around)));

  const go = (index: number) => {
    const next = (index + count) % count;
    show(next);
    const list = track.current;
    const target = list?.children[next];
    // Only the row moves, never the page. In a right-to-left page the distance is negative, as needed.
    if (list && target instanceof HTMLElement && list.firstElementChild instanceof HTMLElement) {
      list.scrollTo({ left: target.offsetLeft - list.firstElementChild.offsetLeft, behavior: reduced ? 'instant' : 'smooth' });
    }
  };
  const running = useAutoplay(block, WAIT, () => { if (count > 1) go(view.current + 1); }, view.current);

  // After a swipe (or the Tab key), the places follow the article that is now in the middle.
  const follow = useRef(show);
  useEffect(() => { follow.current = show; });
  useEffect(() => {
    const list = track.current;
    if (!list) return;
    let timer = 0;
    const settle = () => {
      if (list.clientWidth) follow.current(Math.min(list.children.length - 1, Math.round(Math.abs(list.scrollLeft) / list.clientWidth)));
    };
    const onScroll = () => { window.clearTimeout(timer); timer = window.setTimeout(settle, 140); };
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.clearTimeout(timer); list.removeEventListener('scroll', onScroll); };
  }, []);

  const place = (index: number) => (view.around[index] === undefined ? null : <Swap key={index} id={ids[view.around[index]]} nodes={sides} sizers={sizers} />);
  return (
    <section ref={block} className={count < 5 ? 'np-featured np-featured--few' : 'np-featured'} aria-label={t.featured} data-kh-zone="home.featured">
      <div className="np-featured__main">
        <div ref={track} className="np-featured__track">{slides}</div>
        {count > 1 ? (
          <div className="np-featured__bar">
            <div className="np-steps">
              {ids.map((id, index) => (
                <button key={id} type="button" className="np-step" aria-label={t.articleOf.replace('{n}', String(index + 1)).replace('{total}', String(count))} aria-current={index === view.current || undefined} onClick={() => go(index)} {...control('carousel.step', 'hero')}>
                  <span className={running && index === view.current ? 'np-step__line np-step__line--runs' : 'np-step__line'} />
                </button>
              ))}
            </div>
            <CarouselControls onPrevious={() => go(view.current - 1)} onNext={() => go(view.current + 1)} />
          </div>
        ) : null}
      </div>
      {count > 1 ? <div className="np-featured__side np-featured__side--start">{place(0)}{place(2)}</div> : null}
      {count > 2 ? <div className="np-featured__side np-featured__side--end">{place(1)}{place(3)}</div> : null}
    </section>
  );
}
