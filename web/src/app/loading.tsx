'use client';

import { Column, Grid, SkeletonText, Tile } from '@carbon/react';

export default function LoadingPage() {
  return (
    <div className="loading-page" aria-live="polite" aria-busy="true">
      <Grid>
        <Column sm={4} md={6} lg={10} className="loading-page__intro">
          <SkeletonText width="24%" />
          <SkeletonText heading width="80%" />
          <SkeletonText paragraph lineCount={3} width="88%" />
        </Column>
        <Column sm={4} md={8} lg={16}>
          <Grid narrow>
            {[0, 1, 2, 3].map((item) => (
              <Column sm={4} md={4} lg={8} key={item}>
                <Tile className="loading-page__tile">
                  <SkeletonText width="32%" />
                  <SkeletonText heading width="76%" />
                  <SkeletonText paragraph lineCount={3} width="100%" />
                </Tile>
              </Column>
            ))}
          </Grid>
        </Column>
      </Grid>
    </div>
  );
}
