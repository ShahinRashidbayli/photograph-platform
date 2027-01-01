'use client';

import { useTranslation, type TranslationKey } from '@/lib/i18n';

/**
 * The German market's four terms, as a sheet beside the heading. Each line is
 * a claim the product backs today (see the dictionary); none says more than
 * the feature does, so no "legally binding" and no certification.
 */
const TERMS: { term: string; title: TranslationKey; text: TranslationKey }[] = [
  { term: 'DSGVO', title: 'landing.de.dsgvoTitle', text: 'landing.de.dsgvoText' },
  { term: 'GoBD', title: 'landing.de.gobdTitle', text: 'landing.de.gobdText' },
  {
    term: '§\u00a019 UStG',
    title: 'landing.de.smallBusinessTitle',
    text: 'landing.de.smallBusinessText',
  },
  { term: 'DE · EN', title: 'landing.de.languagesTitle', text: 'landing.de.languagesText' },
];

export function Germany() {
  const { t } = useTranslation();
  return (
    <section className="lp-germany" data-tone="theme" aria-labelledby="lp-de-title">
      <div className="lp-wrap lp-de-grid">
        <h2 id="lp-de-title" className="lp-de-title">
          {t('landing.de.title')}
        </h2>
        <dl className="lp-de">
          {TERMS.map((r) => (
            <div key={r.term}>
              {/* The term sits inside the dt: a dl's div may hold only dt and dd. */}
              <dt>
                <span className="lp-de-term" aria-hidden="true">
                  {r.term}
                </span>
                {t(r.title)}
              </dt>
              <dd>{t(r.text)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
