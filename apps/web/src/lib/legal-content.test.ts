import { DATENSCHUTZ } from './legal-content';

/**
 * Fotolio's half of the Stripe disclosure; the studio's notice is pinned in
 * PhotographerLegalPage.test.tsx.
 */
describe("Fotolio's Datenschutz", () => {
  it("names Stripe's cookies in the cookie section, tied to the payment step", () => {
    const cookies = DATENSCHUTZ.sections.find((s) => s.heading?.startsWith('8. Cookies'));
    const texts = (cookies?.blocks ?? []).map((b) => (b.type === 'p' ? b.text : ''));

    expect(texts.some((t) => /Zahlung starten.*__stripe_mid und __stripe_sid/.test(t))).toBe(true);
  });
});
