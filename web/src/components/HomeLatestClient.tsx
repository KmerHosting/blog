'use client';

import { useRef, useState } from 'react';
import { useAutoplay } from '@/components/Autoplay';
import Swap from '@/components/Swap';

const WAIT = 5000;

type Props = {
  label: string;
  ids: string[];
  cards: Record<string, React.ReactNode>;
  rows: Record<string, React.ReactNode>;
  cardSizers: React.ReactNode[];
  rowSizers: React.ReactNode[];
};

/** Every five seconds, the next line of the list and the large article change places. */
export default function HomeLatestClient({ label, ids, cards, rows, cardSizers, rowSizers }: Props) {
  const block = useRef<HTMLElement>(null);
  const [{ order }, setState] = useState({ order: ids.map((_, index) => index), turn: 0 });
  useAutoplay(block, WAIT, () => {
    if (ids.length < 2) return;
    setState((now) => {
      const line = 1 + (now.turn % (ids.length - 1));
      const next = [...now.order];
      [next[0], next[line]] = [next[line], next[0]];
      return { order: next, turn: now.turn + 1 };
    });
  });
  return (
    <section ref={block} className="np-latest" aria-label={label} data-kh-zone="home.latest">
      <Swap className="np-latest__lead" id={ids[order[0]]} nodes={cards} sizers={cardSizers} />
      {ids.length > 1 ? (
        <ul className="np-list">
          {order.slice(1).map((article, line) => <li key={line}><Swap id={ids[article]} nodes={rows} sizers={rowSizers} /></li>)}
        </ul>
      ) : null}
    </section>
  );
}
