'use client';

import Image from 'next/image';
import { useTranslation } from '@/lib/i18n';
import { STOCK } from './stock';

/**
 * What the photographer's client gets, beside one photograph. Two lines of
 * its own: the FAQ further down answers the same questions as questions, and
 * the languages line sits in the German-market sheet right after it.
 */
export function ClientSide() {
  const { t } = useTranslation();
  return (
    <section className="lp-client" data-tone="theme" aria-labelledby="lp-client-title">
      <div className="lp-wrap lp-client-grid">
        <div className="lp-client-photo">
          <Image
            src={STOCK.veil.src}
            alt={t('landing.gallery.alt.veil')}
            fill
            sizes="(max-width: 960px) 100vw, 40vw"
          />
        </div>
        <div className="lp-client-copy">
          <h2 id="lp-client-title" className="lp-h2">
            {t('landing.client.title')}
            <em>{t('landing.client.titleEm')}</em>
          </h2>
          <dl className="lp-client-list">
            <div>
              <dt>{t('landing.gallery.linkTitle')}</dt>
              <dd>{t('landing.client.linkText')}</dd>
            </div>
            <div>
              <dt>{t('landing.gallery.retentionTitle')}</dt>
              <dd>{t('landing.client.retentionText')}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
