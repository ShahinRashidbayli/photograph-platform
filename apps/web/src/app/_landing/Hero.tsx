'use client';

import type React from 'react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { useTranslation } from '@/lib/i18n';
import { HERO_CTA_ID } from './Nav';
import { SCENES, type Scene } from './scenes';

/** The scene's numbers as the custom properties `.lp-scene` and `.lp-note` read. */
function placement(s: Scene): React.CSSProperties {
  return {
    '--ar': s.photo.width / s.photo.height,
    '--subject': s.at.subject,
    '--head-in-photo': s.at.head,
    '--note': s.at.note,
    '--sink-wide': s.sink,
    '--sink-phone': s.sinkPhone ?? s.sink,
    '--zoom': s.zoom ?? 1,
  } as React.CSSProperties;
}

/** One layer of a scene; phones get the 1600px file (see stock.ts). */
function Layer({ scene, cut, first }: { scene: Scene; cut?: boolean; first: boolean }) {
  const base = scene.photo.src.replace(/\.webp$/, cut ? '-cut' : '');
  return (
    <picture>
      <source media="(max-width: 960px)" srcSet={`${base}-phone.webp`} />
      <img
        className={cut ? 'lp-scene-cut' : 'lp-scene-ground'}
        src={`${base}.webp`}
        alt=""
        decoding="async"
        fetchPriority={first ? 'high' : 'low'}
      />
    </picture>
  );
}

/**
 * The kind of shoot, in letters that span the window behind the subject. The
 * stylesheet divides the width by `--em`, the word's own width at 1em, so it is
 * measured here; until then an average letter stands in for it.
 */
function Word({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [em, setEm] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    const measure = () => {
      const el = ref.current;
      if (!live || !el?.offsetWidth) return;
      setEm(el.offsetWidth / parseFloat(getComputedStyle(el).fontSize));
    };
    measure();
    // Again once the face is in: the fallback's letters are not as wide.
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [children]);
  return (
    <div
      className="lp-word"
      aria-hidden="true"
      style={{ '--em': (em ?? children.length * 0.56).toFixed(3) } as React.CSSProperties}
    >
      <span ref={ref}>{children}</span>
    </div>
  );
}

/**
 * The first screen: a photograph across the whole window, the kind of shoot
 * written behind its subject, and a strip at the foot to pick another kind.
 *
 * The scenes take turns. The orange line over the open kind is the clock, a CSS
 * animation whose end brings the next one, so what stops the animation stops
 * the turn: resting the pointer or the focus on the strip, the pause button,
 * picking a kind, and a visitor who asked for less motion (who gets no turns
 * and no pause button).
 *
 * It is a photograph, so it is dark in both themes (`data-tone="dark"`), and
 * the bar over it with it, until the page scrolls.
 */
export function Hero() {
  const { t, format } = useTranslation();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  // One photograph on first paint, the other five once the page has loaded.
  useEffect(() => {
    const go = () => setReady(true);
    if (document.readyState === 'complete') {
      go();
      return;
    }
    window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  function show(i: number) {
    setActive(i);
    // On a phone the strip scrolls sideways. Not scrollIntoView: it would pull
    // a visitor who has scrolled on back up to the hero.
    const row = strip.current;
    const button = row?.children[i] as HTMLElement | undefined;
    if (row && button && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: button.offsetLeft - 20, behavior: 'smooth' });
    }
  }

  const scene = SCENES[active];
  const deposit = format.eur(scene.depositCents);
  return (
    <section
      className="lp-hero"
      data-tone="dark"
      data-playing={playing || undefined}
      aria-labelledby="lp-hero-title"
    >
      {SCENES.map((s, i) =>
        ready || i === 0 || i === active ? (
          <div
            key={s.kind}
            className="lp-scene"
            data-on={i === active || undefined}
            data-headroom={s.headroom}
            style={placement(s)}
          >
            <Layer scene={s} first={i === 0} />
            <Word>{t(`leadEvent.${s.kind}`)}</Word>
            <Layer scene={s} first={i === 0} cut />
          </div>
        ) : null
      )}
      <div className="lp-hero-shade" />

      {/* What the product knows about this shoot. Keyed, so it fades in anew. */}
      <div key={scene.kind} className="lp-note" style={placement(scene)} aria-hidden="true">
        <i />
        <div className="lp-note-card">
          <strong>{scene.client}</strong>
          <span>{format.dayMonthYearLong(scene.date)}</span>
          <p>
            <b>{deposit}</b>
            {t('bookings.progress.depositPaid')}
            <Icon name="check" size={14} strokeWidth={2.25} />
          </p>
        </div>
      </div>

      <div className="lp-wrap lp-hero-copy">
        {/* The same note on phones, where there is no room for the card. */}
        <div key={scene.kind} className="lp-note-pill" aria-hidden="true">
          <i />
          <strong>{scene.client}</strong>
          {deposit} {t('bookings.progress.depositPaid')}
        </div>
        <h1 id="lp-hero-title">
          {t('landing.hero.title1')} {t('landing.hero.title2')}
        </h1>
        <p>{t('landing.hero.lede')}</p>
        <div className="lp-hero-actions">
          <Link id={HERO_CTA_ID} href="/register" className="lp-hero-ask">
            {t('landing.hero.ctaPrimary')}
            <span>
              <Icon name="arrow-right" size={17} strokeWidth={2} />
            </span>
          </Link>
          <a href="#product" className="lp-hero-more">
            {t('landing.hero.ctaSecondary')}
          </a>
        </div>
        <small>{t('landing.hero.note')}</small>
      </div>

      <div className="lp-kinds" role="group" aria-label={t('landing.hero.kinds')}>
        <div className="lp-wrap" ref={strip}>
          {SCENES.map((s, i) => (
            <button
              key={s.kind}
              type="button"
              className="lp-kind"
              aria-pressed={i === active}
              onClick={() => {
                setPlaying(false);
                show(i);
              }}
              onAnimationEnd={() => show((active + 1) % SCENES.length)}
            >
              <strong>{t(`leadEvent.${s.kind}`)}</strong>
              <span>{s.client}</span>
            </button>
          ))}
          <button
            type="button"
            className="lp-play"
            aria-label={playing ? t('landing.hero.pause') : t('landing.hero.play')}
            onClick={() => setPlaying((on) => !on)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d={playing ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z'} />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
