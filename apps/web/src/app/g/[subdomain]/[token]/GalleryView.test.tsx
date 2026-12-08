import { fireEvent, screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import GalleryView from './GalleryView';
import type { DeliveryPhoto, PublicGalleryPayload } from './page';

function photo(n: number): DeliveryPhoto {
  return {
    id: `p${n}`,
    viewUrl: `https://cdn.test/view-${n}.jpg`,
    thumbnailUrl: `https://cdn.test/thumb-${n}.jpg`,
    originalFilename: `IMG_${n}.jpg`,
    fileSizeBytes: 1000,
    width: 4000,
    height: 5000,
    sortOrder: n,
  };
}

const gallery: PublicGalleryPayload = {
  photographerName: 'Studio Berg',
  bookingName: 'Familie Bauer',
  eventType: 'FAMILIE',
  shootDate: '2026-11-06',
  downloadEnabled: true,
  watermarkEnabled: false,
  expiresAt: '2027-11-30T12:00:00Z',
  expired: false,
  photos: [photo(1), photo(2), photo(3)],
  branding: null,
};

/**
 * The page the landing pictures (`_landing/GalleryShowcase`): the first photo as
 * the cover, then count, expiry and "download all" in the client's language. It
 * used to be English whatever the visitor read, with no cover and no expiry.
 */
describe('GalleryView', () => {
  it('shows a German client their gallery in German, under its first photo', () => {
    const { container } = renderWithProviders(
      <GalleryView data={gallery} subdomain="studio-berg" token="tok" />,
      { lang: 'de' }
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Familie Bauer' })).toBeInTheDocument();
    expect(screen.getByText(/Studio Berg/)).toHaveTextContent('Familie · 6. November 2026');
    expect(screen.getByText('3 Fotos · Online bis 30. November 2027')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Alle herunterladen' })).toHaveAttribute(
      'href',
      '/api/public/galleries/studio-berg/tok/download'
    );
    expect(screen.getAllByRole('button', { name: 'Herunterladen' })).toHaveLength(3);
    expect(screen.queryByText(/Download/)).not.toBeInTheDocument();
    expect(container.querySelector('.gv-cover-img')).toHaveAttribute(
      'src',
      'https://cdn.test/view-1.jpg'
    );
  });

  it('counts one photo in the singular and leaves out an expiry it does not have', () => {
    renderWithProviders(
      <GalleryView
        data={{ ...gallery, expiresAt: null, photos: [photo(1)] }}
        subdomain="studio-berg"
        token="tok"
      />,
      { lang: 'en' }
    );

    expect(screen.getByText('1 photo')).toBeInTheDocument();
    expect(screen.queryByText(/Online until/)).not.toBeInTheDocument();
  });

  it('offers no download when the photographer turned downloads off', () => {
    renderWithProviders(
      <GalleryView
        data={{ ...gallery, downloadEnabled: false, watermarkEnabled: true }}
        subdomain="studio-berg"
        token="tok"
      />,
      { lang: 'en' }
    );

    expect(screen.queryByRole('link', { name: 'Download all' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
    expect(screen.getByText(/carry the photographer’s watermark/)).toBeInTheDocument();
  });

  it('shows the studio’s free-text occasion as typed', () => {
    renderWithProviders(
      <GalleryView
        data={{ ...gallery, eventType: 'Babybauch' }}
        subdomain="studio-berg"
        token="tok"
      />,
      { lang: 'en' }
    );

    expect(screen.getByText(/Studio Berg/)).toHaveTextContent('Babybauch · November 6, 2026');
  });

  it('opens a photo as a dialog that Escape closes', () => {
    renderWithProviders(<GalleryView data={gallery} subdomain="studio-berg" token="tok" />, {
      lang: 'en',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open IMG_2.jpg' }));
    expect(screen.getByRole('dialog', { name: 'IMG_2.jpg' })).toHaveAttribute('aria-modal', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
