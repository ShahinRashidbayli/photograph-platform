'use client';

import { useEffect, useRef, useState } from 'react';
import { useResendVerification } from '@/hooks/useAuth';
import { extractApiError } from '@/lib/helpers';
import { useTranslation } from '@/lib/i18n';
import { Alert, Button } from '@/components/ui';

export function EmailVerifyToast() {
  // Holds the server-supplied message, or an empty string when the event
  // carried none — the fallback is resolved at render so it follows the
  // active language rather than the one in effect when the event fired.
  const [toast, setToast] = useState<{ text: string } | null>(null);
  const { t } = useTranslation();

  // One timer, restarted per event. Scheduling a fresh un-tracked timeout on
  // every event meant they stacked: a dashboard page fires several gated
  // requests at once, so three 403s scheduled three dismissals, and the first
  // to expire cleared the *latest* toast — the message vanished a second after
  // appearing, precisely when it fired most often. Tracking it in a ref also
  // lets the unmount cleanup cancel a pending dismissal.
  const dismissTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setToast({ text: detail?.message ?? '' });
      if (dismissTimer.current !== undefined) window.clearTimeout(dismissTimer.current);
      dismissTimer.current = window.setTimeout(() => setToast(null), 6000);
    };
    window.addEventListener('app:email-not-verified', handler);
    return () => {
      window.removeEventListener('app:email-not-verified', handler);
      if (dismissTimer.current !== undefined) window.clearTimeout(dismissTimer.current);
    };
  }, []);

  if (!toast) return null;
  const message = toast.text || t('verify.toastDefault');

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        right: 20,
        bottom: 24,
        zIndex: 60,
        maxWidth: 360,
        background: '#0F172A',
        color: '#F8FAFC',
        padding: '14px 18px',
        borderRadius: 10,
        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.35)',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        fontSize: 14,
        lineHeight: 1.5,
        animation: 'toast-in 0.2s ease-out',
      }}
    >
      <style>{`@keyframes toast-in { from { transform: translateY(8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
      <span style={{ flex: '0 0 auto', marginTop: 2 }}>⚠️</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, marginBottom: 2 }}>{t('verify.toastTitle')}</div>
        <div style={{ color: '#CBD5E1' }}>{message}</div>
      </div>
      <button
        onClick={() => setToast(null)}
        aria-label={t('verify.dismiss')}
        style={{
          flex: '0 0 auto',
          width: 24,
          height: 24,
          border: 'none',
          background: 'transparent',
          color: '#CBD5E1',
          cursor: 'pointer',
          fontSize: 18,
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  );
}

/**
 * The "confirm your email" notice at the top of every dashboard page.
 *
 * Theme tokens via `Alert`: it used to hardcode a cream palette that stayed
 * light on the dark theme. On a phone (`.verify-banner` in globals.css) it is
 * one short sentence with the resend action inline — the full message filled a
 * quarter of the first screen on every page. A stylesheet breakpoint rather
 * than `useMediaQuery`, so the server-rendered first paint is already right.
 */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const { t } = useTranslation();

  const resendVerification = useResendVerification();

  function resend() {
    // `busy` only changes the label; it does not stop a second click.
    if (state === 'sending') return;
    setState('sending');
    setMessage('');
    resendVerification.mutate(undefined, {
      onSuccess: () => {
        setState('sent');
        setMessage(t('verify.bannerSent', { email }));
      },
      onError: (err) => {
        setState('error');
        setMessage(extractApiError(err, t('verify.bannerError')));
      },
    });
  }

  return (
    <div className="verify-banner">
      <Alert tone="warning" style={{ margin: '12px 16px 0' }}>
        <div
          className="verify-banner-row"
          style={{ display: 'flex', alignItems: 'center', gap: 12 }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="verify-banner-full">
              <strong>{t('verify.bannerTitle')}</strong>{' '}
              {state === 'sent' || state === 'error' ? message : t('verify.bannerBody', { email })}
            </span>
            <span className="verify-banner-short">
              {state === 'error' ? message : t('verify.bannerShort')}
            </span>
          </span>{' '}
          <Button
            variant="secondary"
            size="sm"
            onClick={resend}
            busy={state === 'sending'}
            busyLabel={t('verify.sending')}
            disabled={state === 'sent'}
            style={{ flexShrink: 0 }}
          >
            {state === 'sent' ? t('verify.sent') : t('verify.resend')}
          </Button>
        </div>
      </Alert>
    </div>
  );
}
