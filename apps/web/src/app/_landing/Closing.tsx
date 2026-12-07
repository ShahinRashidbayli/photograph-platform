'use client';

import Link from 'next/link';
import { FotolioLogo } from '@/components/FotolioLogo';
import { Icon } from '@/components/Icon';
import { useTranslation } from '@/lib/i18n';
import { useSample } from './mock';
import { SECTIONS } from './Nav';

/**
 * The close and the footer as one dark block, in both themes: the last ask,
 * then the links. The long light page ends on a dark anchor, and the last call
 * to action stands out on it.
 *
 * The ask is one centred column — title, line, button. The button used to sit
 * at the far right, on a different line from the words it answers, and on a
 * wide screen the two read as unrelated.
 */
export function Closing() {
  const { t } = useTranslation();
  // The server's day, like the previews: the browser's clock would hydrate a
  // different year on New Year's Eve.
  const year = useSample().today.getFullYear();

  return (
    <footer className="lp-dark lp-footer" data-tone="dark">
      <div className="lp-wrap">
        <div className="lp-close lp-head-center">
          <h2 className="lp-h2">{t('landing.close.title')}</h2>
          <p className="lp-lede">{t('landing.close.text')}</p>
          {/* One ask, in the page's primary style (ink, inverted on the dark
              block) — pricing sits directly above, so a "See pricing" here
              only sent people back up. */}
          <div className="lp-actions">
            <Link href="/register" className="lp-btn lp-btn-inverse">
              {t('landing.close.cta')}
              <Icon name="arrow-right" size={16} strokeWidth={2} />
            </Link>
          </div>
        </div>

        <div className="lp-footer-grid">
          <div className="lp-footer-brand">
            <FotolioLogo theme="dark" variant="brand" showText />
            <p>{t('landing.footer.brandText')}</p>
          </div>
          <nav className="lp-footer-col" aria-label={t('landing.footer.product')}>
            <h3>{t('landing.footer.product')}</h3>
            {SECTIONS.map((s) => (
              <a key={s.href} href={s.href}>
                {t(s.labelKey)}
              </a>
            ))}
          </nav>
          <nav className="lp-footer-col" aria-label={t('landing.footer.account')}>
            <h3>{t('landing.footer.account')}</h3>
            <Link href="/login">{t('landing.nav.signIn')}</Link>
            <Link href="/register">{t('landing.nav.getStarted')}</Link>
            <Link href="/customer/auth/login">{t('landing.nav.clientSignIn')}</Link>
          </nav>
          <nav className="lp-footer-col" aria-label={t('landing.footer.legal')}>
            <h3>{t('landing.footer.legal')}</h3>
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
            <Link href="/agb">AGB</Link>
          </nav>
        </div>

        <div className="lp-footer-bottom">
          <span>{t('landing.footer.rights', { year: String(year) })}</span>
        </div>
      </div>
    </footer>
  );
}
