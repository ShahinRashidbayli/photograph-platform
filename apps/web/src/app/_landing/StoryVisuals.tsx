'use client';

import Image from 'next/image';
import { Icon } from '@/components/Icon';
import { INTL_LOCALE, useTranslation, type TranslationKey } from '@/lib/i18n';
import { CONTRACTS, INVOICES, LEADS, PAYMENTS, PAYMENTS_RECEIVED_CENTS, SAMPLE } from './mock';
import { Chip } from './parts';
import { STOCK, type StockPhoto } from './stock';

/**
 * The screen that does each of the story's five steps, drawn from the app's
 * own labels and the sample booking in `mock.ts`. Pictures, so `aria-hidden`
 * inside a labelled figure: a screen reader gets one name per picture, not a
 * table of made-up rows.
 */

/** Step 1: the enquiry inbox, best score first. */
export function EnquiryVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="lp-panel lp-ui" aria-label={t('landing.product.leadsTitle')}>
      <div className="lp-panel-head" aria-hidden="true">
        <b>{t('landing.mock.nav.leads')}</b>
        <span className="lp-tabs">
          <span data-on>{t('landing.product.filterActive', { count: '4' })}</span>
          <span>{t('landing.product.filterBooked', { count: '9' })}</span>
          <span>{t('landing.product.filterAll', { count: '21' })}</span>
        </span>
      </div>
      <ul className="lp-leads" aria-hidden="true">
        {[...LEADS]
          .sort((a, b) => b.score - a.score)
          .map((l) => (
            <li key={l.name}>
              <div>
                <b>{l.name}</b>
                <span>
                  {t(l.typeKey)} ·{' '}
                  {l.date ? format.dayMonth(l.date) : t('landing.product.dateOpen')}
                </span>
              </div>
              <div className="lp-score">
                <i style={{ ['--s' as string]: l.score / 100 }} />
                <span className="lp-mono">{l.score}</span>
              </div>
            </li>
          ))}
      </ul>
      <div className="lp-panel-foot" aria-hidden="true">
        <span className="lp-ui-btn lp-ui-btn-ink">{t('landing.product.convert')}</span>
        <span className="lp-ui-btn">{t('landing.product.reply')}</span>
      </div>
    </figure>
  );
}

/** The other shoots in the sample month, by day. */
const BOOKED: Record<number, TranslationKey> = {
  4: 'landing.mock.type.portrait',
  7: 'landing.mock.type.family',
  10: 'landing.mock.type.business',
  18: 'landing.mock.type.portrait',
  25: 'landing.mock.type.wedding',
};

/** Step 2: the month the sample wedding lands in, with the new booking. */
export function BookingVisual() {
  const { t, lang } = useTranslation();
  // The shared formatters have no narrow weekday or long month; a calendar
  // grid is the one place that needs them.
  const locale = INTL_LOCALE[lang];
  const shoot = SAMPLE.shootAt;
  const first = new Date(shoot.getFullYear(), shoot.getMonth(), 1);
  const daysInMonth = new Date(shoot.getFullYear(), shoot.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // Monday first
  const monday = new Date(first);
  monday.setDate(first.getDate() - offset);
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    )
  );
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first);
  const when = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(shoot);

  return (
    <figure className="lp-month lp-ui" aria-label={t('landing.story.calendarAria', { month })}>
      <div className="lp-panel-head" aria-hidden="true">
        <b>{month}</b>
        <span className="lp-tabs">
          <span data-on>{t('landing.story.month')}</span>
          <span>{t('landing.story.week')}</span>
        </span>
      </div>
      <div className="lp-month-grid" aria-hidden="true">
        {weekdays.map((w, i) => (
          <span key={i} className="lp-month-wd">
            {w}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const isNew = day === shoot.getDate();
          return (
            <span
              key={day}
              className="lp-month-day"
              data-booked={BOOKED[day] ? true : undefined}
              data-new={isNew || undefined}
            >
              <b className="lp-num">{day}</b>
              {BOOKED[day] && <i>{t(BOOKED[day])}</i>}
              {isNew && <i>{SAMPLE.couple}</i>}
            </span>
          );
        })}
      </div>
      <div className="lp-pop lp-ui" aria-hidden="true">
        <span className="lp-pop-k">{t('landing.story.enquiryAccepted')}</span>
        <b>
          {SAMPLE.couple} · {t('landing.mock.type.wedding')}
        </b>
        <span className="lp-num">{when}</span>
      </div>
    </figure>
  );
}

/** Step 3: the contract as the client signs it on a phone, and the list it lands in. */
export function ContractVisual() {
  const { t } = useTranslation();
  return (
    <figure className="lp-phone-row" aria-label={t('landing.product.contractsTitle')}>
      <div className="lp-phone" aria-hidden="true">
        <div className="lp-phone-notch" />
        <div className="lp-phone-screen">
          <span className="lp-phone-from">{t('contracts.sign.from', { name: SAMPLE.studio })}</span>
          <b className="lp-phone-title">{t('landing.product.contractWedding')}</b>
          <div className="lp-phone-lines">
            {[100, 100, 70, 0, 100, 92, 100, 64, 0, 100, 86, 100, 58].map((w, i) =>
              w ? <i key={i} style={{ width: `${w}%` }} /> : <br key={i} />
            )}
          </div>
          <div className="lp-phone-sign">
            <span>{t('contracts.sign.heading')}</span>
            <span className="lp-phone-label">{t('contracts.sign.nameLabel')}</span>
            <span className="lp-phone-input">{SAMPLE.client}</span>
            <span className="lp-phone-check">
              <Icon name="check" size={11} strokeWidth={2.6} />
              {t('contracts.sign.agree')}
            </span>
            <span className="lp-phone-btn">{t('contracts.sign.submit')}</span>
          </div>
        </div>
      </div>
      <div className="lp-contract-list lp-ui" aria-hidden="true">
        {CONTRACTS.map((c) => (
          <div key={c.name}>
            <span>
              <b>{c.name}</b>
              <span className="lp-muted">{t(c.contractKey)}</span>
            </span>
            <Chip tone={c.tone}>{t(c.statusKey)}</Chip>
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Step 4: what came in, and the invoices it belongs to. */
export function PaymentVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="lp-stack" aria-label={t('landing.product.paymentsTitle')}>
      <div className="lp-panel lp-ui" aria-hidden="true">
        <div className="lp-panel-head">
          <b>{t('landing.product.paymentsTitle')}</b>
          <span className="lp-muted lp-num">
            {t('landing.product.paymentsSummary', { amount: format.eur(PAYMENTS_RECEIVED_CENTS) })}
          </span>
        </div>
        <ul className="lp-rows">
          {PAYMENTS.map((p) => (
            <li key={`${p.name}-${p.typeKey}`}>
              <span>
                <b>{p.name}</b>
                <span className="lp-muted">{t(p.typeKey)}</span>
              </span>
              <span className="lp-num">{format.eur(p.amountCents)}</span>
              <Chip tone={p.tone}>
                {t(p.status.key, { date: p.status.due ? format.dayMonth(p.status.due) : '' })}
              </Chip>
            </li>
          ))}
        </ul>
      </div>
      <div className="lp-panel lp-panel-offset lp-ui" aria-hidden="true">
        <div className="lp-panel-head">
          <b>{t('landing.product.invoicesTitle')}</b>
          <span className="lp-ui-btn">{t('landing.product.newInvoice')}</span>
        </div>
        <ul className="lp-rows">
          {INVOICES.slice(0, 3).map((inv) => (
            <li key={inv.number}>
              <span>
                <b className="lp-mono">{inv.number}</b>
                <span className="lp-muted">{inv.name}</span>
              </span>
              <span className="lp-num">{format.eur(inv.amountCents)}</span>
              <Chip tone={inv.tone}>{t(inv.statusKey)}</Chip>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

/** Alt text goes through the dictionaries: a screen reader on the German page reads German. */
const GRID: { photo: StockPhoto; altKey: TranslationKey }[] = [
  { photo: STOCK.rings, altKey: 'landing.gallery.alt.rings' },
  { photo: STOCK.brideBouquet, altKey: 'landing.gallery.alt.brideBouquet' },
  { photo: STOCK.dress, altKey: 'landing.gallery.alt.dress' },
  { photo: STOCK.shoes, altKey: 'landing.gallery.alt.shoes' },
  { photo: STOCK.bouquet, altKey: 'landing.gallery.alt.bouquet' },
  { photo: STOCK.steps, altKey: 'landing.gallery.alt.steps' },
];

/**
 * Step 5: the client's gallery as the client sees it. Download is the only
 * action drawn, because it is the only one the gallery has: no favourites,
 * no comments, no sharing (`landing.claims.test.tsx`).
 */
export function GalleryVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="lp-gallery lp-ui" aria-label={t('landing.gallery.aria')}>
      <div className="lp-browser" aria-hidden="true">
        <span />
        <span />
        <span />
        <em>studio-berg.fotolio.app/g/lena-kaan</em>
      </div>
      <div className="lp-gallery-cover">
        <Image src={STOCK.field.src} alt="" fill sizes="(max-width: 960px) 100vw, 60vw" />
        <p>{t('landing.gallery.coverTitle')}</p>
      </div>
      <div className="lp-gallery-bar">
        <span className="lp-num">
          {t('landing.gallery.meta', {
            count: format.number(SAMPLE.galleryPhotos),
            date: format.dayMonthYearLong(SAMPLE.galleryOnlineUntil),
          })}
        </span>
        <span className="lp-gallery-dl" aria-hidden="true">
          {t('landing.gallery.downloadAll')}
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </div>
      <ul className="lp-gallery-grid">
        {GRID.map(({ photo, altKey }) => (
          <li key={photo.src}>
            <Image src={photo.src} alt={t(altKey)} fill sizes="(max-width: 960px) 33vw, 20vw" />
          </li>
        ))}
      </ul>
    </figure>
  );
}
