import { render, screen } from '@testing-library/react';
import { PhotographerLegalPage } from './PhotographerLegalPage';
import { DATENSCHUTZ } from '@/lib/legal-content';
import type { PhotographerLegal } from '@/lib/photographer-legal';

/**
 * Stripe.js sets its cookies only once a client starts a payment (see
 * StripePaymentModal.load.test.ts). Both privacy notices a client can reach —
 * the studio's and Fotolio's — have to say so, or the cookies are undisclosed.
 */
describe('Datenschutz covers the Stripe payment step', () => {
  it("names Stripe's cookies in the studio's notice", () => {
    const legal = { subdomain: 'studio', complete: true } as PhotographerLegal;
    render(<PhotographerLegalPage legal={legal} variant="datenschutz" />);

    expect(screen.getByRole('heading', { name: 'Zahlungen über Stripe' })).toBeInTheDocument();
    expect(screen.getByText(/__stripe_mid und __stripe_sid/)).toBeInTheDocument();
  });

  it("names Stripe's cookies in Fotolio's notice", () => {
    expect(JSON.stringify(DATENSCHUTZ)).toMatch(/Zahlung gestartet wird.*__stripe_mid/);
  });
});
