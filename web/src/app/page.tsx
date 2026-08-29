import Link from 'next/link';
import { Cloud, Code, DataBase, Security } from '@carbon/icons-react';
import { ClickableTile, Column, Grid, Tag } from '@carbon/react';
import { getArticles } from '@/lib/strapi';

const topics = [
  { label: 'Infrastructure', icon: Cloud, description: 'Architecture, deployment and reliable operations.' },
  { label: 'Performance', icon: Code, description: 'Benchmarking, tuning and practical speed improvements.' },
  { label: 'Security', icon: Security, description: 'Hardening, threat awareness and safer defaults.' },
  { label: 'Databases', icon: DataBase, description: 'Data design, backups, scaling and performance.' },
] as const;

function articleDate(value: string | null | undefined) {
  if (!value) return 'New';
  return new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium' });
}

export default async function Home({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, articles] = await Promise.all([searchParams, getArticles()]);
  const filtered = topic ? articles.filter((article) => article.category === topic) : articles;
  const featured = filtered.find((article) => article.featured) ?? filtered[0];
  const recent = filtered.filter((article) => article.documentId !== featured?.documentId).slice(0, 8);

  return (
    <>
      <section className="blog-hero" aria-labelledby="blog-hero-title">
        <Grid>
          <Column sm={4} md={6} lg={10}>
            <p className="section-label">KmerHosting Blog</p>
            <h1 id="blog-hero-title">Practical infrastructure knowledge for the systems you run.</h1>
            <p className="blog-hero__lede">
              Guides and technical notes on hosting, infrastructure, security, performance and databases—written for people who build and operate online services.
            </p>
          </Column>
          <Column sm={4} md={2} lg={6} className="blog-hero__index">
            <span className="blog-hero__index-label">Browse by topic</span>
            <nav aria-label="Blog topics">
              {topics.map(({ label }) => <Link href={`/?topic=${label}`} key={label}>{label}</Link>)}
            </nav>
          </Column>
        </Grid>
      </section>

      <section className="blog-section" id="articles" aria-labelledby="featured-heading">
        <Grid>
          <Column sm={4} md={8} lg={4}>
            <div className="section-intro">
              <p className="section-label">Featured</p>
              <h2 id="featured-heading">Start here.</h2>
              <p>{topic ? `Showing the latest from ${topic}.` : 'One article selected from the current publication.'}</p>
              {topic ? <Link className="inline-link" href="/">Clear topic filter</Link> : null}
            </div>
          </Column>
          <Column sm={4} md={8} lg={12}>
            {featured ? (
              <ClickableTile href={`/articles/${featured.slug}`} className="featured-article-tile">
                <div className="featured-article-tile__meta">
                  <Tag type="blue" size="sm">{featured.category}</Tag>
                  <span>{articleDate(featured.publishedAt)} · {featured.readingTime} min read</span>
                </div>
                <h3>{featured.title}</h3>
                <p>{featured.excerpt}</p>
              </ClickableTile>
            ) : <p className="empty-copy">No articles are available in this topic yet.</p>}
          </Column>
        </Grid>
      </section>

      <section className="blog-section blog-section--layer" aria-labelledby="latest-heading">
        <Grid>
          <Column sm={4} md={8} lg={4}>
            <div className="section-intro">
              <p className="section-label">Latest</p>
              <h2 id="latest-heading">Recent articles</h2>
              <p>New guidance, operational notes and technical explainers.</p>
            </div>
          </Column>
          <Column sm={4} md={8} lg={12}>
            {recent.length ? (
              <div className="article-index" role="list">
                {recent.map((article) => (
                  <Link className="article-index__row" href={`/articles/${article.slug}`} key={article.documentId ?? article.slug} role="listitem">
                    <span className="article-index__date">{articleDate(article.publishedAt)}</span>
                    <span className="article-index__category">{article.category}</span>
                    <strong>{article.title}</strong>
                    <span>{article.readingTime} min</span>
                  </Link>
                ))}
              </div>
            ) : <p className="empty-copy">No additional articles in this topic yet.</p>}
          </Column>
        </Grid>
      </section>

      <section className="blog-section" aria-labelledby="topics-heading">
        <Grid>
          <Column sm={4} md={8} lg={4}>
            <div className="section-intro">
              <p className="section-label">Topics</p>
              <h2 id="topics-heading">Explore the library</h2>
              <p>Use a topic to narrow the publication without leaving the article index.</p>
            </div>
          </Column>
          <Column sm={4} md={8} lg={12}>
            <Grid narrow className="topic-grid">
              {topics.map(({ label, icon: Icon, description }) => (
                <Column sm={4} md={4} lg={8} key={label}>
                  <ClickableTile className="topic-tile" href={`/?topic=${label}`}>
                    <Icon size={32} aria-hidden="true" />
                    <div>
                      <h3>{label}</h3>
                      <p>{description}</p>
                    </div>
                  </ClickableTile>
                </Column>
              ))}
            </Grid>
          </Column>
        </Grid>
      </section>
    </>
  );
}
