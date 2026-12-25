import React from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { VerifyEmailBanner } from './VerifyEmail';

/**
 * The banner every unverified photographer sees on every dashboard page — so
 * what it costs in space, and whether it says what is actually locked, matter
 * more than for a one-off notice. Which of the two sentences shows is decided
 * by a breakpoint in globals.css, which jsdom does not load.
 */
describe('VerifyEmailBanner', () => {
  it('names what stays locked until the address is confirmed', () => {
    const { container } = renderWithProviders(<VerifyEmailBanner email="lena@studio.test" />, {
      lang: 'en',
    });

    expect(container.querySelector('.verify-banner-full')).toHaveTextContent(
      "Confirm your email. We sent a verification link to lena@studio.test. Until you confirm, you can't edit leads or bookings, or publish portfolio photos."
    );
    expect(screen.getByRole('button', { name: 'Resend email' })).toBeInTheDocument();
  });

  it('has one short sentence for a phone', () => {
    const { container } = renderWithProviders(<VerifyEmailBanner email="lena@studio.test" />, {
      lang: 'de',
    });

    expect(container.querySelector('.verify-banner-short')).toHaveTextContent(
      'E-Mail bestätigen, um Leads und Buchungen zu bearbeiten und Fotos zu veröffentlichen.'
    );
  });

  // The cream palette was hardcoded, so it stayed light on the dark theme.
  it('takes its colours from the theme', () => {
    renderWithProviders(<VerifyEmailBanner email="lena@studio.test" />, { lang: 'en' });

    expect(screen.getByRole('status').getAttribute('style')).not.toMatch(/#FFFBEB|255, 251, 235/i);
  });

  it('resends the link once and says so', async () => {
    let sent = 0;
    server.use(
      http.post('/api/auth/resend-verification', () => {
        sent += 1;
        return new HttpResponse(null, { status: 204 });
      })
    );
    const user = setupUser();
    renderWithProviders(<VerifyEmailBanner email="lena@studio.test" />, { lang: 'en' });

    await user.click(screen.getByRole('button', { name: 'Resend email' }));

    expect(await screen.findByRole('button', { name: 'Email sent' })).toBeDisabled();
    expect(screen.getByText(/We sent a fresh verification link to lena@studio.test/)).toBeVisible();
    expect(sent).toBe(1);
  });
});
