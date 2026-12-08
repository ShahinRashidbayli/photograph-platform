'use client';

import Image from 'next/image';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { STOCK, type StockPhoto } from './stock';

/**
 * `focus` is the crop's anchor where the subject is off-centre in a 3:4 portrait
 * tile — most sources are 3:2 landscape, so the sides are what gets cut. If one
 * still crops badly, the whole row moves to 4:5 rather than that tile alone.
 */
const FORMATS: { labelKey: TranslationKey; photo: StockPhoto; focus?: string }[] = [
  { labelKey: 'landing.formats.wedding', photo: STOCK.wedding },
  { labelKey: 'landing.formats.portrait', photo: STOCK.portrait },
  { labelKey: 'landing.formats.family', photo: STOCK.family },
  { labelKey: 'landing.formats.newborn', photo: STOCK.newborn },
  { labelKey: 'landing.formats.business', photo: STOCK.business, focus: 'center 25%' },
  { labelKey: 'landing.formats.couples', photo: STOCK.couples },
  { labelKey: 'landing.formats.event', photo: STOCK.event },
  { labelKey: 'landing.formats.reportage', photo: STOCK.reportage, focus: '70% center' },
];

/**
 * Facts, not marketing figures: each number is a property of the product or a
 * plan (docs/PRICING.md), never a count of customers or bookings. Shown in the
 * hero, under its buttons. All four are a number and its unit: the fourth was
 * "GoBD", an acronym in a row of figures, which read as a fact of another
 * kind. GoBD is still on the page, in the product tabs and the German-market
 * list.
 */
export const FACTS: { valueKey: TranslationKey; labelKey: TranslationKey }[] = [
  { valueKey: 'landing.facts.trialValue', labelKey: 'landing.facts.trial' },
  { valueKey: 'landing.facts.feeValue', labelKey: 'landing.facts.fee' },
  { valueKey: 'landing.facts.retentionValue', labelKey: 'landing.facts.retention' },
  { valueKey: 'landing.facts.linkValue', labelKey: 'landing.facts.link' },
];

/**
 * The band under the hero, light in light mode and dark in dark: the kinds
 * of shoot the studio runs, each as a photograph. It was a sideways-scrolling
 * list of words, which needed a pause button and still said nothing a
 * photographer could see. The pictures are decorative (`alt=""`) because the
 * caption under each one is the content.
 */
export function FormatsBand() {
  const { t } = useTranslation();

  return (
    <section
      className="lp-dark lp-section lp-formats"
      data-tone="theme"
      aria-labelledby="lp-formats-title"
    >
      <div className="lp-wrap">
        <h2 id="lp-formats-title" className="lp-h2 lp-head-center">
          {t('landing.formats.title')}
        </h2>
        <ul className="lp-formats-grid">
          {FORMATS.map(({ labelKey, photo, focus }) => (
            <li key={labelKey}>
              <div className="lp-formats-frame">
                <Image
                  src={photo.src}
                  alt=""
                  fill
                  // Mirrors the .lp-formats-grid breakpoints in globals.css
                  // (520px snap row at 38vw, 960px four across); change both.
                  sizes="(max-width: 520px) 38vw, (max-width: 960px) 25vw, 160px"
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
