import { createContext, useContext } from 'react';
import type { TranslationKey } from '@/lib/i18n';

/**
 * Sample data for the product previews. Names are proper nouns and stay as
 * written; every label goes through the dictionaries and every date and amount
 * through the locale formatters, so a German visitor never reads "Sat 12 Jul"
 * or "€1,200" under German copy.
 *
 * The previews are pictures of the product, not claims about anyone's numbers.
 *
 * Every date is counted from today. They were fixed in July 2026, and by
 * December the inbox was full of enquiries for shoots that had already
 * happened and a balance "due" five months ago. "Today" is a calendar day
 * (`YYYY-MM-DD`) handed down from the server, and both sides build their
 * dates from it in local time: the page is prerendered, so a client counting
 * from its own clock would hydrate different text from the server's HTML.
 */

export type ChipTone = 'green' | 'amber' | 'grey' | 'solid' | 'outline';

type Lead = {
  name: string;
  typeKey: TranslationKey;
  date: Date | null;
  budget: { fromCents?: number; toCents: number };
  score: number;
};

type Contract = {
  name: string;
  contractKey: TranslationKey;
  date: Date | null;
  statusKey: TranslationKey;
  tone: ChipTone;
};

type Payment = {
  name: string;
  typeKey: TranslationKey;
  amountCents: number;
  status: { key: TranslationKey; due?: Date };
  tone: ChipTone;
};

type Invoice = {
  number: string;
  name: string;
  amountCents: number;
  statusKey: TranslationKey;
  tone: ChipTone;
};

export type Sample = {
  today: Date;
  /** One booking told three times (hero card, gallery, workflow). */
  booking: {
    weddingDate: Date;
    /** The shoot slot the client picked — the "Booking" step's data. */
    shootAt: Date;
    contractSigned: Date;
    depositCents: number;
    // One count, or the page contradicts itself.
    galleryPhotos: number;
    galleryOnlineUntil: Date;
  };
  /** Hottest first, as the inbox sorts them: the tab says so. */
  leads: Lead[];
  contracts: Contract[];
  payments: Payment[];
  paymentsReceivedCents: number;
  invoices: Invoice[];
};

const addDays = (d: Date, days: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
/** Day `day` of the month `months` after `d`'s — always ahead of `d` for months ≥ 1. */
const inMonths = (d: Date, months: number, day: number) =>
  new Date(d.getFullYear(), d.getMonth() + months, day);
/** Weddings are on Saturdays. */
const saturdayOnOrBefore = (d: Date) => addDays(d, -((d.getDay() + 1) % 7));

/** `YYYY-MM-DD` as local midnight; anything else is today. */
export function parseDay(day: string | undefined): Date {
  const m = day?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const now = new Date();
  return m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    : new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function buildSample(today: Date): Sample {
  // Lena & Kaan's wedding is finished and delivered: three to four weeks ago,
  // the gallery two weeks after it, the balance due three weeks after that —
  // still ahead of today, so it reads "due", not overdue.
  const weddingDate = saturdayOnOrBefore(addDays(today, -21));
  const delivered = addDays(weddingDate, 14);
  const contractSigned = addDays(weddingDate, -71);
  const year = today.getFullYear();

  return {
    today,
    booking: {
      weddingDate,
      shootAt: new Date(
        weddingDate.getFullYear(),
        weddingDate.getMonth(),
        weddingDate.getDate(),
        14,
        0
      ),
      contractSigned,
      depositCents: 48_000,
      galleryPhotos: 248,
      // Pro's year, counted from delivery.
      galleryOnlineUntil: new Date(
        delivered.getFullYear() + 1,
        delivered.getMonth(),
        delivered.getDate()
      ),
    },
    // Enquiries are for shoots still to come.
    leads: [
      {
        name: 'Sarah M.',
        typeKey: 'landing.mock.type.wedding',
        date: inMonths(today, 9, 20),
        budget: { fromCents: 250_000, toCents: 350_000 },
        score: 92,
      },
      {
        name: 'Studio Weiß GmbH',
        typeKey: 'landing.mock.type.business',
        date: inMonths(today, 2, 12),
        budget: { toCents: 120_000 },
        score: 74,
      },
      {
        name: 'Tom K.',
        typeKey: 'landing.mock.type.portrait',
        date: inMonths(today, 2, 4),
        budget: { fromCents: 30_000, toCents: 50_000 },
        score: 61,
      },
      {
        name: 'Jonas B.',
        typeKey: 'landing.mock.type.family',
        date: null,
        budget: { toCents: 30_000 },
        score: 34,
      },
    ],
    contracts: [
      {
        name: 'Lena & Kaan',
        contractKey: 'landing.product.contractWedding',
        date: contractSigned,
        statusKey: 'landing.product.statusSigned',
        tone: 'green',
      },
      {
        name: 'Familie Meyer',
        contractKey: 'landing.product.contractPortrait',
        date: addDays(today, -9),
        statusKey: 'landing.product.statusSent',
        tone: 'amber',
      },
      {
        name: 'Julia T.',
        contractKey: 'landing.product.contractNewborn',
        date: null,
        statusKey: 'landing.product.statusDraft',
        tone: 'grey',
      },
      {
        name: 'Sophie & Luca',
        contractKey: 'landing.product.contractCouple',
        date: addDays(today, -23),
        statusKey: 'landing.product.statusSigned',
        tone: 'green',
      },
    ],
    payments: [
      {
        name: 'Lena & Kaan',
        typeKey: 'landing.product.payDepositSepa',
        amountCents: 48_000,
        status: { key: 'landing.product.statusReceived' },
        tone: 'green',
      },
      {
        name: 'Lena & Kaan',
        typeKey: 'landing.product.payBalance',
        amountCents: 192_000,
        status: { key: 'landing.product.statusDue', due: addDays(delivered, 21) },
        tone: 'amber',
      },
      {
        name: 'Sophie & Luca',
        typeKey: 'landing.product.payFullCard',
        amountCents: 65_000,
        status: { key: 'landing.product.statusReceived' },
        tone: 'green',
      },
      {
        name: 'Familie Meyer',
        typeKey: 'landing.product.payDepositCard',
        amountCents: 15_000,
        status: { key: 'landing.product.statusOpen' },
        tone: 'grey',
      },
    ],
    paymentsReceivedCents: 920_000,
    invoices: [
      {
        number: `RE-${year}-041`,
        name: 'Lena & Kaan',
        amountCents: 240_000,
        statusKey: 'landing.product.statusPartlyPaid',
        tone: 'amber',
      },
      {
        number: `RE-${year}-040`,
        name: 'Studio Weiß GmbH',
        amountCents: 120_000,
        statusKey: 'landing.product.statusPaid',
        tone: 'green',
      },
      {
        number: `RE-${year}-039`,
        name: 'Familie Meyer',
        amountCents: 45_000,
        statusKey: 'landing.product.statusOpen',
        tone: 'grey',
      },
      {
        number: `RE-${year}-038`,
        name: 'Sophie & Luca',
        amountCents: 65_000,
        statusKey: 'landing.product.statusPaid',
        tone: 'green',
      },
    ],
  };
}

const SampleContext = createContext<Sample | null>(null);

/** Provided once by `LandingPage`, so every section counts from the same day. */
export const SampleProvider = SampleContext.Provider;

export function useSample(): Sample {
  const sample = useContext(SampleContext);
  if (!sample) throw new Error('useSample() outside <SampleProvider>');
  return sample;
}
