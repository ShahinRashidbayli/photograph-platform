'use client';

import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { ComingSoon } from '@/components/ComingSoon';
import { Icon } from '@/components/Icon';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { PLAN_TIERS } from '@/lib/plans';

/** "Everything in Starter" heads its plan's list instead of being one of its rows. */
const INHERITS = new Set<TranslationKey>([
  'landing.price.f.everythingStarter',
  'landing.price.f.everythingPro',
]);

/**
 * The plans, from `PLAN_TIERS` — the same array the in-app Plan panel reads, so
 * the price that sold a plan and the price shown after signing up cannot drift.
 *
 * Three cards on one grid: each plan's name, price, button and list sit on
 * shared lines (subgrid), whatever wraps, so the three read across as a table
 * without being one.
 */
export function Pricing() {
  const { t, format } = useTranslation();
  // Yearly first: it is the lower monthly figure, and each plan shows what it
  // saves (the monthly price struck through) and what is charged (the total).
  // The in-app checkout keeps monthly as its default; the period picked here
  // travels with the plan's link (`?period=`) so the two do not disagree.
  const [yearly, setYearly] = useState(true);
  const monthlyRef = useRef<HTMLButtonElement>(null);
  const yearlyRef = useRef<HTMLButtonElement>(null);

  // Two options, so every arrow simply flips to the other one.
  const onPeriodKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = !yearly;
    setYearly(next);
    (next ? yearlyRef : monthlyRef).current?.focus();
  };

  /** "€19" / "19 €" as one string, for figures inside a sentence. */
  const eur = (euros: number) => format.eur(euros * 100);

  return (
    <section
      id="pricing"
      className="lp-pricing"
      data-tone="theme"
      aria-labelledby="lp-pricing-title"
    >
      <div className="lp-wrap">
        <div className="lp-pricing-head">
          <div>
            <h2 id="lp-pricing-title" className="lp-h2">
              {t('landing.pricing.title')}
            </h2>
            <p className="lp-p">{t('landing.pricing.sub')}</p>
          </div>
          <div className="lp-period">
            {/* `radiogroup`, not `tablist`: two values of one setting, no panels.
                The radio pattern: one tab stop (the checked option), and the
                arrow keys both move and select. */}
            <div
              className="lp-switch"
              role="radiogroup"
              aria-label={t('landing.aria.billingPeriod')}
              onKeyDown={onPeriodKey}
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
            {/* PAngV: the VAT basis sits with the figures it qualifies. */}
            <p className="lp-small">{t('landing.pricing.vatNote')}</p>
          </div>
        </div>

        <ol className="lp-plans">
          {PLAN_TIERS.map((plan) => {
            const { symbol, value, symbolFirst } = format.eurParts(
              Number(yearly ? plan.yearly : plan.monthly) * 100
            );
            const cur = <span className="lp-cur">{symbol}</span>;
            const inherits = plan.features.find((f) => INHERITS.has(f.labelKey));
            const own = plan.features.filter((f) => !INHERITS.has(f.labelKey));
            return (
              <li
                key={plan.id}
                className="lp-plan"
                data-highlighted={plan.highlighted || undefined}
              >
                <div className="lp-plan-head">
                  <h3>{plan.tier}</h3>
                  {plan.highlighted && (
                    <span className="lp-rec">{t('landing.pricing.recommended')}</span>
                  )}
                </div>
                <div className="lp-plan-price">
                  {/* The € on the side the locale puts it: "€19" in English,
                      "19 €" in German, small and on the figure's cap line. */}
                  <p>
                    <span className="lp-figure">
                      {symbolFirst && cur}
                      <span>{value}</span>
                      {!symbolFirst && cur}
                    </span>
                    <span className="lp-per">{t('landing.pricing.perMonth')}</span>
                    {/* The monthly price it replaces sits beside the per-month
                        figure it compares with: next to the year's total it
                        read as "€192 instead of €19". Only the figure is
                        struck: "statt" crossed out reads as a typo. */}
                    {yearly && (
                      <span className="lp-was">
                        {t('landing.pricing.insteadOf')} <s>{eur(Number(plan.monthly))}</s>
                      </span>
                    )}
                  </p>
                  {/* PAngV: once yearly is the default, the amount actually
                      charged (the year's total) sits under the per-month
                      figure. */}
                  <p className="lp-small">
                    {yearly ? (
                      <span>
                        {t('landing.pricing.billedYearlyTotal', {
                          total: eur(Number(plan.yearly) * 12),
                        })}
                      </span>
                    ) : (
                      <span>{t('landing.pricing.billedMonthly')}</span>
                    )}
                  </p>
                </div>
                {/* Carries the plan and period to registration, so the signup is
                    the one picked and checkout preselects the same period. */}
                <Link
                  href={`/register?plan=${plan.id}&period=${yearly ? 'yearly' : 'monthly'}`}
                  className={plan.highlighted ? 'lp-ask' : 'lp-btn lp-btn-block lp-btn-line'}
                >
                  {t('landing.pricing.choose', { plan: plan.tier })}
                  {plan.highlighted && (
                    <span>
                      <Icon name="arrow-right" size={17} />
                    </span>
                  )}
                </Link>
                <div className="lp-plan-feats">
                  {inherits && <p>{t(inherits.labelKey)}</p>}
                  <ul>
                    {own.map((feat) => (
                      <li key={feat.labelKey} data-soon={feat.soon || undefined}>
                        {/* Not a tick for what has not shipped. */}
                        {feat.soon ? (
                          <span className="lp-plan-dash" aria-hidden="true">
                            ○
                          </span>
                        ) : (
                          <Icon name="check" size={14} strokeWidth={1.75} />
                        )}
                        <span>
                          {t(feat.labelKey)}
                          {feat.footnote && <sup>*</sup>}
                          {feat.soon && (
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
        <p className="lp-small lp-footnote">{t('landing.pricing.feeNote')}</p>
      </div>
    </section>
  );
}
