'use client';

import { useState } from 'react';

type SwapProps = {
  /** The article now in this place. */
  id: string;
  /** What each article looks like in this place, rendered by the server. */
  nodes: Record<string, React.ReactNode>;
  /** Hidden copies of the longest texts: they keep the height, so that a change never moves the page. */
  sizers?: React.ReactNode[];
  className?: string;
};

/** A place whose article changes: the new one fades in over the old one (home.css). */
export default function Swap({ id, nodes, sizers = [], className }: SwapProps) {
  const [shown, setShown] = useState<{ id: string; old: string | null; changed: boolean }>({ id, old: null, changed: false });
  if (shown.id !== id) setShown({ id, old: shown.id, changed: true });
  const place = (key: string, state?: 'in' | 'out') => (
    <div
      key={key}
      className={state ? `np-swap__${state}` : undefined}
      inert={state === 'out'}
      aria-hidden={state === 'out' || undefined}
      onAnimationEnd={state === 'out' ? (event) => { if (event.target === event.currentTarget) setShown((now) => (now.old === key ? { ...now, old: null } : now)); } : undefined}
    >
      {nodes[key]}
    </div>
  );
  return (
    <div className={className ? `np-swap ${className}` : 'np-swap'}>
      {sizers.map((sizer, index) => <div key={`size-${index}`} className="np-swap__size" aria-hidden="true">{sizer}</div>)}
      {shown.old ? place(shown.old, 'out') : null}
      {/* The class stays after the old article has gone: the new one is still coming in. */}
      {place(shown.id, shown.changed ? 'in' : undefined)}
    </div>
  );
}
