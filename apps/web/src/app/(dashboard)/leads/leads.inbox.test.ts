import {
  activityOf,
  availabilityOn,
  buildInbox,
  firstName,
  instagramHandleOf,
  instagramProfileHref,
  mailtoHref,
  priorityFactors,
  sourceOf,
  waitingDays,
  withWhatsappText,
  type InboxItem,
} from './leads.inbox';
import type { Inquiry } from './inquiryTypes';
import type { Booking, Lead, LeadActivity } from '@/types/api';

/**
 * The inbox's own judgement: what needs an answer, in what order, whether the
 * studio is free, why something scored as it did, and what a draft says.
 */

function lead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: 'l1',
    name: 'Sarah Meier',
    email: 'sarah@example.test',
    message: 'We are getting married.',
    eventDate: '2027-09-20',
    eventType: 'WEDDING',
    budgetRange: 'OVER_1000',
    score: 'HIGH',
    status: 'NEW',
    source: 'FORM',
    createdAt: '2026-11-08T09:30:00Z',
    ...overrides,
  };
}

function inquiry(overrides: Partial<Inquiry> = {}): Inquiry {
  return {
    id: 'i1',
    customerName: 'Mia Weber',
    customerEmail: 'mia@example.test',
    eventType: 'HOCHZEIT',
    budgetRange: '1000_2000',
    proposedDate: '2027-06-12',
    location: 'Köln',
    message: 'Hochzeit',
    score: 'HIGH',
    status: 'PENDING',
    source: 'PORTAL',
    createdAt: '2026-11-06T09:30:00Z',
    ...overrides,
  };
}

const booking = (overrides: Partial<Booking>): Booking => ({
  id: 'b1',
  clientName: 'Anna Schneider',
  clientEmail: 'anna@example.test',
  eventDate: '2026-12-23',
  totalAmountCents: 0,
  depositAmountCents: 0,
  status: 'CONFIRMED',
  createdAt: '2026-10-01T00:00:00Z',
  ...overrides,
});

describe('buildInbox', () => {
  it('groups requests by what they need', () => {
    const inbox = buildInbox(
      [
        lead({ id: 'new', status: 'NEW' }),
        lead({ id: 'replied', status: 'REPLIED' }),
        lead({ id: 'booked', status: 'BOOKED' }),
        lead({ id: 'rejected', status: 'REJECTED' }),
      ],
      [inquiry({ id: 'pending' }), inquiry({ id: 'created', status: 'BOOKING_CREATED' })],
      ''
    );
    expect(inbox.reply.map((i) => i.id)).toEqual(['pending', 'new']);
    expect(inbox.waiting.map((i) => i.id)).toEqual(['replied']);
    expect(inbox.closed.map((i) => i.id).sort()).toEqual(['booked', 'created', 'rejected']);
  });

  /** First come, first answered — the opposite of the old "newest first" default. */
  it('puts the request that has waited longest at the top', () => {
    const inbox = buildInbox(
      [
        lead({ id: 'today', createdAt: '2026-11-08T09:00:00Z' }),
        lead({ id: 'monday', createdAt: '2026-11-02T09:00:00Z' }),
      ],
      [inquiry({ id: 'friday', createdAt: '2026-11-06T09:00:00Z' })],
      ''
    );
    expect(inbox.reply.map((i) => i.id)).toEqual(['monday', 'friday', 'today']);
  });

  it('finds a request by the words it is shown with, not only its stored code', () => {
    const shownAs = (item: InboxItem) =>
      item.kind === 'lead' && item.lead.eventType === 'WEDDING' ? 'Hochzeit · €1.000+' : '';
    const inbox = buildInbox(
      [lead({ id: 'wedding', eventType: 'WEDDING' }), lead({ id: 'family', eventType: 'FAMILY' })],
      [],
      'hochzeit',
      [],
      shownAs
    );
    expect(inbox.reply.map((i) => i.id)).toEqual(['wedding']);
  });

  it('moves a request the moment it is answered, before the server hears of it', () => {
    const inbox = buildInbox([lead({ id: 'l1' }), lead({ id: 'l2' })], [], '', [
      { kind: 'lead', id: 'l1', status: 'REPLIED' },
      { kind: 'lead', id: 'l2', status: 'REJECTED' },
    ]);
    expect(inbox.reply).toEqual([]);
    expect(inbox.waiting.map((i) => i.id)).toEqual(['l1']);
    expect(inbox.closed.map((i) => i.id)).toEqual(['l2']);
  });

  it('searches name, email, occasion and message across both sources', () => {
    const inbox = buildInbox(
      [lead({ id: 'l1', message: 'Christmas family photos' })],
      [inquiry({ id: 'i1' })],
      'christmas'
    );
    expect(inbox.reply.map((i) => i.id)).toEqual(['l1']);
  });
});

describe('waitingDays', () => {
  const now = new Date(2026, 10, 8, 20, 0);

  it('counts calendar days, so last night is yesterday', () => {
    expect(waitingDays(new Date(2026, 10, 8, 9, 0).toISOString(), now)).toBe(0);
    expect(waitingDays(new Date(2026, 10, 7, 23, 0).toISOString(), now)).toBe(1);
    expect(waitingDays(new Date(2026, 10, 6, 9, 0).toISOString(), now)).toBe(2);
  });
});

describe('availabilityOn', () => {
  it('is free when nothing is booked that day', () => {
    expect(availabilityOn('2026-12-24', [booking({})])).toEqual({ kind: 'free' });
  });

  it('names what is already booked that day', () => {
    const result = availabilityOn('2026-12-23', [booking({})]);
    expect(result.kind).toBe('busy');
    expect(result.kind === 'busy' && result.bookings[0].clientName).toBe('Anna Schneider');
  });

  it('ignores cancelled and declined bookings', () => {
    expect(
      availabilityOn('2026-12-23', [
        booking({ status: 'CANCELLED' }),
        booking({ id: 'b2', status: 'DECLINED' }),
      ])
    ).toEqual({ kind: 'free' });
  });

  it('has nothing to say without a date', () => {
    expect(availabilityOn(null, [booking({})])).toEqual({ kind: 'none' });
  });
});

describe('priorityFactors', () => {
  it('sorts the scored components into what helped and what held it back', () => {
    const item = buildInbox([lead({ budgetScore: 95, typeScore: 55, timeScore: 20 })], [], '')
      .reply[0];
    expect(priorityFactors(item)).toEqual({ strong: ['budget'], weak: ['time'] });
  });

  it('has no components for a client request', () => {
    const item = buildInbox([], [inquiry()], '').reply[0];
    expect(priorityFactors(item)).toEqual({ strong: [], weak: [] });
  });
});

describe('sourceOf', () => {
  it('is the source the lead recorded', () => {
    expect(
      sourceOf({
        kind: 'lead',
        id: 'l1',
        createdAt: '',
        group: 'reply',
        lead: lead({ source: 'INSTAGRAM_BIO' }),
      })
    ).toBe('INSTAGRAM_BIO');
    expect(
      sourceOf({
        kind: 'lead',
        id: 'l1',
        createdAt: '',
        group: 'reply',
        lead: lead({ source: 'MANUAL' }),
      })
    ).toBe('MANUAL');
  });

  it('is the portal for a client request, whatever its column says', () => {
    expect(
      sourceOf({
        kind: 'inquiry',
        id: 'i1',
        createdAt: '',
        group: 'reply',
        inquiry: inquiry({ source: 'BIO_LINK' }),
      })
    ).toBe('PORTAL');
  });
});

describe('instagramHandleOf', () => {
  // `EnquirySource` has no INSTAGRAM_DM yet; the DM import adds it.
  const DM = 'INSTAGRAM_DM' as unknown as Lead['source'];
  const item = (l: Partial<Lead>): InboxItem => ({
    kind: 'lead',
    id: 'l1',
    createdAt: '',
    group: 'reply',
    lead: lead(l),
  });

  it('is the handle of an Enquiry from a DM, without the @', () => {
    expect(instagramHandleOf(item({ source: DM, igUsername: 'klara.weber' }))).toBe('klara.weber');
    expect(instagramHandleOf(item({ source: DM, igUsername: ' @klara_w ' }))).toBe('klara_w');
  });

  it('is null for any other source, or without a handle', () => {
    expect(instagramHandleOf(item({ source: 'INSTAGRAM_BIO', igUsername: 'klara' }))).toBeNull();
    expect(instagramHandleOf(item({ source: DM, igUsername: null }))).toBeNull();
    expect(instagramHandleOf(item({ source: DM, igUsername: '@' }))).toBeNull();
  });
});

describe('instagramProfileHref', () => {
  it('links a valid handle to its profile', () => {
    expect(instagramProfileHref('klara.weber_1')).toBe('https://www.instagram.com/klara.weber_1/');
  });

  it('links nothing that is not a handle', () => {
    expect(instagramProfileHref('klara/../x')).toBeNull();
    expect(instagramProfileHref('a'.repeat(31))).toBeNull();
  });
});

describe('drafts', () => {
  it('greets a person by first name and a company by its name', () => {
    expect(firstName('Sarah Meier')).toBe('Sarah');
    expect(firstName('Studio Weiß GmbH')).toBe('Studio Weiß GmbH');
  });

  it('encodes subject and body into a mailto link', () => {
    expect(mailtoHref('a@b.de', 'Ihre Anfrage', 'Hallo Sarah,\n\n')).toBe(
      'mailto:a@b.de?subject=Ihre%20Anfrage&body=Hallo%20Sarah%2C%0A%0A'
    );
  });

  it('adds the message to a WhatsApp link', () => {
    expect(withWhatsappText('https://wa.me/49171', 'Hi Sarah')).toBe(
      'https://wa.me/49171?text=Hi%20Sarah'
    );
  });
});

describe('activityOf', () => {
  const entry = (action: string, createdAt: string): LeadActivity => ({
    id: createdAt,
    action,
    entityType: 'LEAD',
    entityId: 'l1',
    createdAt,
  });
  const item = buildInbox([lead({ createdAt: '2026-10-01T08:00:00Z' })], [], '').reply[0];

  it('starts with the arrival even when no history loaded', () => {
    expect(activityOf(item)).toEqual([{ kind: 'received', at: '2026-10-01T08:00:00Z' }]);
  });

  it('counts a run of note saves once, at the latest', () => {
    const events = activityOf(item, [
      entry('LEAD_NOTES_UPDATED', '2026-10-02T08:00:00Z'),
      entry('LEAD_NOTES_UPDATED', '2026-10-03T08:00:00Z'),
      entry('LEAD_REPLIED', '2026-10-01T09:00:00Z'),
      entry('LEAD_CREATED', '2026-10-01T08:00:00Z'),
    ]);
    expect(events.map((e) => e.kind)).toEqual(['noted', 'replied', 'received']);
    expect(events[0].at).toBe('2026-10-03T08:00:00Z');
  });
});
