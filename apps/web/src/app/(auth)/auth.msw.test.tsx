import React from 'react';
import { renderHook, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import { bookingsQueryKey } from '@/hooks/useBookings';
import { useLogout } from '@/hooks/useAuth';
import InvitePage from './invite/page';
import LoginPage from './login/page';
import ResetPasswordPage from './reset-password/page';
import VerifyEmailPage from './verify-email/page';
import AccountSettingsPage from '../(dashboard)/settings/page';

let params = new URLSearchParams('');
const push = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push, replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => params,
  useParams: () => ({}),
}));

/**
 * Sessions and the signed-in account against a faked API.
 *
 * <p>Two cases failed before these screens moved onto hooks/useAuth.ts:
 * signing in kept the previous session's cached data, and an avatar upload's
 * specific failure never reached the screen. The verification link is pinned
 * as it was: single-use, so one request.
 */
const ANNA: AuthUser = {
  id: 'u1',
  email: 'anna@example.de',
  fullName: 'Anna',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STUDIO' },
};

beforeEach(() => {
  params = new URLSearchParams('');
  push.mockClear();
});

afterEach(() => useAuthStore.setState({ user: null }));

describe('choosing a new password from a reset link', () => {
  it('asks for the password once, with a way to show it', () => {
    params = new URLSearchParams('token=reset-token');
    renderWithProviders(<ResetPasswordPage />, { lang: 'en' });

    expect(screen.getAllByLabelText(/password/i, { selector: 'input' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
  });

  /** The answer is a session: nobody types the new password a second time. */
  it('signs in and goes to the dashboard', async () => {
    params = new URLSearchParams('token=reset-token');
    let sent: unknown = null;
    server.use(
      http.post('/api/auth/password/reset', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(ANNA);
      })
    );
    const user = setupUser();
    const { queryClient } = renderWithProviders(<ResetPasswordPage />, { lang: 'en' });
    queryClient.setQueryDefaults(bookingsQueryKey(true), { gcTime: Infinity });
    queryClient.setQueryData(bookingsQueryKey(true), [{ id: 'someone-elses-booking' }]);

    await user.type(screen.getByLabelText('New password'), 'correct-horse-battery-9');
    await user.click(screen.getByRole('button', { name: 'Update password' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
    expect(sent).toEqual({ token: 'reset-token', password: 'correct-horse-battery-9' });
    expect(useAuthStore.getState().user).toEqual(ANNA);
    expect(queryClient.getQueryData(bookingsQueryKey(true))).toBeUndefined();
  });
});

describe('accepting an invitation', () => {
  it('signs the colleague in and goes to the dashboard', async () => {
    params = new URLSearchParams('token=invite-token');
    const carla: AuthUser = { ...ANNA, id: 'u2', email: 'carla@example.de', fullName: 'Carla' };
    server.use(
      http.get('/api/public/invitations', () =>
        HttpResponse.json({ studioName: 'Studio Licht', email: 'carla@example.de' })
      ),
      http.post('/api/public/invitations/accept', () => HttpResponse.json(carla))
    );
    const user = setupUser();
    renderWithProviders(<InvitePage />, { lang: 'en' });

    await user.type(await screen.findByLabelText('Your name'), 'Carla');
    await user.type(screen.getByLabelText('Choose a password'), 'correct-horse-battery-9');
    await user.click(screen.getByRole('button', { name: 'Join the studio' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
    expect(useAuthStore.getState().user).toEqual(carla);
  });
});

describe('signing in', () => {
  /** The app moves between sessions without a page load, so the cache outlives them. */
  it('drops what the previous session had cached', async () => {
    server.use(http.post('/api/auth/login', () => HttpResponse.json(ANNA)));
    const user = setupUser();
    const { queryClient } = renderWithProviders(<LoginPage />, { lang: 'en' });
    // Another studio's bookings, from the last person who used this tab.
    queryClient.setQueryDefaults(bookingsQueryKey(true), { gcTime: Infinity });
    queryClient.setQueryData(bookingsQueryKey(true), [{ id: 'someone-elses-booking' }]);

    await user.type(screen.getByLabelText(/Email address/), 'anna@example.de');
    await user.type(screen.getByLabelText(/^Password/), 'Password1234');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'));
    expect(queryClient.getQueryData(bookingsQueryKey(true))).toBeUndefined();
    expect(useAuthStore.getState().user?.email).toBe('anna@example.de');
  });
});

describe('choosing the sign-in', () => {
  afterEach(() => window.history.replaceState({}, '', '/'));

  /** A client who typed the platform address in lands here, often with a link to finish. */
  it('offers the client portal beside the studio, still headed for the link', async () => {
    window.history.replaceState({}, '', '/login?next=%2Fbookings%2F42');
    renderWithProviders(<LoginPage />, { lang: 'en' });

    const choice = screen.getByRole('navigation', { name: 'Sign in as' });
    expect(within(choice).getByRole('link', { name: 'Studio' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    await waitFor(() =>
      expect(within(choice).getByRole('link', { name: 'Client portal' })).toHaveAttribute(
        'href',
        '/customer/auth/login?next=%2Fbookings%2F42'
      )
    );
  });

  /** "Forgot password?" sits on the password's label line, but not in the way of typing. */
  it('tabs from the email straight to the password', async () => {
    const user = setupUser();
    renderWithProviders(<LoginPage />, { lang: 'en' });

    screen.getByLabelText(/Email address/).focus();
    await user.tab();

    expect(screen.getByLabelText(/^Password/)).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password'
    );
  });
});

describe('signing out', () => {
  it('drops the cache even when the request fails', async () => {
    server.use(http.post('/api/auth/logout', () => HttpResponse.json({}, { status: 500 })));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(bookingsQueryKey(true), [{ id: 'b1' }]);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.mutateAsync();

    expect(client.getQueryData(bookingsQueryKey(true))).toBeUndefined();
  });
});

describe('VerifyEmailPage', () => {
  it('confirms the address with one request for the link', async () => {
    params = new URLSearchParams('token=tok-1');
    let posts = 0;
    server.use(
      http.post('/api/auth/verify-email', () => {
        posts += 1;
        return posts === 1
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({ error: 'This link has already been used.' }, { status: 401 });
      })
    );
    renderWithProviders(<VerifyEmailPage />, { lang: 'en' });

    expect(await screen.findByText('Email confirmed')).toBeInTheDocument();
    expect(posts).toBe(1);
  });
});

describe('account settings', () => {
  it('says the upload itself failed, rather than a generic error', async () => {
    useAuthStore.setState({ user: ANNA });
    server.use(
      http.get('/api/auth/me', () => HttpResponse.json(ANNA)),
      http.post('/api/auth/me/avatar/presign', () =>
        HttpResponse.json({
          uploadUrl: 'https://storage.test/avatar',
          viewUrl: 'https://storage.test/avatar',
          r2Key: 'avatars/u1',
          contentType: 'image/png',
        })
      ),
      http.put('https://storage.test/avatar', () => new HttpResponse(null, { status: 403 }))
    );
    const user = setupUser();
    const { container } = renderWithProviders(<AccountSettingsPage />, { lang: 'en' });

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File(['x'], 'me.png', { type: 'image/png' }));

    expect(await screen.findByText('Upload to storage failed')).toBeInTheDocument();
  });
});
