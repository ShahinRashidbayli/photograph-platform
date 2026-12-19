'use client';

// PROTOTYPE — throwaway. Variant "swiss": the redesign prompt read literally.
// A 12-column editorial grid, hairlines instead of cards, numbered chapters
// with a different composition each, a scroll-linked horizontal timeline and
// a comparison-table pricing. Palette from the prompt; olive is the one accent.

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { ComingSoon } from '@/components/ComingSoon';
import { FotolioLogo } from '@/components/FotolioLogo';
import { Icon } from '@/components/Icon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { INTL_LOCALE, useTranslation, type TranslationKey } from '@/lib/i18n';
import { PLAN_TIERS } from '@/lib/plans';
import { FACTS } from '../FormatsBand';
import { lpFontClasses } from '../fonts';
import { LEADS, PAYMENTS, SAMPLE, type ChipTone } from '../mock';
import { SECTIONS } from '../Nav';
import { DownloadIcon } from '../parts';
import { STOCK, STOCK_THUMB, type StockPhoto } from '../stock';
import {
  PeriodSwitch,
  PzLogo,
  pzSerif,
  useL,
  usePeriod,
  usePlanMatrix,
  usePrice,
  useReveal,
  useScrolled,
  useScrollProgress,
  type Cell,
} from './shared';

const NAV_CONTROL = {
  color: 'var(--pz-text)',
  ['--ui-btn-hover' as string]: 'var(--pz-bg-2)',
} as CSSProperties;

function Chip({ tone, children }: { tone: ChipTone; children: React.ReactNode }) {
  return <span className={`pz-chip pz-chip-${tone}`}>{children}</span>;
}

function Arrow() {
  return <Icon name="arrow-right" size={16} strokeWidth={1.75} />;
}

/** The running header every chapter opens with: index, name, hairline. */
function ChapterHead({ index, name }: { index: string; name: string }) {
  return (
    <div className="sw-chapter-head" data-reveal>
      <span className="pz-mono">{index}</span>
      <span>{name}</span>
    </div>
  );
}

// ── Nav ──────────────────────────────────────────────────────────────────────

function Nav() {
  const { t } = useTranslation();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className="sw-nav" data-scrolled={scrolled} data-open={open}>
      <div className="sw-wrap sw-nav-inner">
        <Link href="/" className="sw-logo" aria-label={t('landing.aria.home')}>
          <PzLogo />
        </Link>
        <nav className="sw-nav-links" aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} className="sw-link">
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div className="sw-nav-right">
          <LanguageToggle variant="bare" style={NAV_CONTROL} />
          <ThemeToggle variant="bare" style={NAV_CONTROL} />
          <span className="sw-nav-sep" aria-hidden="true" />
          <Link href="/login" className="sw-link sw-hide-md">
            {t('landing.nav.signIn')}
          </Link>
          <Link href="/register" className="pz-btn pz-btn-ink pz-btn-sm sw-hide-sm">
            {t('landing.nav.getStarted')}
          </Link>
          <button
            type="button"
            className="sw-menu-btn"
            aria-expanded={open}
            aria-controls="sw-sheet"
            aria-label={open ? t('landing.aria.closeMenu') : t('landing.aria.openMenu')}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
      <div id="sw-sheet" className="sw-sheet" hidden={!open}>
        <nav aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s, i) => (
            <a key={s.href} href={s.href} onClick={() => setOpen(false)}>
              <span className="pz-mono">{String(i + 1).padStart(2, '0')}</span>
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div className="sw-sheet-foot">
          <Link href="/login" className="pz-btn pz-btn-line" onClick={() => setOpen(false)}>
            {t('landing.nav.signIn')}
          </Link>
          <Link href="/register" className="pz-btn pz-btn-ink" onClick={() => setOpen(false)}>
            {t('landing.nav.getStarted')}
          </Link>
        </div>
      </div>
    </header>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  const { t, format } = useTranslation();
  const L = useL();

  const fields: { labelKey: TranslationKey; value: string; wide?: boolean; select?: boolean }[] = [
    { labelKey: 'request.name', value: 'Lena Hoffmann' },
    { labelKey: 'request.email', value: 'lena@example.com' },
    { labelKey: 'request.date', value: format.dayMonthYearLong(SAMPLE.weddingDate) },
    { labelKey: 'request.type', value: t('leadEvent.WEDDING'), select: true },
    { labelKey: 'request.message', value: t('landing.book.messageValue'), wide: true },
  ];

  return (
    <section className="sw-hero" aria-labelledby="sw-hero-title">
      <div className="sw-wrap sw-hero-grid">
        <div className="sw-hero-copy">
          <h1 id="sw-hero-title" className="sw-h1">
            {t('landing.hero.title1')}
            <br />
            {t('landing.hero.title2pre')}
            <em className="pz-em">{t('landing.hero.title2accent')}</em>.
          </h1>
          <p className="sw-lede">{t('landing.hero.lede')}</p>
          <div className="sw-actions">
            <Link href="/register" className="pz-btn pz-btn-ink">
              {t('landing.hero.ctaPrimary')}
              <Arrow />
            </Link>
            <a href="#product" className="pz-textlink">
              {t('landing.hero.ctaSecondary')}
            </a>
          </div>
          <dl className="sw-facts">
            {FACTS.map((f) => (
              <div key={f.labelKey}>
                <dt className="pz-mono">{t(f.valueKey)}</dt>
                <dd>{t(f.labelKey)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="sw-stage" aria-label={t('landing.hero.artAria')}>
          {/* The studio's own booking page, as a client opens it. */}
          <div className="sw-window pz-ui" aria-hidden="true">
            <div className="pz-browser">
              <span />
              <span />
              <span />
              <em>studio-berg.fotolio.app</em>
            </div>
            <div className="sw-book">
              <div className="sw-book-cover">
                <Image
                  src={STOCK.embrace.src}
                  alt=""
                  fill
                  sizes="(max-width: 960px) 100vw, 560px"
                  priority
                />
                <p className="sw-book-name">Studio Berg</p>
                <p className="sw-book-tag">{t('landing.book.tagline')}</p>
              </div>
              <div className="sw-book-form">
                <div className="sw-book-title">{t('request.title')}</div>
                <div className="sw-book-grid">
                  {fields.map((f) => (
                    <div key={f.labelKey} className={f.wide ? 'sw-wide' : undefined}>
                      <span className="sw-book-label">{t(f.labelKey)}</span>
                      <span className="sw-book-input" data-select={f.select || undefined}>
                        {f.value}
                      </span>
                    </div>
                  ))}
                </div>
                <span className="sw-book-send">{t('request.send')}</span>
              </div>
            </div>
          </div>

          {/* What arrives on the photographer's side, moments later. */}
          <div className="sw-float sw-float-lead pz-ui" aria-hidden="true">
            <span className="sw-live" />
            <div>
              <div className="sw-float-k">{L('Neue Anfrage', 'New enquiry')}</div>
              <div className="sw-float-v">Lena Hoffmann · {t('landing.mock.type.wedding')}</div>
            </div>
            <Chip tone="solid">92</Chip>
          </div>

          <div className="sw-float sw-float-pay pz-ui" aria-hidden="true">
            <Icon name="check" size={14} strokeWidth={2.2} />
            <div>
              <div className="sw-float-k">{t('landing.hero.stepDeposit')}</div>
              <div className="sw-float-v pz-num">
                {format.eur(SAMPLE.depositCents)} {t('landing.hero.depositReceived')}
              </div>
            </div>
          </div>

          <div className="sw-float sw-float-gallery pz-ui" aria-hidden="true">
            <div className="sw-mini-cover">
              <Image src={STOCK_THUMB} alt="" fill sizes="200px" />
            </div>
            <div className="sw-mini-body">
              <div className="sw-float-v">Lena &amp; Kaan</div>
              <div className="sw-float-k pz-num">
                {t('landing.mock.photos', { count: format.number(SAMPLE.galleryPhotos) })}
              </div>
              <div className="sw-mini-dl">
                {t('landing.gallery.downloadAll')}
                <DownloadIcon />
              </div>
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}

// ── Formats ──────────────────────────────────────────────────────────────────

const FORMATS: { labelKey: TranslationKey; photo: StockPhoto; focus?: string }[] = [
  { labelKey: 'landing.formats.wedding', photo: STOCK.wedding },
  { labelKey: 'landing.formats.portrait', photo: STOCK.portrait },
  { labelKey: 'landing.formats.family', photo: STOCK.family },
  { labelKey: 'landing.formats.newborn', photo: STOCK.newborn },
  { labelKey: 'landing.formats.business', photo: STOCK.business, focus: 'center 25%' },
  { labelKey: 'landing.formats.couples', photo: STOCK.couples },
  { labelKey: 'landing.formats.event', photo: STOCK.event },
  { labelKey: 'landing.formats.reportage', photo: STOCK.reportage, focus: '20% center' },
];

function Formats() {
  const { t } = useTranslation();
  return (
    <section className="sw-formats" aria-labelledby="sw-formats-title">
      <div className="sw-wrap sw-formats-grid">
        <h2 id="sw-formats-title" className="sw-formats-title" data-reveal>
          {t('landing.formats.title')}
        </h2>
        <ul className="sw-formats-list">
          {FORMATS.map(({ labelKey, photo, focus }, i) => (
            <li key={labelKey} data-reveal style={{ transitionDelay: `${i * 40}ms` }}>
              <div className="sw-formats-frame">
                <Image
                  src={photo.src}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 40vw, 160px"
                  style={focus ? { objectPosition: focus } : undefined}
                />
              </div>
              <span>{t(labelKey)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ── 01 Enquiries — the large product screenshot ──────────────────────────────

function Enquiries() {
  const { t, format } = useTranslation();
  const L = useL();
  const lead = LEADS[0];
  const side: TranslationKey[] = [
    'nav.overview',
    'nav.bookings',
    'nav.leads',
    'nav.clients',
    'nav.contracts',
    'nav.galleries',
    'nav.reports',
  ];
  const budget = (b: (typeof LEADS)[number]['budget']) =>
    b.fromCents
      ? `${format.eur(b.fromCents)}–${format.eur(b.toCents)}`
      : t('landing.product.budgetUpTo', { amount: format.eur(b.toCents) });

  return (
    <section id="product" className="sw-chapter" aria-labelledby="sw-c1">
      <div className="sw-wrap">
        <ChapterHead index="01" name={L('Anfragen', 'Enquiries')} />
        <div className="sw-split sw-split-4-8">
          <div className="sw-copy" data-reveal>
            <h2 id="sw-c1" className="sw-h2">
              {L('Die Anfragen, die zählen, ', 'The enquiries worth answering, ')}
              <em className="pz-em">{L('zuerst', 'first')}</em>.
            </h2>
            <p className="sw-p">{t('landing.product.leadsText')}</p>
            <ul className="sw-ticks">
              <li>{t('landing.flow.enquiryText')}</li>
              <li>{L('Mit einem Klick zur Buchung.', 'One click turns it into a booking.')}</li>
            </ul>
          </div>

          <figure
            className="sw-app pz-ui"
            data-reveal
            aria-label={L('Der Lead-Eingang', 'The enquiry inbox')}
          >
            <aside className="sw-app-side" aria-hidden="true">
              <div className="sw-app-studio">Studio Berg</div>
              {side.map((k) => (
                <span key={k} data-active={k === 'nav.leads' || undefined}>
                  {t(k)}
                  {k === 'nav.leads' && <b>4</b>}
                </span>
              ))}
            </aside>
            <div className="sw-app-list" aria-hidden="true">
              <div className="sw-app-head">
                <span className="sw-app-title">{t('landing.mock.nav.leads')}</span>
                <span className="sw-app-filters">
                  <span data-on>{t('landing.product.filterActive', { count: '4' })}</span>
                  <span>{t('landing.product.filterBooked', { count: '9' })}</span>
                  <span>{t('landing.product.filterAll', { count: '21' })}</span>
                </span>
              </div>
              {LEADS.map((l, i) => (
                <div key={l.name} className="sw-app-row" data-selected={i === 0 || undefined}>
                  <div>
                    <div className="sw-strong">{l.name}</div>
                    <div className="sw-muted">
                      {t(l.typeKey)} ·{' '}
                      {l.date ? format.dayMonth(l.date) : t('landing.product.dateOpen')}
                    </div>
                  </div>
                  <Chip tone={l.score >= 80 ? 'solid' : l.score >= 50 ? 'blue' : 'grey'}>
                    {l.score}
                  </Chip>
                </div>
              ))}
            </div>
            <div className="sw-app-detail" aria-hidden="true">
              <div className="sw-app-detail-head">
                <div>
                  <div className="sw-detail-name">{lead.name}</div>
                  <div className="sw-muted">
                    {t(lead.typeKey)} · {lead.date ? format.dayMonthYearLong(lead.date) : ''}
                  </div>
                </div>
                <div className="sw-score">
                  <span className="pz-mono">{lead.score}</span>
                  <span>{t('landing.product.colScore')}</span>
                </div>
              </div>
              <dl className="sw-detail-dl">
                <div>
                  <dt>{t('landing.product.colBudget')}</dt>
                  <dd className="pz-num">{budget(lead.budget)}</dd>
                </div>
                <div>
                  <dt>{t('landing.product.colDate')}</dt>
                  <dd>{lead.date ? format.monthDayYear(lead.date) : '—'}</dd>
                </div>
              </dl>
              <p className="sw-detail-msg">
                {L(
                  '„Wir heiraten im September in Potsdam und suchen jemanden für den ganzen Tag – von den Vorbereitungen bis zum ersten Tanz. Haben Sie noch frei?“',
                  '“We are getting married in Potsdam in September and are looking for someone for the whole day — from getting ready to the first dance. Are you still free?”'
                )}
              </p>
              <div className="sw-detail-actions">
                <span className="sw-ui-btn sw-ui-btn-ink">{t('landing.product.convert')}</span>
                <span className="sw-ui-btn">{t('landing.product.reply')}</span>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}

// ── 02 Booking — split, picture first ────────────────────────────────────────

function Booking() {
  const { t, lang } = useTranslation();
  const L = useL();
  const days = Array.from({ length: 7 }, (_, i) => new Date(2026, 6, 6 + i));
  const wd = new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: 'short' });
  const month = new Intl.DateTimeFormat(INTL_LOCALE[lang], { month: 'long', year: 'numeric' });
  const hours = [9, 11, 13, 15, 17, 19];
  // [day index, start hour, end hour, label, emphasised]
  const events: [number, number, number, string, boolean][] = [
    [1, 10, 12, `Familie Meyer · ${t('landing.mock.type.family')}`, false],
    [3, 15, 16.5, `Tom K. · ${t('landing.mock.type.portrait')}`, false],
    [4, 9.5, 12, `Studio Weiß GmbH · ${t('landing.mock.type.business')}`, false],
    [6, 14, 20, `Lena & Kaan · ${t('landing.mock.type.wedding')}`, true],
  ];
  const top = (h: number) => `${((h - 9) / 11) * 100}%`;

  return (
    <section className="sw-chapter sw-chapter-tint" aria-labelledby="sw-c2">
      <div className="sw-wrap">
        <ChapterHead index="02" name={L('Buchung', 'Booking')} />
        <div className="sw-split sw-split-7-4">
          <figure
            className="sw-cal pz-ui"
            data-reveal
            aria-label={L('Kalender, Woche', 'Calendar, week view')}
          >
            <div className="sw-cal-head" aria-hidden="true">
              <span className="sw-app-title">{month.format(days[0])}</span>
              <span className="sw-app-filters">
                <span>{L('Monat', 'Month')}</span>
                <span data-on>{L('Woche', 'Week')}</span>
              </span>
            </div>
            <div className="sw-cal-grid" aria-hidden="true">
              <div className="sw-cal-hours">
                {hours.map((h) => (
                  <span
                    key={h}
                    className="pz-mono"
                    style={{ top: `calc(44px + (100% - 44px) * ${(h - 9) / 11})` }}
                  >
                    {String(h).padStart(2, '0')}:00
                  </span>
                ))}
              </div>
              {days.map((d, i) => (
                <div key={i} className="sw-cal-day">
                  <div className="sw-cal-dayhead">
                    <span>{wd.format(d)}</span>
                    <b className="pz-num">{d.getDate()}</b>
                  </div>
                  <div className="sw-cal-body">
                    {events
                      .filter((e) => e[0] === i)
                      .map((e) => (
                        <div
                          key={e[3]}
                          className="sw-cal-event"
                          data-em={e[4] || undefined}
                          style={{ top: top(e[1]), height: `${((e[2] - e[1]) / 11) * 100}%` }}
                        >
                          <span className="pz-mono">
                            {String(Math.floor(e[1])).padStart(2, '0')}:{e[1] % 1 ? '30' : '00'}
                          </span>
                          {e[3]}
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </figure>
          <div className="sw-copy" data-reveal>
            <h2 id="sw-c2" className="sw-h2">
              {L('Ihr Kunde wählt den Termin. ', 'Your client picks the slot. ')}
              <em className="pz-em">{L('Ihr Kalender', 'Your calendar')}</em>
              {L(' hat ihn sofort.', ' has it at once.')}
            </h2>
            <p className="sw-p">{t('landing.product.lede')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── 03 Contracts — one document, annotated in the margins ────────────────────

function Contracts() {
  const { t, format } = useTranslation();
  const L = useL();
  return (
    <section className="sw-chapter" aria-labelledby="sw-c3">
      <div className="sw-wrap">
        <ChapterHead index="03" name={L('Verträge', 'Contracts')} />
        <div className="sw-center" data-reveal>
          <h2 id="sw-c3" className="sw-h2">
            {L('Verträge, ', 'Contracts, ')}
            <em className="pz-em">{L('online unterschrieben', 'signed online')}</em>.
          </h2>
          <p className="sw-p">{t('landing.product.contractsText')}</p>
          <span className="sw-plan-tag">{L('Ab dem Pro-Tarif', 'From the Pro plan')}</span>
        </div>

        <div className="sw-doc-row">
          <ol className="sw-margin sw-margin-left" aria-hidden="true">
            <li data-reveal>
              <span className="pz-mono">a</span>
              {L(
                'Aus der Buchung erstellt — Daten, Paket, Honorar.',
                'Created from the booking — date, package, fee.'
              )}
            </li>
            <li data-reveal>
              <span className="pz-mono">b</span>
              {L('Per Link verschickt.', 'Sent as a link.')}
            </li>
          </ol>
          <figure
            className="sw-doc"
            data-reveal
            aria-label={L('Ein unterschriebener Vertrag', 'A signed contract')}
          >
            <div className="sw-doc-top">
              <span>Studio Berg</span>
              <span className="pz-mono">V-2026-018</span>
            </div>
            <h3 className="sw-doc-title">{L('Fotografievertrag', 'Photography agreement')}</h3>
            <p className="sw-doc-sub">
              {t('landing.product.contractWedding')} · {format.dayMonthYearLong(SAMPLE.weddingDate)}
            </p>
            {[
              L('§ 1 Leistungsumfang', '§ 1 Scope of work'),
              L('§ 2 Honorar und Zahlung', '§ 2 Fee and payment'),
              L('§ 3 Nutzungsrechte', '§ 3 Usage rights'),
            ].map((h, i) => (
              <div key={h} className="sw-doc-clause" aria-hidden="true">
                <b>{h}</b>
                <i style={{ width: '100%' }} />
                <i style={{ width: i === 1 ? '72%' : '94%' }} />
                <i style={{ width: i === 2 ? '58%' : '86%' }} />
              </div>
            ))}
            <div className="sw-doc-sign">
              <div>
                <span className="sw-doc-sig">Studio Berg</span>
                <span className="sw-muted">{L('Fotograf', 'Photographer')}</span>
              </div>
              <div>
                <span className="sw-doc-sig">Lena Hoffmann</span>
                <span className="sw-muted">{L('Kundin', 'Client')}</span>
              </div>
            </div>
            <div className="sw-doc-stamp">
              <Icon name="check" size={13} strokeWidth={2.4} />
              {t('landing.flow.contractData', { date: format.dayMonth(SAMPLE.contractSigned) })}
            </div>
          </figure>
          <ol className="sw-margin sw-margin-right" aria-hidden="true">
            <li data-reveal>
              <span className="pz-mono">c</span>
              {L(
                'Am Handy unterschrieben, ohne Ausdruck und Scan.',
                'Signed on a phone, no printing or scanning.'
              )}
            </li>
            <li data-reveal>
              <span className="pz-mono">d</span>
              {L('Als PDF bei der Buchung abgelegt.', 'Filed as a PDF with the booking.')}
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

// ── 04 Payments & invoices — the document and the ledger ────────────────────

function Payments() {
  const { t, format } = useTranslation();
  const L = useL();
  const total = 240_000;
  return (
    <section className="sw-chapter sw-chapter-tint" aria-labelledby="sw-c4">
      <div className="sw-wrap">
        <ChapterHead index="04" name={L('Zahlungen & Rechnungen', 'Payments & invoices')} />
        <div className="sw-split sw-split-6-5">
          <figure
            className="sw-invoice pz-ui"
            data-reveal
            aria-label={L('Eine Rechnung', 'An invoice')}
          >
            <div className="sw-inv-head">
              <div>
                <div className="sw-inv-studio">Studio Berg</div>
                <div className="sw-muted">Lindenstraße 4 · 14467 Potsdam</div>
              </div>
              <div className="sw-inv-no">
                <span>{L('Rechnung', 'Invoice')}</span>
                <b className="pz-mono">RE-2026-041</b>
              </div>
            </div>
            <div className="sw-inv-to">
              <span className="sw-muted">{L('An', 'To')}</span>
              Lena Hoffmann
            </div>
            <table className="sw-inv-table">
              <thead>
                <tr>
                  <th scope="col">{L('Leistung', 'Service')}</th>
                  <th scope="col" className="sw-end">
                    {t('landing.product.colAmount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    {t('landing.product.contractWedding')}
                    <span className="sw-muted">
                      {' '}
                      · {format.dayMonthYearLong(SAMPLE.weddingDate)}
                    </span>
                  </td>
                  <td className="sw-end pz-num">{format.eur(total)}</td>
                </tr>
                <tr className="sw-inv-paid">
                  <td>
                    {t('landing.product.payDepositSepa')} ·{' '}
                    {t('landing.product.statusReceived').toLowerCase()}
                  </td>
                  <td className="sw-end pz-num">−{format.eur(SAMPLE.depositCents)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td>{L('Offen', 'Outstanding')}</td>
                  <td className="sw-end pz-num">{format.eur(total - SAMPLE.depositCents)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="sw-inv-note">
              {L(
                'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.',
                'No VAT charged under § 19 UStG (small business).'
              )}
            </p>
          </figure>

          <div className="sw-copy" data-reveal>
            <h2 id="sw-c4" className="sw-h2">
              {L('Anzahlung, Rest, ', 'Deposit, balance, ')}
              <em className="pz-em">{L('Rechnung', 'invoice')}</em>.
            </h2>
            <p className="sw-p">
              {t('landing.product.paymentsText')} {t('landing.product.invoicesText')}
            </p>
            <ul className="sw-ledger" aria-label={t('landing.product.paymentsTitle')}>
              {PAYMENTS.map((p) => (
                <li key={`${p.name}-${p.typeKey}`}>
                  <span>
                    <b>{p.name}</b>
                    <span className="sw-muted">{t(p.typeKey)}</span>
                  </span>
                  <span className="pz-num">{format.eur(p.amountCents)}</span>
                  <Chip tone={p.tone}>
                    {t(p.status.key, { date: p.status.due ? format.dayMonth(p.status.due) : '' })}
                  </Chip>
                </li>
              ))}
            </ul>
            <p className="sw-small">{t('landing.pricing.feeNote').replace(/^\*\s*/, '')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── 05 Galleries — full width ────────────────────────────────────────────────

const GRID: { photo: StockPhoto; altKey: TranslationKey; span?: 'tall' | 'wide' }[] = [
  { photo: STOCK.rings, altKey: 'landing.gallery.alt.rings', span: 'wide' },
  { photo: STOCK.brideBouquet, altKey: 'landing.gallery.alt.brideBouquet', span: 'tall' },
  { photo: STOCK.dress, altKey: 'landing.gallery.alt.dress', span: 'tall' },
  { photo: STOCK.shoes, altKey: 'landing.gallery.alt.shoes' },
  { photo: STOCK.bouquet, altKey: 'landing.gallery.alt.bouquet' },
  { photo: STOCK.veil, altKey: 'landing.gallery.alt.veil' },
  { photo: STOCK.steps, altKey: 'landing.gallery.alt.steps' },
  { photo: STOCK.forest, altKey: 'landing.gallery.alt.forest', span: 'wide' },
];

function Galleries() {
  const { t, format } = useTranslation();
  const L = useL();
  return (
    <section id="galleries" className="sw-chapter sw-chapter-flush" aria-labelledby="sw-c5">
      <div className="sw-wrap">
        <ChapterHead index="05" name={L('Galerien', 'Galleries')} />
        <div className="sw-head-row" data-reveal>
          <h2 id="sw-c5" className="sw-h2">
            {t('landing.gallery.title')}
          </h2>
          <p className="sw-p">{t('landing.gallery.lede')}</p>
        </div>
      </div>

      <figure className="sw-gallery" aria-label={t('landing.gallery.aria')}>
        <div className="sw-gallery-cover">
          <Image src={STOCK.field.src} alt="" fill sizes="100vw" />
          <div className="sw-wrap sw-gallery-cover-text">
            <p className="sw-gallery-title">{t('landing.gallery.coverTitle')}</p>
            <p className="sw-gallery-by">{t('landing.gallery.byline')}</p>
          </div>
        </div>
        <div className="sw-wrap">
          <div className="sw-gallery-bar">
            <span className="pz-num">
              {t('landing.gallery.meta', {
                count: format.number(SAMPLE.galleryPhotos),
                date: format.dayMonthYearLong(SAMPLE.galleryOnlineUntil),
              })}
            </span>
            <span className="sw-gallery-dl" aria-hidden="true">
              {t('landing.gallery.downloadAll')}
              <DownloadIcon />
            </span>
          </div>
          <ul className="sw-gallery-grid">
            {GRID.map(({ photo, altKey, span }) => (
              <li key={photo.src} data-span={span} data-reveal>
                <Image src={photo.src} alt={t(altKey)} fill sizes="(max-width: 860px) 50vw, 25vw" />
              </li>
            ))}
          </ul>
        </div>
      </figure>
    </section>
  );
}

// ── 06 The client's side — text only ─────────────────────────────────────────

function ClientSide() {
  const { t } = useTranslation();
  const L = useL();
  const points: { k: string; title: string; text: string }[] = [
    { k: 'i', title: t('landing.gallery.linkTitle'), text: t('landing.gallery.linkText') },
    { k: 'ii', title: t('landing.gallery.zipTitle'), text: t('landing.gallery.zipText') },
    {
      k: 'iii',
      title: L('Erinnerung vor dem Ablauf', 'A reminder before it expires'),
      text: t('landing.faq.expiryA'),
    },
    { k: 'iv', title: t('landing.de.languagesTitle'), text: t('landing.de.languagesText') },
  ];
  return (
    <section className="sw-chapter" aria-labelledby="sw-c6">
      <div className="sw-wrap">
        <ChapterHead index="06" name={L('Für Ihre Kunden', 'For your clients')} />
        <p id="sw-c6" className="sw-statement" data-reveal>
          {L('Ihre Kunden brauchen ', 'Your clients need ')}
          <em className="pz-em">{L('kein Konto', 'no account')}</em>
          {L('. Nur einen Link — und ihre Bilder.', '. Just a link — and their pictures.')}
        </p>
        <ul className="sw-points">
          {points.map((p) => (
            <li key={p.k} data-reveal>
              <span className="pz-mono">{p.k}</span>
              <b>{p.title}</b>
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ── Workflow — scroll-linked horizontal timeline ─────────────────────────────

function Workflow() {
  const { t, format } = useTranslation();
  const ref = useScrollProgress<HTMLOListElement>({ start: 0.9, end: 0.45 });
  const steps: { title: TranslationKey; text: TranslationKey; data: string }[] = [
    {
      title: 'landing.flow.enquiryTitle',
      text: 'landing.flow.enquiryText',
      data: t('landing.flow.enquiryData'),
    },
    {
      title: 'landing.flow.bookingTitle',
      text: 'landing.flow.bookingText',
      data: t('landing.flow.bookingData', { date: format.dateTime(SAMPLE.shootAt) }),
    },
    {
      title: 'landing.flow.contractTitle',
      text: 'landing.flow.contractText',
      data: t('landing.flow.contractData', { date: format.dayMonth(SAMPLE.contractSigned) }),
    },
    {
      title: 'landing.flow.paymentTitle',
      text: 'landing.flow.paymentText',
      data: t('landing.flow.paymentData', { amount: format.eur(SAMPLE.depositCents) }),
    },
    {
      title: 'landing.flow.galleryTitle',
      text: 'landing.flow.galleryText',
      data: t('landing.flow.galleryData', { count: format.number(SAMPLE.galleryPhotos) }),
    },
  ];
  return (
    <section id="workflow" className="sw-workflow" aria-labelledby="sw-flow-title">
      <div className="sw-wrap">
        <h2 id="sw-flow-title" className="sw-h2 sw-flow-title" data-reveal>
          {t('landing.flow.title')}
        </h2>
        <ol ref={ref} className="sw-flow">
          <span className="sw-flow-line" aria-hidden="true" />
          {steps.map((s, i) => (
            <li key={s.title} data-step>
              <span className="sw-flow-stop" aria-hidden="true" />
              <span className="pz-mono sw-flow-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{t(s.title)}</h3>
              <p>{t(s.text)}</p>
              <span className="pz-mono sw-flow-data">{s.data}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── Germany ──────────────────────────────────────────────────────────────────

function Germany() {
  const { t } = useTranslation();
  const items: { term: string; title: TranslationKey; text: TranslationKey }[] = [
    { term: 'DSGVO', title: 'landing.de.dsgvoTitle', text: 'landing.de.dsgvoText' },
    { term: 'GoBD', title: 'landing.de.gobdTitle', text: 'landing.de.gobdText' },
    {
      term: '§\u00a019',
      title: 'landing.de.smallBusinessTitle',
      text: 'landing.de.smallBusinessText',
    },
    { term: 'DE / EN', title: 'landing.de.languagesTitle', text: 'landing.de.languagesText' },
  ];
  return (
    <section className="sw-germany" aria-labelledby="sw-de-title">
      <div className="sw-wrap">
        <h2 id="sw-de-title" className="sw-h2" data-reveal>
          {t('landing.de.title')}
        </h2>
        <dl className="sw-de">
          {items.map((it) => (
            <div key={it.term} data-reveal>
              <span className="sw-de-term">{it.term}</span>
              <dt>{t(it.title)}</dt>
              <dd>{t(it.text)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ── Pricing — a comparison table ─────────────────────────────────────────────

function CellView({ cell }: { cell: Cell }) {
  const L = useL();
  if (cell.kind === 'yes')
    return (
      <span className="sw-yes" aria-label={L('Enthalten', 'Included')}>
        <Icon name="check" size={15} strokeWidth={2} />
      </span>
    );
  if (cell.kind === 'no')
    return (
      <span className="sw-no" aria-label={L('Nicht enthalten', 'Not included')}>
        —
      </span>
    );
  if (cell.kind === 'soon') return <ComingSoon size="sm" />;
  return <span className="pz-num">{cell.text}</span>;
}

function Pricing() {
  const { t, format } = useTranslation();
  const L = useL();
  const { yearly, setYearly } = usePeriod();
  const rows = usePlanMatrix();
  const price = usePrice();
  const [mobilePlan, setMobilePlan] = useState(1);
  const eur = (e: number) => format.eur(e * 100);

  return (
    <section id="pricing" className="sw-pricing" aria-labelledby="sw-pricing-title">
      <div className="sw-wrap">
        <div className="sw-head-row" data-reveal>
          <div>
            <h2 id="sw-pricing-title" className="sw-h2">
              {t('landing.pricing.title')}
            </h2>
            <p className="sw-p">{t('landing.pricing.sub')}</p>
          </div>
          <div className="sw-period">
            <PeriodSwitch yearly={yearly} setYearly={setYearly} className="pz-seg" />
            <span className="sw-small">{t('landing.pricing.vatNote')}</span>
          </div>
        </div>

        {/* Phones: one plan at a time, picked here — the table's columns do not fit. */}
        <div className="sw-plan-pick pz-seg" role="tablist" aria-label={L('Tarif', 'Plan')}>
          {PLAN_TIERS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={mobilePlan === i}
              onClick={() => setMobilePlan(i)}
            >
              {p.tier}
            </button>
          ))}
        </div>

        <div
          className="sw-table"
          role="table"
          aria-label={t('landing.pricing.title')}
          data-mobile-plan={mobilePlan}
        >
          <div className="sw-tr sw-tr-head" role="row">
            <div role="columnheader" className="sw-th-label">
              <span className="sw-small">
                {L(
                  'Alle Tarife: 14 Tage kostenlos, ohne Kreditkarte.',
                  'Every plan: 14 days free, no credit card.'
                )}
              </span>
            </div>
            {PLAN_TIERS.map((plan, i) => {
              const p = price(yearly ? plan.yearly : plan.monthly);
              return (
                <div
                  key={plan.id}
                  role="columnheader"
                  className="sw-plan"
                  data-col={i}
                  data-highlighted={plan.highlighted || undefined}
                >
                  <div className="sw-plan-name">
                    {plan.tier}
                    {plan.highlighted && (
                      <span className="sw-rec">{t('landing.pricing.recommended')}</span>
                    )}
                  </div>
                  <div className="sw-price">
                    {p.symbolFirst && <small>{p.symbol}</small>}
                    <b>{p.value}</b>
                    {!p.symbolFirst && <small>{p.symbol}</small>}
                    <span>{t('landing.pricing.perMonth')}</span>
                  </div>
                  <div className="sw-billed">
                    {yearly ? (
                      <>
                        {t('landing.pricing.billedYearlyTotal', {
                          total: eur(Number(plan.yearly) * 12),
                        })}
                        <br />
                        {t('landing.pricing.insteadOf')} <s>{eur(Number(plan.monthly))}</s>
                      </>
                    ) : (
                      t('landing.pricing.billedMonthly')
                    )}
                  </div>
                  <Link
                    href={`/register?plan=${plan.id}&period=${yearly ? 'yearly' : 'monthly'}`}
                    className={`pz-btn pz-btn-block ${plan.highlighted ? 'pz-btn-ink' : 'pz-btn-line'}`}
                  >
                    {t('landing.pricing.choose', { plan: plan.tier })}
                  </Link>
                </div>
              );
            })}
          </div>
          {rows.map((r) => (
            <div key={r.id} className="sw-tr" role="row" data-reveal>
              <div role="rowheader" className="sw-th-label">
                {r.label}
                {r.footnote && <sup>*</sup>}
              </div>
              {r.cells.map((c, i) => (
                <div
                  key={i}
                  role="cell"
                  className="sw-td"
                  data-col={i}
                  data-highlighted={PLAN_TIERS[i].highlighted || undefined}
                >
                  <CellView cell={c} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="sw-small sw-footnote">{t('landing.pricing.feeNote')}</p>
      </div>
    </section>
  );
}

// ── FAQ ──────────────────────────────────────────────────────────────────────

const QUESTIONS: { q: TranslationKey; a: TranslationKey }[] = [
  { q: 'landing.faq.trialQ', a: 'landing.faq.trialA' },
  { q: 'landing.faq.cancelQ', a: 'landing.faq.cancelA' },
  { q: 'landing.faq.accountQ', a: 'landing.faq.accountA' },
  { q: 'landing.faq.expiryQ', a: 'landing.faq.expiryA' },
  { q: 'landing.faq.smallBusinessQ', a: 'landing.faq.smallBusinessA' },
];

function Faq() {
  const { t } = useTranslation();
  return (
    <section id="faq" className="sw-faq" aria-labelledby="sw-faq-title">
      <div className="sw-wrap sw-faq-grid">
        <h2 id="sw-faq-title" className="sw-h2" data-reveal>
          {t('landing.faq.title')}
        </h2>
        <div className="sw-faq-list">
          {QUESTIONS.map(({ q, a }, i) => (
            <details key={q}>
              <summary>
                <span className="pz-mono">{String(i + 1).padStart(2, '0')}</span>
                {t(q)}
                <i aria-hidden="true" />
              </summary>
              <p>{t(a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Closing + footer ─────────────────────────────────────────────────────────

function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  return (
    <footer className="sw-footer">
      <div className="sw-wrap">
        <div className="sw-close" data-reveal>
          <h2 className="sw-close-title">{t('landing.close.title')}</h2>
          <div className="sw-close-side">
            <p>{t('landing.close.text')}</p>
            <Link href="/register" className="pz-btn pz-btn-paper">
              {t('landing.close.cta')}
              <Arrow />
            </Link>
          </div>
        </div>
        <div className="sw-foot-grid">
          <div className="sw-foot-brand">
            <FotolioLogo theme="dark" variant="brand" showText />
            <p>{t('landing.footer.brandText')}</p>
          </div>
          <nav aria-label={t('landing.footer.product')}>
            <h3>{t('landing.footer.product')}</h3>
            {SECTIONS.map((s) => (
              <a key={s.href} href={s.href}>
                {t(s.labelKey)}
              </a>
            ))}
          </nav>
          <nav aria-label={t('landing.footer.account')}>
            <h3>{t('landing.footer.account')}</h3>
            <Link href="/login">{t('landing.nav.signIn')}</Link>
            <Link href="/register">{t('landing.nav.getStarted')}</Link>
            <Link href="/customer/auth/login">{t('landing.nav.clientSignIn')}</Link>
          </nav>
          <nav aria-label={t('landing.footer.legal')}>
            <h3>{t('landing.footer.legal')}</h3>
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
            <Link href="/agb">AGB</Link>
          </nav>
        </div>
        <div className="sw-foot-bottom">
          <span>{t('landing.footer.rights', { year: String(year) })}</span>
          <span className="pz-mono">DE · EN</span>
        </div>
      </div>
    </footer>
  );
}

export function VariantSwiss() {
  const { t } = useTranslation();
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`pz-root sw ${lpFontClasses} ${pzSerif.variable}`}>
      <a href="#main" className="pz-skip">
        {t('landing.aria.skip')}
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Formats />
        <Enquiries />
        <Booking />
        <Contracts />
        <Payments />
        <Galleries />
        <ClientSide />
        <Workflow />
        <Germany />
        <Pricing />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
