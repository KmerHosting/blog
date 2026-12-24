/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Cloud, DataBase, Meter, Security } from '@carbon/icons-react';
import { Button, ClickableTile, Column, Grid } from '@carbon/react';
import ArticleCard from '@/components/ArticleCard';
import type { Metadata } from 'next';
import { at } from '@/lib/site';
import { getArticles } from '@/lib/strapi';

export const metadata: Metadata = { alternates: { canonical: '/blog' } };

const topics = [
  { label: 'Infrastructure', icon: Cloud, description: 'Architecture, deployment and daily operations.' },
  { label: 'Performance', icon: Meter, description: 'Benchmarks, tuning and speed improvements.' },
  { label: 'Security', icon: Security, description: 'Hardening, threats and safer defaults.' },
  { label: 'Databases', icon: DataBase, description: 'Data design, scaling and performance.' },
] as const;

// Same product screens as the hero of kmerhosting.com, twice in a row so the strip loops.
const screens = ['lxc-overview', 'panel-dark', 'lxc-terminal', 'lxc-instance'] as const;

function HeroBackdrop() {
  return (
    <div className="hero-backdrop" aria-hidden="true">
      <div className="hero-backdrop__plane">
        <div className="hero-backdrop__track">
          {[0, 1].map((set) => (
            <div className="hero-backdrop__group" key={set}>
              {screens.map((name) => (
                <img className="hero-backdrop__screen" src={at(`/product/${name}-960.webp`)} alt="" width={960} height={460} loading="lazy" decoding="async" draggable={false} key={name} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, articles] = await Promise.all([searchParams, getArticles()]);
  const filtered = topic ? articles.filter((article) => article.category === topic) : articles;
  const featured = topic ? undefined : filtered.find((article) => article.featured) ?? filtered[0];
  const rest = filtered.filter((article) => article.documentId !== featured?.documentId);
  const listed = topic ? rest : rest.slice(0, 9);

  return (
    <>
      <section className="home-hero" aria-labelledby="blog-hero-title">
        <HeroBackdrop />
        <div className="home-hero__inner">
          <h1 id="blog-hero-title" className="home-hero__title">Practical infrastructure knowledge for the systems you run.</h1>
          <p className="home-hero__lead">Guides and technical notes on hosting, infrastructure, security, performance and databases.</p>
          <nav aria-label="Blog topics">
            <ul className="topic-pills">
              <li><Link className="topic-pill" href="/" aria-current={topic ? undefined : 'true'}>All</Link></li>
              {topics.map(({ label }) => (
                <li key={label}>
                  <Link className="topic-pill" href={`/?topic=${label}`} aria-current={topic === label ? 'true' : undefined}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {featured ? (
        <section className="section" aria-labelledby="featured-heading">
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <div className="section-head">
                <h2 id="featured-heading" className="section__title">Featured</h2>
              </div>
              <ArticleCard article={featured} featured heading="h3" />
            </Column>
          </Grid>
        </section>
      ) : null}

      <section className="section" id="articles" aria-labelledby="latest-heading">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <div className="section-head">
              <h2 id="latest-heading" className="section__title">{topic ?? 'Recent articles'}</h2>
              <Button href={at('/guides')} kind="tertiary" size="md">All guides</Button>
            </div>
            {listed.length ? (
              <ul className="article-grid">
                {listed.map((article) => (
                  <li key={article.documentId ?? article.slug}><ArticleCard article={article} heading="h3" /></li>
                ))}
              </ul>
            ) : <p className="empty-copy">{topic ? 'No articles in this topic yet.' : 'No articles yet.'}</p>}
          </Column>
        </Grid>
      </section>

      <section className="section" aria-labelledby="topics-heading">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <div className="section-head">
              <h2 id="topics-heading" className="section__title">Topics</h2>
            </div>
            <ul className="service-grid">
              {topics.map(({ label, icon: Icon, description }) => (
                <li className="service-grid__item" key={label}>
                  <ClickableTile className="service-tile topic-tile" href={at(`/?topic=${label}`)}>
                    <span className="service-tile__visual"><Icon size={24} aria-hidden="true" /></span>
                    <div className="service-tile__content">
                      <h3>{label}</h3>
                      <p>{description}</p>
                    </div>
                  </ClickableTile>
                </li>
              ))}
            </ul>
          </Column>
        </Grid>
      </section>
    </>
  );
}
