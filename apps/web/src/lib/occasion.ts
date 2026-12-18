import type { TranslationKey } from '@/lib/i18n';

/**
 * The client's own request form stores its occasion as a code; a booking the
 * studio typed in carries free text. The code is translated, free text shown
 * as written.
 *
 * <p>Here rather than in the client portal's `customer.portal.ts` because the
 * public gallery (`app/g/`) names the occasion too, and a public page must not
 * import from the dashboard route group.
 */
const OCCASION_KEY: Record<string, TranslationKey> = {
  HOCHZEIT: 'requestSession.type.HOCHZEIT',
  PORTRAIT: 'requestSession.type.PORTRAIT',
  FAMILIE: 'requestSession.type.FAMILIE',
  EVENT: 'requestSession.type.EVENT',
  ANDERES: 'requestSession.type.ANDERES',
};

export function occasionKey(eventType: string | null | undefined): TranslationKey | null {
  return eventType ? (OCCASION_KEY[eventType] ?? null) : null;
}
