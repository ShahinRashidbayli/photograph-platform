import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import { ShellBrand } from './ShellBrand';

function signIn(role: string) {
  const user: AuthUser = {
    id: 'u1',
    email: 'maria@example.test',
    fullName: 'Maria',
    role,
    emailVerified: true,
    tenant: { subdomain: 'studio-berg', plan: 'STUDIO' },
  };
  useAuthStore.setState({ user });
}

function studioBranding(logoUrl: string | null) {
  const calls: string[] = [];
  server.use(
    http.get('/api/customer/branding', ({ request }) => {
      calls.push(request.url);
      return HttpResponse.json({
        studioName: 'Studio Berg',
        branding: { logoUrl, brandColor: null, whiteLabel: logoUrl !== null },
      });
    })
  );
  return calls;
}

/** Fotolio's wordmark: the "F" is the badge glyph, the rest is text. */
const fotolioMark = () => screen.queryByText('otolio');

/**
 * The Customer portal's shell, the fourth page Studio's "your logo on client
 * pages" covers. The API decides whether there is a logo; the shell shows it
 * in place of Fotolio's mark, and only to a Customer.
 */
describe('ShellBrand', () => {
  afterEach(() => useAuthStore.setState({ user: null }));

  it("heads a Customer's portal with their studio's logo", async () => {
    studioBranding('https://r2.test/logo.png');
    signIn('CUSTOMER');
    renderWithProviders(<ShellBrand theme="light" />, { lang: 'en' });

    expect(await screen.findByRole('img', { name: 'Studio Berg' })).toHaveAttribute(
      'src',
      'https://r2.test/logo.png'
    );
    expect(fotolioMark()).not.toBeInTheDocument();
  });

  it("keeps Fotolio's mark when the studio's plan sends no logo", async () => {
    const calls = studioBranding(null);
    signIn('CUSTOMER');
    renderWithProviders(<ShellBrand theme="light" />, { lang: 'en' });

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(screen.queryByRole('img', { name: 'Studio Berg' })).not.toBeInTheDocument();
    expect(fotolioMark()).toBeInTheDocument();
  });

  it('never asks for a Customer branding on behalf of a photographer', async () => {
    const calls = studioBranding('https://r2.test/logo.png');
    signIn('PHOTOGRAPHER');
    renderWithProviders(<ShellBrand theme="light" />, { lang: 'en' });

    expect(fotolioMark()).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toHaveLength(0);
  });
});
