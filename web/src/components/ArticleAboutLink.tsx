'use client';

import { ChevronRight } from '@carbon/icons-react';
import { Button } from '@carbon/react';

export default function ArticleAboutLink() {
  return <Button href="https://kmerhosting.com/about" kind="tertiary" renderIcon={ChevronRight}>About KmerHosting</Button>;
}
