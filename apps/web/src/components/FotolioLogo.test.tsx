import { render, screen } from '@testing-library/react';
import { FotolioLogo } from './FotolioLogo';

describe('FotolioLogo', () => {
  it('writes the full name beside the badge', () => {
    render(<FotolioLogo />);
    expect(screen.getByText('Fotolio')).toBeInTheDocument();
    // The name is already readable, so the badge adds no second label.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('names the badge when it stands alone', () => {
    render(<FotolioLogo showText={false} />);
    expect(screen.getByRole('img', { name: 'Fotolio' })).toBeInTheDocument();
    expect(screen.queryByText('Fotolio')).not.toBeInTheDocument();
  });

  it.each(['light', 'dark'] as const)('paints a solid badge in the %s theme', (theme) => {
    const { container } = render(<FotolioLogo theme={theme} />);
    expect(container.querySelector('svg rect')?.getAttribute('fill')).toMatch(/^#[0-9A-F]{6}$/i);
  });
});
