import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { bookingsQueryKey } from '@/hooks/useBookings';
import { sessionUserKey } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/authStore';
import type { CustomerLanguage } from '@/types/api';

/** What a client asks for a session with — see `CreateInquiryRequest` on the API. */
export interface InquiryRequestInput {
  eventType: string;
  budgetRange: string;
  proposedDate: string;
  location: string | null;
  message: string | null;
  /** Honeypot: left empty by people, filled by bots. */
  website: string;
  /** The language the Customer reads, so the studio's Customer messages use it. */
  language: CustomerLanguage;
  /**
   * The Customer's name, sent only while their account has none: sign-in asks
   * for no name, so the first request is where the studio learns it. The
   * account keeps it; the API ignores it once the account has a name.
   */
  fullName?: string | null;
}

/** Mirrors `InquiryRequestResponse` on the API, as the client reads their own. */
export interface CustomerInquiryRequest {
  id: string;
  eventType: string;
  budgetRange: string;
  proposedDate: string | null;
  location: string | null;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BOOKING_CREATED';
  createdAt: string;
}

export function customerInquiryRequestsKey() {
  return ['inquiry-requests', 'customer'] as const;
}

/**
 * The client's own requests. Until the photographer answers, a request exists
 * nowhere else the client can see — it only becomes a booking once accepted.
 */
export function useCustomerInquiryRequests(enabled = true) {
  return useQuery({
    queryKey: customerInquiryRequestsKey(),
    enabled,
    queryFn: async () => {
      const res = await api.get<CustomerInquiryRequest[]>('/api/customer/inquiry-requests');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

/**
 * A client asking their photographer for a session. The photographer (tenant)
 * is resolved from the client's own session on the backend — no subdomain is
 * sent. Refreshes the client's requests, where it appears as waiting, and their
 * bookings — and, when it carried their name, the signed-in user, so the
 * portal greets them by it and the next request does not ask again.
 */
export function useCreateInquiryRequest() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (input: InquiryRequestInput) => api.post('/api/customer/inquiry-requests', input),
    onSuccess: (_res, input) => {
      // The account kept the name (the API stores it only while it has none).
      // Written here rather than refetched: the shell reads `/me` once per
      // session, so a refetch would never reach the store.
      const user = useAuthStore.getState().user;
      if (input.fullName && user && !user.fullName?.trim()) {
        const named = { ...user, fullName: input.fullName };
        setUser(named);
        qc.setQueryData(sessionUserKey(), named);
      }
      return Promise.all([
        qc.invalidateQueries({ queryKey: customerInquiryRequestsKey() }),
        qc.invalidateQueries({ queryKey: bookingsQueryKey(false) }),
      ]);
    },
  });
}
