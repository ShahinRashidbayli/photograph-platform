'use server';

import { revalidateTag } from 'next/cache';
import { photographerLegalTag } from '@/lib/photographer-legal';

/**
 * Drops the cached Impressum and Datenschutz pages of one photographer, so a
 * save in Settings shows on them at once instead of up to five minutes later.
 *
 * <p>A server action is reachable by anyone who finds its id, and it takes no
 * session: the API's cookie is not this server's to check. That is acceptable
 * because all it can do is make the next visit re-read public data from the
 * API — the same work an uncached page would do — and nothing it returns
 * depends on who called it.
 */
export async function revalidatePhotographerLegal(subdomain: string): Promise<void> {
  if (typeof subdomain !== 'string' || subdomain.length === 0) return;
  revalidateTag(photographerLegalTag(subdomain));
}
