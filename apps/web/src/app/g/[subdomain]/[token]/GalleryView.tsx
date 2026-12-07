'use client';

import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { lpDisplay, lpSans } from '@/app/_landing/fonts';
import { occasionKey } from '@/lib/occasion';
import type { PublicGalleryPayload, DeliveryPhoto } from './page';

/**
 * Client-facing gallery viewer, outside the dashboard shell for a recipient who
 * may not have an account. It is the page the landing pictures
 * (`_landing/GalleryShowcase`) and is built to match it: the first photo as the
 * cover, the landing's faces and preview palette (`.gv-*` in `globals.css`).
 * A lightbox opens on click; downloads are offered only when the photographer
 * left downloads enabled.
 */
export default function GalleryView({
  data,
  subdomain,
  token,
}: {
  data: PublicGalleryPayload;
  subdomain: string;
  token: string;
}) {
  const { t, tPlural, format } = useTranslation();
  const [active, setActive] = useState<DeliveryPhoto | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  /**
   * "Download all" is a plain link, not a fetch: the API streams the ZIP as
   * chunked transfer of unknown length, so buffering it into a blob the way
   * single-photo download does would hold an entire wedding gallery — several
   * gigabytes — in the tab's memory before writing anything. A same-origin
   * navigation lets the browser stream it straight to disk, and the
   * Content-Disposition header carries the filename.
   */
  const archiveHref = `/api/public/galleries/${encodeURIComponent(
    subdomain
  )}/${encodeURIComponent(token)}/download`;

  /**
   * Saves a photo to disk.
   *
   * <p>The `download` attribute on a plain `<a>` does **not** work here: the
   * href is a presigned R2 URL on another origin, and browsers ignore
   * `download` for cross-origin targets. The link therefore navigated to the
   * image instead of saving it — the client got a JPEG rendered in a tab and
   * lost the gallery, which for the photographer's final deliverable is the
   * one interaction that has to work.
   *
   * <p>Fetching the bytes and handing over a same-origin `blob:` URL restores
   * the intended behaviour, including the original filename. If the fetch is
   * blocked we fall back to opening the image in a new tab — still not a save,
   * but at least it no longer navigates the gallery away.
   */
  async function download(photo: DeliveryPhoto) {
    if (!photo.viewUrl || downloading) return;
    setDownloading(photo.id);
    try {
      const res = await fetch(photo.viewUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = photo.originalFilename || 'photo.jpg';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(photo.viewUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(null);
    }
  }

  // Escape closes the lightbox, and the page behind it stops scrolling while
  // it's open — both of which the sibling public portfolio viewer already does.
  // Without them the only way out was the × (no keyboard escape at all), and
  // scrolling the overlay scrolled the gallery underneath it.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [active]);

  // Formatted through the app's i18n layer, not `toLocaleDateString(undefined)`.
  // `undefined` means "whatever locale this runtime defaults to", which is not
  // the same on both sides of an SSR render: Node produced "November 20, 2026"
  // while a Turkish browser produced "20 Kasım 2026", and React threw away the
  // server tree and re-rendered on the client. `format` is pinned to the source
  // locale until after mount for exactly this reason, so both sides agree.
  const shot = data.shootDate ? format.dayMonthYearLong(data.shootDate) : null;
  // A booking made through the request form carries its occasion as a code
  // (FAMILIE); one the studio typed in carries free text, shown as written.
  const occasionCode = occasionKey(data.eventType);
  const occasion = occasionCode ? t(occasionCode) : data.eventType;
  const shoot = [occasion, shot].filter(Boolean).join(' · ');

  const count = data.photos.length;
  const photoCount = tPlural('gallery.public.photos', count);
  const meta = data.expiresAt
    ? t('gallery.public.onlineUntil', {
        photos: photoCount,
        date: format.dayMonthYearLong(data.expiresAt),
      })
    : photoCount;
  // The cover is the first photo, as in the client portal's gallery row; the
  // full-size image, since the thumbnail is sized for a grid cell, not a band
  // across the whole screen.
  const cover = data.photos[0];
  const coverUrl = cover ? cover.viewUrl || cover.thumbnailUrl : null;
  const photoAlt = (photo: DeliveryPhoto) => photo.originalFilename || t('gallery.public.photoAlt');

  return (
    <div className={`gv-root ${lpSans.variable} ${lpDisplay.variable}`}>
      <header className="gv-cover">
        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className="gv-cover-img" />
        )}
        <h1 className="gv-cover-title">{data.bookingName || t('gallery.public.untitled')}</h1>
        <p className="gv-cover-byline">
          {data.photographerName}
          {shoot && <>&nbsp;&nbsp;|&nbsp;&nbsp;{shoot}</>}
        </p>
      </header>

      <main className="gv-body">
        {count === 0 ? (
          <div className="gv-empty">
            <p className="gv-empty-title">{t('gallery.public.empty.title')}</p>
            <p className="gv-empty-sub">{t('gallery.public.empty.body')}</p>
          </div>
        ) : (
          <>
            <div className="gv-toolbar">
              {data.watermarkEnabled && (
                <p className="gv-watermark">{t('gallery.public.watermarkNote')}</p>
              )}
              <p className="gv-meta" data-numeric>
                {meta}
              </p>
              {data.downloadEnabled && (
                <a href={archiveHref} className="gv-download-all" download>
                  {t('gallery.public.downloadAll')}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
                  </svg>
                </a>
              )}
            </div>

            <ul className="gv-grid">
              {data.photos.map((photo) => (
                <li key={photo.id} className="gv-cell">
                  <button
                    type="button"
                    className="gv-open"
                    onClick={() => setActive(photo)}
                    aria-label={t('gallery.public.open', { name: photoAlt(photo) })}
                  >
                    {photo.thumbnailUrl || photo.viewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.thumbnailUrl || photo.viewUrl || ''}
                        alt={photoAlt(photo)}
                        loading="lazy"
                      />
                    ) : (
                      <span className="gv-fallback">{t('gallery.public.unavailable')}</span>
                    )}
                  </button>
                  {data.downloadEnabled && photo.viewUrl && (
                    <button
                      type="button"
                      className="gv-photo-download"
                      onClick={() => download(photo)}
                      aria-busy={downloading === photo.id}
                    >
                      {downloading === photo.id
                        ? t('gallery.public.saving')
                        : t('gallery.public.download')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {/* The platform's name comes off only where the plan pays for it. A
          studio that uploaded a logo on Studio and then downgraded keeps the
          logo and gets this line back — they stopped paying for the part they
          stopped paying for, not for the part they uploaded. */}
      {!data.branding?.whiteLabel && (
        <footer className="gv-footer">
          {t('gallery.public.deliveredWith')} <strong>Fotolio</strong>
        </footer>
      )}

      {active && (
        // A dialog to assistive tech: without the role a screen reader heard the
        // overlay's photo appended after the whole grid, with nothing saying the
        // page behind it was no longer the one in use.
        <div
          className="gv-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={photoAlt(active)}
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            className="gv-lightbox-close"
            onClick={() => setActive(null)}
            aria-label={t('gallery.public.close')}
          >
            ×
          </button>
          {active.viewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={active.viewUrl}
              alt={photoAlt(active)}
              className="gv-lightbox-img"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <p className="gv-lightbox-empty">{t('gallery.public.unavailable')}</p>
          )}
          {data.downloadEnabled && active.viewUrl && (
            <button
              type="button"
              className="gv-lightbox-download"
              onClick={(e) => {
                e.stopPropagation();
                void download(active);
              }}
            >
              {downloading === active.id
                ? t('gallery.public.saving')
                : t('gallery.public.download')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
