import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/lib/api';
import { asyncError } from '@/lib/async-error';
import { useEntitlements } from '@/hooks/useEntitlements';
import type { LeadSource } from '@/types/api';

/**
 * One window's figures as raw values. Mirrors `AnalyticsResponse.Figures` on
 * the API. Rates and changes are worked out on screen, never sent.
 */
export interface Figures {
  /** Booked: the quoted value of the Billable bookings with a shoot in the window. */
  bookedCents: number;
  /** Invoiced in the window, net of Storno. */
  invoicedCents: number;
  /** Collected in the window, by the day the money arrived. */
  collectedCents: number;
  billableBookings: number;
  /** Bookings with a shoot in the window that were cancelled or declined. */
  notHappening: number;
  /** Enquiries that arrived in the window, the Customer portal included. */
  enquiries: number;
  /** Of those, the ones that became a Billable booking. */
  wonEnquiries: number;
}

/** One calendar month. Mirrors `AnalyticsResponse.MonthFigures` on the API. */
export interface MonthFigures {
  /** 1-12 */
  month: number;
  bookedCents: number;
  invoicedCents: number;
  collectedCents: number;
  billableBookings: number;
  enquiries: number;
}

/**
 * Codes, never words: the screen names each in the user's language. A lead's
 * own source, or `PORTAL` for a signed-in Customer's request, as on the API
 * (`AnalyticsResponse.EnquirySourceCode`) and in the Enquiries inbox.
 */
export type EnquirySourceCode = LeadSource | 'PORTAL';

/** A slice of the window's Billable bookings. Mirrors `AnalyticsResponse.BookedShare`. */
export interface BookedShare {
  /** As the studio wrote it; null for no package, or no photographer. */
  name: string | null;
  billableBookings: number;
  bookedCents: number;
}

/** Mirrors `AnalyticsResponse` on the API. */
export interface Analytics {
  year: number;
  /** Newest first. */
  availableYears: number[];
  /**
   * The days `current` covers and `previous` is compared with, as ISO dates:
   * 1 January to today for the current year, the whole year otherwise. The
   * previous dates are null for a year that has not started.
   */
  window: { from: string; to: string; previousFrom: string | null; previousTo: string | null };
  current: Figures;
  /** Null for a year that has not started: nothing is like it to compare with. */
  previous: Figures | null;
  /** The current year's Billable bookings with a shoot after today; null for any other year. */
  stillToShoot: { billableBookings: number; bookedCents: number } | null;
  /** The whole calendar year, January first: later months hold the shoots already booked. */
  months: MonthFigures[];
  /** The year before, the same way; null when `previous` is. */
  previousMonths: MonthFigures[] | null;
  /** Where the year's Live invoices stand today. */
  money: {
    outstandingCents: number;
    overdueCents: number;
    overdueInvoices: number;
    liveInvoices: number;
    averageInvoiceCents: number;
  };
  /** Biggest first. */
  enquirySources: { source: EnquirySourceCode; enquiries: number; wonEnquiries: number }[];
  /** Biggest first. */
  packages: BookedShare[];
  /** Biggest first. */
  photographers: BookedShare[];
}

/** Mirrors `YearSummaryResponse` on the API. */
export interface YearSummary {
  /** The current calendar year in Europe/Berlin. */
  year: number;
  /** The quoted value of this year's Billable bookings. */
  bookedCents: number;
  /** The year so far, net of Storno — the report's year total. */
  invoicedCents: number;
  /** The payments that arrived this year — the report's year total. */
  collectedCents: number;
  /** The Billable bookings with a shoot this month (Europe/Berlin), past days included. */
  billableBookingsThisMonth: number;
}

/**
 * The year a summary covers, or this calendar year until it has answered:
 * the tiles name their year before the summary has said which it is, and a
 * failed read still needs a label.
 */
export function summaryYear(summary: YearSummary | undefined, today: Date = new Date()): number {
  return summary?.year ?? today.getFullYear();
}

/** `null` is "the server's choice" — the current year, or the latest with data. */
export function analyticsKey(year: number | null) {
  return ['analytics', year] as const;
}

export function yearSummaryKey() {
  return ['yearSummary'] as const;
}

/**
 * Booked, Invoiced and Collected for the current year, and this month's
 * Billable bookings: the dashboard tiles and the bookings overview. On every plan; unlike `useAnalytics`, the endpoint
 * has no plan gate.
 *
 * <p>Booking, invoice and payment mutations invalidate it. `staleTime: 0` is
 * for the payment none of them sees: a Customer paying by card lands through
 * the Stripe webhook, on nobody's screen.
 */
export function useYearSummary() {
  return useQuery({
    queryKey: yearSummaryKey(),
    staleTime: 0,
    queryFn: async () => (await api.get<YearSummary>('/api/analytics/summary')).data,
  });
}

/**
 * One year of the studio's figures, for the Reports screen.
 *
 * <p>`staleTime: 0`: every invoice, payment and booking write changes these
 * numbers, and none of those mutations invalidates them. Cached figures show
 * at once and are re-read behind them, as fresh as the old fetch-on-visit.
 *
 * <p>Not asked while the plan is known to lack reports: the 402 it would get
 * opened the upgrade dialog on a mere visit, over the lock card already on
 * screen. Asked when the plan could not be read, so a failed entitlements
 * call does not hide reports from a plan that has them; the API still gates.
 *
 * @returns `locked` when the plan does not include reports — from the
 *   entitlements, or a 402 from the API. Not a failure: the screen answers it
 *   with an upgrade prompt rather than an error, because the customer has done
 *   nothing wrong.
 */
export function useAnalytics() {
  const [requestedYear, selectYear] = useState<number | null>(null);
  const { entitlements, isLoading: planLoading, has } = useEntitlements();
  const planLacksReports = entitlements !== undefined && !has('ANALYTICS');
  const query = useQuery({
    queryKey: analyticsKey(requestedYear),
    enabled: !planLoading && !planLacksReports,
    staleTime: 0,
    // A 402 will be a 402 again.
    retry: (count, err) => !(axios.isAxiosError(err) && err.response?.status === 402) && count < 1,
    // The previous year stays on screen while the next one loads.
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.get<Analytics>('/api/analytics', {
          params: requestedYear ? { year: requestedYear } : undefined,
        })
      ).data,
  });
  const locked =
    planLacksReports || (axios.isAxiosError(query.error) && query.error.response?.status === 402);
  return {
    data: query.data ?? null,
    year: query.data?.year ?? null,
    // The plan, the first read, or a newly chosen year — not the background re-read.
    loading: planLoading || query.isLoading || query.isPlaceholderData,
    locked,
    error: query.isError && !locked ? asyncError(query.error, 'analytics.loadError') : null,
    selectYear,
  };
}
