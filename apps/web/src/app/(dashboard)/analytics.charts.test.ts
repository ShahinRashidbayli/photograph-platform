import { niceTicks } from './analytics.charts';

describe('niceTicks', () => {
  it('steps in ones, twos or fives times a power of ten', () => {
    expect(niceTicks([0, 7])).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks([123_456])).toEqual([0, 50_000, 100_000, 150_000]);
  });

  /** A month with a Storno in it can be below zero; the axis follows it down. */
  it('reaches below zero when a value does', () => {
    expect(niceTicks([-123_400, 0])).toEqual([-150_000, -100_000, -50_000, 0]);
  });

  /** An axis of 0, 0.5 and 1 bookings is nonsense. */
  it('keeps whole steps for small counts', () => {
    expect(niceTicks([0, 1])).toEqual([0, 1]);
  });

  it('is a lone zero when everything is zero', () => {
    expect(niceTicks([0, 0])).toEqual([0]);
  });
});
