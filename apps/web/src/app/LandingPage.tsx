'use client';

import { useTranslation } from '@/lib/i18n';
import { ClientSide } from './_landing/ClientSide';
import { Closing } from './_landing/Closing';
import { Faq } from './_landing/Faq';
import { lpFontClasses } from './_landing/fonts';
import { Germany } from './_landing/Germany';
import { Hero } from './_landing/Hero';
import { Nav } from './_landing/Nav';
import { Pricing } from './_landing/Pricing';
import { Story } from './_landing/Story';

/**
 * The public marketing page.
 *
 * One idea per section, in the order a photographer asks: what is it (hero),
 * how does a shoot move through it (the five steps, each with its screen),
 * what do my clients get, does it fit the German rules, what does it cost,
 * what else they would ask first (FAQ), then the last ask and the links.
 *
 * No announcement strip above the bar: it was the loudest thing on the page
 * and carried changelog news for existing users, not a reason to sign up.
 *
 * Claims are pinned in `landing.claims.test.tsx`: anything marked "soon" in
 * docs/PRICING.md keeps its badge, and nothing the product does not do (client
 * favourites, for one) is pictured or promised.
 */
export default function LandingPage() {
  const { t } = useTranslation();
  return (
    <div className={`lp-root ${lpFontClasses}`}>
      <a href="#main" className="lp-skip">
        {t('landing.aria.skip')}
      </a>
      <Nav />
      <main id="main">
        <Hero />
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
