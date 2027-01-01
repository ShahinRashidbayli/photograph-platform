import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useCreateInquiryRequest } from '@/hooks/useInquiryRequests';
import { bookingsQueryKey } from '@/hooks/useBookings';
import { useAuthStore, type AuthUser } from '@/store/authStore';

const PHOTOGRAPHER: AuthUser = {
  id: 'u1',
  email: 'anna@example.test',
  fullName: 'Anna',
  role: 'PHOTOGRAPHER',
  emailVerified: true,
  tenant: { subdomain: 'anna-foto', plan: 'STARTER' },
  language: 'de',
};

function entitlements(capabilities: string[]) {
  return http.get('/api/entitlements', () =>
    HttpResponse.json({
      plan: capabilities.includes('ANALYTICS') ? 'STUDIO' : 'STARTER',
      capabilities,
      galleryRetentionDays: 60,
      seats: 1,
      commissionBps: 200,
      writable: true,
      lockReason: null,
      trialEndsAt: null,
      subscriptionStatus: 'ACTIVE',
    })
  );
}

/**
 * The Reports data and the client's session request, against a faked
 * API. Pins what useAnalytics did as a hand-rolled loader: a 402 is "locked",
 * not an error, and choosing a year re-reads for that year.
 */
function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, Wrapper };
}

function figures(year: number) {
  return { year, availableYears: [2026, 2025] };
}

describe('useAnalytics', () => {
  it('reads a plan without reports as locked, not as an error', async () => {
    server.use(http.get('/api/analytics', () => HttpResponse.json({}, { status: 402 })));
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.locked).toBe(true));
    expect(result.current.error).toBeNull();
  });

  describe('for a photographer whose plan is known', () => {
    beforeEach(() => useAuthStore.setState({ user: PHOTOGRAPHER }));
    afterEach(() => useAuthStore.setState({ user: null }));

    // The 402 it used to send opened the upgrade dialog on a mere visit.
    it('does not ask when the plan lacks reports, and reads as locked', async () => {
      let asked = 0;
      server.use(
        entitlements(['CONTRACTS']),
        http.get('/api/analytics', () => {
          asked++;
          return HttpResponse.json({}, { status: 402 });
        })
      );
      const { Wrapper } = wrapper();
      const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });

      expect(result.current.loading).toBe(true);
      expect(result.current.locked).toBe(false);
      await waitFor(() => expect(result.current.locked).toBe(true));
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(asked).toBe(0);
    });

    it('asks once the plan is known to include reports', async () => {
      server.use(
        entitlements(['ANALYTICS']),
        http.get('/api/analytics', () => HttpResponse.json(figures(2026)))
      );
      const { Wrapper } = wrapper();
      const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });

      await waitFor(() => expect(result.current.year).toBe(2026));
      expect(result.current.locked).toBe(false);
    });

    it('still asks when the plan cannot be read', async () => {
      server.use(
        http.get('/api/entitlements', () => HttpResponse.json({}, { status: 500 })),
        http.get('/api/analytics', () => HttpResponse.json(figures(2026)))
      );
      const { Wrapper } = wrapper();
      const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });

      await waitFor(() => expect(result.current.year).toBe(2026));
    });
  });

  it('re-reads for a chosen year and keeps the last one showing meanwhile', async () => {
    server.use(
      http.get('/api/analytics', ({ request }) => {
        const year = Number(new URL(request.url).searchParams.get('year') ?? 2026);
        return HttpResponse.json(figures(year));
      })
    );
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.year).toBe(2026));

    act(() => result.current.selectYear(2025));

    expect(result.current.data?.year).toBe(2026);
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.year).toBe(2025));
    expect(result.current.loading).toBe(false);
  });

  it('turns any other failure into a translatable error', async () => {
    server.use(http.get('/api/analytics', () => HttpResponse.json({}, { status: 500 })));
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => useAnalytics(), { wrapper: Wrapper });

    // After the one retry any non-402 failure gets.
    await waitFor(() => expect(result.current.error).toEqual({ key: 'analytics.loadError' }), {
      timeout: 4000,
    });
    expect(result.current.locked).toBe(false);
  });
});

describe('useCreateInquiryRequest', () => {
  it('refreshes the client’s bookings, which list the request', async () => {
    server.use(
      http.post('/api/customer/inquiry-requests', () => new HttpResponse(null, { status: 201 }))
    );
    const { client, Wrapper } = wrapper();
    client.setQueryData(bookingsQueryKey(false), []);
    const { result } = renderHook(() => useCreateInquiryRequest(), { wrapper: Wrapper });

    await act(() =>
      result.current.mutateAsync({
        eventType: 'PORTRAIT',
        budgetRange: 'UNDER_500',
        proposedDate: '2027-01-15',
        location: null,
        message: null,
        website: '',
        language: 'de',
      })
    );

    expect(client.getQueryState(bookingsQueryKey(false))?.isInvalidated).toBe(true);
  });
});
