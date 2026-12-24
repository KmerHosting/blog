'use client';

import { Column, Grid, SkeletonText } from '@carbon/react';
import '@/styles/article.css';

export default function LoadingPage() {
  return (
    <div className="kh-blog-page kh-blog-page--loading" role="status" aria-busy="true" aria-label="Loading">
      <Grid>
        <Column sm={4} md={8} lg={10}>
          <SkeletonText className="kh-blog-page__loading-breadcrumb" width="30%" />
          <SkeletonText heading width="70%" />
          <SkeletonText paragraph lineCount={2} width="80%" />
          <div className="kh-blog-page__loading-text">
            <SkeletonText paragraph lineCount={4} width="100%" />
            <SkeletonText heading width="40%" />
            <SkeletonText paragraph lineCount={5} width="100%" />
          </div>
        </Column>
      </Grid>
    </div>
  );
}
