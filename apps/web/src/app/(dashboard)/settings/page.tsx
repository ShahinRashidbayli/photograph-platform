'use client';

import { useAuthStore, useIsPhotographer } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { UserAvatar } from '@/components/UserAvatar';
import { getColors } from '@/lib/design-tokens';
import { extractApiError } from '@/lib/helpers';
import {
  AvatarUploadError,
  useSessionUser,
  useUpdateProfile,
  useUploadAvatar,
} from '@/hooks/useAuth';
import { useTranslation } from '@/lib/i18n';
import { Alert, Button, Field, Input } from '@/components/ui';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SettingsSection } from './SettingsSection';
import { COMPANY } from '@/lib/legal-content';
import { usePublicTenantLegal } from '@/hooks/useTenantLegal';

/**
 * Where each pre-split `#settings-*` fragment now lives. Account and account
 * closure stayed on this page, so they are deliberately absent — there is nowhere
 * to send them.
 */
const SECTION_ROUTES: Record<string, string> = {
  'settings-branding': '/settings/studio',
  'settings-packages': '/settings/studio',
  'settings-resources': '/settings/studio',
  'settings-invoicing': '/settings/business',
  'settings-legal': '/settings/business',
  'settings-payouts': '/settings/payments',
  'settings-datev': '/settings/payments',
  'settings-subscription': '/settings/plan',
  'settings-team': '/settings/team',
};

export default function SettingsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((st) => st.user);
  const { theme } = useThemeStore();
  const router = useRouter();
  const c = useMemo(() => getColors(theme), [theme]);

  // Clients (CUSTOMER role) share this page but must not see the studio,
  // packages or billing surfaces — those are the photographer's tenant-level
  // concerns (subdomain, plan tier). A client only manages their own account.
  const isPhotographer = useIsPhotographer();
  // A Customer closes her account through the studio, so "Close account" names
  // it and gives its address: the studio's published Impressum, as the portal
  // reads it. Not asked for a photographer, who writes to us instead.
  const studioLegalQ = usePublicTenantLegal(isPhotographer ? null : user?.tenant?.subdomain);
  const studioName = studioLegalQ.data?.legalName?.trim() || null;
  const studioEmail = studioLegalQ.data?.legalEmail?.trim() || null;

  // Controlled inputs — kept in state so we can submit and reset them.
  const [fullNameInput, setFullNameInput] = useState(user?.fullName ?? '');
  const [subdomainInput, setSubdomainInput] = useState(user?.tenant?.subdomain ?? '');

  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const saving = updateProfile.isPending;
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarUploading = uploadAvatar.isPending;
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Re-seed the inputs only when the user *identity* changes (i.e. loads on
  // first paint) — not on every field update, which would clobber edits and
  // the post-save state. Field deps are intentionally omitted.
  // Read on mount: it sets the CSRF cookie this form's writes need, and
  // refreshes the account shown below.
  useSessionUser();

  /**
   * Forwards links minted before Settings was split into panels.
   *
   * <p>Two kinds are still out there: `?stripe=return|refresh`, which Stripe
   * may hold on a hosted onboarding page opened before the change, and the
   * `#settings-*` fragments that upgrade prompts and bookmarks used to point
   * at. Both used to resolve on this one page; sending them on is cheaper than
   * letting someone land on Account wondering where their payout setup went.
   *
   * <p>This replaces a retrying scroll shim that existed only because the
   * subscription section was two thirds of the way down a very long page. The
   * shim is gone with the page it was compensating for.
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('stripe')) {
      router.replace(`/settings/payments?${params.toString()}`);
      return;
    }
    const target = SECTION_ROUTES[window.location.hash.slice(1)];
    if (target) router.replace(target);
  }, [router]);

  useEffect(() => {
    setFullNameInput(user?.fullName ?? '');
    setSubdomainInput(user?.tenant?.subdomain ?? '');
    setDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const section: React.CSSProperties = {
    background: c.surface,
    border: `1px solid ${c.border}`,
    borderRadius: '14px',
    padding: '24px',
    marginBottom: '20px',
    boxShadow: c.overlayShadow,
  };

  const saveBtn: React.CSSProperties = {
    padding: '10px 24px',
    background: c.primarySolid,
    color: c.onPrimary,
    border: 'none',
    borderRadius: '10px',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  };

  const markDirty = () => {
    if (!dirty) setDirty(true);
    if (saved) setSaved(false);
    if (error) setError(null);
  };

  const handleAvatarUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError(t('settings.account.avatarTooLarge'));
      return;
    }
    setAvatarError(null);
    uploadAvatar.mutate(file, {
      onError: (err) =>
        setAvatarError(
          err instanceof AvatarUploadError
            ? t(err.key)
            : extractApiError(err, t('settings.account.avatarError'))
        ),
    });
  };

  const handleSave = () => {
    if (saving || !dirty) return;
    setSaved(false);
    setError(null);
    // Clients can only change their own name — subdomain is a tenant-level
    // field they neither see nor own, so it's omitted from their payload.
    const payload = isPhotographer
      ? { fullName: fullNameInput.trim(), subdomain: subdomainInput.trim() }
      : { fullName: fullNameInput.trim() };
    updateProfile.mutate(payload, {
      onSuccess: (data) => {
        setFullNameInput(data.fullName ?? '');
        setSubdomainInput(data.tenant?.subdomain ?? '');
        setSaved(true);
        setDirty(false);
      },
      onError: (err) => setError(extractApiError(err, t('settings.account.saveError'))),
    });
  };

  // The "saved" tick fades after a moment; cancelled on unmount.
  useEffect(() => {
    if (!saved) return;
    const id = window.setTimeout(() => setSaved(false), 2000);
    return () => window.clearTimeout(id);
  }, [saved]);

  const saveButtonLabel = saving
    ? t('settings.account.saving')
    : saved
      ? t('settings.account.saved')
      : t('settings.account.save');

  return (
    <>
      <style>{`
        @media (max-width: 600px) {
          .settings-profile-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Account & Studio */}
      <section style={section} aria-labelledby="settings-account">
        <h2
          id="settings-account"
          style={{ fontSize: '1rem', fontWeight: 600, color: c.text, marginBottom: '4px' }}
        >
          {isPhotographer
            ? t('settings.account.title.photographer')
            : t('settings.account.title.client')}
        </h2>
        <p style={{ fontSize: '0.88rem', color: c.textMuted, marginBottom: '20px' }}>
          {isPhotographer
            ? t('settings.account.subtitle.photographer')
            : t('settings.account.subtitle.client')}
        </p>

        {/* Avatar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            marginBottom: '24px',
            padding: '16px',
            background: c.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
            borderRadius: '12px',
            border: `1px solid ${c.borderSoft}`,
          }}
        >
          <div style={{ position: 'relative', flexShrink: 0 }}>
            {/* Same component as the sidebar and the header, so a photo that
                shows here shows there too — which it did not, for exactly as
                long as this screen had its own copy of the markup. */}
            <UserAvatar
              name={user?.fullName ?? user?.email ?? '?'}
              src={user?.avatarUrl}
              size={96}
              background={c.primaryBg}
              color={c.primaryText}
              style={{
                border: `3px solid ${c.primary}`,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            />
            {avatarUploading && (
              <div
                style={{
                  position: 'absolute',
                  inset: -3,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  color: '#fff',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  backdropFilter: 'blur(2px)',
                }}
              >
                uploading
              </div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ marginBottom: '12px' }}>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleAvatarUpload(file);
                  e.target.value = '';
                }}
              />
              <button
                style={{
                  ...saveBtn,
                  padding: '9px 18px',
                  fontSize: '0.88rem',
                  background: c.primaryBg,
                  color: c.primaryText,
                  border: `1px solid ${c.primaryBorder}`,
                }}
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
              >
                {avatarUploading
                  ? t('settings.account.uploading')
                  : t('settings.account.changePhoto')}
              </button>
            </div>
            {avatarError && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  background: c.isDark ? 'rgba(220, 38, 38, 0.15)' : 'rgba(220, 38, 38, 0.08)',
                  border: `1px solid ${c.isDark ? '#F87171' : '#FCA5A5'}`,
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  color: c.dangerText,
                  marginBottom: '10px',
                }}
              >
                {avatarError.includes('Storage not configured') ||
                avatarError.includes('R2 storage') ? (
                  <>
                    ⚠️ Avatar upload requires Cloudflare R2 storage. Set R2_ENDPOINT, R2_ACCESS_KEY,
                    and R2_SECRET_KEY in your environment to enable this feature.
                  </>
                ) : (
                  avatarError
                )}
              </div>
            )}
            <p style={{ fontSize: '0.8rem', color: c.textMuted, margin: 0 }}>
              JPG, PNG or WebP · max 5 MB · Recommended: 400×400px square
            </p>
          </div>
        </div>
        <div
          className="settings-profile-grid"
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}
        >
          <Field label={t('settings.account.fullName')}>
            {(props) => (
              <Input
                {...props}
                value={fullNameInput}
                onChange={(e) => {
                  setFullNameInput(e.target.value);
                  markDirty();
                }}
              />
            )}
          </Field>
          <Field label={t('settings.account.email')}>
            {(props) => <Input {...props} defaultValue={user?.email ?? ''} readOnly />}
          </Field>
        </div>

        {/* Studio subdomain — photographer/tenant-level, hidden from clients */}
        {isPhotographer && (
          <>
            <div style={{ height: '1px', background: c.divider, margin: '24px 0' }} />
            <div
              style={{
                padding: '16px',
                background: c.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                borderRadius: '12px',
                border: `1px solid ${c.borderSoft}`,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Field label={t('settings.account.subdomain')}>
                  {(props) => (
                    <Input
                      {...props}
                      value={subdomainInput}
                      onChange={(e) => {
                        setSubdomainInput(e.target.value);
                        markDirty();
                      }}
                      style={{ fontWeight: 500, background: c.surfaceHover }}
                    />
                  )}
                </Field>
                <div
                  style={{
                    padding: '10px 14px',
                    background: c.primaryBg,
                    border: `1px solid ${c.primaryBorder}`,
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    color: c.primaryText,
                    marginTop: '8px',
                  }}
                >
                  {t('settings.account.publicAddress')}{' '}
                  <strong style={{ color: c.primaryStrong }}>
                    {(subdomainInput.trim() || 'your-studio').toLowerCase()}.fotolio.app
                  </strong>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Save button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginTop: '24px',
            flexWrap: 'wrap',
          }}
        >
          <Button
            variant="primary"
            onClick={handleSave}
            busy={saving}
            busyLabel={t('settings.account.saving')}
            disabled={!dirty}
            aria-live="polite"
            style={
              saved
                ? {
                    background: c.successBg,
                    color: c.successText,
                    border: `1px solid ${c.successBorder}`,
                  }
                : undefined
            }
          >
            {saveButtonLabel}
          </Button>
          {error && <Alert tone="danger">{error}</Alert>}
        </div>
      </section>

      {/* Account closure. There is no closure endpoint yet, and closing a studio is
          not a delete: invoices stay 10 years (GoBD), customers and galleries belong to
          the studio. A button here that did nothing read like an accepted Art. 17
          request, so this says how to ask instead of pretending to act. Not the danger
          tone: nothing here destroys data. The id stays for old bookmarks. */}
      <SettingsSection
        id="settings-danger"
        title={
          isPhotographer
            ? t('settings.closeAccount.title.photographer')
            : t('settings.closeAccount.title.client')
        }
        colors={c}
      >
        <p style={{ fontSize: '0.88rem', color: c.textMuted, lineHeight: 1.6, margin: 0 }}>
          {isPhotographer ? (
            <>
              {t('settings.closeAccount.photographer')}{' '}
              <a href={`mailto:${COMPANY.email}`} style={{ color: c.text }}>
                {COMPANY.email}
              </a>
            </>
          ) : (
            <>
              {studioName
                ? t('settings.closeAccount.clientNamed', { studio: studioName })
                : t('settings.closeAccount.client')}
              {studioEmail && (
                <>
                  {' '}
                  {t('settings.closeAccount.clientEmail')}{' '}
                  <a href={`mailto:${studioEmail}`} style={{ color: c.text }}>
                    {studioEmail}
                  </a>
                  .
                </>
              )}
            </>
          )}
        </p>
      </SettingsSection>
    </>
  );
}
