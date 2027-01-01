import { monotonePath, niceTicks } from './analytics.charts';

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

describe('monotonePath', () => {
  /** Every number in a path, in order: the start point, then three points per curve. */
  const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

  it('runs through every point', () => {
    const d = monotonePath([
      [0, 50],
      [10, 20],
      [20, 80],
    ]);
    const n = numbers(d);
    expect(n.slice(0, 2)).toEqual([0, 50]);
    // Each curve ends on the next point.
    expect(n.slice(6, 8)).toEqual([10, 20]);
    expect(n.slice(12, 14)).toEqual([20, 80]);
  });

  /**
   * A month of nothing between two busy ones must not dip the line below the
   * axis: no control point leaves the band between the two points it joins.
   */
  it('never bends past the points it joins', () => {
    const points: [number, number][] = [
      [0, 100],
      [10, 0],
      [20, 100],
      [30, 100],
      [40, 40],
    ];
    const n = numbers(monotonePath(points));
    for (let i = 0; i < points.length - 1; i++) {
      const lo = Math.min(points[i][1], points[i + 1][1]);
      const hi = Math.max(points[i][1], points[i + 1][1]);
      const [, c1y, , c2y] = n.slice(2 + i * 6, 2 + i * 6 + 4);
      expect(c1y).toBeGreaterThanOrEqual(lo);
      expect(c1y).toBeLessThanOrEqual(hi);
      expect(c2y).toBeGreaterThanOrEqual(lo);
      expect(c2y).toBeLessThanOrEqual(hi);
    }
  });

  it('is a lone move for a single point and nothing for none', () => {
    expect(monotonePath([[5, 5]])).toBe('M5,5');
    expect(monotonePath([])).toBe('');
  });
});
