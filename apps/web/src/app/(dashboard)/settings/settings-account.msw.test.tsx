import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import SettingsPage from './page';

jest.mock('next/navigation', () => ({
  usePathname: () => '/settings',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(''),
}));

/**
 * Settings → Account against a faked API.
 *
 * <p>Found in QA: a new subdomain took the old portfolio address offline and
 * freed the name for anyone, with no warning — and the address shown here was
 * on `.fotolio.app` while registration promised `.fotolio.de`.
 */
const ANNA: AuthUser = {
  id: 'u1',
  email: 'anna@example.de',
  fullName: 'Anna Fischer',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'PRO' },
};

function fakeApi() {
  const patches: unknown[] = [];
  server.use(
    http.get('/api/auth/me', () => HttpResponse.json(ANNA)),
    http.patch('/api/auth/me', async ({ request }) => {
      const body = (await request.json()) as { fullName: string; subdomain?: string };
      patches.push(body);
      return HttpResponse.json({
        ...ANNA,
        fullName: body.fullName,
        tenant: { ...ANNA.tenant, subdomain: body.subdomain ?? ANNA.tenant.subdomain },
      });
    })
  );
  return patches;
}

beforeEach(() => useAuthStore.getState().setUser(ANNA));
afterEach(() => useAuthStore.getState().clearUser());

describe('SettingsPage account', () => {
  it('shows the public address on the domain registration promised', async () => {
    fakeApi();
    renderWithProviders(<SettingsPage />, { lang: 'en' });

    expect(await screen.findByText('anna-foto.fotolio.de')).toBeInTheDocument();
  });

  it('confirms a new subdomain before saving it', async () => {
    const patches = fakeApi();
    const user = setupUser();
    renderWithProviders(<SettingsPage />, { lang: 'en' });

    const field = await screen.findByLabelText('Studio name / subdomain');
    await user.clear(field);
    await user.type(field, 'anna-studio');

    expect(
      screen.getByText(/anna-foto\.fotolio\.de stops working as soon as you save/)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Change your public address?')).toBeInTheDocument();
    expect(patches).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Change address' }));
    await waitFor(() =>
      expect(patches).toEqual([{ fullName: 'Anna Fischer', subdomain: 'anna-studio' }])
    );
  });

  it('saves a name change without asking', async () => {
    const patches = fakeApi();
    const user = setupUser();
    renderWithProviders(<SettingsPage />, { lang: 'en' });

    const name = await screen.findByLabelText('Full name');
    await user.clear(name);
    await user.type(name, 'Anna Berg');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(patches).toEqual([{ fullName: 'Anna Berg', subdomain: 'anna-foto' }])
    );
    expect(screen.queryByText('Change your public address?')).not.toBeInTheDocument();
  });
});
