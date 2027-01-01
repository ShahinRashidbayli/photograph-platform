'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { useTranslation } from '@/lib/i18n';
import { LandingLogo, SECTIONS } from './Nav';
import { STOCK } from './stock';

/**
 * The last ask over one photograph, then a quiet footer.
 *
 * The band is dark in both themes: the words sit on the photograph under a
 * scrim, whatever the page around it is. The footer follows the theme and
 * carries no dot grid, so the page ends on plain ground.
 */
export function Closing() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <>
      <section className="lp-close" data-tone="dark" aria-labelledby="lp-close-title">
        <Image src={STOCK.sparks.src} alt="" fill sizes="100vw" />
        <div className="lp-close-inner">
          <h2 id="lp-close-title">{t('landing.close.title')}</h2>
          <p>{t('landing.close.text')}</p>
          {/* One ask: pricing sits directly above, so a "See pricing" here
              only sent people back up. */}
          <Link href="/register" className="lp-btn lp-btn-paper">
            {t('landing.close.cta')}
            <Icon name="arrow-right" size={16} strokeWidth={1.75} />
          </Link>
        </div>
      </section>
      <footer className="lp-footer" data-tone="theme">
        <div className="lp-wrap lp-footer-grid">
          <div className="lp-footer-brand">
            <LandingLogo />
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
        <div className="lp-wrap lp-footer-bottom">
          <span>{t('landing.footer.rights', { year: String(year) })}</span>
        </div>
      </footer>
    </>
  );
}
