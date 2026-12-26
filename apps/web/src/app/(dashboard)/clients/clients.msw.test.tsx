import React from 'react';
import { isInaccessible, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { clientsKey } from '@/hooks/useClients';
import { useSaveBooking, type BookingPayload } from '@/hooks/useBookings';
import type { Booking, Client, Invoice } from '@/types/api';
import type { Contract } from '@/hooks/useContracts';
import type { Gallery } from '@/hooks/useGalleries';
import { useAuthStore } from '@/store/authStore';
import ClientsPage from './page';

let mockQuery = '';
jest.mock('next/navigation', () => ({
  usePathname: () => '/clients',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(mockQuery),
  useParams: () => ({}),
}));

// jsdom has no matchMedia; the screen asks it whether to split into list/detail panes.
// A wide screen unless a test says otherwise.
function screenWidth(narrow: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: narrow && query.includes('900px'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
screenWidth(false);

/**
 * The client directory against a faked API.
 *
 * <p>Behaviour kept across the move to hooks: notes save in place, a failed
 * save keeps the draft open, and a failed load offers a retry. The last case
 * is new with the cache — clients are derived from bookings, so saving a
 * booking has to mark this list stale.
 */
const CLIENT: Client = {
  id: 'c1',
  fullName: 'Maria Weber',
  email: 'maria@example.de',
  notes: '',
  totalBookings: 1,
  totalSpentCents: 120000,
  upcomingBookings: 1,
  createdAt: '2026-09-01T00:00:00Z',
};

describe('ClientsPage', () => {
  it('saves a note in place', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.patch('/api/clients/c1/notes', () =>
        HttpResponse.json({ ...CLIENT, notes: 'Prefers mornings' })
      )
    );
    const user = setupUser();
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    await user.click(await screen.findByRole('button', { name: /Edit/ }));
    await user.type(
      screen.getByPlaceholderText('Add a private note about this client…'),
      'Prefers mornings'
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Prefers mornings')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('keeps the draft open when saving fails', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.patch('/api/clients/c1/notes', () => HttpResponse.json({}, { status: 500 }))
    );
    const user = setupUser();
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    await user.click(await screen.findByRole('button', { name: /Edit/ }));
    await user.type(screen.getByPlaceholderText('Add a private note about this client…'), 'x');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Couldn’t save the note. Please try again.')
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Add a private note about this client…')).toHaveValue('x');
  });

  it('offers a retry when the list cannot be loaded', async () => {
    let fail = true;
    server.use(
      http.get('/api/clients', () =>
        fail ? HttpResponse.json({}, { status: 500 }) : HttpResponse.json([CLIENT])
      )
    );
    const user = setupUser();
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByText("Couldn't load clients")).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect((await screen.findAllByText('Maria Weber')).length).toBeGreaterThan(0);
  });
});

describe('the directory is derived from bookings', () => {
  it('shows each client with the figures their bookings add up to', async () => {
    server.use(
      http.get('/api/clients', () =>
        HttpResponse.json([
          { ...CLIENT, totalBookings: 3, upcomingBookings: 2, lastBookingDate: '2026-10-12' },
        ])
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByText(/3 bookings/)).toBeInTheDocument();
    expect(screen.getAllByText('2 upcoming').length).toBeGreaterThan(0);
    expect(screen.getByText('Collected')).toBeInTheDocument();
  });

  // The strip counts clients with a shoot ahead, as Übersicht's "Aktive Kunden"
  // does; it once borrowed the bookings page's "Aktive Buchungen" label.
  it('labels the clients with a shoot ahead as clients, not bookings', async () => {
    server.use(http.get('/api/clients', () => HttpResponse.json([CLIENT])));
    renderWithProviders(<ClientsPage />, { lang: 'de' });

    expect(await screen.findByText('Aktive Kunden')).toBeInTheDocument();
    expect(screen.getByText('Kunden mit anstehenden Terminen')).toBeInTheDocument();
    expect(screen.queryByText('Aktive Buchungen')).toBeNull();
  });

  it('explains where clients come from while there are none', async () => {
    server.use(http.get('/api/clients', () => HttpResponse.json([])));
    renderWithProviders(<ClientsPage />, { lang: 'de' });

    expect(await screen.findByText('Noch keine Kunden')).toBeInTheDocument();
    expect(
      screen.getByText('Kunden erscheinen hier automatisch, sobald Sie ihre erste Buchung anlegen.')
    ).toBeInTheDocument();
  });
});

const BOOKING = {
  id: 'b1',
  clientName: 'Maria Weber',
  clientEmail: 'maria@example.de',
  eventDate: '2026-10-12',
  eventType: 'Wedding',
  status: 'CANCELLED',
  totalAmountCents: 0,
  depositAmountCents: 0,
  createdAt: '2026-09-01T00:00:00Z',
} as Booking;

const GALLERY = {
  id: 'g1',
  bookingId: 'b1',
  bookingName: 'Maria Weber',
  eventType: 'Wedding gallery',
  shootDate: '2026-10-12',
  photoCount: 3,
  expiryState: 'ACTIVE',
} as Gallery;

const INVOICE = {
  id: 'i1',
  bookingId: 'b1',
  invoiceNumber: 'RE-2026-0001',
  totalCents: 120000,
  live: true,
  collectable: false,
  overdue: false,
  stornoOfId: null,
  issuedAt: '2026-09-20T00:00:00Z',
} as Invoice;

const CONTRACT = {
  id: 'k1',
  bookingId: 'b1',
  status: 'SIGNED',
  title: 'Wedding contract',
  signedAt: '2026-09-10T00:00:00Z',
  sentAt: null,
  createdAt: '2026-09-01T00:00:00Z',
} as Contract;

function onPlan(capabilities: string[]) {
  useAuthStore.setState({
    user: {
      id: 'u1',
      email: 'anna@example.de',
      fullName: 'Anna',
      role: 'PHOTOGRAPHER',
      emailVerified: true,
      tenant: { subdomain: 'anna-foto', plan: 'STUDIO' },
    },
  });
  server.use(
    http.get('/api/entitlements', () => HttpResponse.json({ plan: 'STUDIO', capabilities }))
  );
}

describe('the client detail', () => {
  beforeEach(() => onPlan(['CONTRACTS']));
  afterEach(() => useAuthStore.setState({ user: null }));

  it('lists the client’s bookings, galleries, invoices and contracts, each linking to its screen', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () =>
        HttpResponse.json({
          client: CLIENT,
          bookings: [BOOKING],
          galleries: [GALLERY],
          invoices: [INVOICE],
          contracts: [CONTRACT],
        })
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    const booking = await screen.findByRole('link', { name: /Wedding\b.*Cancelled/ });
    expect(booking).toHaveAttribute('href', '/bookings?id=b1');
    expect(screen.getByRole('link', { name: /Wedding gallery/ })).toHaveAttribute(
      'href',
      '/galleries?id=g1'
    );
    expect(screen.getByRole('link', { name: /RE-2026-0001.*Paid/ })).toHaveAttribute(
      'href',
      '/bookings?id=b1'
    );
    expect(await screen.findByRole('link', { name: /Wedding contract.*Signed/ })).toHaveAttribute(
      'href',
      '/bookings?id=b1'
    );
  });

  // One invoice's total is the amount it was written for — rounded, €1,234.56
  // read as €1,235 next to the invoice number it belongs to.
  it('shows an invoice total to the cent', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () =>
        HttpResponse.json({
          client: CLIENT,
          bookings: [],
          galleries: [],
          invoices: [{ ...INVOICE, totalCents: 123_456 }],
          contracts: [],
        })
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(
      await screen.findByRole('link', { name: /RE-2026-0001.*€1,234\.56/ })
    ).toBeInTheDocument();
  });

  it('calls a purged gallery deleted, not expired', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () =>
        HttpResponse.json({
          client: CLIENT,
          bookings: [BOOKING],
          galleries: [{ ...GALLERY, expiryState: 'PURGED' }],
          invoices: [],
          contracts: [],
        })
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(
      await screen.findByRole('link', { name: /Wedding gallery.*Deleted/ })
    ).toBeInTheDocument();
  });

  it('leaves contracts out on a plan without them, as the bookings page does', async () => {
    onPlan([]);
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () =>
        HttpResponse.json({
          client: CLIENT,
          bookings: [BOOKING],
          galleries: [],
          invoices: [],
          contracts: [CONTRACT],
        })
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByText('No galleries for this client yet.')).toBeInTheDocument();
    expect(screen.queryByText('Wedding contract')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Contracts' })).not.toBeInTheDocument();
  });

  it('says so for each section that is empty', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () =>
        HttpResponse.json({
          client: CLIENT,
          bookings: [BOOKING],
          galleries: [],
          invoices: [],
          contracts: [],
        })
      )
    );
    renderWithProviders(<ClientsPage />, { lang: 'de' });

    expect(await screen.findByText('Noch keine Galerien für diesen Kunden.')).toBeInTheDocument();
    expect(screen.getByText('Noch keine Rechnungen für diesen Kunden.')).toBeInTheDocument();
    expect(await screen.findByText('Noch keine Verträge für diesen Kunden.')).toBeInTheDocument();
  });

  it('keeps the rest of the detail when the records cannot be loaded', async () => {
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT])),
      http.get('/api/clients/c1', () => HttpResponse.json({}, { status: 500 }))
    );
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(
      await screen.findByText('Couldn’t load this client’s bookings and documents.')
    ).toBeInTheDocument();
    expect(screen.getByText('Client notes')).toBeInTheDocument();
  });
});

describe('the directory follows the bookings', () => {
  it('marks clients stale when a booking is saved', async () => {
    server.use(
      http.post('/api/bookings', () => HttpResponse.json({ id: 'b1', eventDate: '2027-01-01' }))
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(clientsKey(), [CLIENT]);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSaveBooking(), { wrapper });

    await result.current.mutateAsync({ payload: { clientName: 'x' } as BookingPayload });

    await waitFor(() => expect(client.getQueryState(clientsKey())?.isInvalidated).toBe(true));
  });
});

// Hidden by an ancestor's `display: none`, as the off-screen pane is.
const isVisible = (el: HTMLElement) => !isInaccessible(el);

const JONAS: Client = {
  ...CLIENT,
  id: 'c2',
  fullName: 'Jonas Keller',
  email: 'jonas@example.de',
};

/**
 * A link to one client (`/clients?selected=…`) opens that client's detail on a
 * phone too, as a link to one booking does (#145). It used to open the list.
 */
describe('a link to one client on a narrow screen', () => {
  beforeEach(() => {
    screenWidth(true);
    server.use(
      http.get('/api/clients', () => HttpResponse.json([CLIENT, JONAS])),
      http.get('/api/clients/:id', ({ params }) =>
        HttpResponse.json({
          client: params.id === 'c2' ? JONAS : CLIENT,
          bookings: [],
          galleries: [],
          invoices: [],
          contracts: [],
        })
      )
    );
  });
  afterEach(() => {
    screenWidth(false);
    mockQuery = '';
  });

  it('opens the linked client, not the list', async () => {
    mockQuery = 'selected=c2';
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByRole('button', { name: 'All clients' })).toBeVisible();
    // The name shows twice: in the hidden list row and in the detail header.
    await waitFor(() =>
      expect(screen.getAllByText('Jonas Keller').filter((el) => isVisible(el))).toHaveLength(1)
    );
    expect(screen.getByRole('button', { name: /Jonas Keller/, hidden: true })).not.toBeVisible();
    expect(screen.getByPlaceholderText('Search name or email…')).not.toBeVisible();
  });

  it('opens the list, not another client, when the linked client is gone', async () => {
    mockQuery = 'selected=deleted';
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByRole('button', { name: /Jonas Keller/ })).toBeVisible();
    expect(screen.getByPlaceholderText('Search name or email…')).toBeVisible();
    expect(screen.getByRole('button', { name: 'All clients', hidden: true })).not.toBeVisible();
  });

  it('opens the list without a link', async () => {
    renderWithProviders(<ClientsPage />, { lang: 'en' });

    expect(await screen.findByRole('button', { name: /Jonas Keller/ })).toBeVisible();
    expect(screen.getByRole('button', { name: 'All clients', hidden: true })).not.toBeVisible();
  });
});
