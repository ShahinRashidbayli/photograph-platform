import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Every text colour pair on the landing page meets WCAG 2.2 AA, in each theme
 * on its own.
 *
 * <p>jsdom does not apply the stylesheet, so no component test can measure a
 * rendered colour. This reads the `--lp-*` values for both themes straight
 * from `globals.css` — the values the browser paints — and checks the pairs
 * the page actually sets: text on each ground, the asks, the orange accent, the
 * status chips and the focus ring. Changing a token so a pair drops below the
 * floor fails here, not in an audit after release.
 *
 * <p>The floors are WCAG's: 4.5:1 for text, 3:1 for large text (24px and up)
 * and for the focus ring against its ground. A translucent colour is laid
 * over the ground it sits on before measuring, as the browser would.
 */

const css = readFileSync(join(__dirname, 'globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** The custom properties declared in the rule whose selector is exactly `selector`. */
function declarations(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`no rule for ${selector} in globals.css`);
  const body = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
  );
}

const light = declarations('.lp-root');
const dark = { ...light, ...declarations("html[data-theme='dark'] .lp-root") };

type Rgba = { rgb: [number, number, number]; a: number };

function parse(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], a: 1 };
  }
  const rgba = value.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
    return { rgb: [r, g, b], a };
  }
  throw new Error(`cannot measure "${value}": write landing colours as #rrggbb or rgba()`);
}

/** `fg` laid over an opaque `bg`. */
function over(fg: Rgba, bg: Rgba): Rgba {
  return { rgb: fg.rgb.map((v, i) => v * fg.a + bg.rgb[i] * (1 - fg.a)) as Rgba['rgb'], a: 1 };
}

function luminance({ rgb }: Rgba): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

type Tokens = Record<string, string>;

/**
 * A token's value, following `var(--x)` to what it names. Pairs name the
 * `--lp-*` set without its prefix: `bg` is `--lp-bg`.
 */
function value(tokens: Tokens, name: string): string {
  if (!name.startsWith('lp-')) return value(tokens, `lp-${name}`);
  const v = tokens[name];
  if (v === undefined) throw new Error(`--${name} is not declared`);
  const ref = v.match(/^var\(--([\w-]+)\)$/);
  return ref ? value(tokens, ref[1]) : v;
}

const TEXT = 4.5;
const RING = 3;

/**
 * [foreground, ground, floor, where]. A translucent ground (a status chip's
 * tint) sits on `--lp-surface`, the card the chips are drawn on.
 */
type Pair = [string, string, number, string];

const PAIRS: Pair[] = [
  ...['bg', 'band', 'surface'].flatMap((ground): Pair[] => [
    ['text', ground, TEXT, 'body text'],
    ['muted', ground, TEXT, 'secondary text'],
    ['accent', ground, RING, 'the focus ring'],
  ]),
  // The accent as text: the step numbers on the ground, "Recommended" on a card.
  ['accent', 'bg', TEXT, 'the step numbers'],
  ['accent', 'surface', TEXT, 'the recommended plan’s flag'],
  ['on-accent', 'accent', TEXT, 'the tick on the contract'],
  ['bg', 'text', TEXT, 'the ink button and the client’s card'],
  ...['green', 'amber', 'grey'].map((tone): Pair => [tone, `${tone}-bg`, TEXT, 'a status chip']),
];

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('the landing palette in %s mode', (_theme, tokens) => {
  it.each(PAIRS)('%s on %s meets %s:1 (%s)', (fg, ground, floor) => {
    const surface = parse(value(tokens, 'surface'));
    const g = parse(value(tokens, ground));
    const bg = g.a < 1 ? over(g, surface) : g;
    const ratio = contrast(over(parse(value(tokens, fg)), bg), bg);
    expect(ratio).toBeGreaterThanOrEqual(floor);
  });
});

// Cards with a ground of their own redeclare the tokens they change.
describe.each([
  [
    'the stage in dark mode',
    { ...dark, ...declarations("html[data-theme='dark'] .lp-stage") },
    'surface',
  ],
  ['the recommended plan', { ...light, ...declarations('.lp-plan[data-highlighted]') }, 'surface'],
  [
    'the recommended plan in dark mode',
    {
      ...dark,
      ...declarations('.lp-plan[data-highlighted]'),
      ...declarations("html[data-theme='dark'] .lp-plan[data-highlighted]"),
    },
    'surface',
  ],
  [
    'initials and calendar entries on the dark stage',
    { ...dark, ...declarations("html[data-theme='dark'] .lp-stage") },
    'band',
  ],
] as const)('%s', (_where, tokens, ground) => {
  const pairs = ground === 'band' ? ['text', 'muted'] : ['text', 'muted', 'accent'];
  it.each(pairs)('keeps %s readable', (fg) => {
    expect(contrast(parse(value(tokens, fg)), parse(value(tokens, ground)))).toBeGreaterThanOrEqual(
      TEXT
    );
  });
});

// The hero is dark in both themes, on tokens of its own. Words over the
// photographs themselves are measured in a browser, not here; these are the
// pairs the tokens promise.
describe('the hero’s palette', () => {
  const hero = { ...light, ...declarations(".lp-hero,\n.lp-nav[data-scrolled='false']") };
  it.each([
    ['text', 'bg', TEXT, 'the words where the photograph has faded out'],
    ['bg', 'orange', TEXT, 'the arrow on the ask'],
    ['accent', 'bg', RING, 'the focus ring and the clock'],
  ] as Pair[])('%s on %s meets %s:1 (%s)', (fg, ground, floor) => {
    expect(contrast(parse(value(hero, fg)), parse(value(hero, ground)))).toBeGreaterThanOrEqual(
      floor
    );
  });
});

describe('reading the palette', () => {
  it('finds the themes apart', () => {
    expect(value(light, 'bg')).toBe('#f4f4f2');
    expect(value(dark, 'bg')).toBe('#141414');
    expect(value(dark, 'surface')).not.toBe(value(light, 'surface'));
  });

  it('measures a known pair as WCAG does', () => {
    expect(contrast(parse('#000000'), parse('#ffffff'))).toBeCloseTo(21, 5);
    expect(contrast(parse('#67655f'), parse('#ecebe7'))).toBeCloseTo(4.89, 2);
  });
});
