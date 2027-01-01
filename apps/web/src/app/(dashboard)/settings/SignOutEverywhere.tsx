'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { asyncError, asyncErrorText, type AsyncError } from '@/lib/async-error';
import { useTranslation } from '@/lib/i18n';
import { CLIENT_LOGIN, PHOTOGRAPHER_LOGIN } from '@/lib/login-redirect';
import { useAuthStore, useIsPhotographer } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { useLogoutEverywhere } from '@/hooks/useAuth';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Alert, Button, useColors } from '@/components/ui';
import { SettingsSection } from './SettingsSection';

/**
 * Signing out on every device at once, for Studio users and Customers alike.
 *
 * <p>The sidebar's sign-out ends only the session on the device in hand, so a
 * session left open on a borrowed computer or a lost phone needs this. It also
 * signs this device out, so afterwards the user goes to the sign-in for their
 * kind of account — a Customer has no password, and the Studio form would be a
 * dead end for them. Their studio travels along so the Customer sign-in does
 * not have to ask which one.
 */
export function SignOutEverywhere() {
  const { t } = useTranslation();
  const { theme } = useThemeStore();
  const c = useColors();
  const router = useRouter();
  const isPhotographer = useIsPhotographer();
  const subdomain = useAuthStore((st) => st.user?.tenant?.subdomain);
  const clearUser = useAuthStore((st) => st.clearUser);
  const logoutEverywhere = useLogoutEverywhere();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<AsyncError | null>(null);

  const signInPath = isPhotographer
    ? PHOTOGRAPHER_LOGIN
    : subdomain
      ? `${CLIENT_LOGIN}?subdomain=${encodeURIComponent(subdomain)}`
      : CLIENT_LOGIN;

  const cancel = useCallback(() => setConfirming(false), []);

  function signOutEverywhere() {
    setError(null);
    logoutEverywhere.mutate(undefined, {
      onSuccess: () => {
        // Navigate before clearing the user, as the sidebar's sign-out does:
        // the dashboard layout would otherwise re-read the session against
        // cookies that are already gone.
        router.replace(signInPath);
        clearUser();
      },
      onError: (err) => setError(asyncError(err, 'settings.signOutEverywhere.error')),
      onSettled: () => setConfirming(false),
    });
  }

  return (
    <SettingsSection
      id="settings-sessions"
      title={t('settings.signOutEverywhere.title')}
      description={t('settings.signOutEverywhere.body')}
      colors={c}
    >
      {error && (
        <Alert tone="danger" style={{ marginBottom: 16 }}>
          {asyncErrorText(error, t)}
        </Alert>
      )}
      <Button variant="secondary" onClick={() => setConfirming(true)}>
        {t('settings.signOutEverywhere.action')}
      </Button>
      {/* Not the danger tone: nothing is deleted, the user only signs in again. */}
      <ConfirmDialog
        open={confirming}
        title={t('settings.signOutEverywhere.confirmTitle')}
        message={t('settings.signOutEverywhere.confirmMessage')}
        confirmLabel={t('settings.signOutEverywhere.confirm')}
        tone="primary"
        theme={theme}
        busy={logoutEverywhere.isPending}
        onConfirm={signOutEverywhere}
        onCancel={cancel}
      />
    </SettingsSection>
  );
}
