import type { CSSProperties } from 'react';
import '@/styles/article.css';

/* Loading pages. They use the layout classes of the real pages, with a bar for each line of text and
   a block for each photo, so nothing changes size or place when the content arrives. */

/** Bars of one text line each, as tall as a line of the text they replace. Widths in %. */
function Lines({ widths }: { widths: number[] }) {
  return widths.map((width, index) => <span key={index} className="cds--skeleton__placeholder np-skel__line" style={{ '--np-skel-width': `${width}%` } as CSSProperties} />);
}

const DateLine = () => <span className="np-date"><Lines widths={[45]} /></span>;

function Card({ shape = 'card' }: { shape?: 'card' | 'wide' | 'row' | 'small' }) {
  const short = shape === 'row' || shape === 'small';
  return (
    <div className={`np-card np-card--${shape}`}>
      <span className="np-card__photo cds--skeleton__placeholder" />
      <span className="np-card__text">
        <span className="np-card__title"><Lines widths={shape === 'wide' ? [95, 100, 50] : [95, 60]} /></span>
        {short ? null : <span className="np-card__excerpt"><Lines widths={[100, 96, 55]} /></span>}
        <DateLine />
      </span>
    </div>
  );
}

const Cards = ({ count, ruled = false }: { count: number; ruled?: boolean }) => (
  <ul className={ruled ? 'np-grid np-grid--ruled' : 'np-grid'}>
    {Array.from({ length: count }, (_, index) => <li key={index}><Card /></li>)}
  </ul>
);

/** A section whose articles slide: the row starts on its first article. */
const Strip = ({ shape = 'card' }: { shape?: 'wide' | 'card' | 'large' }) => (
  <div className="np-strip">
    <div className="np-strip__head np-strip__head--car"><h2><Lines widths={[100]} /></h2></div>
    <ul className={`np-car np-car--${shape}`}>
      {Array.from({ length: shape === 'wide' ? 2 : 4 }, (_, index) => <li key={index}><Card shape={shape === 'wide' ? 'wide' : 'card'} /></li>)}
    </ul>
  </div>
);

function Hero({ plain = false }: { plain?: boolean }) {
  return (
    <div className={plain ? 'np-hero np-hero--plain' : 'np-hero'}>
      <span className="np-hero__text">
        <span className="np-hero__title"><Lines widths={[92, 58]} /></span>
        <span className="np-hero__excerpt"><Lines widths={[100, 94, 40]} /></span>
      </span>
    </div>
  );
}

const Masthead = () => (
  <div className="np-masthead">
    <div className="np-masthead__title"><Lines widths={[100]} /></div>
    <p><Lines widths={[90]} /></p>
  </div>
);

const Side = () => (
  <span className="np-side">
    <span className="np-side__photo cds--skeleton__placeholder" />
    <span className="np-side__title"><Lines widths={[95, 60]} /></span>
    <span className="np-side__meta"><Lines widths={[50]} /></span>
  </span>
);

/** The top of the home page: a large article, two small ones on each side. */
const Featured = () => (
  <div className="np-featured">
    <div className="np-featured__main">
      <span className="np-slide">
        <span className="np-slide__photo cds--skeleton__placeholder" />
        <span className="np-slide__text">
          <DateLine />
          <span className="np-slide__title"><Lines widths={[95, 60]} /></span>
        </span>
      </span>
      <div className="np-featured__bar np-skel__bar" />
    </div>
    <div className="np-featured__side np-featured__side--start"><Side /><Side /></div>
    <div className="np-featured__side np-featured__side--end"><Side /><Side /></div>
  </div>
);

function HomeShape() {
  return (
    <div className="np-page">
      <Featured />
      <div className="np-latest">
        <div className="np-latest__lead"><Card /></div>
        <ul className="np-list">{[0, 1, 2, 3].map((item) => <li key={item}><Card shape="row" /></li>)}</ul>
      </div>
      <Strip shape="wide" />
      <Strip />
      <Strip shape="large" />
    </div>
  );
}

const SectionShape = () => (
  <div className="np-page">
    <Masthead />
    <Card shape="wide" />
    <Cards count={3} ruled />
  </div>
);

const Text = () => (
  <div className="np-skel__text">
    {[[100, 98, 96, 62], [100, 95, 99, 97, 40], [99, 100, 94, 70], [100, 97, 98, 52]].map((widths, index) => <p key={index}><Lines widths={widths} /></p>)}
  </div>
);

function ArticleShape({ plain }: { plain: boolean }) {
  return (
    <>
      <Hero plain={plain} />
      <div className="np-article--aside">
        <div className="np-read">
          <div className="np-byline"><div className="np-skel__author"><p><Lines widths={[80]} /></p><DateLine /></div></div>
          <Text />
        </div>
        <div className="np-aside">
          <h2><Lines widths={[45]} /></h2>
          <div className="np-skel__outline"><Lines widths={[80, 65, 90, 55, 70]} /></div>
          <h2><Lines widths={[50]} /></h2>
          <ul>{[0, 1, 2, 3].map((item) => <li key={item}><Card shape="small" /></li>)}</ul>
        </div>
      </div>
    </>
  );
}

const AboutShape = () => <><Hero /><div className="np-read"><Text /></div></>;

/** The loading page of an address of the blog (without the /blog prefix). */
export default function PageSkeleton({ path, label, plain }: { path: string; label: string; plain: string[] }) {
  const Shape = path === '/about' ? AboutShape
    : /^\/(news|guides|stories)\/?$/.test(path) ? SectionShape
    : HomeShape;
  return (
    <div className="np-skel" role="status" aria-busy="true" aria-label={label}>
      <div aria-hidden="true">{path.startsWith('/articles/') ? <ArticleShape plain={plain.includes(path.slice('/articles/'.length))} /> : <Shape />}</div>
    </div>
  );
}
