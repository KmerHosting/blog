import { notFound } from 'next/navigation';

// Any other address under the blog. Answering from the metadata (read before the page starts to
// stream) gives a real 404 status, not a 200 page that says "Not Found".
export function generateMetadata() {
  notFound();
}

export default function Missing() {
  notFound();
}
