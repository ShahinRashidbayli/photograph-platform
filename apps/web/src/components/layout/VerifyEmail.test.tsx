import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { VerifyEmailBanner } from './VerifyEmail';

/**
 * Found in QA: with verification switched off on the deployment, the banner
 * still said "einige Funktionen bleiben gesperrt" — and nothing was.
 */
describe('VerifyEmailBanner', () => {
  it('says features stay locked where the gate is on', () => {
    renderWithProviders(<VerifyEmailBanner email="anna@example.test" />, { lang: 'de' });

    expect(screen.getByText(/Einige Funktionen bleiben gesperrt/)).toBeInTheDocument();
  });

  it('promises no lock where the gate is off', () => {
    renderWithProviders(<VerifyEmailBanner email="anna@example.test" locked={false} />, {
      lang: 'de',
    });

    expect(screen.queryByText(/gesperrt/)).not.toBeInTheDocument();
    expect(screen.getByText(/anna@example\.test/)).toBeInTheDocument();
  });
});
