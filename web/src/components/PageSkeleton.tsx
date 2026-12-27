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

const Strip = () => (
  <div className="np-strip">
    <div className="np-strip__head"><h2><Lines widths={[100]} /></h2></div>
    <Cards count={3} />
  </div>
);

function Hero() {
  return (
    <div className="np-hero">
      <span className="np-hero__text">
        <span className="np-hero__title"><Lines widths={[92, 58]} /></span>
        <span className="np-hero__excerpt"><Lines widths={[100, 94, 40]} /></span>
      </span>
    </div>
  );
}

const Masthead = () => (
  <div className="np-masthead">
    <h1><Lines widths={[100]} /></h1>
    <p><Lines widths={[90]} /></p>
  </div>
);

/** The top of the home page: title, introduction and section links beside the featured article. */
const Intro = () => (
  <div className="np-intro">
    <div className="np-intro__inner">
      <div className="np-intro__text">
        <span className="np-intro__eyebrow"><Lines widths={[100]} /></span>
        <span className="np-intro__title"><Lines widths={[100, 72]} /></span>
        <span className="np-intro__lede"><Lines widths={[100, 82]} /></span>
        <span className="np-intro__sections"><Lines widths={[100]} /></span>
      </div>
      <div className="np-feature">
        <span className="np-feature__photo cds--skeleton__placeholder" />
        <span className="np-feature__text">
          <DateLine />
          <span className="np-feature__title"><Lines widths={[95, 60]} /></span>
          <span className="np-feature__excerpt"><Lines widths={[100, 88]} /></span>
        </span>
      </div>
    </div>
  </div>
);

function HomeShape() {
  return (
    <>
      <Intro />
      <div className="np-page">
        <div className="np-latest">
          <Card />
          <ul className="np-list">{[0, 1, 2, 3].map((item) => <li key={item}><Card shape="row" /></li>)}</ul>
        </div>
        <Strip />
        <Strip />
      </div>
    </>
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

function ArticleShape() {
  return (
    <>
      <Hero />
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
export default function PageSkeleton({ path, label }: { path: string; label: string }) {
  const Shape = path.startsWith('/articles/') ? ArticleShape
    : path === '/about' ? AboutShape
    : /^\/(news|guides|stories)\/?$/.test(path) ? SectionShape
    : HomeShape;
  return (
    <div className="np-skel" role="status" aria-busy="true" aria-label={label}>
      <div aria-hidden="true"><Shape /></div>
    </div>
  );
}
