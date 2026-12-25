import React from 'react';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import SettingsPage from './page';

jest.mock('next/navigation', () => ({
  usePathname: () => '/settings',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

/**
 * The account-closure section of Settings.
 *
 * <p>It used to hold a "Delete account" button with no handler: clicking it sent
 * nothing, which read like an accepted Art. 17 request. There is no closure
 * endpoint yet, so the section says how to ask instead of offering an action.
 */
const PHOTOGRAPHER: AuthUser = {
  id: 'u1',
  email: 'anna@example.de',
  fullName: 'Anna',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STARTER' },
};

function renderAs(user: AuthUser) {
  useAuthStore.setState({ user });
  server.use(http.get('/api/auth/me', () => HttpResponse.json(user)));
  renderWithProviders(<SettingsPage />, { lang: 'en' });
  // The Glossary keeps "account" off the studio; a customer's login is an account.
  return screen.getByRole('region', {
    name: user.role === 'CUSTOMER' ? 'Close account' : 'Close studio',
  });
}

afterEach(() => useAuthStore.setState({ user: null }));

describe('Settings: closing the account', () => {
  it('offers no button that looks like it deletes the account', () => {
    const section = renderAs(PHOTOGRAPHER);

    expect(within(section).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete account/i })).not.toBeInTheDocument();
  });

  it('tells a studio its owner writes to support to close it', () => {
    const section = renderAs(PHOTOGRAPHER);

    // Staff who are not the owner see this too; closing is the owner's call.
    expect(within(section).getByText(/not available in the app yet/)).toHaveTextContent(
      "The studio's owner can ask us"
    );
    expect(within(section).getByRole('link', { name: 'support@fotolio.de' })).toHaveAttribute(
      'href',
      'mailto:support@fotolio.de'
    );
  });

  it('sends a customer to their studio, not to Fotolio support', () => {
    fakeStudioLegal({ legalName: null, legalEmail: null });
    const section = renderAs({ ...PHOTOGRAPHER, role: 'CUSTOMER' });

    expect(within(section).getByText(/ask the studio directly/)).toBeInTheDocument();
    expect(within(section).queryByRole('link')).not.toBeInTheDocument();
  });

  // It used to say "ask the studio" without naming it or saying how, though
  // the portal already loads both.
  it("names the customer's studio and how to write to it", async () => {
    fakeStudioLegal({ legalName: 'Anna Fischer Fotografie', legalEmail: 'hallo@anna-foto.de' });
    const section = renderAs({ ...PHOTOGRAPHER, role: 'CUSTOMER' });

    expect(
      await within(section).findByText(/Your account belongs to Anna Fischer Fotografie\./)
    ).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'hallo@anna-foto.de' })).toHaveAttribute(
      'href',
      'mailto:hallo@anna-foto.de'
    );
    // The sentence ends after the address, as every other one in the section.
    expect(section).toHaveTextContent(/hallo@anna-foto\.de\.$/);
  });
});

function fakeStudioLegal(legal: { legalName: string | null; legalEmail: string | null }) {
  server.use(
    http.get('/api/public/legal/:subdomain', () =>
      HttpResponse.json({ subdomain: 'anna-foto', legalPhone: null, complete: false, ...legal })
    )
  );
}
