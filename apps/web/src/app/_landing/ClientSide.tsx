'use client';

import Image from 'next/image';
import { useTranslation } from '@/lib/i18n';
import { STOCK } from './stock';

/**
 * What the photographer's client gets, beside one photograph: the three
 * questions a photographer is asked about it, answered as the FAQ does.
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
              <dd>{t('landing.faq.accountA')}</dd>
            </div>
            <div>
              <dt>{t('landing.gallery.retentionTitle')}</dt>
              <dd>{t('landing.faq.expiryA')}</dd>
            </div>
            <div>
              <dt>{t('landing.de.languagesTitle')}</dt>
              <dd>{t('landing.de.languagesText')}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
