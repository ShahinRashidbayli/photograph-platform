'use client';

import type React from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FotolioLogo } from '@/components/FotolioLogo';
import { Icon } from '@/components/Icon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslation, type TranslationKey } from '@/lib/i18n';

/** One list for the bar, the phone menu and the footer, so they cannot drift. */
export const SECTIONS: { href: string; labelKey: TranslationKey }[] = [
  { href: '#product', labelKey: 'landing.nav.product' },
  { href: '#galleries', labelKey: 'landing.nav.galleries' },
  { href: '#workflow', labelKey: 'landing.nav.workflow' },
  { href: '#pricing', labelKey: 'landing.nav.pricing' },
  { href: '#faq', labelKey: 'landing.nav.faq' },
];

/** The hero's button; the bar keeps its own folded while this one is on screen. */
export const HERO_CTA_ID = 'lp-hero-cta';

/** The language switch and theme toggle are shared components: the bar's tone, inline. */
const NAV_CONTROL = {
  color: 'var(--lp-text)',
  ['--ui-btn-hover' as string]: 'var(--lp-band)',
} as React.CSSProperties;

/** Both marks, the stylesheet showing the one for the theme on screen. */
export function LandingLogo() {
  return (
    <>
      {/* From the store, a dark visitor got the light mark until hydration. */}
      <span data-theme-only="light">
        <FotolioLogo theme="light" variant="brand" showText />
      </span>
      <span data-theme-only="dark">
        <FotolioLogo theme="dark" variant="brand" showText />
      </span>
    </>
  );
}

/**
 * The hero's ask is in view on the first screen, so the bar's would show the
 * same offer twice: it stays folded until the hero's button scrolls away.
 * Without IntersectionObserver (old browsers, jsdom) the bar's simply shows.
 */
function useHeroCtaInView() {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = document.getElementById(HERO_CTA_ID);
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(false);
      return;
    }
    // Under the bar counts as gone: the 64px it covers.
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: '-64px 0px 0px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return inView;
}

export function Nav() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const heroCtaInView = useHeroCtaInView();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape closes the phone menu, so it is dismissable without finding the toggle.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className="lp-nav" data-tone="theme" data-scrolled={scrolled || menuOpen}>
      <div className="lp-wrap lp-nav-inner">
        <Link href="/" className="lp-logo" aria-label={t('landing.aria.home')}>
          <LandingLogo />
        </Link>
        <nav className="lp-nav-links" aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href}>
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div className="lp-nav-right">
          {/* Both switches stay in the bar at every width, never in the
              phone menu, so they are where a visitor last saw them. */}
          <LanguageToggle variant="bare" style={NAV_CONTROL} />
          <ThemeToggle variant="bare" style={NAV_CONTROL} />
          <Link href="/login" className="lp-signin">
            {t('landing.nav.signIn')}
          </Link>
          {/* Folded, the link is hidden from the stylesheet (visibility) and
              out of the tab order here, so a keyboard never lands on it. */}
          <span className="lp-nav-cta" data-folded={heroCtaInView}>
            <span>
              <Link
                href="/register"
                className="lp-btn lp-btn-accent lp-btn-sm"
                tabIndex={heroCtaInView ? -1 : undefined}
              >
                {t('landing.nav.getStarted')}
              </Link>
            </span>
          </span>
          <button
            type="button"
            className="lp-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="lp-menu"
            aria-label={menuOpen ? t('landing.aria.closeMenu') : t('landing.aria.openMenu')}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <Icon name="close" size={16} /> : t('landing.nav.menu')}
          </button>
        </div>
      </div>
      <div id="lp-menu" className="lp-menu" hidden={!menuOpen}>
        <nav aria-label={t('landing.aria.sections')}>
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} onClick={() => setMenuOpen(false)}>
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div>
          <Link href="/login" onClick={() => setMenuOpen(false)}>
            {t('landing.nav.signIn')}
          </Link>
          <Link
            href="/register"
            className="lp-btn lp-btn-accent"
            onClick={() => setMenuOpen(false)}
          >
            {t('landing.nav.getStarted')}
          </Link>
        </div>
      </div>
    </header>
  );
}
