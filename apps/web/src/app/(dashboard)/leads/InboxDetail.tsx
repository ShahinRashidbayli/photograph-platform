'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { useLeadActivity, useUpdateLeadNotes } from '@/hooks/useLeads';
import { whatsappHref, extractApiError } from '@/lib/helpers';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import type { getColors, Theme } from '@/lib/design-tokens';
import type { Booking, Lead } from '@/types/api';
import { BookingActionMenu, type MenuItem } from '../bookings/BookingActionMenu';
import { getBookingsStyles } from '../bookings/bookings.styles';
import { SCORE_LABEL_KEY, SOURCE_LABEL_KEY } from './leadTypes';
import {
  activityOf,
  availabilityOn,
  factsOf,
  instagramHandleOf,
  instagramProfileHref,
  isBooked,
  mailtoHref,
  priorityFactors,
  sourceOf,
  waitingDays,
  withWhatsappText,
  type ActivityKind,
  type Factor,
  type InboxItem,
} from './leads.inbox';
import { linkButton, statusPill, type getInboxStyles } from './inbox.styles';
import { budgetOf, occasionOf } from './InboxList';
import { InboxIcon } from './InboxIcons';

type S = ReturnType<typeof getInboxStyles>;
type Colors = ReturnType<typeof getColors>;

const FACTOR_KEY: Record<Factor, TranslationKey> = {
  budget: 'leads.factor.budget',
  type: 'leads.factor.type',
  time: 'leads.factor.time',
};

const ACTIVITY_LABEL_KEY: Record<Exclude<ActivityKind, 'received'>, TranslationKey> = {
  replied: 'leads.activity.replied',
  declined: 'leads.activity.declined',
  converted: 'leads.activity.converted',
  edited: 'leads.activity.edited',
  noted: 'leads.activity.noted',
};

export type DetailActions = {
  /** Lead answered — by a draft that just opened, or marked without one. */
  onReplied: (_item: InboxItem, _viaDraft: boolean) => void;
  /** Lead or request declined — with a polite draft, or silently. */
  onDeclined: (_item: InboxItem, _viaDraft: boolean) => void;
  /** Client request: opens the decision dialog (accepting creates the booking). */
  onAccept: () => void;
  onConvert: () => void;
  /** Lead only: corrects what came in wrong — a mistyped email, the wrong date. */
  onEdit: () => void;
  onViewBookings: () => void;
};

/**
 * One request, read and answered.
 *
 * <p>Top to bottom: who and when; what they wrote (the reason this page
 * exists); the few facts that decide the answer — the date and whether the
 * studio is free then, the occasion and budget, why it scored as it did; then
 * the answer itself. Everything else is a quiet link, or a card underneath:
 * how to reach the client, and what has happened so far.
 */
export function InboxDetail({
  item,
  now,
  bookings,
  isPhone,
  theme,
  c,
  s,
  actions,
}: {
  item: InboxItem;
  now: Date;
  bookings: Booking[];
  isPhone: boolean;
  theme: Theme;
  c: Colors;
  s: S;
  actions: DetailActions;
}) {
  const tr = useTranslation();
  const { t, tPlural, format } = tr;
  const f = factsOf(item);
  const isLead = item.kind === 'lead';
  const menuStyles = useMemo(() => getBookingsStyles(theme), [theme]);
  const [noteOpen, setNoteOpen] = useState(false);

  // When they were answered, read from the lead's history — best-effort, so a
  // failure only drops the "you replied" half of the line.
  const activity = useLeadActivity(isLead ? item.id : null).data;
  const repliedAt = activity?.find((a) => a.action === 'LEAD_REPLIED')?.createdAt ?? null;

  const days = waitingDays(item.createdAt, now);
  const at = format.time(item.createdAt);
  const when =
    days === 0
      ? t('leads.when.today', { time: at })
      : days === 1
        ? t('leads.when.yesterday', { time: at })
        : format.dateTime(item.createdAt);
  // A DM is answered where it was written, so its Customer is named by their
  // handle; the source badge already says it came as a DM.
  const igHandle = instagramHandleOf(item);
  const igHref = igHandle ? instagramProfileHref(igHandle) : null;
  const meta = [
    t(isLead ? 'leads.meta.form' : 'leads.meta.client', { when }),
    item.group === 'waiting' && repliedAt
      ? t('leads.meta.replied', { date: format.dayMonth(repliedAt) })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // An unknown code (a source newer than this screen) shows no badge rather
  // than the raw enum.
  const source = sourceOf(item);
  const sourceKey = source ? SOURCE_LABEL_KEY[source] : undefined;

  // ── status ──
  const booked = isBooked(item);
  const [statusKey, fg, bg]: [TranslationKey, string, string] =
    item.group === 'reply'
      ? [isLead ? 'leads.status.new' : 'leads.status.request', c.infoText, c.infoBg]
      : item.group === 'waiting'
        ? ['leads.status.waiting', c.neutralText, c.neutralBg]
        : booked
          ? ['leads.status.booked', c.successText, c.successBg]
          : ['leads.status.declined', c.neutralText, c.neutralBg];

  // ── the date, and whether the studio is free then ──
  const avail = availabilityOn(f.date, bookings);
  const untilDays = f.date
    ? Math.round(
        (new Date(`${f.date}T00:00:00`).getTime() -
          new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
          86_400_000
      )
    : null;
  const relative =
    untilDays === null || untilDays < 0
      ? null
      : untilDays < 60
        ? tPlural('bookings.stat.inDays', untilDays)
        : tPlural('leads.relative.months', Math.round(untilDays / 30.4));
  let availText: string | null = null;
  let availStyle: React.CSSProperties | undefined;
  if (avail.kind === 'free') {
    availText = t('leads.avail.free');
    availStyle = statusPill(c.successText, c.successBg);
  } else if (avail.kind === 'busy') {
    const first = avail.bookings[0];
    const who = [first.clientName, first.eventType, first.eventTime?.slice(0, 5)]
      .filter(Boolean)
      .join(' · ');
    availText =
      avail.bookings.length > 1
        ? tPlural('leads.avail.busyMore', avail.bookings.length - 1, { who })
        : t('leads.avail.busy', { who });
    // Names a booking, so it may need two lines where "You're free" never does.
    availStyle = {
      ...statusPill(c.warningText, c.warningBg),
      height: 'auto',
      padding: '3px 9px',
      borderRadius: 11,
      whiteSpace: 'normal',
    };
  }

  // ── why it scored as it did ──
  const factors = priorityFactors(item);
  const list = (fs: Factor[]) => fs.map((x) => t(FACTOR_KEY[x])).join(', ');
  const prio = [
    t(SCORE_LABEL_KEY[f.score]),
    factors.strong.length ? t('leads.priority.strong', { list: list(factors.strong) }) : null,
    factors.weak.length ? t('leads.priority.weak', { list: list(factors.weak) }) : null,
    !isLead ? t('leads.priority.inquiry') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // ── what has happened so far ──
  const received =
    source === 'MANUAL'
      ? t('leads.activity.manual')
      : sourceKey
        ? t('leads.activity.receivedVia', { source: t(sourceKey) })
        : t('leads.activity.received');
  const events = activityOf(item, activity);

  // ── drafts, in the photographer's own mail app ──
  const dateFrag = f.date
    ? t('leads.draft.forDate', { date: format.dayMonthYearLong(f.date) })
    : '';
  const subject = t('leads.draft.subject', { date: dateFrag });
  const body = (key: TranslationKey) => t(key, { name: f.firstName, date: dateFrag });
  const draft = (key: TranslationKey) => (f.email ? mailtoHref(f.email, subject, body(key)) : null);
  // A client's request is answered by the studio's own Customer message, sent
  // by the server with the decision — a draft beside it would be a second email.
  const replyHref = isLead ? draft('leads.draft.reply') : null;
  const declineHref = isLead ? draft('leads.draft.decline') : null;
  const followUpHref = draft('leads.draft.followUp');
  const wa = whatsappHref(f.phone);
  const waHref = wa ? withWhatsappText(wa, body('leads.draft.reply').trim()) : null;

  // ── the "…" menu: the same moves, without a draft ──
  const menu: MenuItem[] = [];
  if (isLead && item.group === 'reply') {
    menu.push({
      key: 'replied',
      label: t('leads.menu.markReplied'),
      onSelect: () => actions.onReplied(item, false),
    });
  }
  // "Without email" is a lead's alone: deciding a client's request always
  // emails them, so the request is declined through the dialog below instead.
  if (isLead && item.group !== 'closed') {
    menu.push({
      key: 'reject',
      label: t('leads.menu.reject'),
      danger: true,
      onSelect: () => actions.onDeclined(item, false),
    });
  }

  // The answer. On a phone it sits in a bar under the thumb.
  const replyButtons =
    item.group !== 'reply' ? null : isLead ? (
      <>
        {replyHref && (
          <a
            href={replyHref}
            className="ui-press ui-btn-primary"
            style={{ ...linkButton(c, 'primary'), ...(isPhone ? { flex: 1 } : null) }}
            onClick={() => actions.onReplied(item, true)}
          >
            <InboxIcon name="mail" />
            {t('leads.reply.email')}
          </a>
        )}
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-press ui-btn-secondary"
            style={linkButton(c, 'secondary')}
            onClick={() => actions.onReplied(item, true)}
          >
            {t('contact.whatsapp')}
          </a>
        )}
        {f.phone && !isPhone && (
          <a
            href={`tel:${f.phone}`}
            className="ui-press ui-btn-secondary"
            style={linkButton(c, 'secondary')}
          >
            {t('leads.reply.call')}
          </a>
        )}
      </>
    ) : (
      <Button
        variant="primary"
        onClick={actions.onAccept}
        style={isPhone ? { flex: 1 } : undefined}
      >
        {t('leads.reply.accept')}
      </Button>
    );

  const hint =
    item.group !== 'reply'
      ? null
      : isLead
        ? replyHref
          ? t('leads.reply.hint', { name: f.firstName })
          : t('leads.reply.noEmail')
        : t('leads.reply.acceptHint', { name: f.firstName });

  return (
    <div style={s.column} className="ld-detail">
      <article style={s.main}>
        <header style={s.header}>
          <div style={{ flex: '1 1 0', minWidth: 0 }}>
            <div style={s.titleRow}>
              <h2 style={s.title}>{f.name}</h2>
              <span style={statusPill(fg, bg)}>{t(statusKey)}</span>
              {sourceKey && (
                <span style={statusPill(c.textMuted, c.neutralBg)}>{t(sourceKey)}</span>
              )}
              {f.score === 'HIGH' && item.group !== 'closed' && (
                <span style={statusPill(c.warningText, c.warningBg)}>
                  {t(SCORE_LABEL_KEY.HIGH)}
                </span>
              )}
            </div>
            <p style={s.meta}>
              {igHandle && (
                <>
                  {igHref ? (
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="txt-link"
                      style={s.handle}
                      aria-label={t('leads.instagram.open', { handle: igHandle })}
                    >
                      @{igHandle}
                    </a>
                  ) : (
                    <span style={s.handle}>@{igHandle}</span>
                  )}
                  {' · '}
                </>
              )}
              {meta}
            </p>
          </div>
          {menu.length > 0 && (
            <BookingActionMenu
              label={t('leads.moreActions')}
              styles={menuStyles}
              colors={c}
              items={menu}
            />
          )}
        </header>

        {f.message && (
          // <q>: the browser sets the quote marks of the page's language.
          <p style={s.message}>
            <q>{f.message}</q>
          </p>
        )}

        <div style={s.facts} className="ld-facts">
          <div role="group" aria-label={t('leads.avail.aria')}>
            <div style={s.factLabel}>
              <InboxIcon name="calendar" />
              {t('leads.facts.date')}
            </div>
            <div style={s.factValue}>
              {f.date ? format.fullDate(f.date) : t('leadUrgency.noDate')}
              {availText && item.group !== 'closed' && <span style={availStyle}>{availText}</span>}
            </div>
            {f.date
              ? relative && (
                  <p style={s.factSub} className="ld-cap">
                    {relative}
                  </p>
                )
              : item.group !== 'closed' && <p style={s.factSub}>{t('leads.avail.noDate')}</p>}
          </div>
          <div>
            <div style={s.factLabel}>
              <InboxIcon name="camera" />
              {t('leads.facts.session')}
            </div>
            <div style={s.factValue}>
              {[occasionOf(item, t), budgetOf(item, t)].filter(Boolean).join(' · ')}
            </div>
            <p style={s.factSub}>{prio}</p>
          </div>
        </div>

        {item.group === 'reply' && !isPhone && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={s.actions}>{replyButtons}</div>
            {hint && <p style={s.hint}>{hint}</p>}
          </section>
        )}
        {item.group === 'reply' && isPhone && hint && <p style={s.hint}>{hint}</p>}

        {item.group === 'waiting' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 14, color: c.textMuted }}>
              {t('leads.waiting.text', { name: f.firstName })}
            </p>
            <div style={s.actions}>
              <button
                type="button"
                className="ui-press ui-btn-primary"
                style={linkButton(c, 'primary')}
                onClick={actions.onConvert}
              >
                <InboxIcon name="calendarCheck" />
                {t('leads.convertToBooking')}
              </button>
              {followUpHref && (
                <a
                  href={followUpHref}
                  className="ui-press ui-btn-secondary"
                  style={linkButton(c, 'secondary')}
                >
                  <InboxIcon name="mail" />
                  {t('leads.waiting.followUp')}
                </a>
              )}
            </div>
          </section>
        )}

        {item.group === 'closed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={s.closedNote}>
              {booked ? t('leads.closed.booked') : t('leads.closed.declined')}
            </p>
            {booked && (
              <div>
                <Button variant="secondary" onClick={actions.onViewBookings}>
                  {t('leads.viewInBookings')} →
                </Button>
              </div>
            )}
          </div>
        )}

        {item.group !== 'closed' && (
          <div style={s.links}>
            {isLead && item.group === 'reply' && (
              <button
                type="button"
                className="txt-link"
                style={s.linkButton}
                onClick={actions.onConvert}
              >
                <InboxIcon name="calendarCheck" />
                {t('leads.convertToBooking')}
              </button>
            )}
            {isLead && (
              <button
                type="button"
                className="txt-link"
                style={s.linkButton}
                aria-expanded={noteOpen || !!item.lead.internalNotes}
                onClick={() => setNoteOpen((o) => !o)}
              >
                <InboxIcon name="note" />
                {item.lead.internalNotes ? t('leads.note.show') : t('leads.note.add')}
              </button>
            )}
            {isLead && (
              <button
                type="button"
                className="txt-link"
                style={s.linkButton}
                onClick={actions.onEdit}
              >
                <InboxIcon name="edit" />
                {t('leads.edit')}
              </button>
            )}
            {declineHref ? (
              <a
                href={declineHref}
                className="txt-link"
                style={{ ...s.linkButton, ...s.declineLink }}
                onClick={() => actions.onDeclined(item, true)}
              >
                <InboxIcon name="close" />
                {t('leads.decline')}
              </a>
            ) : (
              <button
                type="button"
                className="txt-link"
                style={{ ...s.linkButton, ...s.declineLink }}
                onClick={() => actions.onDeclined(item, false)}
              >
                <InboxIcon name="close" />
                {t('leads.decline')}
              </button>
            )}
          </div>
        )}

        {isLead && (noteOpen || !!item.lead.internalNotes) && (
          <LeadNote key={item.id} lead={item.lead} c={c} />
        )}
      </article>

      <div style={s.pair} className="ld-pair">
        <section style={s.side} aria-labelledby="ld-client-title">
          <h3 id="ld-client-title" style={s.sideTitle}>
            {t('leads.client.title')}
          </h3>
          <dl style={s.dl}>
            {f.email && (
              <div>
                <dt style={s.dt}>{t('leads.client.email')}</dt>
                <dd style={s.dd}>
                  <a href={`mailto:${f.email}`} className="txt-link" style={s.ddLink}>
                    {f.email}
                  </a>
                </dd>
              </div>
            )}
            {f.phone && (
              <div>
                <dt style={s.dt}>{t('leads.client.phone')}</dt>
                <dd style={s.dd}>
                  <a href={`tel:${f.phone}`} className="txt-link" style={s.ddLink}>
                    {f.phone}
                  </a>
                </dd>
              </div>
            )}
            {sourceKey && (
              <div>
                <dt style={s.dt}>{t('leads.client.source')}</dt>
                <dd style={s.dd}>{t(sourceKey)}</dd>
              </div>
            )}
            {f.location && (
              <div>
                <dt style={s.dt}>{t('leads.client.location')}</dt>
                <dd style={s.dd}>{f.location}</dd>
              </div>
            )}
          </dl>
        </section>

        <section style={s.side} aria-labelledby="ld-activity-title">
          <h3 id="ld-activity-title" style={s.sideTitle}>
            {t('leads.activity.title')}
          </h3>
          <ol style={s.events}>
            {events.map((e, i) => (
              <li key={`${e.kind}:${e.at}`} style={s.event}>
                <span
                  aria-hidden
                  style={{ ...s.eventDot, background: i === 0 ? c.chartAccent : c.borderActive }}
                />
                <div style={{ minWidth: 0 }}>
                  {e.kind === 'received' ? received : t(ACTIVITY_LABEL_KEY[e.kind])}
                  <div style={s.eventAt}>{format.dateTime(e.at)}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {item.group === 'reply' && isPhone && <div style={s.stickyBar}>{replyButtons}</div>}
    </div>
  );
}

/**
 * The private note, edited where it is read — it used to need its own dialog.
 * Saves on blur or ⌘/Ctrl+Enter; keyed by lead, so a draft never follows the
 * photographer to another request.
 */
function LeadNote({ lead, c }: { lead: Lead; c: Colors }) {
  const { t } = useTranslation();
  const save = useUpdateLeadNotes();
  const [draft, setDraft] = useState(lead.internalNotes ?? '');
  const [saved, setSaved] = useState(lead.internalNotes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const fromServer = lead.internalNotes ?? '';

  // Changed elsewhere: adopt it unless a draft is open.
  useEffect(() => {
    setDraft((d) => (d.trim() === savedRef.current.trim() ? fromServer : d));
    setSaved(fromServer);
  }, [fromServer]);

  const dirty = draft.trim() !== saved.trim();
  function submit() {
    if (!dirty || save.isPending) return;
    const note = draft;
    setError(null);
    save.mutate(
      { id: lead.id, notes: note.trim() || null },
      {
        onSuccess: () => {
          setSaved(note);
          setJustSaved(true);
        },
        onError: (err) => setError(extractApiError(err, t('editNote.errSubmit'))),
      }
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={`ld-note-${lead.id}`} style={{ fontSize: 13, color: c.textSubtle }}>
        {t('leads.note.label')}
      </label>
      <textarea
        id={`ld-note-${lead.id}`}
        rows={2}
        value={draft}
        placeholder={t('leads.note.placeholder')}
        onChange={(e) => {
          setDraft(e.target.value);
          setJustSaved(false);
        }}
        onBlur={submit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit();
          }
        }}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          resize: 'vertical',
          border: `1px solid ${c.border}`,
          borderRadius: 10,
          padding: '10px 12px',
          font: 'inherit',
          fontSize: 14,
          lineHeight: 1.55,
          color: c.text,
          background: c.surfaceAlt,
        }}
      />
      <span aria-live="polite" style={{ fontSize: 12, color: c.textSubtle, minHeight: 16 }}>
        {save.isPending
          ? t('bookings.notes.saving')
          : justSaved && !dirty
            ? t('bookings.notes.saved')
            : ''}
      </span>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
