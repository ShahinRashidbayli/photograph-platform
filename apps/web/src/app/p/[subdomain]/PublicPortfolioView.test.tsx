import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import PublicPortfolioView from './PublicPortfolioView';
import type { PublicPortfolioPayload } from './page';

// jsdom has no matchMedia; the view asks it for the visitor's colour scheme.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

/**
 * The contact section used to promise a response time ("Within a few hours"),
 * a booking season ("Booking 2026 — 2027") and languages ("Deutsch · English")
 * for every studio — none of which a studio can set. A studio that has
 * configured none of them must not be shown any of them.
 */
describe('PublicPortfolioView', () => {
  const studio: PublicPortfolioPayload = {
    photographer: {
      subdomain: 'studio-berg',
      displayName: 'Studio Berg',
      plan: 'STARTER',
      avatarUrl: null,
    },
    photos: [],
    branding: null,
  };

  it('claims no response time, season or languages the studio never set', () => {
    renderWithProviders(<PublicPortfolioView data={studio} />, { lang: 'en' });

    expect(screen.getByText(/Tell Studio Berg a few details/)).toBeInTheDocument();
    expect(screen.queryByText(/Response time/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/few hours/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Booking 20\d\d/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Languages$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Deutsch · English/)).not.toBeInTheDocument();
  });

  it('invites a German visitor in German, still without the made-up facts', () => {
    renderWithProviders(<PublicPortfolioView data={studio} />, { lang: 'de' });

    expect(screen.getByText(/Erzählen Sie Studio Berg ein paar Details/)).toBeInTheDocument();
    expect(screen.queryByText(/wenigen Stunden/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tell Studio Berg/)).not.toBeInTheDocument();
  });
});
