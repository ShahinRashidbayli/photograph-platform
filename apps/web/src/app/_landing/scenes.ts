import type { Lead } from '@/types/api';
import { SAMPLE } from './mock';
import { STOCK, type StockPhoto } from './stock';

/**
 * The hero's six scenes: every kind of shoot the request form offers, so a
 * freelancer, a studio and a family photographer each find their own work on
 * the first screen. (One wedding, and later one studio set, each told the rest
 * that the product was for somebody else.)
 */
export type Scene = {
  /** Names the scene through `leadEvent.*`, the app's own word for the kind. */
  kind: Exclude<Lead['eventType'], 'OTHER'>;
  photo: StockPhoto;
  client: string;
  date: Date;
  depositCents: number;
  /**
   * Where things are in the photograph, as shares of its width and height. The
   * stylesheet places the picture, the word and the note from these, so they
   * hold together at every window size.
   */
  at: {
    /** the middle of the subject, across */
    subject: number;
    /** the top of the head, down */
    head: number;
    /** where the note's line starts, across */
    note: number;
  };
  /** How far the word sinks behind the subject, in its own font size. */
  sink: number;
  /** The same on phones, where the word is small beside the subject. */
  sinkPhone?: number;
  zoom?: number;
  /** The head is close to the top of the frame: add room above it. */
  headroom?: boolean;
};

const d = (month: number, day: number) => new Date(2026, month - 1, day);

export const SCENES: Scene[] = [
  {
    kind: 'WEDDING',
    photo: STOCK.heroWedding,
    // The booking the five steps below go on to follow.
    client: SAMPLE.couple,
    date: SAMPLE.weddingDate,
    depositCents: SAMPLE.depositCents,
    at: { subject: 0.53, head: 0.4, note: 0.56 },
    sink: 0.46,
    zoom: 1.12,
  },
  {
    kind: 'PORTRAIT',
    photo: STOCK.heroPortrait,
    client: 'Nora Seidel',
    date: d(9, 4),
    depositCents: 9_000,
    at: { subject: 0.53, head: 0.27, note: 0.66 },
    sink: 0.36,
  },
  {
    kind: 'FAMILY',
    photo: STOCK.heroFamily,
    client: 'Familie Krüger',
    date: d(8, 22),
    depositCents: 12_000,
    at: { subject: 0.62, head: 0.15, note: 0.7 },
    sink: 0.44,
    headroom: true,
  },
  {
    kind: 'NEWBORN',
    photo: STOCK.heroNewborn,
    client: 'Aylin Demir',
    date: d(10, 9),
    depositCents: 10_000,
    at: { subject: 0.66, head: 0.215, note: 0.72 },
    sink: 0.66,
    sinkPhone: 0.1,
  },
  {
    kind: 'CORPORATE',
    photo: STOCK.heroCorporate,
    client: 'Vogt & Partner',
    date: d(5, 6),
    depositCents: 30_000,
    at: { subject: 0.463, head: 0.33, note: 0.53 },
    sink: 0.4,
    zoom: 1.15,
  },
  {
    kind: 'ENGAGEMENT',
    photo: STOCK.heroEngagement,
    client: 'Paul & Marie',
    date: d(5, 30),
    depositCents: 8_000,
    at: { subject: 0.56, head: 0.31, note: 0.6 },
    sink: 0.34,
    zoom: 1.1,
  },
];
