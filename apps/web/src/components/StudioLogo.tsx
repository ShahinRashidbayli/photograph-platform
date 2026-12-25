import type { CSSProperties } from 'react';

interface StudioLogoProps {
  /** The `logoUrl` the API sent; the API decides whether there is one to show. */
  src: string;
  /** The studio's name, read out in place of the mark it replaces. */
  name: string;
  /** Height in px; the width follows the logo's own proportions. */
  height: number;
  /** Caps a wide wordmark so it cannot push the surface's layout at 390 px. */
  maxWidth?: CSSProperties['maxWidth'];
  style?: CSSProperties;
}

/**
 * The studio's own logo, where its name would otherwise head a page its
 * Customers see: the portfolio, the request form, the gallery and the Customer
 * portal. One component so the four agree on what the logo is (an image named
 * after the studio) and on how it may size itself (a fixed height, never wider
 * than its slot).
 */
export function StudioLogo({
  src,
  name,
  height,
  maxWidth = '100%',
  style,
}: Readonly<StudioLogoProps>) {
  return (
    // A presigned URL on another origin, sized by height alone: next/image
    // would need the logo's dimensions and an allow-listed host for nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      style={{
        display: 'block',
        height,
        width: 'auto',
        maxWidth,
        objectFit: 'contain',
        ...style,
      }}
    />
  );
}
