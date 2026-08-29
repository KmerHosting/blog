'use client';

import { Launch } from '@carbon/icons-react';
import { Breadcrumb, BreadcrumbItem, Button, Column, Grid, Tile } from '@carbon/react';

export default function AboutPage() {
  return (
    <section className="listing-page" aria-labelledby="about-title">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>About</BreadcrumbItem>
          </Breadcrumb>
        </Column>
        <Column sm={4} md={6} lg={10} className="listing-page__intro">
          <p className="section-label">About</p>
          <h1 id="about-title">Technical writing grounded in real operations.</h1>
          <p>The KmerHosting Blog documents practical patterns for hosting, infrastructure, security and service operations.</p>
        </Column>
        <Column sm={4} md={8} lg={16}>
          <Grid narrow className="about-grid">
            <Column sm={4} md={4} lg={8}>
              <Tile className="about-tile">
                <h2>Practical by design</h2>
                <p>Articles focus on decisions, configuration and operating context rather than generic marketing copy.</p>
              </Tile>
            </Column>
            <Column sm={4} md={4} lg={8}>
              <Tile className="about-tile">
                <h2>Connected to the platform</h2>
                <p>Service-specific information links back to the current KmerHosting website and dedicated service portals.</p>
              </Tile>
            </Column>
          </Grid>
          <div className="page-actions">
            <Button href="https://kmerhosting.com/about" kind="tertiary" renderIcon={Launch}>About KmerHosting</Button>
          </div>
        </Column>
      </Grid>
    </section>
  );
}
