import { localIsoDate } from './helpers';

describe('localIsoDate', () => {
  it('uses the local calendar day, not the UTC one', () => {
    // Just after local midnight: toISOString() would still say the 11th
    // anywhere east of UTC.
    expect(localIsoDate(new Date(2027, 5, 12, 0, 30))).toBe('2027-06-12');
  });
});
