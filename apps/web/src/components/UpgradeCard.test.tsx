import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { UpgradeCard } from './UpgradeCard';

describe('UpgradeCard', () => {
  it('names the required plan as the plan cards do, not by its code', () => {
    renderWithProviders(<UpgradeCard capability="ANALYTICS" title="Berichte" body="…" />, {
      lang: 'de',
    });

    expect(screen.getByRole('button', { name: 'Auf Studio upgraden' })).toBeInTheDocument();
    expect(screen.queryByText(/STUDIO/)).not.toBeInTheDocument();
  });
});
