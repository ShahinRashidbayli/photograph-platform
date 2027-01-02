/**
 * Stand-in photographs for the marketing page and the sign-in panel, until a
 * partner photographer's own work (with model releases) replaces them. Each
 * entry carries its credit; the Impressum's Bildnachweise are built from this
 * list, so replacing a file means replacing its entry too (or deleting it, for
 * a photograph of your own).
 *
 * All of them are Unsplash photographs from the years Unsplash published under
 * CC0, as mirrored on Wikimedia Commons (no API key, licence on record). The
 * first set came from Commons' general pool and looked like it: amateur frames
 * in a dozen colour casts. These were chosen as one body of work — soft, warm
 * light — and given one grade (warm, slightly desaturated, lifted blacks), so
 * frames by twenty photographers read as one studio's.
 *
 * The hero's six are graded apart from the rest: the ground darkened, easing
 * into a lighter subject, so a white word can stand between the two. Each is
 * four files: `x.webp`, the subject alone as `x-cut.webp`, and both again at
 * 1600px as `-phone.webp`. The cut is taken from the graded frame, so replacing
 * a photograph means making all four from the same one.
 *
 * Files are WebP: the hero 2880px wide, other full-bleed frames 1600–1920px,
 * tiles 900px on the long edge (they render at ~320px). They are prepared by hand because the image
 * optimizer is off on purpose (next.config.mjs): whatever is in these folders
 * is exactly what a phone downloads.
 */
export type StockPhoto = {
  src: string;
  width: number;
  height: number;
  by: string;
  licence: string;
  source: string;
};

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

export const STOCK = {
  // ── The hero: one photograph per kind of shoot (scenes.ts) ───────────────────
  heroWedding: {
    src: '/landing/hero/wedding.webp',
    width: 2880,
    height: 1619,
    by: 'Brian Hartley',
    licence: 'CC0',
    source: `${COMMONS}Wedding_couple_hug_on_cliff_(Unsplash).jpg`,
  },
  heroPortrait: {
    src: '/landing/hero/portrait.webp',
    width: 2880,
    height: 1920,
    by: 'Michael Mroczek',
    licence: 'CC0',
    source: `${COMMONS}The_Perfect_Portrait%3F_(Unsplash).jpg`,
  },
  heroFamily: {
    src: '/landing/hero/family.webp',
    width: 2880,
    height: 1920,
    by: 'Joshua Clay',
    licence: 'CC0',
    source: `${COMMONS}Children_at_water's_edge_(Unsplash).jpg`,
  },
  heroNewborn: {
    src: '/landing/hero/newborn.webp',
    width: 2880,
    height: 1513,
    by: 'Janko Ferlič',
    licence: 'CC0',
    source: `${COMMONS}Baby_feet_macro_in_Borås_(Unsplash).jpg`,
  },
  heroCorporate: {
    src: '/landing/hero/corporate.webp',
    width: 2880,
    height: 1920,
    by: 'Bram Naus',
    licence: 'CC0',
    source: `${COMMONS}Businessman_leaving_the_office_(Unsplash).jpg`,
  },
  heroEngagement: {
    src: '/landing/hero/engagement.webp',
    width: 2880,
    height: 1922,
    by: 'Kaci Baum',
    licence: 'CC0',
    source: `${COMMONS}Engaged_In_the_Desert_(Unsplash).jpg`,
  },
  // ── The closing band ─────────────────────────────────────────────────────────
  sparks: {
    src: '/landing/stock/hero-sparks.webp',
    width: 1600,
    height: 1067,
    by: 'Shifaaz shamoon',
    licence: 'CC0',
    source: `${COMMONS}Maldives_wedding_(Unsplash).jpg`,
  },
  // Not on the page any more; the demo seed (scripts/seed-demo.sql) still uses it.
  embrace: {
    src: '/landing/stock/booking-embrace.webp',
    width: 800,
    height: 1200,
    by: 'Brooke Cagle',
    licence: 'CC0',
    source: `${COMMONS}Bride_leans_into_husband_(Unsplash).jpg`,
  },
  // ── The client gallery: one wedding ───────────────────────────────────────────
  field: {
    src: '/landing/stock/cover-field.webp',
    width: 1920,
    height: 1275,
    by: 'Scott Webb',
    licence: 'CC0',
    source: `${COMMONS}London_wedding_blue_sky_clouds_(Unsplash).jpg`,
  },
  rings: {
    src: '/landing/stock/g-rings.webp',
    width: 900,
    height: 600,
    by: 'Petr Ovralov',
    licence: 'CC0',
    source: `${COMMONS}Bride_holds_wedding_bands_(Unsplash).jpg`,
  },
  brideBouquet: {
    src: '/landing/stock/g-bride-bouquet.webp',
    width: 601,
    height: 900,
    by: 'chuttersnap',
    licence: 'CC0',
    source: `${COMMONS}Bride_with_a_diverse_bouquet_(Unsplash).jpg`,
  },
  dress: {
    src: '/landing/stock/g-dress.webp',
    width: 601,
    height: 900,
    by: 'Josh Applegate',
    licence: 'CC0',
    source: `${COMMONS}Fort_Collins_wedding_embrace_(Unsplash).jpg`,
  },
  shoes: {
    src: '/landing/stock/g-shoes.webp',
    width: 900,
    height: 600,
    by: 'Tom The Photographer',
    licence: 'CC0',
    source: `${COMMONS}Wedding_Shoes_(Choo_Choo)_(Unsplash).jpg`,
  },
  bouquet: {
    src: '/landing/stock/g-bouquet.webp',
    width: 900,
    height: 600,
    by: 'Luis Tosta',
    licence: 'CC0',
    source: `${COMMONS}Wedding_Day_(Unsplash).jpg`,
  },
  // As above: for the demo seed only.
  veil: {
    src: '/landing/stock/g-veil.webp',
    width: 900,
    height: 598,
    by: 'Scott Webb',
    licence: 'CC0',
    source: `${COMMONS}Wedding_couple_at_old_building_(Unsplash_BLx6ystEhk).jpg`,
  },
  steps: {
    src: '/landing/stock/g-steps.webp',
    width: 900,
    height: 450,
    by: 'Josh Felise',
    licence: 'CC0',
    source: `${COMMONS}Wedding_day_shoes_(Unsplash).jpg`,
  },
  // ── The sign-in pages' brand panel (components/AuthSplitLayout.tsx), credited here with the rest ───
  authPhotographer: {
    src: '/brand/auth-photographer.webp',
    width: 1600,
    height: 1067,
    by: 'Evan Kirby',
    licence: 'CC0',
    source: `${COMMONS}Fall_photographer_(Unsplash).jpg`,
  },
  authClient: {
    src: '/brand/auth-client.webp',
    width: 1600,
    height: 1067,
    by: 'freestocks.org',
    licence: 'CC0',
    source: `${COMMONS}Bride_and_groom_sit_by_pond_(Unsplash).jpg`,
  },
} satisfies Record<string, StockPhoto>;

/** One credit per photographer and licence, in first-use order. */
export function stockCredits(): { by: string; licence: string; source: string }[] {
  const seen = new Set<string>();
  const out: { by: string; licence: string; source: string }[] = [];
  for (const p of Object.values(STOCK)) {
    const key = `${p.by}|${p.licence}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ by: p.by, licence: p.licence, source: p.source });
  }
  return out;
}
