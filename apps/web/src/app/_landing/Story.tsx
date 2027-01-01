'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from '@/lib/i18n';
import { SAMPLE } from './mock';
import {
  BookingVisual,
  ContractVisual,
  EnquiryVisual,
  GalleryVisual,
  PaymentVisual,
} from './StoryVisuals';

type Chapter = {
  /** The anchor; the gallery's is the nav's `#galleries`. */
  id: string;
  step: string;
  head: string;
  headEm: string;
  text: string;
  /** One fact from the sample booking, in the data face. */
  data: string;
  /** The gallery's picture runs wider than the text column. */
  wide?: boolean;
  Visual: () => ReactElement;
};

const stepNumber = (i: number) => String(i + 1).padStart(2, '0');

function useChapters(): Chapter[] {
  const { t, format } = useTranslation();
  return [
    {
      id: 'step-enquiry',
      step: t('landing.flow.enquiryTitle'),
      head: t('landing.story.enquiryHead'),
      headEm: t('landing.story.enquiryHeadEm'),
      text: t('landing.product.leadsText'),
      data: t('landing.flow.enquiryData'),
      Visual: EnquiryVisual,
    },
    {
      id: 'step-booking',
      step: t('landing.flow.bookingTitle'),
      head: t('landing.story.bookingHead'),
      headEm: t('landing.story.bookingHeadEm'),
      text: t('landing.story.bookingText'),
      data: t('landing.flow.bookingData', { date: format.dateTime(SAMPLE.shootAt) }),
      Visual: BookingVisual,
    },
    {
      id: 'step-contract',
      step: t('landing.flow.contractTitle'),
      head: t('landing.story.contractHead'),
      headEm: t('landing.story.contractHeadEm'),
      text: t('landing.product.contractsText'),
      data: t('landing.flow.contractData', { date: format.dayMonth(SAMPLE.contractSigned) }),
      Visual: ContractVisual,
    },
    {
      id: 'step-payment',
      step: t('landing.flow.paymentTitle'),
      head: t('landing.story.paymentHead'),
      headEm: t('landing.story.paymentHeadEm'),
      text: `${t('landing.product.paymentsText')} ${t('landing.product.invoicesText')}`,
      data: t('landing.flow.paymentData', { amount: format.eur(SAMPLE.depositCents) }),
      Visual: PaymentVisual,
    },
    {
      id: 'galleries',
      step: t('landing.flow.galleryTitle'),
      head: t('landing.story.galleryHead'),
      headEm: t('landing.story.galleryHeadEm'),
      text: t('landing.gallery.lede'),
      data: t('landing.flow.galleryData', { count: format.number(SAMPLE.galleryPhotos) }),
      wide: true,
      Visual: GalleryVisual,
    },
  ];
}

/**
 * How far the story has been read, 0…1, written to `--p` on the element
 * rather than into state: the index's progress line follows the scroll
 * without a re-render per frame. Under reduced motion the line is drawn full.
 */
function useReadProgress<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.setProperty('--p', '1');
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      // Starts as the story's top passes the middle of the window, ends as its
      // bottom does.
      const mid = window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (mid - box.top) / Math.max(1, box.height)));
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

/**
 * The five steps a shoot goes through, as the page's spine: a sticky index of
 * the steps, then one chapter per step, each with the screen that does it.
 * The index marks the chapter crossing the middle of the window.
 *
 * This replaces a row of feature tabs, a separate workflow strip and a
 * separate gallery section, which told the same five steps three times.
 */
export function Story() {
  const { t } = useTranslation();
  const chapters = useChapters();
  const [active, setActive] = useState(0);
  const bodyRef = useReadProgress<HTMLDivElement>();
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const indexRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    for (const el of chapterRefs.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  // On a phone the index scrolls sideways (globals.css): keep the step being
  // read in view. Scrolls the row only, never the page.
  useEffect(() => {
    const ol = indexRef.current;
    const li = ol?.children[active] as HTMLElement | undefined;
    if (!ol || !li || ol.scrollWidth <= ol.clientWidth) return;
    const left = li.getBoundingClientRect().left - ol.getBoundingClientRect().left + ol.scrollLeft;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ol.scrollTo({
      left: left - (ol.clientWidth - li.offsetWidth) / 2,
      behavior: reduce ? 'auto' : 'smooth',
    });
  }, [active]);

  return (
    <section id="product" className="lp-story" data-tone="theme" aria-labelledby="lp-story-title">
      <div className="lp-wrap lp-story-intro">
        <h2 id="lp-story-title" className="lp-h2">
          {t('landing.flow.title')}
        </h2>
        <p className="lp-p">{t('landing.product.lede')}</p>
      </div>

      <div ref={bodyRef} id="workflow" className="lp-story-body">
        <nav className="lp-index" aria-label={t('landing.aria.steps')}>
          <ol ref={indexRef} className="lp-wrap">
            {chapters.map((c, i) => (
              <li
                key={c.id}
                data-active={active === i || undefined}
                data-done={i < active || undefined}
              >
                <a href={`#${c.id}`} aria-current={active === i ? 'step' : undefined}>
                  <span className="lp-mono">{stepNumber(i)}</span>
                  <span className="lp-index-name">{c.step}</span>
                </a>
              </li>
            ))}
          </ol>
          <span className="lp-index-line" aria-hidden="true" />
        </nav>

        {chapters.map((c, i) => (
          <article
            key={c.id}
            id={c.id}
            ref={(el) => {
              chapterRefs.current[i] = el;
            }}
            data-index={i}
            className="lp-chapter"
            aria-labelledby={`${c.id}-title`}
            data-wide={c.wide || undefined}
          >
            <div className="lp-wrap lp-chapter-grid">
              <div className="lp-chapter-text">
                <span className="lp-chapter-num" aria-hidden="true">
                  {stepNumber(i)}
                </span>
                <h3 id={`${c.id}-title`} className="lp-h3">
                  <span className="lp-step-name">{c.step}</span>
                  {c.head}
                  <em>{c.headEm}</em>
                </h3>
                <p className="lp-p">{c.text}</p>
                <span className="lp-data lp-mono">{c.data}</span>
              </div>
              <div className="lp-chapter-visual">
                <c.Visual />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
