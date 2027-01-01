import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import type { Locale } from '@/lib/i18n';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import { RequestSessionModal } from './RequestSessionModal';

/**
 * The portal's request form sends the language the Customer reads it in, so
 * the studio's Customer messages about the request (and the booking it
 * becomes) are written in that language.
 */
async function sendRequest(lang: Locale) {
  const sent: Record<string, unknown>[] = [];
  server.use(
    http.post('/api/customer/inquiry-requests', async ({ request }) => {
      sent.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json({}, { status: 201 });
    })
  );
  const user = setupUser();
  renderWithProviders(<RequestSessionModal email="anna@example.test" onClose={jest.fn()} />, {
    lang,
  });

  await user.click(screen.getByRole('button', { name: 'Portrait' }));
  await user.click(screen.getByRole('button', { name: '€500–1.000' }));
  const date = screen.getByLabelText(lang === 'de' ? 'Wunschdatum *' : 'Preferred date *');
  await user.type(date, lang === 'de' ? '12.06.2099' : '06/12/2099');
  await user.tab();
  await user.click(
    screen.getByRole('button', { name: lang === 'de' ? /Anfrage senden/ : /Send request/ })
  );

  await waitFor(() => expect(sent).toHaveLength(1));
  return sent[0];
}

describe('RequestSessionModal', () => {
  it('sends English when the portal is in English', async () => {
    const body = await sendRequest('en');
    expect(body).toMatchObject({
      eventType: 'PORTRAIT',
      proposedDate: '2099-06-12',
      language: 'en',
    });
  });

  it('sends German when the portal is in German', async () => {
    const body = await sendRequest('de');
    expect(body).toMatchObject({ language: 'de' });
  });
});

/**
 * Sign-in asks for no name, so the first request is where the studio learns it.
 * The portal passes `askName` while the account has none.
 */
describe('RequestSessionModal for a Customer without a name', () => {
  const nameless: AuthUser = {
    id: 'u1',
    email: 'anna@example.test',
    fullName: '',
    role: 'CUSTOMER',
    emailVerified: true,
    tenant: { subdomain: 'studio', plan: 'STARTER' },
  };

  beforeEach(() => useAuthStore.setState({ user: nameless }));
  afterEach(() => useAuthStore.setState({ user: null }));

  function fillTheRest(user: ReturnType<typeof setupUser>) {
    return (async () => {
      await user.click(screen.getByRole('button', { name: 'Portrait' }));
      await user.click(screen.getByRole('button', { name: '€500–1.000' }));
      await user.type(screen.getByLabelText('Preferred date *'), '06/12/2099');
      await user.tab();
    })();
  }

  it('asks for the name and sends nothing without it', async () => {
    let posts = 0;
    server.use(
      http.post('/api/customer/inquiry-requests', () => {
        posts += 1;
        return HttpResponse.json({}, { status: 201 });
      })
    );
    const user = setupUser();
    renderWithProviders(
      <RequestSessionModal email="anna@example.test" askName onClose={jest.fn()} />,
      { lang: 'en' }
    );

    await fillTheRest(user);
    await user.click(screen.getByRole('button', { name: /Send request/ }));

    expect(await screen.findByText('Please enter your name.')).toBeInTheDocument();
    expect(posts).toBe(0);
  });

  it('sends the name, and the signed-in user keeps it', async () => {
    const sent: Record<string, unknown>[] = [];
    server.use(
      http.post('/api/customer/inquiry-requests', async ({ request }) => {
        sent.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json({}, { status: 201 });
      })
    );
    const user = setupUser();
    renderWithProviders(
      <RequestSessionModal email="anna@example.test" askName onClose={jest.fn()} />,
      { lang: 'de' }
    );

    await user.type(screen.getByLabelText('Ihr Name *'), '  Anna Berg ');
    await user.click(screen.getByRole('button', { name: 'Portrait' }));
    await user.click(screen.getByRole('button', { name: '€500–1.000' }));
    await user.type(screen.getByLabelText('Wunschdatum *'), '12.06.2099');
    await user.tab();
    await user.click(screen.getByRole('button', { name: /Anfrage senden/ }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ fullName: 'Anna Berg' });
    await waitFor(() => expect(useAuthStore.getState().user?.fullName).toBe('Anna Berg'));
  });

  it('does not ask a Customer who has a name', async () => {
    renderWithProviders(<RequestSessionModal email="anna@example.test" onClose={jest.fn()} />, {
      lang: 'en',
    });
    expect(screen.queryByLabelText('Your name *')).not.toBeInTheDocument();
  });
});
