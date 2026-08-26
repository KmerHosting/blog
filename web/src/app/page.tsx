import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Cloud, Code, DataBase, Security } from '@carbon/icons-react';
import { getArticles } from '@/lib/strapi';

const topics = [
  ['Infrastructure', Cloud, 'Architectures, deployments, automation, and reliable operations.'],
  ['Performance', Code, 'Tuning, benchmarking, and practical speed improvements.'],
  ['Security', Security, 'Hardening guides, threat modeling, and safer defaults.'],
  ['Databases', DataBase, 'Database design, scaling, backups, and performance.'],
] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, articles] = await Promise.all([searchParams, getArticles()]);
  const filtered = topic ? articles.filter((article) => article.category === topic) : articles;
  const featured = filtered.find((article) => article.featured) ?? filtered[0];
  const recent = filtered.filter((article) => article.documentId !== featured?.documentId).slice(0, 7);

  return <>
    <section className="portal-hero">
      <div className="portal-container portal-hero-grid">
        <div className="portal-hero-copy">
          <p className="portal-kicker">Technical insights. Real-world practice.</p>
          <h1>Practical infrastructure knowledge for the next thing you build.</h1>
          <p className="portal-hero-lede">In-depth guides, technical tutorials, and infrastructure insights from the KmerHosting team. Built for developers, operators, and builders who care about doing things right.</p>
          <Link className="portal-button portal-button-primary" href="#articles">Browse articles <span aria-hidden="true">→</span></Link>
        </div>
        <div className="portal-hero-art"><Image src="/portal-content-editor.png" alt="Content editor illustration" width={1448} height={1086} priority sizes="(max-width: 800px) 100vw, 52vw" /></div>
      </div>
    </section>

    <div className="portal-main">
      <section className="portal-section" id="articles">
        <div className="portal-container">
          <div className="portal-section-heading"><p className="portal-kicker">Featured article</p>{topic ? <Link className="portal-text-link" href="/">View all <ArrowRight size={16} /></Link> : null}</div>
          {featured ? <Link className="portal-featured" href={`/articles/${featured.slug}`}>
            <div className="portal-featured-visual" aria-hidden="true"><span className="portal-visual-mark">{featured.category.slice(0, 1)}</span><span className="portal-visual-line" /><span className="portal-visual-line short" /><span className="portal-visual-grid" /></div>
            <div className="portal-featured-copy"><p className="portal-category">{featured.category}</p><h2>{featured.title}</h2><p>{featured.excerpt}</p><div className="portal-meta"><span>{featured.publishedAt ? new Date(featured.publishedAt).toLocaleDateString('en-US', { dateStyle: 'medium' }) : 'New'}</span><span>{featured.readingTime} min read</span></div><span className="portal-text-link">Read article <ArrowRight size={16} /></span></div>
          </Link> : <p className="portal-empty">No articles in this topic yet.</p>}
        </div>
      </section>

      <section className="portal-section portal-section-tight">
        <div className="portal-container">
          <div className="portal-section-title-row"><h2>Latest articles</h2><Link className="portal-text-link" href="/guides">View all articles <ArrowRight size={16} /></Link></div>
          {recent.length ? <div className="portal-article-list">{recent.map((article) => <Link className="portal-article-row" key={article.documentId ?? article.slug} href={`/articles/${article.slug}`}><span className="portal-date">{article.publishedAt ? new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) : 'New'}</span><span className="portal-category">{article.category}</span><span className="portal-article-title">{article.title}</span><span className="portal-reading">{article.readingTime} min read</span><ArrowRight className="portal-row-arrow" size={18} /></Link>)}</div> : <p className="portal-empty">No additional articles in this topic yet.</p>}
        </div>
      </section>

      <section className="portal-section portal-section-topics">
        <div className="portal-container"><h2>Browse topics</h2><div className="portal-topic-grid">{topics.map(([label, Icon, description]) => <Link className="portal-topic" href={`/?topic=${label}`} key={label}><Icon size={32} /><h3>{label}</h3><p>{description}</p><span className="portal-text-link">Explore <ArrowRight size={16} /></span></Link>)}</div></div>
      </section>

      <section className="portal-container portal-cta"><div><h2>More practical guides. Real-world insights. No fluff.</h2><p>Keep building with useful technical articles from KmerHosting.</p></div><Link className="portal-button portal-button-primary" href="/guides">Browse all articles <span aria-hidden="true">→</span></Link></section>
    </div>
  </>;
}
