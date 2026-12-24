'use client';

import { useTranslation } from '@/lib/i18n';
import { StudioLogo } from '@/components/StudioLogo';

/**
 * The request page's heading, in the visitor's language. The page around it is
 * a Server Component (it resolves the studio before rendering), so the words
 * that need the language store live in this small client island.
 *
 * <p>The studio's logo, when the API sends one, heads the page above the title:
 * the visitor should see whose form this is before what it asks.
 */
export function RequestHeader({
  displayName,
  logoUrl = null,
}: Readonly<{ displayName: string; logoUrl?: string | null }>) {
  const { t } = useTranslation();
  return (
    <>
      {logoUrl && (
        <StudioLogo
          src={logoUrl}
          name={displayName}
          height={48}
          maxWidth={240}
          style={{ marginBottom: 24 }}
        />
      )}
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 8px', color: '#0F172A' }}>
        {t('request.title')}
      </h1>
      <p style={{ color: '#475569', margin: '0 0 32px' }}>
        {t('request.lede', { name: displayName })}
      </p>
    </>
  );
}
