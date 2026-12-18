import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LandingPage from './LandingPage';
import { PLAN_TIERS } from '@/lib/plans';
import { useLangStore } from '@/store/langStore';
import { useThemeStore, type Theme } from '@/store/themeStore';
import { STOCK } from './_landing/stock';

/**
 * What the landing page claims and how its controls behave, pinned.
 *
 * <p>Not a rendering test — layout lives in the stylesheet and changes freely.
 * These cover the ways this page has gone wrong, all of which type-check, lint
 * and build cleanly:
 *
 * <ol>
 *   <li><b>Stale or missing roadmap badges.</b> docs/PRICING.md §"What the
 *       landing page sells vs. what is built" is the source of truth; a shipped
 *       row must not carry "Soon", and an unbuilt one must.
 *   <li><b>Promising what does not exist.</b> The previous page told visitors
 *       their clients could "favourite" pictures. Nothing in the product does
 *       that. The gallery preview is drawn without a heart for that reason.
 *   <li><b>Currency written by hand.</b> "€1.240" under English copy reads as
 *       one euro twenty-four.
 * </ol>
 */

// jsdom has no matchMedia; components on the page may ask it about the viewport.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

const asLocale = (lang: 'en' | 'de') => act(() => useLangStore.setState({ lang }));
const asTheme = (theme: Theme) =>
  act(() => useThemeStore.setState({ theme, preference: 'system' }));
afterEach(() => {
  asLocale('de');
  asTheme('light');
});

const SOON = /^(soon|coming soon|bald|demnächst)$/i;

/** The pricing row carrying `label` — the badge is a sibling of the text. */
const rowOf = (label: string) => screen.getByText(label).closest('li') as HTMLElement;

describe('pricing advertises only what is built', () => {
  beforeEach(() => {
    asLocale('en');
    render(<LandingPage />);
  });

  it('carries no badge on shipped rows', () => {
    for (const label of [
      'Card & SEPA payments (2%)',
      'No transaction fee',
      'Contracts with e-signature',
      'Galleries online 60 days',
      'Galleries online 1 year',
      'Galleries online 2 years',
      'Up to 3 photographers',
      'Revenue & booking reports',
      'Your logo on client pages',
    ]) {
      expect(within(rowOf(label)).queryByText(SOON)).toBeNull();
    }
  });

  // Instagram DM automation needs Meta App Review before it can work at all.
  it('still badges what has not shipped', () => {
    expect(within(rowOf('Auto-reply to Instagram DMs')).queryByText(SOON)).not.toBeNull();
  });

  // Second on Pro's list, the recommended card opened on a feature nobody can
  // use yet and looked thinner than Starter's.
  it('lists what ships before what is coming, on every card', () => {
    for (const plan of PLAN_TIERS) {
      const items = within(
        screen.getByRole('link', { name: `Choose ${plan.tier}` }).parentElement as HTMLElement
      ).getAllByRole('listitem');
      const soon = items.map((li) => within(li).queryByText(SOON) !== null);
      expect(soon).toEqual([...soon].sort((a, b) => Number(a) - Number(b)));
    }
  });

  it('carries the picked plan and the period on screen to registration', () => {
    const hrefs = PLAN_TIERS.map((plan) =>
      screen.getByRole('link', { name: `Choose ${plan.tier}` }).getAttribute('href')
    );
    expect(hrefs).toEqual([
      '/register?plan=starter&period=yearly',
      '/register?plan=pro&period=yearly',
      '/register?plan=studio&period=yearly',
    ]);
  });
});

describe('nothing unbuilt is promised', () => {
  it.each(['en', 'de'] as const)('never mentions client favourites (%s)', (lang) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(/favou?rit|favorisier/i);
  });

  // Claims nobody can back yet: a popularity ranking with no customers, an
  // origin while the operator's address and hosting are placeholders, and a
  // blanket "legally binding" for a simple electronic signature.
  it.each(['en', 'de'] as const)('makes no unbacked claims (%s)', (lang) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(
      /most popular|am beliebtesten|made in germany|legally binding|rechtsverbindlich/i
    );
  });
});

describe('the page names no other business', () => {
  // A competitor in a headline ("instead of WeTransfer links") sells their
  // name, and a made-up studio or client company can be a real one. The
  // pictured studio is the visitor's own, in the page language.
  it.each([
    ['en', 'Your Studio', 'your-studio.fotolio.app'],
    ['de', 'Ihr Studio', 'ihr-studio.fotolio.app'],
  ] as const)('pictures the visitor’s own studio (%s)', (lang, name, host) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(/WeTransfer|Studio Berg|studio-berg|GmbH/);
    const hero = container.querySelector('.lp-hero-band') as HTMLElement;
    expect(within(hero).getByText(name)).toBeInTheDocument();
    expect(within(hero).getByText(host)).toBeInTheDocument();
    expect(screen.getByText(`${host}/g/lena-kaan`)).toBeInTheDocument();
  });
});

describe('the page carries no photo credits', () => {
  // The stand-in photographs are credited in the Impressum (Bildnachweise),
  // which every page links to — not as a line of names and URLs on the page.
  it('names no photographer or licence', () => {
    asLocale('de');
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(/CC BY|Unsplash License|Ximonic/);
  });
});

describe('the sample booking tells one story', () => {
  it('counts the same delivered photos in the hero, the gallery and the workflow', () => {
    asLocale('en');
    const { container } = render(<LandingPage />);
    const counts = [...(container.textContent ?? '').matchAll(/([\d,]+) photos/g)].map((m) => m[1]);
    expect(counts.length).toBeGreaterThanOrEqual(3);
    expect(new Set(counts).size).toBe(1);
    expect(container.textContent).not.toMatch(/\bnext\b/);
  });

  it('describes the gallery photographs in the page language', () => {
    asLocale('de');
    render(<LandingPage />);
    expect(screen.getByAltText('Die beiden Eheringe in den Händen der Braut')).toBeInTheDocument();
  });
});

describe('FAQ', () => {
  it('answers the trial question without JavaScript-only widgets', () => {
    asLocale('en');
    const { container } = render(<LandingPage />);
    const summary = screen.getByText('Do I need a credit card for the trial?');
    expect(summary.tagName).toBe('SUMMARY');
    expect(container.querySelectorAll('#faq details')).toHaveLength(5);
    expect(screen.getAllByRole('link', { name: 'FAQ' })[0]).toHaveAttribute('href', '#faq');
  });
});

describe('money follows the locale', () => {
  it('writes the symbol before the digits in English', () => {
    asLocale('en');
    const { container } = render(<LandingPage />);
    // Yearly is the default, so the first figure is Starter's yearly price.
    expect(screen.getAllByText('€')[0].nextSibling).toHaveTextContent(PLAN_TIERS[0].yearly);
    // "€1.240" in English is €1.24 — the bug hand-typed amounts produced.
    expect(container.textContent).not.toMatch(/€\d+\.\d{3}/);
  });

  it('writes the symbol after the digits in German, with the VAT basis beside it', () => {
    asLocale('de');
    render(<LandingPage />);
    expect(screen.getAllByText('€')[0].previousSibling).toHaveTextContent(PLAN_TIERS[0].yearly);
    expect(screen.getByText('Alle Preise zzgl. gesetzlicher MwSt.')).toBeInTheDocument();
  });

  it('opens on yearly, with the monthly price struck through and the yearly total', () => {
    asLocale('en');
    const { container } = render(<LandingPage />);

    expect(screen.getByRole('radio', { name: 'Yearly' })).toHaveAttribute('aria-checked', 'true');
    for (const plan of PLAN_TIERS) {
      expect(screen.getByText(plan.yearly)).toBeInTheDocument();
      expect(screen.getByText(`€${plan.monthly}`).tagName).toBe('S');
      expect(screen.getByText(`Billed yearly · €${Number(plan.yearly) * 12}`)).toBeInTheDocument();
    }
    expect(container.querySelectorAll('#pricing s')).toHaveLength(PLAN_TIERS.length);
  });

  it('writes the German saving and total with the symbol after the digits', () => {
    asLocale('de');
    render(<LandingPage />);
    expect(screen.getByText('19 €').tagName).toBe('S');
    expect(screen.getAllByText('19 €')[0].parentElement).toHaveTextContent('statt 19 €');
    expect(screen.getByText('Jährlich abgerechnet · 192 €')).toBeInTheDocument();
  });

  it('switches every plan to its monthly price, with no saving or total', async () => {
    asLocale('en');
    const { container } = render(<LandingPage />);
    await userEvent.click(screen.getByRole('radio', { name: 'Monthly' }));

    for (const plan of PLAN_TIERS) {
      expect(screen.getByText(plan.monthly)).toBeInTheDocument();
    }
    expect(screen.getAllByText('Billed monthly')).toHaveLength(PLAN_TIERS.length);
    expect(container.querySelectorAll('#pricing s')).toHaveLength(0);
    expect(screen.queryByText(/^Billed yearly/)).not.toBeInTheDocument();
  });

  /** Starter's yearly total is more than ten monthly payments, so the claim was false (UWG). */
  it('makes no "months free" claim', () => {
    for (const lang of ['en', 'de'] as const) {
      asLocale(lang);
      const { container, unmount } = render(<LandingPage />);
      expect(container.textContent).not.toMatch(/months free|Monate gratis/i);
      unmount();
    }
  });

  it('carries monthly to registration once monthly is picked', async () => {
    asLocale('en');
    render(<LandingPage />);
    await userEvent.click(screen.getByRole('radio', { name: 'Monthly' }));
    expect(screen.getByRole('link', { name: 'Choose Pro' })).toHaveAttribute(
      'href',
      '/register?plan=pro&period=monthly'
    );
  });

  it('switches the period with the arrow keys and keeps one tab stop', async () => {
    asLocale('en');
    render(<LandingPage />);
    const monthly = screen.getByRole('radio', { name: /monthly/i });
    const yearly = screen.getByRole('radio', { name: /yearly/i });
    expect([monthly.tabIndex, yearly.tabIndex]).toEqual([-1, 0]);

    yearly.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(monthly).toHaveFocus();
    expect(monthly).toHaveAttribute('aria-checked', 'true');
    expect([monthly.tabIndex, yearly.tabIndex]).toEqual([0, -1]);

    await userEvent.keyboard('{ArrowRight}');
    expect(yearly).toHaveFocus();
    expect(yearly).toHaveAttribute('aria-checked', 'true');
  });
});

describe('product tabs', () => {
  beforeEach(() => {
    asLocale('en');
    render(<LandingPage />);
  });

  it('shows the screen that belongs to the selected feature', async () => {
    const panel = () => screen.getByRole('tabpanel');
    expect(within(panel()).getByText('Sarah M.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /contracts, signed online/i }));

    expect(screen.getByRole('tab', { name: /contracts, signed online/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(within(panel()).getByText('Wedding coverage')).toBeInTheDocument();
    expect(within(panel()).queryByText('Sarah M.')).toBeNull();
  });

  it('moves between features with the arrow keys and keeps one tab stop', async () => {
    const leads = screen.getByRole('tab', { name: /enquiries, scored/i });
    leads.focus();

    await userEvent.keyboard('{ArrowDown}');
    const contracts = screen.getByRole('tab', { name: /contracts, signed online/i });
    expect(contracts).toHaveFocus();
    expect(contracts).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /invoices to gobd/i })).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(leads).toHaveFocus();

    const inTabOrder = screen.getAllByRole('tab').filter((tab) => tab.tabIndex === 0);
    expect(inTabOrder).toEqual([leads]);
  });
});

describe('the sample data', () => {
  // The previews counted from fixed July 2026 dates; in December the inbox
  // held enquiries for shoots already past. They count from the day the page
  // is given (the server's, so the client hydrates the same text).
  it('counts the dates from the day the page is given', () => {
    asLocale('en');
    const { container } = render(<LandingPage today="2026-12-07" />);
    const hero = container.querySelector('.lp-hero-band') as HTMLElement;
    // The wedding: the Saturday three weeks back, its gallery delivered.
    expect(within(hero).getByText('November 14, 2026')).toBeInTheDocument();
    const panel = screen.getByRole('tabpanel');
    for (const date of ['Sep 20, 2027', 'Feb 12, 2027', 'Feb 4, 2027']) {
      expect(within(panel).getByText(date)).toBeInTheDocument();
    }
    expect(screen.getByRole('contentinfo')).toHaveTextContent('© 2026 Fotolio');
  });

  // 92 filled, 74 and 61 blue, 34 grey, in the order 92, 61, 34, 74: no scale
  // to read, under a tab saying the hottest are at the top.
  it('ranks the enquiries hottest first in three bands of one ink', () => {
    asLocale('en');
    render(<LandingPage today="2026-12-07" />);
    const rows = within(screen.getByRole('tabpanel')).getAllByRole('row').slice(1);
    const chips = rows.map((row) => row.querySelector('.lp-chip') as HTMLElement);
    expect(chips.map((c) => c.textContent)).toEqual(['92', '74', '61', '34']);
    expect(chips.map((c) => c.className.replace('lp-chip lp-chip-', ''))).toEqual([
      'solid',
      'outline',
      'outline',
      'grey',
    ]);
    // "Convert to booking" acts on a row, so one is open.
    expect(rows.map((row) => row.hasAttribute('data-selected'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});

describe('the English page speaks English', () => {
  // The German-market list had German titles over English sentences.
  it('names the German rules in English', () => {
    asLocale('en');
    const { container } = render(<LandingPage />);
    const germany = container.querySelector('.lp-germany') as HTMLElement;
    const faq = container.querySelector('#faq') as HTMLElement;
    for (const block of [germany, faq]) {
      expect(block.textContent).not.toMatch(/konform|Kleinunternehmer|Rechnung/);
    }
    expect(within(germany).getByText('GDPR-compliant')).toBeInTheDocument();
  });
});

describe('the hero', () => {
  // Three figures and "GoBD": an acronym in a row of numbers read as a fact of
  // another kind.
  it.each(['en', 'de'] as const)('states every fact as a number (%s)', (lang) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    const values = [...container.querySelectorAll('.lp-hero-facts dd')].map((dd) => dd.textContent);
    expect(values).toHaveLength(4);
    for (const v of values) expect(v).toMatch(/^\d/);
  });

  // The hero card used to loop (clear, refill, forever) behind a pause
  // button. It now plays once in CSS, so every step is in the markup from the
  // first render and there is nothing to pause.
  it('renders the result card finished, with no loop to pause', () => {
    asLocale('en');
    render(<LandingPage />);
    for (const step of ['Enquiry received', 'Contract signed', 'Deposit', 'Gallery delivered']) {
      expect(screen.getAllByText(step).length).toBeGreaterThan(0);
    }
    expect(screen.queryByRole('button', { name: /animation|pause/i })).toBeNull();
  });

  // It pictured a dashboard with four euro amounts and a revenue chart, which
  // read as accounting software. Money belongs in the payments and invoices
  // previews, where the feature is money.
  it.each(['en', 'de'] as const)('shows no amounts of money (%s)', (lang) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    const hero = container.querySelector('.lp-hero-band') as HTMLElement;
    expect(hero.textContent).not.toMatch(/€/);
  });

  it('pictures the client’s booking page in the page language', () => {
    asLocale('de');
    const { container } = render(<LandingPage />);
    const hero = container.querySelector('.lp-hero-band') as HTMLElement;
    expect(within(hero).getByText('Shooting anfragen')).toBeInTheDocument();
    expect(within(hero).getByText('Anfrage senden')).toBeInTheDocument();
  });
});

describe('the nav and the theme', () => {
  // The nav, hero and photo grid used to be dark in both themes, so a toggle
  // there changed only its own icon — and then the toggle was removed, leaving
  // a visitor no way to choose. Now each band declares its tone (the
  // stylesheet's light look keys off it) and the toggle is back. jsdom applies
  // no stylesheet, so colours are proven in `landing.palette.test.ts`; this
  // pins which bands follow the theme and what the visitor can do.
  const THEMES = [
    ['light', 'Switch to dark theme', STOCK.field, STOCK.sparks],
    ['dark', 'Switch to light theme', STOCK.sparks, STOCK.field],
  ] as const;

  const renderAs = (theme: Theme) => {
    asLocale('en');
    asTheme(theme);
    return render(<LandingPage />);
  };
  const heroOf = () => screen.getByRole('region', { name: /run the business/i });
  /**
   * The files the hero shows in `theme`: the stylesheet hides whatever is
   * marked for the other one (next/image routes files through its loader in
   * Jest).
   */
  const photosFor = (theme: Theme) =>
    [...heroOf().querySelectorAll('img')]
      .filter((img) => img.closest('[data-theme-only]')?.getAttribute('data-theme-only') === theme)
      .map((img) => {
        const src = img.getAttribute('src') ?? '';
        return new URL(src, 'http://x').searchParams.get('url') ?? src;
      });

  it.each(THEMES)(
    'keeps the toggle in the bar beside the language switch, never in the menu (%s)',
    async (theme, name) => {
      renderAs(theme);
      const bar = screen.getByRole('banner');
      const toggle = within(bar).getByRole('button', { name });
      // Beside the language switch, which is in the bar at every width; the
      // section links and "Sign in" are the ones that fold into the menu.
      const language = within(bar).getByRole('button', { name: 'Auf Deutsch umschalten' });
      expect(toggle.parentElement).toBe(language.parentElement);

      await userEvent.click(screen.getByRole('button', { name: /open menu/i }));
      expect(within(bar).getAllByRole('button', { name })).toEqual([toggle]);
    }
  );

  it('switches the page to the other theme and saves the choice', async () => {
    renderAs('light');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(useThemeStore.getState()).toMatchObject({ theme: 'dark', preference: 'dark' });
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  // The photograph is picked by the stylesheet from what the pre-paint script
  // set, not from the store, so both are in the markup whatever the store says:
  // the server renders the store's light default, and a dark visitor saw the
  // daylight photograph under charcoal until hydration.
  it.each(THEMES)(
    'opens the hero on the photograph for its theme (%s)',
    (theme, _n, own, other) => {
      renderAs(theme === 'light' ? 'dark' : 'light');
      expect(photosFor(theme)).toContain(own.src);
      expect(photosFor(theme)).not.toContain(other.src);
    }
  );

  it.each(THEMES)('lets the nav, hero and photo grid follow the theme (%s)', (theme) => {
    renderAs(theme);
    for (const band of [
      screen.getByRole('banner'),
      heroOf(),
      screen.getByRole('region', { name: /one studio for every kind of shoot/i }),
    ]) {
      expect(band).toHaveAttribute('data-tone', 'theme');
    }
  });

  it.each(THEMES)('keeps only the closing band and footer dark (%s)', (theme) => {
    const { container } = renderAs(theme);
    const footer = screen.getByRole('contentinfo');
    expect([...container.querySelectorAll('[data-tone="dark"]')]).toEqual([footer]);
    // Every band of the page declares one or the other: a new section has to
    // decide, rather than inherit whichever look the stylesheet falls back to.
    for (const band of container.querySelectorAll('main > section')) {
      expect(band).toHaveAttribute('data-tone', 'theme');
    }
  });
});
