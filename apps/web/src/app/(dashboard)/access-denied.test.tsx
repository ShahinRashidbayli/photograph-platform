import React from 'react';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { useAuthStore, type AuthUser } from '@/store/authStore';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(''),
  useParams: () => ({}),
}));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => Promise.resolve({ data: [] })),
    post: jest.fn(() => Promise.resolve({ data: {} })),
  },
}));

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

import DashboardLayout from '@/app/(dashboard)/layout';

const CUSTOMER: AuthUser = {
  id: 'c1',
  email: 'emma@example.de',
  fullName: 'Emma Clarke',
  role: 'CUSTOMER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STARTER' },
};

/**
 * A Customer on a photographer page is most likely lost, not in the wrong
 * account. The card used to offer "Sign in as photographer" as the primary
 * action and her own way back as the secondary one.
 */
describe('a photographer page opened by a Customer', () => {
  afterEach(() => useAuthStore.setState({ user: null }));

  it('offers her way back to her bookings first, as the primary action', async () => {
    useAuthStore.setState({ user: CUSTOMER });
    renderWithProviders(
      <DashboardLayout>
        <div>page</div>
      </DashboardLayout>,
      { lang: 'en' }
    );

    const title = await screen.findByText('This page is for photographers');
    const card = title.parentElement as HTMLElement;
    const [first, second] = within(card).getAllByRole('button');
    expect(first).toHaveTextContent('Go to my bookings');
    expect(first).toHaveClass('ui-btn-primary');
    expect(second).toHaveTextContent('Sign in as photographer');
    expect(second).not.toHaveClass('ui-btn-primary');
  });
});
