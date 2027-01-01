import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import { SignOutEverywhere } from './SignOutEverywhere';

const replace = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => '/settings',
  useRouter: () => ({ push: jest.fn(), replace, refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

/**
 * "Sign out on all devices" against a faked API: confirmation first, then the
 * sign-in for the kind of account — a Customer has no password, so the Studio
 * form would be a dead end for them.
 */
const PHOTOGRAPHER: AuthUser = {
  id: 'u1',
  email: 'anna@example.de',
  fullName: 'Anna',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STARTER' },
};
const CUSTOMER: AuthUser = { ...PHOTOGRAPHER, id: 'u2', role: 'CUSTOMER' };

function fakeApi(status = 204) {
  const calls: string[] = [];
  server.use(
    http.post('/api/auth/logout-all', () => {
      calls.push('logout-all');
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json({ error: null }, { status });
    })
  );
  return calls;
}

async function confirmSignOut(user: ReturnType<typeof setupUser>) {
  await user.click(screen.getByRole('button', { name: 'Sign out on all devices' }));
  const dialog = await screen.findByRole('alertdialog');
  await user.click(within(dialog).getByRole('button', { name: 'Sign out everywhere' }));
}

afterEach(() => {
  useAuthStore.setState({ user: null });
  replace.mockReset();
});

describe('SignOutEverywhere', () => {
  it('asks for confirmation before signing anyone out', async () => {
    const calls = fakeApi();
    useAuthStore.setState({ user: PHOTOGRAPHER });
    const user = setupUser();
    renderWithProviders(<SignOutEverywhere />, { lang: 'en' });

    await user.click(screen.getByRole('button', { name: 'Sign out on all devices' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    expect(replace).not.toHaveBeenCalled();
  });

  it('signs a Studio user out everywhere and leads to the Studio sign-in', async () => {
    const calls = fakeApi();
    useAuthStore.setState({ user: PHOTOGRAPHER });
    const user = setupUser();
    renderWithProviders(<SignOutEverywhere />, { lang: 'en' });

    await confirmSignOut(user);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(calls).toEqual(['logout-all']);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('leads a Customer to the Customer sign-in for their studio', async () => {
    fakeApi();
    useAuthStore.setState({ user: CUSTOMER });
    const user = setupUser();
    renderWithProviders(<SignOutEverywhere />, { lang: 'en' });

    await confirmSignOut(user);

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/customer/auth/login?subdomain=anna-foto')
    );
  });

  /** The other devices are still signed in: say so, and keep this one where it is. */
  it('says so when it fails, outside the closed dialog, and stays signed in', async () => {
    fakeApi(500);
    useAuthStore.setState({ user: PHOTOGRAPHER });
    const user = setupUser();
    renderWithProviders(<SignOutEverywhere />, { lang: 'en' });

    await confirmSignOut(user);

    expect(await screen.findByText(/you are still signed in everywhere/)).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toEqual(PHOTOGRAPHER);
  });

  it('is in German too', () => {
    useAuthStore.setState({ user: CUSTOMER });
    renderWithProviders(<SignOutEverywhere />, { lang: 'de' });

    expect(screen.getByRole('button', { name: 'Auf allen Geräten abmelden' })).toBeInTheDocument();
  });
});
