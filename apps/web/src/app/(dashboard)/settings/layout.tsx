'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useIsPhotographer } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { getColors, pageTitle } from '@/lib/design-tokens';
import { useTranslation } from '@/lib/i18n';
import { useEntitlements } from '@/hooks/useEntitlements';
import { isAtLeast } from '@/lib/plan-gate';
import { planName } from '@/lib/plans';
import { RouteSlot } from '@/components/layout/RouteSlot';
import { SETTINGS_TABS } from './settings-nav';

/**
 * The frame every settings panel shares: title, tab strip, and the page's
 * width.
 *
 * <p>Owning the heading here rather than in each panel is the point — six
 * copies of an `<h1>` is how the panels start drifting apart in type scale and
 * spacing. Each page below renders only its own content.
 *
 * <p>The tabs are links, not local state, so every panel is addressable,
 * survives a reload, and works with the back button. That is what let the
 * upgrade prompts stop pointing at a `#fragment` and start pointing at
 * `/settings/plan`.
 */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { theme } = useThemeStore();
  const c = useMemo(() => getColors(theme), [theme]);
  const isPhotographer = useIsPhotographer();
  const pathname = usePathname();

  const { entitlements } = useEntitlements();
  const tabs = SETTINGS_TABS.filter((tab) => isPhotographer || !tab.photographerOnly);
  const strip = useTabStrip(pathname, tabs.length);

  // Only once the plan is actually known — `entitlements` is undefined until
  // the query lands, and badging a Studio photographer's own Team tab for a
  // frame is worse than badging it a moment late.
  const lockFor = (tab: (typeof SETTINGS_TABS)[number]) =>
    tab.requiresPlan && entitlements && !isAtLeast(entitlements.plan, tab.requiresPlan)
      ? tab.requiresPlan
      : null;

  return (
    <div
      style={{
        padding: '28px 28px 40px',
        maxWidth: '860px',
        margin: '0 auto',
        fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: c.text,
      }}
    >
      <h1 style={{ ...pageTitle, color: c.text }}>{t('settings.title')}</h1>
      <p style={{ fontSize: '0.95rem', color: c.textMuted, marginBottom: '22px' }}>
        {isPhotographer ? t('settings.subtitle.photographer') : t('settings.subtitle.client')}
      </p>

      {/* A single tab is not a choice, so a client — who only has Account —
          gets no strip at all rather than a control that does nothing. */}
      {tabs.length > 1 && (
        <nav
          ref={strip.ref}
          onScroll={strip.measure}
          aria-label={t('settings.tab.aria')}
          style={{
            position: 'relative',
            display: 'flex',
            gap: '2px',
            marginBottom: '26px',
            borderBottom: `1px solid ${c.border}`,
            // The strip scrolls rather than wrapping: a second row of tabs
            // reads as a second level of navigation, which it is not.
            overflowX: 'auto',
            scrollbarWidth: 'none',
            // The fade says "there is more this way"; a tab cut off at a hard
            // edge read as the whole label ("Zahlung" for "Zahlungen").
            maskImage: strip.mask,
            WebkitMaskImage: strip.mask,
          }}
        >
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            const locked = lockFor(tab);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                title={locked ? t('upgrade.navLocked', { plan: planName(locked) }) : undefined}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 14px',
                  fontSize: '0.9rem',
                  fontWeight: active ? 700 : 500,
                  color: active ? c.text : c.textMuted,
                  opacity: locked ? 0.62 : 1,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  borderBottom: `2px solid ${active ? c.primarySolid : 'transparent'}`,
                  marginBottom: '-1px',
                  transition: 'color 0.15s ease',
                }}
              >
                {t(tab.labelKey)}
                {/* Same badge the sidebar uses for Reports, so a
                    locked thing looks locked in both places. */}
                {locked && (
                  <span
                    aria-label={t('upgrade.navLocked', { plan: planName(locked) })}
                    style={{
                      padding: '1px 6px',
                      borderRadius: '999px',
                      border: `1px solid ${c.textMuted}`,
                      fontSize: '0.58rem',
                      fontWeight: 600,
                    }}
                  >
                    {planName(locked)}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}

      <RouteSlot>{children}</RouteSlot>
    </div>
  );
}

const FADE_PX = 28;
const FADE = `${FADE_PX}px`;

/**
 * Keeps the tab strip honest on a narrow screen: the active tab is scrolled
 * into view — on Tarif, Team or Datenschutz it sat off screen, so no tab looked
 * selected — and whichever end still has tabs beyond it fades out.
 */
function useTabStrip(pathname: string, tabCount: number) {
  const ref = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const nav = ref.current;
    if (!nav) return;
    const start = nav.scrollLeft > 1;
    const end = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
    setMore((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && active) {
      // Set directly rather than `scrollIntoView`, which would also scroll the
      // page vertically to bring the strip itself into view. The nav is
      // positioned, so `offsetLeft` is measured from its own edge. A tab under
      // the fade counts as off screen: half-faded, it does not read as selected.
      // The first and last tab never sit under one.
      const left = active.offsetLeft;
      const right = left + active.offsetWidth;
      const startFade = left > 0 ? FADE_PX : 0;
      const endFade = right < nav.scrollWidth ? FADE_PX : 0;
      if (left < nav.scrollLeft + startFade || right > nav.scrollLeft + nav.clientWidth - endFade) {
        nav.scrollLeft = left - (nav.clientWidth - active.offsetWidth) / 2;
      }
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // tabCount: the strip only mounts once the signed-in role is known.
  }, [pathname, tabCount, measure]);

  const mask =
    more.start || more.end
      ? `linear-gradient(to right, ${more.start ? 'transparent' : '#000'}, #000 ${FADE}, #000 calc(100% - ${FADE}), ${more.end ? 'transparent' : '#000'})`
      : undefined;

  return { ref, measure, mask };
}
