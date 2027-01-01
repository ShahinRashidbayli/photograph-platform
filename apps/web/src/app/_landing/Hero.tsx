'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { SAMPLE } from './mock';
import { HERO_CTA_ID } from './Nav';
import { STOCK } from './stock';

/**
 * What becomes of the enquiry, in the words the app itself uses for each step.
 * "Accepted", not "synced": the studio turns an enquiry into a booking.
 */
const STEPS: TranslationKey[] = [
  'landing.story.enquiryAccepted',
  'bookings.progress.contractSigned',
  'bookings.progress.depositPaid',
  'bookings.progress.galleryDelivered',
];

/**
 * The studio's own booking page, framed as a browser window so it reads as
 * the product and not as a second form on this page.
 *
 * It used to picture the photographer's dashboard: a sidebar, a revenue
 * chart, four euro amounts and a table of status chips. That read as
 * accounting software. The booking page is the first thing the product does
 * for a studio (Starter's "your own booking website"), and it is where a
 * photograph belongs. Its fields are the real form's (`r/[subdomain]/
 * RequestForm.tsx`, embedded on `p/[subdomain]`), shown filled in, and its
 * labels are that form's own `request.*` keys, so the picture cannot drift
 * from the page it pictures.
 *
 * It follows the theme like the page around it. It used to stay light in
 * both, which in dark mode put a white slab at the centre of the first screen.
 *
 * The line at its foot carries the enquiry on to the gallery: the form alone
 * pictured half of what the words beside it promise. It is part of the window,
 * never a card laid over the photograph (tried, and it fought the picture).
 */
function BookingPage() {
  const { t, format } = useTranslation();
  const fields: { labelKey: TranslationKey; value: string; wide?: boolean; select?: boolean }[] = [
    { labelKey: 'request.name', value: SAMPLE.client },
    { labelKey: 'request.email', value: 'lena@example.com' },
    { labelKey: 'request.date', value: format.dayMonthYearLong(SAMPLE.weddingDate) },
    { labelKey: 'request.type', value: t('leadEvent.WEDDING'), select: true },
    { labelKey: 'request.message', value: t('landing.book.messageValue'), wide: true },
  ];
  return (
    <div className="lp-site lp-ui" aria-hidden="true">
      <div className="lp-browser">
        <span />
        <span />
        <span />
        <em>studio-berg.fotolio.app</em>
      </div>
      <div className="lp-site-body">
        <div className="lp-site-cover">
          <Image
            src={STOCK.embrace.src}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 960px) 45vw, 340px"
          />
        </div>
        <div className="lp-site-form">
          <p className="lp-site-name">{SAMPLE.studio}</p>
          <p className="lp-site-tagline">{t('landing.book.tagline')}</p>
          <p className="lp-site-title">{t('request.title')}</p>
          <div className="lp-site-grid">
            {fields.map((f) => (
              <div key={f.labelKey} className={f.wide ? 'lp-wide' : undefined}>
                <span className="lp-site-label">{t(f.labelKey)}</span>
                <span className="lp-site-input" data-select={f.select || undefined}>
                  {f.value}
                </span>
              </div>
            ))}
          </div>
          <span className="lp-site-send">{t('request.send')}</span>
        </div>
      </div>
      <ul className="lp-site-steps">
        {STEPS.map((key) => (
          <li key={key}>
            <Icon name="check" size={14} strokeWidth={2} />
            {t(key)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One message, one ask, one picture: the words on the left, the booking page
 * on the right. It used to carry a card of what became of one request and a
 * second photograph per theme; three things competed for the first look.
 */
export function Hero() {
  const { t } = useTranslation();
  return (
    <section className="lp-wrap lp-hero" data-tone="theme" aria-labelledby="lp-hero-title">
      <div className="lp-hero-copy">
        <h1 id="lp-hero-title" className="lp-h1">
          <span>{t('landing.hero.title1')}</span>
          <span className="lp-h1-italic">
            {t('landing.hero.title2pre')}
            <span className="lp-accent">{t('landing.hero.title2accent')}</span>.
          </span>
        </h1>
        <p className="lp-lede">{t('landing.hero.lede')}</p>
        <div className="lp-actions">
          <Link id={HERO_CTA_ID} href="/register" className="lp-btn lp-btn-accent">
            {t('landing.hero.ctaPrimary')}
            <Icon name="arrow-right" size={16} strokeWidth={1.75} />
          </Link>
          <a href="#product" className="lp-textlink">
            {t('landing.hero.ctaSecondary')}
          </a>
        </div>
        <p className="lp-hero-note">{t('landing.hero.note')}</p>
      </div>
      <figure className="lp-hero-art" aria-label={t('landing.hero.artAria')}>
        <BookingPage />
      </figure>
    </section>
  );
}
