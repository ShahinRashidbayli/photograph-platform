import React from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import SettingsLayout from './layout';

let PATH = '/settings';
jest.mock('next/navigation', () => ({
  usePathname: () => PATH,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(''),
}));

const PHOTOGRAPHER: AuthUser = {
  id: 'u1',
  email: 'anna@fotografie.de',
  fullName: 'Anna Fischer',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STUDIO' },
};

/**
 * A phone-sized strip, faked: jsdom does no layout, so each tab is 100px wide
 * and laid out left to right, in a strip 300px wide.
 */
const restore: Array<() => void> = [];
function stub(prop: string, get: (_el: HTMLElement) => number) {
  const own = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
  Object.defineProperty(HTMLElement.prototype, prop, {
    configurable: true,
    get() {
      return get(this as HTMLElement);
    },
  });
  restore.push(() =>
    own
      ? Object.defineProperty(HTMLElement.prototype, prop, own)
      : delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop]
  );
}
function phoneStrip() {
  const isTab = (el: HTMLElement) => el.tagName === 'A';
  stub('offsetWidth', (el) => (isTab(el) ? 100 : 300));
  stub('offsetLeft', (el) =>
    isTab(el) ? Array.from(el.parentElement?.children ?? []).indexOf(el) * 100 : 0
  );
  stub('clientWidth', () => 300);
  stub('scrollWidth', (el) => (el.tagName === 'NAV' ? el.children.length * 100 : 300));
}

describe('the settings tab strip on a phone', () => {
  beforeEach(() => {
    server.use(
      http.get('/api/entitlements', () =>
        HttpResponse.json({ plan: 'STUDIO', capabilities: [], limits: {} })
      )
    );
    useAuthStore.setState({ user: PHOTOGRAPHER });
    phoneStrip();
  });
  afterEach(() => {
    restore.splice(0).forEach((undo) => undo());
    useAuthStore.setState({ user: null });
  });

  // On Tarif, Team and Datenschutz the active tab sat off screen, so no tab
  // looked selected at all.
  it('scrolls the active tab into view', () => {
    PATH = '/settings/privacy';
    renderWithProviders(<SettingsLayout>page</SettingsLayout>, { lang: 'en' });

    const nav = screen.getByRole('navigation');
    const active = screen.getByRole('link', { current: 'page' });
    expect(nav.scrollLeft).toBeGreaterThan(0);
    expect(nav.scrollLeft).toBeLessThanOrEqual(active.offsetLeft);
    expect(nav.scrollLeft + 300).toBeGreaterThanOrEqual(active.offsetLeft + 100);
  });

  // Inside the box but under the fade, the active tab still read as unselected.
  it('scrolls an active tab out from under the fade', () => {
    PATH = '/settings/business';
    renderWithProviders(<SettingsLayout>page</SettingsLayout>, { lang: 'en' });

    expect(screen.getByRole('navigation').scrollLeft).toBeGreaterThan(0);
  });

  it('fades the end that has more tabs beyond it', () => {
    PATH = '/settings';
    renderWithProviders(<SettingsLayout>page</SettingsLayout>, { lang: 'en' });

    const nav = screen.getByRole('navigation');
    expect(nav.scrollLeft).toBe(0);
    expect(nav.style.maskImage).toMatch(/^linear-gradient\(to right, #000, .*transparent\)$/);
  });
});
