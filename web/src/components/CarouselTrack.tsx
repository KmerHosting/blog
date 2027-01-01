'use client';

import { useEffect, useRef, useState } from 'react';
import { CarouselControls, useAutoplay, useReducedMotion } from '@/components/Autoplay';

type CarouselTrackProps = {
  labelledBy: string;
  heading: React.ReactNode;
  all: React.ReactNode;
  /** Classes of the list. */
  className: string;
  delay: number;
  /** The articles, one <li> each, rendered by the server. */
  children: React.ReactNode;
};

/** Distances under this many pixels count as "already there" (rounded widths, zoom). */
const NEAR = 4;

/* A native scroller: a finger, a trackpad or the Tab key moves it without any script. This only adds
   the buttons and the slow move from one article to the next. */
export default function CarouselTrack({ labelledBy, heading, all, className, delay, children }: CarouselTrackProps) {
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  /** Where a move of ours is going, while it lasts: a second click goes on from there. */
  const aim = useRef<number | null>(null);
  const reduced = useReducedMotion();
  // null: not measured yet. The buttons keep their place but stay hidden, also without JavaScript.
  const [moves, setMoves] = useState<boolean | null>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [uses, setUses] = useState(0);

  useEffect(() => {
    const node = list.current;
    if (!node) return;
    let settle = 0;
    const measure = () => {
      const room = node.scrollWidth - node.clientWidth;
      setMoves(room > NEAR);
      setAtEnd(room > NEAR && Math.abs(node.scrollLeft) >= room - NEAR);
    };
    const scroll = () => {
      measure();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        // Moved by the reader, not by us: the wait starts again.
        if (aim.current === null) setUses((count) => count + 1);
        aim.current = null;
      }, 150);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener('scroll', scroll, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', scroll);
      window.clearTimeout(settle);
    };
  }, []);

  const go = (step: 1 | -1) => {
    const node = list.current;
    if (!node) return;
    const end = node.scrollWidth - node.clientWidth;
    if (end <= NEAR) return;
    // Distances from the start edge, whatever the direction of the text (scrollLeft is negative in Arabic).
    const items = Array.from(node.children) as HTMLElement[];
    const stops = items.map((item) => Math.min(end, Math.abs(item.offsetLeft - items[0].offsetLeft)));
    const from = aim.current ?? Math.abs(node.scrollLeft);
    const to = step === 1
      ? from >= end - NEAR ? 0 : stops.find((stop) => stop > from + NEAR) ?? end
      : from <= NEAR ? end : stops.findLast((stop) => stop < from - NEAR) ?? 0;
    aim.current = to;
    const sign = getComputedStyle(node).direction === 'rtl' ? -1 : 1;
    node.scrollTo({ left: sign * to, behavior: reduced ? 'instant' : 'smooth' });
  };
  const press = (step: 1 | -1) => { setUses((count) => count + 1); go(step); };
  useAutoplay(section, delay, () => go(1), uses);

  return (
    <section ref={section} className="np-strip" aria-labelledby={labelledBy} data-kh-zone="home.section">
      <div className="np-strip__head np-strip__head--car">
        {heading}
        <div className="np-strip__tools">
          {all}
          {moves === false ? null : <div className={moves ? undefined : 'np-strip__wait'}><CarouselControls onPrevious={() => press(-1)} onNext={() => press(1)} /></div>}
        </div>
      </div>
      <ul ref={list} className={className} data-end={atEnd || undefined}>{children}</ul>
    </section>
  );
}
