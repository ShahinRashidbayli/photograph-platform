import { centsToEuros, eurosToCents, localIsoDate } from './helpers';

describe('localIsoDate', () => {
  it('uses the local calendar day, not the UTC one', () => {
    // Just after local midnight: toISOString() would still say the 11th
    // anywhere east of UTC.
    expect(localIsoDate(new Date(2027, 5, 12, 0, 30))).toBe('2027-06-12');
  });
});

describe('centsToEuros', () => {
  it('writes cents the way an amount field takes them', () => {
    expect(centsToEuros(45_000)).toBe('450.00');
    expect(centsToEuros(123_456)).toBe('1234.56');
    expect(centsToEuros(5)).toBe('0.05');
  });

  it('is undone by eurosToCents', () => {
    for (const cents of [0, 1, 99, 45_050, 123_456]) {
      expect(eurosToCents(centsToEuros(cents))).toBe(cents);
    }
  });
});
