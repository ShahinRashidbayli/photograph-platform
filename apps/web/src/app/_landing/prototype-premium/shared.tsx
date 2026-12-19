'use client';

// PROTOTYPE — throwaway. Small helpers both redesign variants use; the layouts
// themselves are not shared on purpose.

import { Cormorant_Garamond } from 'next/font/google';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { FotolioLogo } from '@/components/FotolioLogo';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { PLAN_TIERS } from '@/lib/plans';

/** A real italic: the landing's Cormorant is loaded upright only, so its italic is synthesised. */
export const pzSerif = Cormorant_Garamond({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-pz-serif',
});

/** Inline bilingual copy for strings the dictionaries do not have yet (prototype only). */
export function useL() {
  const { lang } = useTranslation();
  return useCallback((de: string, en: string) => (lang === 'de' ? de : en), [lang]);
}

/**
 * Reveal on scroll, without hiding anything from a visitor with no JavaScript:
 * the hidden state only applies once the root carries `pz-js`, which is set
 * after mount. Reduced motion is handled in the stylesheet.
 */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.classList.add('pz-js');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.in = 'true';
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

/**
 * Scroll-linked progress through an element, written to `--p` (0…1) on the
 * element itself and to `data-on` on its `[data-step]` children — no re-render
 * per frame. `start`/`end` are viewport fractions at which progress is 0 and 1.
 */
export function useScrollProgress<T extends HTMLElement>(
  opts: { start?: number; end?: number; onIndex?: (_i: number) => void } = {}
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const { start = 0.85, end = 0.35, onIndex } = opts;
  const onIndexRef = useRef(onIndex);
  onIndexRef.current = onIndex;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let lastIndex = -1;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const from = vh * start;
      const to = vh * end - r.height;
      let p = (from - r.top) / (from - to);
      p = Math.min(1, Math.max(0, p));
      if (reduced) p = 1;
      el.style.setProperty('--p', p.toFixed(4));
      const steps = el.querySelectorAll<HTMLElement>('[data-step]');
      const n = steps.length;
      let idx = 0;
      steps.forEach((s, i) => {
        const on = n === 1 ? p > 0 : p >= i / (n - 1) - 0.001;
        s.dataset.on = on ? 'true' : 'false';
        if (on) idx = i;
      });
      if (idx !== lastIndex) {
        lastIndex = idx;
        onIndexRef.current?.(idx);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [start, end]);
  return ref;
}

/** The nav's "scrolled" state, for a hairline once the page moves. */
export function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return scrolled;
}

/** Both marks; the stylesheet shows the one for the theme on screen. */
export function PzLogo() {
  return (
    <>
      <span data-pz-theme="light">
        <FotolioLogo theme="light" variant="brand" showText />
      </span>
      <span data-pz-theme="dark">
        <FotolioLogo theme="dark" variant="brand" showText />
      </span>
    </>
  );
}

// ── Pricing, derived from PLAN_TIERS ─────────────────────────────────────────

export type Cell =
  { kind: 'yes' } | { kind: 'no' } | { kind: 'soon' } | { kind: 'text'; text: string };
export type MatrixRow = { id: string; label: string; cells: Cell[]; footnote?: boolean };

const FEE: Record<string, number> = {
  'landing.price.f.stripeDeposits': 0.02,
  'landing.price.f.zeroCommission': 0,
};
const RETENTION: Record<string, number> = {
  'landing.price.f.retention60': 0,
  'landing.price.f.retention1y': 1,
  'landing.price.f.retention2y': 2,
};
const INHERIT = new Set<TranslationKey>([
  'landing.price.f.everythingStarter',
  'landing.price.f.everythingPro',
]);

/**
 * PLAN_TIERS lists each plan as "everything in the one before, plus…". A
 * comparison table needs the cumulative view: the fee rows fold into one
 * "transaction fee" row and the three retention rows into one "galleries
 * online" row, so a later plan's value replaces the earlier one.
 */
export function usePlanMatrix(): MatrixRow[] {
  const { t, format } = useTranslation();
  const L = useL();
  const retentionWords = t('landing.gallery.retentionText').split(' · ');

  const order: string[] = [];
  const perPlan: Map<string, Cell>[] = [];
  const footnotes = new Set<string>();
  let carry = new Map<string, Cell>();

  for (const plan of PLAN_TIERS) {
    const mine = new Map(carry);
    for (const f of plan.features) {
      if (INHERIT.has(f.labelKey)) continue;
      let id: string = f.labelKey;
      let cell: Cell = f.soon ? { kind: 'soon' } : { kind: 'yes' };
      if (f.labelKey in FEE) {
        id = 'fee';
        cell = { kind: 'text', text: format.percent(FEE[f.labelKey]) };
        if (f.footnote) footnotes.add(plan.id);
      } else if (f.labelKey in RETENTION) {
        id = 'retention';
        cell = { kind: 'text', text: retentionWords[RETENTION[f.labelKey]] ?? '' };
      }
      if (!order.includes(id)) order.push(id);
      mine.set(id, cell);
    }
    perPlan.push(mine);
    carry = mine;
  }

  return order.map((id) => ({
    id,
    label:
      id === 'fee'
        ? L('Kartenzahlung & SEPA · Gebühr', 'Card & SEPA · transaction fee')
        : id === 'retention'
          ? L('Galerien online', 'Galleries online')
          : t(id as TranslationKey),
    cells: perPlan.map((m) => m.get(id) ?? { kind: 'no' }),
    footnote: id === 'fee',
  }));
}

/** The billing period, yearly first — the existing page's logic, unchanged. */
export function usePeriod() {
  const [yearly, setYearly] = useState(true);
  return { yearly, setYearly };
}

export function PeriodSwitch({
  yearly,
  setYearly,
  className,
}: {
  yearly: boolean;
  setYearly: (_y: boolean) => void;
  className: string;
}) {
  const { t } = useTranslation();
  const monthlyRef = useRef<HTMLButtonElement>(null);
  const yearlyRef = useRef<HTMLButtonElement>(null);
  return (
    <div
      className={className}
      role="radiogroup"
      aria-label={t('landing.aria.billingPeriod')}
      onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const next = !yearly;
        setYearly(next);
        (next ? yearlyRef : monthlyRef).current?.focus();
      }}
    >
      <button
        ref={monthlyRef}
        type="button"
        role="radio"
        aria-checked={!yearly}
        tabIndex={yearly ? -1 : 0}
        onClick={() => setYearly(false)}
      >
        {t('landing.pricing.monthly')}
      </button>
      <button
        ref={yearlyRef}
        type="button"
        role="radio"
        aria-checked={yearly}
        tabIndex={yearly ? 0 : -1}
        onClick={() => setYearly(true)}
      >
        {t('landing.pricing.yearly')}
      </button>
    </div>
  );
}

/** "€19" / "19 €" split so the figure can be set large and the symbol small. */
export function usePrice() {
  const { format } = useTranslation();
  return (euros: string) => format.eurParts(Number(euros) * 100);
}
