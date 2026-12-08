import { buildSample, parseDay } from './mock';

/**
 * The previews' dates were fixed in July 2026; by December the enquiries were
 * for shoots already past and a balance was "due" five months ago. They are
 * counted from today now, and these hold the story together on every day of
 * the year, not just the one the page was written on.
 */
describe('the sample dates', () => {
  it('tell one finished booking on every day of the year', () => {
    for (let i = 0; i < 366; i++) {
      const today = new Date(2026, 0, 1 + i);
      const { booking, leads, payments, contracts } = buildSample(today);

      // Lena & Kaan: married on a Saturday, delivered, the balance still ahead.
      expect(booking.weddingDate.getDay()).toBe(6);
      expect(booking.contractSigned < booking.weddingDate).toBe(true);
      expect(booking.weddingDate < today).toBe(true);
      expect(booking.galleryOnlineUntil > today).toBe(true);
      const due = payments.map((p) => p.status.due).filter((d): d is Date => d !== undefined);
      expect(due.length).toBeGreaterThan(0);
      for (const d of due) expect(d > today).toBe(true);

      // Enquiries are for shoots to come; contracts were sent before today.
      for (const lead of leads) if (lead.date) expect(lead.date > today).toBe(true);
      for (const c of contracts) if (c.date) expect(c.date < today).toBe(true);
    }
  });

  it('lists the enquiries hottest first, as the tab says', () => {
    const scores = buildSample(new Date(2026, 11, 7)).leads.map((l) => l.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('numbers the invoices in the current year', () => {
    const { invoices } = buildSample(new Date(2027, 2, 1));
    expect(invoices.every((inv) => inv.number.startsWith('RE-2027-'))).toBe(true);
  });

  it('reads the server’s day as a local calendar day', () => {
    // Built from the parts, not `new Date('2026-12-07')` (UTC midnight, the
    // evening before west of Greenwich).
    expect(parseDay('2026-12-07')).toEqual(new Date(2026, 11, 7));
  });
});
