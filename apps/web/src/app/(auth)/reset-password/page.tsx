'use client';

import { useResetPassword } from '@/hooks/useAuth';
import { AuthSplitLayout } from '@/components/AuthSplitLayout';
import { AuthStatusCard } from '@/components/AuthStatusCard';
import { PasswordField } from '@/components/PasswordField';
import { getColors } from '@/lib/design-tokens';
import { extractApiError } from '@/lib/helpers';
import { useTranslation } from '@/lib/i18n';
import { useThemeStore } from '@/store/themeStore';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { getAuthStyles } from '../auth.styles';

// Mirrors the backend rule in ResetPasswordRequest. Checked here purely so the
// user finds out before a round-trip — the server is still the one enforcing it.
const MIN_LENGTH = 10;
const HAS_LETTER_AND_DIGIT = /^(?=.*[A-Za-z])(?=.*\d).*$/;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const theme = useThemeStore((st) => st.theme);
  const colors = getColors(theme);
  const s = getAuthStyles(theme);
  const { t } = useTranslation();

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const resetPassword = useResetPassword();
  // Held through success: the dashboard is on its way.
  const loading = resetPassword.isPending || resetPassword.isSuccess;

  const passwordProblem = (): string | null => {
    if (password.length < MIN_LENGTH) {
      return t('reset.errorLength', { min: MIN_LENGTH });
    }
    if (!HAS_LETTER_AND_DIGIT.test(password)) {
      return t('reset.errorComposition');
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const problem = passwordProblem();
    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    resetPassword.mutate(
      { token, password },
      {
        // The answer is a session — every earlier one has been ended — so
        // there is nothing left to type: straight to the dashboard.
        onSuccess: () => router.push('/dashboard'),
        onError: (err) => {
          // 401 covers unknown / expired / already-used alike: the backend refuses
          // to say which, so the link is simply "no longer usable".
          const status = (err as { response?: { status?: number } })?.response?.status;
          setError(
            status === 401
              ? t('reset.errorInvalidLink')
              : extractApiError(err, t('reset.errorGeneric'))
          );
        },
      }
    );
  };

  const linkButton = (href: string, label: string) => (
    <Link
      href={href}
      style={{
        ...s.button,
        ...s.buttonPrimary,
        display: 'block',
        textAlign: 'center',
        textDecoration: 'none',
        boxSizing: 'border-box',
      }}
    >
      {label}
    </Link>
  );

  // A link without a token can't be acted on — say so rather than showing a form
  // that is guaranteed to fail on submit.
  if (!token) {
    return (
      <AuthSplitLayout
        visualTitle={t('reset.missingVisualTitle')}
        visualSubtitle={t('reset.missingVisualSubtitle')}
      >
        <AuthStatusCard
          tone="error"
          title={t('reset.missingTitle')}
          message={t('reset.missingBody')}
        >
          {linkButton('/forgot-password', t('reset.requestNew'))}
        </AuthStatusCard>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      visualTitle={t('reset.visualTitle')}
      visualSubtitle={t('reset.visualSubtitle')}
    >
      <div style={s.header}>
        <h2 style={s.title}>{t('reset.title')}</h2>
        <p style={s.subtitle}>{t('reset.subtitle', { min: MIN_LENGTH })}</p>
      </div>

      {error && (
        <div style={s.alertError} role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <PasswordField
          id="reset-password"
          label={t('reset.passwordLabel')}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="••••••••••"
          autoFocus
        >
          <p style={s.helperText}>{t('reset.signsOutElsewhere')}</p>
        </PasswordField>

        <button
          type="submit"
          style={{ ...s.button, ...s.buttonPrimary, ...(loading ? s.buttonDisabled : {}) }}
          disabled={loading}
        >
          {loading ? t('reset.submitLoading') : t('reset.submit')}
        </button>
      </form>

      <p style={{ ...s.centerText, color: colors.textSubtle }}>
        <Link href="/login" style={{ ...s.link, color: colors.textMuted }}>
          {t('reset.backToSignIn')}
        </Link>
      </p>
    </AuthSplitLayout>
  );
}

export default function ResetPasswordPage() {
  // useSearchParams needs a Suspense boundary in the app router.
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
