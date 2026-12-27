import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/** Leaves the preview of drafts: this browser sees the published blog again. */
export async function GET() {
  (await draftMode()).disable();
  redirect('/blog');
}
