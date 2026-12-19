'use client';

// PROTOTYPE — throwaway. Variant "chapters": the same brief, structured
// differently. A quiet hero around the studio's booking page (two layouts);
// the five workflow steps become a sticky horizontal index that drives the
// whole product story below it (scroll-linked progress, one chapter per step);
// the serif leads the headlines; pricing as three aligned plan columns.

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ComingSoon } from '@/components/ComingSoon';
import { Icon } from '@/components/Icon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { INTL_LOCALE, useTranslation, type TranslationKey } from '@/lib/i18n';
import { PLAN_TIERS } from '@/lib/plans';
import { lpFontClasses } from '../fonts';
import { INVOICES, LEADS, PAYMENTS, PAYMENTS_RECEIVED_CENTS, SAMPLE, type ChipTone } from '../mock';
import { SECTIONS } from '../Nav';
import { DownloadIcon } from '../parts';
import { STOCK, type StockPhoto } from '../stock';
import {
  PeriodSwitch,
  PzLogo,
  pzSerif,
  useL,
  usePeriod,
  usePrice,
  useReveal,
  useScrolled,
  useScrollProgress,
} from './shared';

const NAV_CONTROL = {
  color: 'var(--pz-text)',
  ['--ui-btn-hover' as string]: 'var(--pz-bg-2)',
} as CSSProperties;

function Chip({ tone, children }: { tone: ChipTone; children: React.ReactNode }) {
  return <span className={`pz-chip pz-chip-${tone}`}>{children}</span>;
}

// ── Nav ──────────────────────────────────────────────────────────────────────

function Nav() {
  const { t } = useTranslation();
  const L = useL();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  // The hero carries the same ask. While its button is on screen the nav's
  // stays folded away, so the first view never shows the offer twice.
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  useEffect(() => {
    const el = document.getElementById('ch-hero-cta');
    if (!el) {
      setHeroCtaInView(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), {
      rootMargin: '-64px 0px 0px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="ch-nav" data-scrolled={scrolled || open}>
      <div className="ch-nav-inner">
        <Link href="/" className="ch-logo" aria-label={t('landing.aria.home')}>
          <PzLogo />
        </Link>
        <nav className="ch-nav-links" aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href}>
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div className="ch-nav-right">
          <LanguageToggle variant="bare" style={NAV_CONTROL} />
          <ThemeToggle variant="bare" style={NAV_CONTROL} />
          <Link href="/login" className="ch-signin">
            {t('landing.nav.signIn')}
          </Link>
          <span className="ch-nav-cta" data-folded={heroCtaInView}>
            <span>
              <Link
                href="/register"
                className="pz-btn pz-btn-olive pz-btn-sm"
                tabIndex={heroCtaInView ? -1 : undefined}
              >
                {t('landing.nav.getStarted')}
              </Link>
            </span>
          </span>
          <button
            type="button"
            className="ch-menu-btn"
            aria-expanded={open}
            aria-controls="ch-menu"
            aria-label={open ? t('landing.aria.closeMenu') : t('landing.aria.openMenu')}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? '×' : L('Menü', 'Menu')}
          </button>
        </div>
      </div>
      <div id="ch-menu" className="ch-menu" hidden={!open}>
        <nav aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} onClick={() => setOpen(false)}>
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div>
          <Link href="/login" onClick={() => setOpen(false)}>
            {t('landing.nav.signIn')}
          </Link>
          <Link href="/register" className="pz-btn pz-btn-olive" onClick={() => setOpen(false)}>
            {t('landing.nav.getStarted')}
          </Link>
        </div>
      </div>
    </header>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────
// One message, one ask, one picture. The picture is the studio's own booking
// page — the real form's fields and `request.*` labels — framed as a browser
// window so it reads as the product, not as a second form on this page.
// Two layouts to compare: "centered" (headline over the page) and "split"
// (headline beside it).

export type HeroLayout = 'centered' | 'split';

function BookingPage() {
  const { t, format } = useTranslation();
  const fields: { labelKey: TranslationKey; value: string; wide?: boolean; select?: boolean }[] = [
    { labelKey: 'request.name', value: 'Lena Hoffmann' },
    { labelKey: 'request.email', value: 'lena@example.com' },
    { labelKey: 'request.date', value: format.dayMonthYearLong(SAMPLE.weddingDate) },
    { labelKey: 'request.type', value: t('leadEvent.WEDDING'), select: true },
    { labelKey: 'request.message', value: t('landing.book.messageValue'), wide: true },
  ];
  return (
    <div className="ch-site pz-ui" aria-hidden="true">
      <div className="pz-browser">
        <span />
        <span />
        <span />
        <em>studio-berg.fotolio.app</em>
      </div>
      <div className="ch-site-body">
        <div className="ch-site-cover">
          <Image
            src={STOCK.embrace.src}
            alt=""
            fill
            priority
            sizes="(max-width: 960px) 45vw, 520px"
          />
        </div>
        <div className="ch-site-form">
          <p className="ch-site-name">Studio Berg</p>
          <p className="ch-site-tagline">{t('landing.book.tagline')}</p>
          <p className="ch-site-title">{t('request.title')}</p>
          <div className="ch-site-grid">
            {fields.map((f) => (
              <div key={f.labelKey} className={f.wide ? 'ch-wide' : undefined}>
                <span className="ch-site-label">{t(f.labelKey)}</span>
                <span className="ch-site-input" data-select={f.select || undefined}>
                  {f.value}
                </span>
              </div>
            ))}
          </div>
          <span className="ch-site-send">{t('request.send')}</span>
        </div>
      </div>
    </div>
  );
}

function Hero({ layout }: { layout: HeroLayout }) {
  const { t } = useTranslation();
  return (
    <section className="ch-wrap ch-hero" data-layout={layout} aria-labelledby="ch-hero-title">
      <div className="ch-hero-copy">
        <h1 id="ch-hero-title" className="ch-h1">
          <span>{t('landing.hero.title1')}</span>
          <span className="ch-h1-italic">
            {t('landing.hero.title2pre')}
            <span className="ch-accent">{t('landing.hero.title2accent')}</span>.
          </span>
        </h1>
        <p className="ch-lede">{t('landing.hero.lede')}</p>
        <div className="ch-actions">
          <Link id="ch-hero-cta" href="/register" className="pz-btn pz-btn-olive">
            {t('landing.hero.ctaPrimary')}
            <Icon name="arrow-right" size={16} strokeWidth={1.75} />
          </Link>
          <a href="#product" className="pz-textlink">
            {t('landing.hero.ctaSecondary')}
          </a>
        </div>
      </div>
      <figure className="ch-hero-art" aria-label={t('landing.hero.artAria')}>
        <BookingPage />
      </figure>
    </section>
  );
}

// ── The five chapters, with the sticky index ─────────────────────────────────

type ChapterDef = {
  id: string;
  title: TranslationKey;
  text: TranslationKey;
  data: string;
};

function useChapters(): ChapterDef[] {
  const { t, format } = useTranslation();
  return [
    {
      id: 'ch-enquiry',
      title: 'landing.flow.enquiryTitle',
      text: 'landing.flow.enquiryText',
      data: t('landing.flow.enquiryData'),
    },
    {
      id: 'ch-booking',
      title: 'landing.flow.bookingTitle',
      text: 'landing.flow.bookingText',
      data: t('landing.flow.bookingData', { date: format.dateTime(SAMPLE.shootAt) }),
    },
    {
      id: 'ch-contract',
      title: 'landing.flow.contractTitle',
      text: 'landing.flow.contractText',
      data: t('landing.flow.contractData', { date: format.dayMonth(SAMPLE.contractSigned) }),
    },
    {
      id: 'ch-payment',
      title: 'landing.flow.paymentTitle',
      text: 'landing.flow.paymentText',
      data: t('landing.flow.paymentData', { amount: format.eur(SAMPLE.depositCents) }),
    },
    {
      id: 'galleries',
      title: 'landing.flow.galleryTitle',
      text: 'landing.flow.galleryText',
      data: t('landing.flow.galleryData', { count: format.number(SAMPLE.galleryPhotos) }),
    },
  ];
}

function Story() {
  const { t } = useTranslation();
  const L = useL();
  const chapters = useChapters();
  const [active, setActive] = useState(0);
  const wrapRef = useScrollProgress<HTMLDivElement>({ start: 0.6, end: 0.6 });
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  // The chapter crossing the middle of the viewport is the one being read.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    chapterRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const lede: Record<string, string> = {
    'ch-enquiry': t('landing.product.leadsText'),
    'ch-booking': L(
      'Ihre freien Zeiten stehen auf Ihrer Buchungsseite. Was gebucht ist, steht in Ihrem Kalender — mit Kunde, Anlass und allem, was danach kommt.',
      'Your free times are on your booking page. What gets booked is in your calendar — with the client, the occasion and everything that follows.'
    ),
    'ch-contract': t('landing.product.contractsText'),
    'ch-payment': `${t('landing.product.paymentsText')} ${t('landing.product.invoicesText')}`,
    galleries: t('landing.gallery.lede'),
  };
  const heads: Record<string, [string, string]> = {
    'ch-enquiry': [L('Die guten Anfragen ', 'The good enquiries '), L('zuerst.', 'first.')],
    'ch-booking': [L('Der Termin trägt sich ', 'The date books '), L('selbst ein.', 'itself.')],
    'ch-contract': [L('Unterschrieben, ', 'Signed, '), L('ohne Drucker.', 'no printer.')],
    'ch-payment': [L('Bezahlt, ', 'Paid, '), L('und verbucht.', 'and on the books.')],
    galleries: [L('Bilder, die ', 'Pictures that '), L('ankommen.', 'arrive.')],
  };

  return (
    <section id="product" className="ch-story" aria-labelledby="ch-story-title">
      <div className="ch-wrap ch-story-intro" data-reveal>
        <h2 id="ch-story-title" className="ch-h2">
          {t('landing.flow.title')}
        </h2>
        <p className="ch-p">{t('landing.product.lede')}</p>
      </div>

      <div ref={wrapRef} id="workflow" className="ch-story-body">
        <nav className="ch-index" aria-label={t('landing.flow.title')}>
          <ol className="ch-wrap">
            {chapters.map((c, i) => (
              <li
                key={c.id}
                data-active={active === i || undefined}
                data-done={i < active || undefined}
              >
                <a href={`#${c.id}`} aria-current={active === i ? 'step' : undefined}>
                  <span className="pz-mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ch-index-name">{t(c.title)}</span>
                </a>
              </li>
            ))}
          </ol>
          <span className="ch-index-line" aria-hidden="true" />
        </nav>

        {chapters.map((c, i) => (
          <article
            key={c.id}
            id={c.id}
            ref={(el) => {
              chapterRefs.current[i] = el;
            }}
            data-index={i}
            className="ch-chapter"
            aria-labelledby={`${c.id}-t`}
            data-wide={c.id === 'galleries' || undefined}
          >
            <div className="ch-wrap ch-chapter-grid">
              <div className="ch-chapter-text">
                <span className="ch-num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 id={`${c.id}-t`} className="ch-h3">
                  <span className="ch-step-name">{t(c.title)}</span>
                  {heads[c.id][0]}
                  <em>{heads[c.id][1]}</em>
                </h3>
                <p className="ch-p">{lede[c.id]}</p>
                <span className="ch-data pz-mono">{c.data}</span>
              </div>
              <div className="ch-chapter-visual" data-reveal>
                {i === 0 && <EnquiryVisual />}
                {i === 1 && <BookingVisual />}
                {i === 2 && <ContractVisual />}
                {i === 3 && <PaymentVisual />}
                {i === 4 && <GalleryVisual />}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function EnquiryVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="ch-panel pz-ui" aria-label={t('landing.product.leadsTitle')}>
      <div className="ch-panel-head" aria-hidden="true">
        <b>{t('landing.mock.nav.leads')}</b>
        <span className="ch-tabs">
          <span data-on>{t('landing.product.filterActive', { count: '4' })}</span>
          <span>{t('landing.product.filterBooked', { count: '9' })}</span>
          <span>{t('landing.product.filterAll', { count: '21' })}</span>
        </span>
      </div>
      <ul className="ch-leads" aria-hidden="true">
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
              <div className="ch-score">
                <i style={{ ['--s' as string]: l.score / 100 }} />
                <span className="pz-mono">{l.score}</span>
              </div>
            </li>
          ))}
      </ul>
      <div className="ch-panel-foot" aria-hidden="true">
        <span className="ch-ui-btn ch-ui-btn-ink">{t('landing.product.convert')}</span>
        <span className="ch-ui-btn">{t('landing.product.reply')}</span>
      </div>
    </figure>
  );
}

function BookingVisual() {
  const { t, lang } = useTranslation();
  const L = useL();
  const loc = INTL_LOCALE[lang];
  const first = new Date(2026, 6, 1);
  const lead = (first.getDay() + 6) % 7; // Monday-first offset
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const booked: Record<number, string> = {
    4: t('landing.mock.type.portrait'),
    7: t('landing.mock.type.family'),
    10: t('landing.mock.type.business'),
    18: t('landing.mock.type.portrait'),
    25: t('landing.mock.type.wedding'),
  };
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(loc, { weekday: 'narrow' }).format(new Date(2026, 6, 6 + i))
  );
  const detail = new Intl.DateTimeFormat(loc, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(SAMPLE.shootAt);
  const time = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit' }).format(
    SAMPLE.shootAt
  );
  return (
    <figure className="ch-month pz-ui" aria-label={L('Kalender, Juli', 'Calendar, July')}>
      <div className="ch-panel-head" aria-hidden="true">
        <b>{new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(first)}</b>
        <span className="ch-tabs">
          <span data-on>{L('Monat', 'Month')}</span>
          <span>{L('Woche', 'Week')}</span>
        </span>
      </div>
      <div className="ch-month-grid" aria-hidden="true">
        {weekdays.map((w, i) => (
          <span key={i} className="ch-month-wd">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {days.map((d) => (
          <span
            key={d}
            className="ch-month-day"
            data-booked={booked[d] ? true : undefined}
            data-new={d === 12 || undefined}
          >
            <b className="pz-num">{d}</b>
            {booked[d] && <i>{booked[d]}</i>}
            {d === 12 && <i>Lena &amp; Kaan</i>}
          </span>
        ))}
      </div>
      <div className="ch-pop pz-ui" aria-hidden="true">
        <span className="ch-pop-k">{L('Neu gebucht', 'Just booked')}</span>
        <b>Lena &amp; Kaan · {t('landing.mock.type.wedding')}</b>
        <span className="pz-num">
          {detail} · {time}
        </span>
      </div>
    </figure>
  );
}

function ContractVisual() {
  const { t } = useTranslation();
  return (
    <figure className="ch-phone-row" aria-label={t('landing.product.contractsTitle')}>
      <div className="ch-phone" aria-hidden="true">
        <div className="ch-phone-notch" />
        <div className="ch-phone-screen">
          <span className="ch-phone-from">{t('contracts.sign.from', { name: 'Studio Berg' })}</span>
          <b className="ch-phone-title">{t('landing.product.contractWedding')}</b>
          <div className="ch-phone-lines">
            {[100, 100, 70, 0, 100, 92, 100, 64, 0, 100, 86, 100, 58].map((w, i) =>
              w ? <i key={i} style={{ width: `${w}%` }} /> : <br key={i} />
            )}
          </div>
          <div className="ch-phone-sign">
            <span>{t('contracts.sign.heading')}</span>
            <span className="ch-phone-label">{t('contracts.sign.nameLabel')}</span>
            <span className="ch-phone-input">Lena Hoffmann</span>
            <span className="ch-phone-check">
              <Icon name="check" size={11} strokeWidth={2.6} />
              {t('contracts.sign.agree')}
            </span>
            <span className="ch-phone-btn">{t('contracts.sign.submit')}</span>
          </div>
        </div>
      </div>
      <div className="ch-contract-list pz-ui" aria-hidden="true">
        {[
          ['Lena & Kaan', 'landing.product.statusSigned', 'green'],
          ['Sophie & Luca', 'landing.product.statusSigned', 'green'],
          ['Familie Meyer', 'landing.product.statusSent', 'amber'],
          ['Julia T.', 'landing.product.statusDraft', 'grey'],
        ].map(([name, key, tone]) => (
          <div key={name}>
            <b>{name}</b>
            <Chip tone={tone as ChipTone}>{t(key as TranslationKey)}</Chip>
          </div>
        ))}
      </div>
    </figure>
  );
}

function PaymentVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="ch-stack" aria-label={t('landing.product.paymentsTitle')}>
      <div className="ch-panel pz-ui" aria-hidden="true">
        <div className="ch-panel-head">
          <b>{t('landing.product.paymentsTitle')}</b>
          <span className="ch-muted pz-num">
            {t('landing.product.paymentsSummary', { amount: format.eur(PAYMENTS_RECEIVED_CENTS) })}
          </span>
        </div>
        <ul className="ch-rows">
          {PAYMENTS.map((p) => (
            <li key={`${p.name}-${p.typeKey}`}>
              <span>
                <b>{p.name}</b>
                <span className="ch-muted">{t(p.typeKey)}</span>
              </span>
              <span className="pz-num">{format.eur(p.amountCents)}</span>
              <Chip tone={p.tone}>
                {t(p.status.key, { date: p.status.due ? format.dayMonth(p.status.due) : '' })}
              </Chip>
            </li>
          ))}
        </ul>
      </div>
      <div className="ch-panel ch-panel-offset pz-ui" aria-hidden="true">
        <div className="ch-panel-head">
          <b>{t('landing.product.invoicesTitle')}</b>
          <span className="ch-ui-btn">{t('landing.product.newInvoice')}</span>
        </div>
        <ul className="ch-rows">
          {INVOICES.slice(0, 3).map((inv) => (
            <li key={inv.number}>
              <span>
                <b className="pz-mono">{inv.number}</b>
                <span className="ch-muted">{inv.name}</span>
              </span>
              <span className="pz-num">{format.eur(inv.amountCents)}</span>
              <Chip tone={inv.tone}>{t(inv.statusKey)}</Chip>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

const GRID: { photo: StockPhoto; altKey: TranslationKey }[] = [
  { photo: STOCK.rings, altKey: 'landing.gallery.alt.rings' },
  { photo: STOCK.brideBouquet, altKey: 'landing.gallery.alt.brideBouquet' },
  { photo: STOCK.dress, altKey: 'landing.gallery.alt.dress' },
  { photo: STOCK.shoes, altKey: 'landing.gallery.alt.shoes' },
  { photo: STOCK.bouquet, altKey: 'landing.gallery.alt.bouquet' },
  { photo: STOCK.steps, altKey: 'landing.gallery.alt.steps' },
];

function GalleryVisual() {
  const { t, format } = useTranslation();
  return (
    <figure className="ch-gallery pz-ui" aria-label={t('landing.gallery.aria')}>
      <div className="pz-browser" aria-hidden="true">
        <span />
        <span />
        <span />
        <em>studio-berg.fotolio.app/g/lena-kaan</em>
      </div>
      <div className="ch-gallery-cover">
        <Image src={STOCK.field.src} alt="" fill sizes="(max-width: 960px) 100vw, 60vw" />
        <p>{t('landing.gallery.coverTitle')}</p>
      </div>
      <div className="ch-gallery-bar">
        <span className="pz-num">
          {t('landing.gallery.meta', {
            count: format.number(SAMPLE.galleryPhotos),
            date: format.dayMonthYearLong(SAMPLE.galleryOnlineUntil),
          })}
        </span>
        <span className="ch-gallery-dl" aria-hidden="true">
          {t('landing.gallery.downloadAll')}
          <DownloadIcon />
        </span>
      </div>
      <ul className="ch-gallery-grid">
        {GRID.map(({ photo, altKey }) => (
          <li key={photo.src}>
            <Image src={photo.src} alt={t(altKey)} fill sizes="(max-width: 960px) 33vw, 20vw" />
          </li>
        ))}
      </ul>
    </figure>
  );
}

// ── For the client — photograph and three lines ──────────────────────────────

function ClientSide() {
  const { t } = useTranslation();
  const L = useL();
  return (
    <section className="ch-client" aria-labelledby="ch-client-title">
      <div className="ch-wrap ch-client-grid">
        <div className="ch-client-photo" data-reveal>
          <Image
            src={STOCK.veil.src}
            alt={t('landing.gallery.alt.veil')}
            fill
            sizes="(max-width: 960px) 100vw, 40vw"
          />
        </div>
        <div className="ch-client-copy" data-reveal>
          <h2 id="ch-client-title" className="ch-h2">
            {L('Für Ihre Kunden: ', 'For your clients: ')}
            <em>{L('ein Link, kein Konto.', 'one link, no account.')}</em>
          </h2>
          <dl className="ch-client-list">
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

// ── Germany — the heading beside a two-by-two sheet of the four terms ────────

function Germany() {
  const { t } = useTranslation();
  const rows: { term: string; title: TranslationKey; text: TranslationKey }[] = [
    { term: 'DSGVO', title: 'landing.de.dsgvoTitle', text: 'landing.de.dsgvoText' },
    { term: 'GoBD', title: 'landing.de.gobdTitle', text: 'landing.de.gobdText' },
    {
      term: '§\u00a019 UStG',
      title: 'landing.de.smallBusinessTitle',
      text: 'landing.de.smallBusinessText',
    },
    { term: 'DE · EN', title: 'landing.de.languagesTitle', text: 'landing.de.languagesText' },
  ];
  return (
    <section className="ch-germany" aria-labelledby="ch-de-title">
      <div className="ch-wrap ch-de-grid">
        <h2 id="ch-de-title" className="ch-de-title" data-reveal>
          {t('landing.de.title')}
        </h2>
        <dl className="ch-de" data-reveal>
          {rows.map((r) => (
            <div key={r.term}>
              {/* The term sits inside the dt: a dl's div may hold only dt and dd. */}
              <dt>
                <span className="ch-de-term" aria-hidden="true">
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

// ── Pricing — three plan columns on one baseline grid ────────────────────────

const INHERITS = new Set<TranslationKey>([
  'landing.price.f.everythingStarter',
  'landing.price.f.everythingPro',
]);

function Pricing() {
  const { t, format } = useTranslation();
  const { yearly, setYearly } = usePeriod();
  const price = usePrice();
  const eur = (e: number) => format.eur(e * 100);
  return (
    <section id="pricing" className="ch-pricing" aria-labelledby="ch-pricing-title">
      <div className="ch-wrap">
        <div className="ch-pricing-head" data-reveal>
          <div>
            <h2 id="ch-pricing-title" className="ch-h2">
              {t('landing.pricing.title')}
            </h2>
            <p className="ch-p">{t('landing.pricing.sub')}</p>
          </div>
          <div className="ch-period">
            <PeriodSwitch yearly={yearly} setYearly={setYearly} className="pz-seg" />
            <span className="ch-small">{t('landing.pricing.vatNote')}</span>
          </div>
        </div>
        <ol className="ch-plans" data-reveal>
          {PLAN_TIERS.map((plan) => {
            const p = price(yearly ? plan.yearly : plan.monthly);
            const inherits = plan.features.find((f) => INHERITS.has(f.labelKey));
            const own = plan.features.filter((f) => !INHERITS.has(f.labelKey));
            const cur = <span className="ch-cur">{p.symbol}</span>;
            return (
              <li
                key={plan.id}
                className="ch-plan"
                data-highlighted={plan.highlighted || undefined}
              >
                <div className="ch-plan-head">
                  <h3>{plan.tier}</h3>
                  {plan.highlighted && (
                    <span className="ch-rec">{t('landing.pricing.recommended')}</span>
                  )}
                </div>
                <div className="ch-plan-price">
                  <p>
                    <span className="ch-figure">
                      {p.symbolFirst && cur}
                      {p.value}
                      {!p.symbolFirst && cur}
                    </span>
                    <span className="ch-per">{t('landing.pricing.perMonth')}</span>
                  </p>
                  <p className="ch-small">
                    {yearly ? (
                      <>
                        {t('landing.pricing.billedYearlyTotal', {
                          total: eur(Number(plan.yearly) * 12),
                        })}{' '}
                        · {t('landing.pricing.insteadOf')} <s>{eur(Number(plan.monthly))}</s>
                      </>
                    ) : (
                      t('landing.pricing.billedMonthly')
                    )}
                  </p>
                </div>
                <Link
                  href={`/register?plan=${plan.id}&period=${yearly ? 'yearly' : 'monthly'}`}
                  className={`pz-btn pz-btn-block ${plan.highlighted ? 'pz-btn-olive' : 'pz-btn-line'}`}
                >
                  {t('landing.pricing.choose', { plan: plan.tier })}
                </Link>
                <div className="ch-plan-feats">
                  {inherits && <p>{t(inherits.labelKey)}</p>}
                  <ul>
                    {own.map((f) => (
                      <li key={f.labelKey} data-soon={f.soon || undefined}>
                        <Icon name="check" size={14} strokeWidth={1.75} />
                        <span>
                          {t(f.labelKey)}
                          {f.footnote && <sup>*</sup>}
                          {f.soon && (
                            <>
                              {' '}
                              <ComingSoon size="sm" />
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="ch-small ch-footnote">{t('landing.pricing.feeNote')}</p>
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
    <section id="faq" className="ch-faq" aria-labelledby="ch-faq-title">
      <div className="ch-faq-inner">
        <h2 id="ch-faq-title" className="ch-h2" data-reveal>
          {t('landing.faq.title')}
        </h2>
        <div className="ch-faq-list">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q}>
              <summary>{t(q)}</summary>
              <p>{t(a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Closing: one photograph, one ask; then a quiet footer ────────────────────

function Closing() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  return (
    <>
      <section className="ch-close" aria-labelledby="ch-close-title">
        <Image src={STOCK.sparks.src} alt="" fill sizes="100vw" />
        <div className="ch-close-inner" data-reveal>
          <h2 id="ch-close-title">{t('landing.close.title')}</h2>
          <p>{t('landing.close.text')}</p>
          <Link href="/register" className="pz-btn pz-btn-paper">
            {t('landing.close.cta')}
            <Icon name="arrow-right" size={16} strokeWidth={1.75} />
          </Link>
        </div>
      </section>
      <footer className="ch-footer">
        <div className="ch-wrap ch-footer-grid">
          <div className="ch-footer-brand">
            <PzLogo />
            <p>{t('landing.footer.brandText')}</p>
          </div>
          <nav aria-label={t('landing.footer.product')}>
            {SECTIONS.map((s) => (
              <a key={s.href} href={s.href}>
                {t(s.labelKey)}
              </a>
            ))}
          </nav>
          <nav aria-label={t('landing.footer.account')}>
            <Link href="/login">{t('landing.nav.signIn')}</Link>
            <Link href="/register">{t('landing.nav.getStarted')}</Link>
            <Link href="/customer/auth/login">{t('landing.nav.clientSignIn')}</Link>
          </nav>
          <nav aria-label={t('landing.footer.legal')}>
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
            <Link href="/agb">AGB</Link>
          </nav>
        </div>
        <div className="ch-wrap ch-footer-bottom">
          <span>{t('landing.footer.rights', { year: String(year) })}</span>
        </div>
      </footer>
    </>
  );
}

export function VariantChapters({
  hero = 'centered',
  dots = 'band',
  ground = 'paper',
}: {
  hero?: HeroLayout;
  /** Where the dot grid goes: only the hero's band, or the whole page. */
  dots?: 'band' | 'page';
  /** The light theme's ground: the prompt's warm paper, or a warm light grey. */
  ground?: 'paper' | 'gray';
}) {
  const { t } = useTranslation();
  const ref = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`pz-root ch ${lpFontClasses} ${pzSerif.variable}`}
      data-dots={dots}
      data-ground={ground}
    >
      <a href="#main" className="pz-skip">
        {t('landing.aria.skip')}
      </a>
      <Nav />
      <main id="main">
        <Hero layout={hero} />
        <Story />
        <ClientSide />
        <Germany />
        <Pricing />
        <Faq />
      </main>
      <Closing />
    </div>
  );
}
