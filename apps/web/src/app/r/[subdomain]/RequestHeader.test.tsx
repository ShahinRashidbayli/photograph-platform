import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { RequestHeader } from './RequestHeader';

/**
 * The request form is one of the four pages Studio's "your logo on client
 * pages" covers. Whether there is a logo is the API's answer (`logoUrl` is
 * null off the Studio plan); the header only shows it.
 */
describe('RequestHeader', () => {
  it('heads the form with the studio logo, named after the studio', () => {
    renderWithProviders(
      <RequestHeader displayName="Studio Berg" logoUrl="https://r2.test/logo.png" />,
      { lang: 'de' }
    );

    expect(screen.getByRole('img', { name: 'Studio Berg' })).toHaveAttribute(
      'src',
      'https://r2.test/logo.png'
    );
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('looks as it did without a logo', () => {
    renderWithProviders(<RequestHeader displayName="Studio Berg" logoUrl={null} />, {
      lang: 'en',
    });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/Studio Berg/)).toBeInTheDocument();
  });
});
