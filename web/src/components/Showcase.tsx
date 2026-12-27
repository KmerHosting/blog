/* eslint-disable @next/next/no-img-element */
import { at } from '@/lib/site';

// The moving screens of the sign-in page: real KmerHosting screens drifting on a tilted plane, one
// after another. Decorative only: hidden from assistive technology, never focusable.
const SLIDES = [
  { name: 'DirectAdmin', main: 'panel-dark', detail: 'softaculous' },
  { name: 'Webmail', main: 'webmail', detail: 'panel-apps' },
  { name: 'LXC', main: 'lxc-overview', detail: 'lxc-terminal' },
];
const file = (name: string) => at(`/showcase/${name}-960.webp`);

export default function Showcase() {
  return (
    <div className="np-showcase" aria-hidden="true">
      {SLIDES.map((slide) => (
        <figure className="np-showcase__slide" key={slide.name}>
          <div className="np-showcase__plane">
            <img className="np-showcase__main" src={file(slide.main)} alt="" width={960} height={460} draggable={false} />
            <img className="np-showcase__detail" src={file(slide.detail)} alt="" width={960} height={460} draggable={false} />
          </div>
          <figcaption className="np-showcase__caption">{slide.name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
