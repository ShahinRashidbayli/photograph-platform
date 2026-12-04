'use client';

import React, { useState } from 'react';
import { asyncError, asyncErrorText, type AsyncError } from '@/lib/async-error';
import { useTranslation } from '@/lib/i18n';
import { UpgradeCard } from '@/components/UpgradeCard';
import { SEATS_PLAN } from '@/lib/plan-gate';
import { useEntitlements } from '@/hooks/useEntitlements';
import {
  useInviteMember,
  useLeaveStudio,
  useRemoveMember,
  useRevokeInvitation,
  useTeam,
  useTransferOwnership,
  type TeamMember,
} from '@/hooks/useTeam';
import { useThemeStore } from '@/store/themeStore';
import { useAuthStore } from '@/store/authStore';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { UserAvatar } from '@/components/UserAvatar';
import { Alert, Badge, Button, Card, EmptyState, Field, Input, useColors } from '@/components/ui';

/**
 * The studio's team: who is in it, who has been invited, and how many seats
 * the plan leaves.
 *
 * <p>Rendered for every photographer, not only owners. A member seeing the
 * colleagues they work alongside is the point of a team screen; what they do
 * not get is the controls, which is what `canManage` decides. That flag comes
 * from the server rather than from reading the current user's own role here,
 * so the screen and the API cannot disagree about who may act.
 *
 * <p>On a one-seat plan there is no team to manage, so the section becomes an
 * upgrade prompt instead. It previously rendered in full on Starter: an invite
 * form the API answers with 402, next to the line "2 of 1 seats used" — which
 * is a real state (a studio that downgraded keeps the people it already had)
 * but reads as a counting bug. The exception below is for exactly that case:
 * once somebody is over the limit they need to see who, or they cannot get
 * back under it.
 */
export function TeamSettings() {
  const { t, format } = useTranslation();
  const c = useColors();
  const { theme } = useThemeStore();
  const { seats } = useEntitlements();
  const clearUser = useAuthStore((st) => st.clearUser);

  const teamQuery = useTeam();
  const inviteMember = useInviteMember();
  const revokeInvitation = useRevokeInvitation();
  const removeMemberMutation = useRemoveMember();
  const transfer = useTransferOwnership();
  const leave = useLeaveStudio();

  const team = teamQuery.data ?? null;
  const loading = teamQuery.isLoading;
  const loadError: AsyncError | null = teamQuery.isError
    ? asyncError(teamQuery.error, 'settings.team.loadError')
    : null;
  // A failed action on the team. Shown above it, beside a refresh that failed.
  const [actionError, setActionError] = useState<AsyncError | null>(null);
  const error = actionError ?? loadError;

  const [email, setEmail] = useState('');
  const inviting = inviteMember.isPending;
  const [inviteError, setInviteError] = useState<AsyncError | null>(null);
  const [invited, setInvited] = useState<string | null>(null);

  const [pendingRemoval, setPendingRemoval] = useState<TeamMember | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [pendingHandover, setPendingHandover] = useState<TeamMember | null>(null);
  // Held through a successful handover or leave as well: both end in a page
  // navigation, and the buttons must not come back to life in between.
  const busy =
    revokeInvitation.isPending ||
    removeMemberMutation.isPending ||
    transfer.isPending ||
    transfer.isSuccess ||
    leave.isPending ||
    leave.isSuccess;

  const seatsLeft = team ? team.seatsTotal - team.seatsUsed : 0;

  function invite(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!address || inviting) return;
    setInviteError(null);
    setInvited(null);
    inviteMember.mutate(address, {
      onSuccess: () => {
        setInvited(address);
        setEmail('');
      },
      onError: (err) => setInviteError(asyncError(err, 'settings.team.inviteError')),
    });
  }

  function revoke(id: string) {
    setActionError(null);
    revokeInvitation.mutate(id, {
      onError: (err) => setActionError(asyncError(err, 'settings.team.revokeError')),
    });
  }

  function removeMember() {
    if (!pendingRemoval) return;
    setActionError(null);
    removeMemberMutation.mutate(pendingRemoval.id, {
      onSuccess: () => setPendingRemoval(null),
      onError: (err) => {
        setPendingRemoval(null);
        setActionError(asyncError(err, 'settings.team.removeError'));
      },
    });
  }

  /**
   * Hands the studio over. Reloads afterwards rather than refetching the team:
   * the caller stops being the owner in the same request, so the controls this
   * screen offers — and the ones the API will accept — both change.
   */
  function transferOwnership() {
    if (!pendingHandover) return;
    setActionError(null);
    transfer.mutate(pendingHandover.id, {
      onSuccess: () => globalThis.location.reload(),
      onError: (err) => {
        setPendingHandover(null);
        setActionError(asyncError(err, 'settings.team.handoverError'));
      },
    });
  }

  /**
   * Leaving the studio the caller was invited into.
   *
   * <p>Sends them to the marketing page rather than back to the dashboard:
   * the account is gone by the time this resolves, so every subsequent request
   * would 401. `clearUser` first, for the same reason the sign-out handler does
   * it — the layout's `/api/auth/me` effect must not refire against dead
   * cookies.
   */
  function leaveStudio() {
    setActionError(null);
    leave.mutate(undefined, {
      onSuccess: () => {
        clearUser();
        globalThis.location.href = '/?left=1';
      },
      onError: (err) => {
        setConfirmLeave(false);
        setActionError(asyncError(err, 'settings.team.leaveError'));
      },
    });
  }

  if (loading) {
    return (
      <Card>
        <p style={{ color: c.textMuted, fontSize: '0.9rem', margin: 0 }}>
          {t('settings.team.loading')}
        </p>
      </Card>
    );
  }

  if (!team) {
    return (
      <Card>
        <Alert tone="danger" title={t('settings.team.loadError')}>
          {loadError ? asyncErrorText(loadError, t) : null}
        </Alert>
      </Card>
    );
  }

  // Defaulted rather than trusted. This section renders inside the settings
  // page, so a response missing a list — an older API, a proxy returning
  // something else — would throw here and take every other setting on the
  // screen down with it, which is a bad trade for a list that can be empty.
  const members = team.members ?? [];
  const invitations = team.invitations ?? [];

  // A single-seat plan has no team, so the section is an upgrade prompt.
  //
  // The one exception is a studio still carrying *colleagues* from a plan it
  // used to be on: those are real accounts that can still sign in, and hiding
  // them would leave the owner unable to remove someone they can no longer see.
  //
  // A pending invitation is not such a case. It is not a person — accepting it
  // is refused by the seat check on the way in (409) — so it is already inert,
  // and it lapses on its own. It is not surfaced here at all: naming a dead
  // invitation on a plan that cannot honour it gives the owner something to
  // think about that has no consequence either way, on the one screen whose
  // job is to say "this plan does not do teams".
  const singleSeat = seats <= 1;
  const extraMembers = members.length > 1;
  if (singleSeat && !extraMembers) {
    return (
      <UpgradeCard
        plan={SEATS_PLAN}
        title={t('settings.team.upgradeTitle')}
        body={t('settings.team.upgradeBody')}
      />
    );
  }

  // Settled invitations are worth showing — an owner who sees "revoked" knows
  // the seat came back, where a disappearing row reads as a bug — but they are
  // listed after the live ones and toned down.
  const liveInvites = invitations.filter((i) => i.status === 'PENDING');
  const settledInvites = invitations.filter((i) => i.status !== 'PENDING');

  return (
    <Card>
      {error && (
        <Alert tone="danger" style={{ marginBottom: 16 }}>
          {asyncErrorText(error, t)}
        </Alert>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <p style={{ margin: 0, fontSize: '0.88rem', color: c.textMuted }}>
          {t('settings.team.seatsUsed', {
            used: format.number(team.seatsUsed),
            total: format.number(team.seatsTotal),
          })}
        </p>
        {seatsLeft <= 0 && (
          <Badge tone={c.warningText} background={c.warningBg}>
            {t('settings.team.seatsFull')}
          </Badge>
        )}
      </div>

      <ul style={{ listStyle: 'none', margin: '0 0 4px', padding: 0 }}>
        {members.map((m) => (
          <li
            key={m.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 0',
              borderTop: `1px solid ${c.border}`,
            }}
          >
            <UserAvatar
              name={m.fullName ?? m.email}
              src={m.avatarUrl}
              size={34}
              background={theme === 'light' ? '#ECEBE8' : '#252523'}
              color={theme === 'light' ? '#1C1917' : '#F5F5F4'}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: c.text,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.fullName ?? m.email}
              </div>
              <div style={{ fontSize: '0.82rem', color: c.textMuted }}>{m.email}</div>
            </div>
            <Badge tone={m.staffRole === 'OWNER' ? c.primaryText : undefined}>
              {t(m.staffRole === 'OWNER' ? 'settings.team.roleOwner' : 'settings.team.roleMember')}
            </Badge>
            {/* The owner has no remove button, for anyone including themselves:
                the studio would be left with no account able to manage billing
                and nothing in the product could put one back. */}
            {team.canManage && m.staffRole !== 'OWNER' && (
              <>
                {/* The handover's only way in. The dialog and the API both
                    existed without it, so an owner could not leave a studio
                    they wanted to pass on — leaving needs a new owner first. */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingHandover(m)}
                  disabled={busy}
                >
                  {t('settings.team.makeOwner')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingRemoval(m)}
                  disabled={busy}
                >
                  {t('settings.team.remove')}
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>

      {liveInvites.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {liveInvites.map((i) => (
            <li
              key={i.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 0',
                borderTop: `1px solid ${c.border}`,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '0.9rem', color: c.text }}>{i.email}</div>
                <div style={{ fontSize: '0.82rem', color: c.textMuted }}>
                  {t('settings.team.invitedExpires', { date: format.dayMonth(i.expiresAt) })}
                </div>
              </div>
              <Badge tone={c.warningText} background={c.warningBg}>
                {t('settings.team.statusPending')}
              </Badge>
              {team.canManage && (
                <Button variant="ghost" size="sm" onClick={() => revoke(i.id)} disabled={busy}>
                  {t('settings.team.revoke')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {members.length <= 1 && liveInvites.length === 0 && (
        <div style={{ borderTop: `1px solid ${c.border}`, paddingTop: 18, marginTop: 4 }}>
          <EmptyState title={t('settings.team.emptyTitle')} body={t('settings.team.emptyBody')} />
        </div>
      )}

      {team.canManage && !singleSeat && (
        <form
          onSubmit={invite}
          style={{ borderTop: `1px solid ${c.border}`, paddingTop: 18, marginTop: 14 }}
        >
          <Field label={t('settings.team.inviteLabel')}>
            {(props) => (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Input
                  {...props}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('settings.team.invitePlaceholder')}
                  autoComplete="off"
                  style={{ flex: '1 1 220px' }}
                  disabled={seatsLeft <= 0}
                />
                <Button type="submit" busy={inviting} disabled={seatsLeft <= 0 || !email.trim()}>
                  {t('settings.team.invite')}
                </Button>
              </div>
            )}
          </Field>

          {seatsLeft <= 0 && (
            <Alert tone="info" style={{ marginTop: 12 }}>
              {t('settings.team.seatsFullHelp')}
            </Alert>
          )}
          {inviteError && (
            <Alert tone="danger" style={{ marginTop: 12 }}>
              {asyncErrorText(inviteError, t)}
            </Alert>
          )}
          {invited && (
            <Alert tone="success" style={{ marginTop: 12 }}>
              {t('settings.team.inviteSent', { email: invited })}
            </Alert>
          )}
        </form>
      )}

      {/* Over the limit after a downgrade, with real colleagues still in the
          studio. The invite form is gone — there is nothing to invite into —
          so this says what to do instead. */}
      {singleSeat && extraMembers && (
        <Alert tone="warning" style={{ marginTop: 16 }}>
          {t('settings.team.overLimit', { seats: format.number(seats) })}
        </Alert>
      )}

      {settledInvites.length > 0 && (
        <details style={{ marginTop: 18 }}>
          <summary style={{ cursor: 'pointer', fontSize: '0.85rem', color: c.textMuted }}>
            {t('settings.team.pastInvites')}
          </summary>
          <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0 }}>
            {settledInvites.map((i) => (
              <li
                key={i.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '8px 0',
                  fontSize: '0.85rem',
                  color: c.textMuted,
                }}
              >
                <span>{i.email}</span>
                <span>{t(`settings.team.status${titleCase(i.status)}` as never)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* A member's own way out. Absent for the owner, who cannot leave without
          handing the studio over first — the API refuses it, so offering the
          button would be a promise the server breaks. */}
      {!team.canManage && (
        <div style={{ borderTop: `1px solid ${c.border}`, marginTop: 18, paddingTop: 16 }}>
          <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: c.textMuted }}>
            {t('settings.team.leaveHelp')}
          </p>
          <Button variant="ghost" size="sm" onClick={() => setConfirmLeave(true)} disabled={busy}>
            {t('settings.team.leave')}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={pendingHandover !== null}
        title={t('settings.team.handoverTitle')}
        message={t('settings.team.handoverBody', {
          name: pendingHandover?.fullName ?? pendingHandover?.email ?? '',
        })}
        confirmLabel={t('settings.team.makeOwner')}
        tone="danger"
        theme={theme}
        busy={busy}
        onConfirm={transferOwnership}
        onCancel={() => setPendingHandover(null)}
      />

      <ConfirmDialog
        open={confirmLeave}
        title={t('settings.team.leaveTitle')}
        message={t('settings.team.leaveBody')}
        confirmLabel={t('settings.team.leave')}
        tone="danger"
        theme={theme}
        busy={busy}
        onConfirm={leaveStudio}
        onCancel={() => setConfirmLeave(false)}
      />

      <ConfirmDialog
        open={pendingRemoval !== null}
        title={t('settings.team.removeTitle')}
        message={t('settings.team.removeBody', {
          name: pendingRemoval?.fullName ?? pendingRemoval?.email ?? '',
        })}
        confirmLabel={t('settings.team.remove')}
        tone="danger"
        theme={theme}
        busy={busy}
        onConfirm={removeMember}
        onCancel={() => setPendingRemoval(null)}
      />
    </Card>
  );
}

/** `ACCEPTED` → `Accepted`, to build the translation key for a status. */
function titleCase(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}
