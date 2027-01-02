import { existsSync } from 'fs';
import { join } from 'path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LandingPage from './LandingPage';
import { SCENES } from './_landing/scenes';
import { PLAN_TIERS } from '@/lib/plans';
import { useLangStore } from '@/store/langStore';
import { useThemeStore, type Theme } from '@/store/themeStore';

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

  // The booking chapter said "the date books itself" from "your free times",
  // and Starter sold "online booking". There is no availability or slot model:
  // the client sends an enquiry with a preferred date and the studio accepts it.
  it.each(['en', 'de'] as const)('never says the client books a time on their own (%s)', (lang) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(
      /free times|freien? Zeiten|books itself|trägt sich selbst ein|picks? a slot|wählt einen Termin|Termin (aus)?wählen|online.?booking|Online-?Buchung/i
    );
  });

  it.each([
    ['en', 'Booking requests & calendar', 'Accepted, in the calendar.'],
    ['de', 'Buchungsanfragen & Kalender', 'Angenommen, im Kalender.'],
  ] as const)('says the studio accepts the enquiry into a booking (%s)', (lang, row, head) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    expect(rowOf(row)).toBeInTheDocument();
    const chapter = container.querySelector('#step-booking') as HTMLElement;
    expect(within(chapter).getByRole('heading')).toHaveTextContent(head);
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
  // The contract on the phone names the fee and the deposit the next step
  // shows as invoiced and received.
  it.each([
    ['en', '€2,400', '€480'],
    ['de', '2.400 €', '480 €'],
  ] as const)('agrees on the fee and the deposit across the steps (%s)', (lang, fee, deposit) => {
    asLocale(lang);
    const { container } = render(<LandingPage />);
    const text = (id: string) =>
      (container.querySelector(id)?.textContent ?? '').replace(/\u00a0/g, ' ');
    for (const step of ['#step-contract', '#step-payment']) {
      expect(text(step)).toContain(fee);
      expect(text(step)).toContain(deposit);
    }
  });

  it('opens the gallery at the link the client gets', () => {
    asLocale('en');
    render(<LandingPage />);
    const link = 'studio-berg.fotolio.app/g/lena-kaan';
    expect(document.querySelector('#galleries .lp-browser')).toHaveTextContent(link);
    expect(document.querySelector('.lp-link')).toHaveTextContent(link);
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
    // Within the plans: the calendar in the booking step has bare numbers too.
    const pricing = within(container.querySelector('#pricing') as HTMLElement);
    for (const plan of PLAN_TIERS) {
      expect(pricing.getByText(plan.yearly)).toBeInTheDocument();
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

    const pricing = within(container.querySelector('#pricing') as HTMLElement);
    for (const plan of PLAN_TIERS) {
      expect(pricing.getByText(plan.monthly)).toBeInTheDocument();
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

/**
 * A stand-in for the browser's IntersectionObserver (jsdom has none), so a
 * test can say which elements are on screen. `show(el)` and `hide(el)` call
 * every observer watching `el`, as the browser would on a scroll.
 */
function fakeIntersectionObserver() {
  const watchers = new Map<Element, IntersectionObserverCallback[]>();
  class Fake {
    readonly callback: IntersectionObserverCallback;
    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }
    observe(el: Element) {
      watchers.set(el, [...(watchers.get(el) ?? []), this.callback]);
    }
    disconnect() {}
    unobserve() {}
  }
  const fire = (el: Element, isIntersecting: boolean) =>
    act(() => {
      for (const cb of watchers.get(el) ?? []) {
        cb(
          [{ target: el, isIntersecting } as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      }
    });
  Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: Fake });
  return { show: (el: Element) => fire(el, true), hide: (el: Element) => fire(el, false) };
}
const dropIntersectionObserver = () =>
  Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: undefined });

describe('the five steps', () => {
  afterEach(dropIntersectionObserver);

  it('lists the steps in order, each linked to its chapter', () => {
    asLocale('en');
    render(<LandingPage />);
    const index = screen.getByRole('navigation', { name: 'Steps' });
    const links = within(index).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      '01Enquiry',
      '02Booking',
      '03Contract',
      '04Payment',
      '05Gallery',
    ]);
    for (const link of links) {
      const chapter = document.querySelector(link.getAttribute('href') ?? '');
      expect(chapter?.tagName).toBe('ARTICLE');
    }
    // The nav's "Galleries" lands on the gallery step.
    expect(links[4]).toHaveAttribute('href', '#galleries');
  });

  it('marks the chapter crossing the middle of the window as the current step', () => {
    const io = fakeIntersectionObserver();
    asLocale('en');
    render(<LandingPage />);
    const index = screen.getByRole('navigation', { name: 'Steps' });
    const current = () =>
      within(index)
        .getAllByRole('link')
        .filter((a) => a.getAttribute('aria-current') === 'step')
        .map((a) => a.textContent);

    expect(current()).toEqual(['01Enquiry']);
    io.show(document.getElementById('step-contract') as HTMLElement);
    expect(current()).toEqual(['03Contract']);
  });
});

describe('the hero', () => {
  afterEach(dropIntersectionObserver);

  // "Run the business." / "Führen Sie Ihr Business."
  const heroOf = () => screen.getByRole('region', { name: /business/i });

  const strip = (name: string) => within(heroOf()).getByRole('group', { name });
  const open = (name: string) =>
    within(strip(name))
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-pressed') === 'true')
      .map((b) => b.querySelector('strong')?.textContent);

  // A first screen about one kind of shoot told every other photographer the
  // product was for somebody else. These are the request form's own kinds.
  it.each([
    [
      'en',
      'Kinds of shoot',
      ['Wedding', 'Portrait', 'Family', 'Newborn', 'Corporate', 'Engagement'],
    ],
    [
      'de',
      'Arten von Shootings',
      ['Hochzeit', 'Portrait', 'Familie', 'Neugeborene', 'Business', 'Verlobung'],
    ],
  ] as const)('offers every kind of shoot, a wedding first (%s)', (lang, name, kinds) => {
    asLocale(lang);
    render(<LandingPage />);
    const shown = [...strip(name).querySelectorAll('[aria-pressed] strong')];
    expect(shown.map((el) => el.textContent)).toEqual(kinds);
    expect(open(name)).toEqual([kinds[0]]);
  });

  // It once pictured a dashboard with four euro amounts and a revenue chart,
  // which read as accounting software. One deposit, on the one booking shown,
  // is a fact about the shoot.
  it.each(['en', 'de'] as const)('shows one amount of money, the deposit (%s)', (lang) => {
    asLocale(lang);
    render(<LandingPage />);
    const note = heroOf().querySelector('.lp-note') as HTMLElement;
    expect(note.textContent?.match(/€/g)).toHaveLength(1);
    expect(note).toHaveTextContent(
      lang === 'en' ? /€480\s?Deposit paid/ : /480\s€\s?Anzahlung bezahlt/
    );
    expect(
      within(heroOf()).getByText(lang === 'en' ? /no credit card/i : /keine kreditkarte/i)
    ).toBeInTheDocument();
  });

  it('changes the word and the note with the kind that is picked, and stays there', async () => {
    asLocale('en');
    render(<LandingPage />);
    await userEvent.click(within(heroOf()).getByRole('button', { name: /^Newborn/ }));
    expect(open('Kinds of shoot')).toEqual(['Newborn']);
    expect(heroOf().querySelector('.lp-scene[data-on] .lp-word')).toHaveTextContent('Newborn');
    expect(heroOf().querySelector('.lp-note')).toHaveTextContent('Aylin Demir');
    expect(heroOf()).not.toHaveAttribute('data-playing');
  });

  // The clock is a CSS animation on the open kind (globals.css); jsdom runs
  // none, so the test says when it ends.
  it('brings the next kind when the clock runs out, and the first after the last', () => {
    asLocale('en');
    render(<LandingPage />);
    const seen = Array.from({ length: 6 }, () => {
      fireEvent.animationEnd(within(heroOf()).getByRole('button', { pressed: true }));
      return open('Kinds of shoot')[0];
    });
    expect(seen).toEqual(['Portrait', 'Family', 'Newborn', 'Corporate', 'Engagement', 'Wedding']);
  });

  // WCAG 2.2.2: what moves by itself for over five seconds can be stopped.
  it('can be paused and set going again', async () => {
    asLocale('en');
    render(<LandingPage />);
    expect(heroOf()).toHaveAttribute('data-playing');
    await userEvent.click(within(heroOf()).getByRole('button', { name: 'Pause' }));
    expect(heroOf()).not.toHaveAttribute('data-playing');
    await userEvent.click(within(heroOf()).getByRole('button', { name: 'Play' }));
    expect(heroOf()).toHaveAttribute('data-playing');
  });

  // Each scene is a photograph, its cut-out subject, and both again for
  // phones. A missing file is a hole in the first screen that nothing else
  // would report.
  it('ships all four files of every scene', () => {
    for (const { photo } of SCENES) {
      for (const suffix of ['', '-cut', '-phone', '-cut-phone']) {
        const file = photo.src.replace(/\.webp$/, `${suffix}.webp`);
        expect([file, existsSync(join(process.cwd(), 'public', file))]).toEqual([file, true]);
      }
    }
  });

  // The first screen showed the same accented "Start free trial" twice, in the
  // bar and under the headline. The bar's waits until the hero's has gone.
  it('keeps one ask on screen: the bar’s button folds while the hero’s is in view', () => {
    const io = fakeIntersectionObserver();
    asLocale('en');
    render(<LandingPage />);
    const bar = screen.getByRole('banner');
    const barAsk = within(bar).getByRole('link', { name: 'Start free trial' });
    const heroAsk = within(heroOf()).getByRole('link', { name: /start 14-day free trial/i });

    io.show(heroAsk);
    expect(barAsk).toHaveAttribute('tabindex', '-1');
    expect(barAsk.closest('[data-folded]')).toHaveAttribute('data-folded', 'true');

    io.hide(heroAsk);
    expect(barAsk).not.toHaveAttribute('tabindex');
    expect(barAsk.closest('[data-folded]')).toHaveAttribute('data-folded', 'false');
  });

  it('shows the bar’s button where it cannot tell what is on screen', () => {
    asLocale('en');
    render(<LandingPage />);
    const barAsk = within(screen.getByRole('banner')).getByRole('link', {
      name: 'Start free trial',
    });
    expect(barAsk).not.toHaveAttribute('tabindex');
  });
});

describe('the nav and the theme', () => {
  // The toggle was once removed because the first screens were dark in both
  // themes, leaving a visitor no way to choose. Each band declares its tone
  // (the stylesheet's light look keys off it), and the toggle stays. The two
  // photographs, the hero and the closing band, are the only dark ones. jsdom applies
  // no stylesheet, so colours are proven in `landing.palette.test.ts`; this
  // pins which bands follow the theme and what the visitor can do.
  const THEMES = [
    ['light', 'Switch to dark theme'],
    ['dark', 'Switch to light theme'],
  ] as const;

  const renderAs = (theme: Theme) => {
    asLocale('en');
    asTheme(theme);
    return render(<LandingPage />);
  };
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

  it.each(THEMES)('lets every band that is not a photograph follow the theme (%s)', (theme) => {
    const { container } = renderAs(theme);
    // Every band declares its tone: a new section has to decide, rather than
    // inherit whichever look the stylesheet falls back to.
    for (const band of [
      screen.getByRole('banner'),
      ...container.querySelectorAll('main > section:not(.lp-hero)'),
      screen.getByRole('contentinfo'),
    ]) {
      expect(band).toHaveAttribute('data-tone', 'theme');
    }
  });

  it.each(THEMES)('keeps only the two photographs dark (%s)', (theme) => {
    const { container } = renderAs(theme);
    const closing = screen.getByRole('region', { name: /behind the camera/i });
    const hero = container.querySelector('.lp-hero');
    expect([...container.querySelectorAll('[data-tone="dark"]')]).toEqual([hero, closing]);
  });
});
