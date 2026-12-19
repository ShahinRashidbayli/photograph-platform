'use client';

// PROTOTYPE — throwaway. Lives on the prototype/landing-premium-redesign branch only.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect } from 'react';

/**
 * Floating bar that flips a `?variant=` search param. Dev-only: renders nothing
 * in a production build so a stray merge cannot ship it.
 */
export function PrototypeSwitcher({ variants }: { variants: { key: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const currentKey = params.get('variant') ?? variants[0].key;
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === currentKey)
  );

  const go = useCallback(
    (delta: number) => {
      const next = variants[(index + delta + variants.length) % variants.length];
      const sp = new URLSearchParams(params.toString());
      sp.set('variant', next.key);
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    },
    [index, params, pathname, router, variants]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A tablist or radiogroup on the page already used the arrow (preventDefault).
      if (e.defaultPrevented) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable))
        return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (process.env.NODE_ENV === 'production') return null;

  const v = variants[index];
  const btn: React.CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: 999,
    border: 'none',
    background: 'rgba(255,255,255,0.12)',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 16,
    lineHeight: '32px',
  };
  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 20,
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '6px 8px',
        borderRadius: 999,
        background: '#ff3d00',
        color: '#fff',
        font: '600 13px/1 ui-monospace, SFMono-Regular, Menlo, monospace',
        boxShadow: '0 8px 30px rgba(0,0,0,0.35)',
      }}
    >
      <button type="button" style={btn} onClick={() => go(-1)} aria-label="Previous variant">
        ←
      </button>
      <span style={{ minWidth: 220, textAlign: 'center' }}>
        PROTOTYPE · {v.key} ({v.name}) · {index + 1}/{variants.length}
      </span>
      <button type="button" style={btn} onClick={() => go(1)} aria-label="Next variant">
        →
      </button>
    </div>
  );
}
