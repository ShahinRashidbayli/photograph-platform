import { act, screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { PlanUpgradeDialog } from './PlanUpgradeDialog';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
}));

function raise(detail: Record<string, unknown>) {
  act(() => {
    window.dispatchEvent(new CustomEvent('app:plan-upgrade-required', { detail }));
  });
}

describe('PlanUpgradeDialog', () => {
  it('speaks the UI language and names the plan, not its code', () => {
    renderWithProviders(<PlanUpgradeDialog />, { lang: 'de' });

    // What lib/api raised before, the server's English message included.
    raise({
      message: 'This feature is not included in your plan.',
      capability: 'ANALYTICS',
      requiredPlan: 'STUDIO',
    });

    expect(
      screen.getByText('Diese Funktion ist in Ihrem aktuellen Tarif nicht enthalten.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/not included/)).not.toBeInTheDocument();
    expect(screen.getByText('Verfügbar ab Studio.')).toBeInTheDocument();
    expect(screen.queryByText(/STUDIO/)).not.toBeInTheDocument();
  });

  it('names the cheapest plan for a capability when the server sent none', () => {
    renderWithProviders(<PlanUpgradeDialog />, { lang: 'en' });

    raise({ capability: 'CONTRACTS' });

    expect(screen.getByText('Available from Pro upwards.')).toBeInTheDocument();
  });

  it('calls a seat limit a limit, not a missing feature', () => {
    renderWithProviders(<PlanUpgradeDialog />, { lang: 'de' });

    // StaffInvitationService's limitReached: a plan, no capability.
    raise({ requiredPlan: 'STUDIO' });

    expect(screen.getByText('Ihr aktueller Tarif ist hier an seiner Grenze.')).toBeInTheDocument();
    expect(screen.queryByText(/Funktion/)).not.toBeInTheDocument();
  });
});
