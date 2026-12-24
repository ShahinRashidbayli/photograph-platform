import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import GalleryView from './GalleryView';
import type { PublicGalleryPayload } from './page';

const gallery: PublicGalleryPayload = {
  photographerName: 'Studio Berg',
  bookingName: 'Hochzeit Anna & Ben',
  eventType: 'Wedding',
  shootDate: null,
  downloadEnabled: false,
  watermarkEnabled: false,
  expiresAt: null,
  expired: false,
  photos: [],
  branding: null,
};

/**
 * The gallery is where a Customer spends longest, and one of the four pages
 * Studio's "your logo on client pages" covers. The API sends `logoUrl` only
 * for a plan with white-label branding.
 */
describe('GalleryView', () => {
  it('heads the gallery with the studio logo in place of its name', () => {
    renderWithProviders(
      <GalleryView
        data={{
          ...gallery,
          branding: { logoUrl: 'https://r2.test/logo.png', brandColor: null, whiteLabel: true },
        }}
        subdomain="studio-berg"
        token="t"
      />,
      { lang: 'en' }
    );

    expect(screen.getByRole('img', { name: 'Studio Berg' })).toHaveAttribute(
      'src',
      'https://r2.test/logo.png'
    );
    expect(screen.queryByText('Delivered with')).not.toBeInTheDocument();
  });

  it('keeps the name and the platform footer on a plan without the logo', () => {
    renderWithProviders(
      <GalleryView
        data={{ ...gallery, branding: { logoUrl: null, brandColor: null, whiteLabel: false } }}
        subdomain="studio-berg"
        token="t"
      />,
      { lang: 'en' }
    );

    expect(screen.queryByRole('img', { name: 'Studio Berg' })).not.toBeInTheDocument();
    expect(screen.getByText('Studio Berg')).toBeInTheDocument();
    expect(screen.getByText('Fotolio')).toBeInTheDocument();
  });
});
