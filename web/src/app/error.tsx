"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <section className="page-grid empty-state" role="alert"><div className="eyebrow">TEMPORARILY UNAVAILABLE</div><h1>We couldn’t load this page.</h1><p>Try again in a moment, or return to the latest KmerHosting articles.</p><div className="error-actions"><button className="portal-button portal-button-primary" type="button" onClick={() => reset()}>Try again <span aria-hidden="true">↗</span></button><Link className="portal-button portal-button-secondary" href="/">Back to the blog</Link></div></section>;
}
