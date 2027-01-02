'use client';

import { Icon } from '@/components/Icon';
import { useTranslation } from '@/lib/i18n';
import { SAMPLE } from './mock';
import { Avatar, IconTile } from './parts';

/**
 * What the photographer's client gets: a link. The link is the picture, the
 * same one the gallery step shows in its address bar. Two lines of its own:
 * the FAQ further down answers the same questions as questions.
 */
export function ClientSide() {
  const { t } = useTranslation();
  return (
    <section className="lp-client" data-tone="theme" aria-labelledby="lp-client-title">
      <div className="lp-wrap">
        <div className="lp-client-card">
          <h2 id="lp-client-title" className="lp-h2">
            {t('landing.client.title')}
            <em>{t('landing.client.titleEm')}</em>
          </h2>
          <div className="lp-link" aria-hidden="true">
            <Avatar name={SAMPLE.couple} />
            <span>
              {SAMPLE.galleryHost}
              <b>{SAMPLE.galleryPath}</b>
            </span>
            <i>
              <Icon name="arrow-right" size={20} />
            </i>
          </div>
          <dl className="lp-client-list">
            <div>
              <dt>
                <IconTile name="globe" />
                {t('landing.gallery.linkTitle')}
              </dt>
              <dd>{t('landing.client.linkText')}</dd>
            </div>
            <div>
              <dt>
                <IconTile name="calendar" />
                {t('landing.gallery.retentionTitle')}
              </dt>
              <dd>{t('landing.client.retentionText')}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
