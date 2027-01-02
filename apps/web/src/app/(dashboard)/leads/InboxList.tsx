'use client';

import React from 'react';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { BUDGET_LABEL_KEYS, EVENT_LABEL_KEYS, translateOr } from './leadTypes';
import { INQUIRY_BUDGET_LABEL_KEY, INQUIRY_EVENT_LABEL_KEY } from './inquiryTypes';
import {
  factsOf,
  isBooked,
  itemsIn,
  waitingDays,
  type Inbox,
  type InboxItem,
  type InboxTab,
} from './leads.inbox';
import { InboxIcon } from './InboxIcons';
import type { getInboxStyles } from './inbox.styles';

type S = ReturnType<typeof getInboxStyles>;
type Tr = ReturnType<typeof useTranslation>;

export function occasionOf(item: InboxItem, t: Tr['t']): string {
  return item.kind === 'lead'
    ? translateOr(t, EVENT_LABEL_KEYS[item.lead.eventType], item.lead.eventType)
    : translateOr(t, INQUIRY_EVENT_LABEL_KEY[item.inquiry.eventType], item.inquiry.eventType);
}

export function budgetOf(item: InboxItem, t: Tr['t']): string {
  return item.kind === 'lead'
    ? translateOr(t, BUDGET_LABEL_KEYS[item.lead.budgetRange], item.lead.budgetRange)
    : translateOr(t, INQUIRY_BUDGET_LABEL_KEY[item.inquiry.budgetRange], item.inquiry.budgetRange);
}

/** "Wedding · Jun 12, 2027 · €1,000+" — the line a request is triaged by. */
export function summaryOf(item: InboxItem, { t, format }: Tr): string {
  const f = factsOf(item);
  const date = f.date ? format.monthDayYear(f.date) : t('leads.row.dateOpen');
  return [occasionOf(item, t), date, budgetOf(item, t)].filter(Boolean).join(' · ');
}

/**
 * `sectionKey` names the list under the tab for a screen reader, where the
 * short tab label would be too terse. `count` is only on the tabs that can
 * still need something.
 */
const TABS: {
  key: InboxTab;
  labelKey: TranslationKey;
  sectionKey: TranslationKey;
  count?: (_inbox: Inbox) => number;
}[] = [
  {
    key: 'reply',
    labelKey: 'leads.group.reply',
    sectionKey: 'leads.group.reply',
    count: (i) => i.reply.length,
  },
  {
    key: 'waiting',
    labelKey: 'leads.tab.waiting',
    sectionKey: 'leads.group.waiting',
    count: (i) => i.waiting.length,
  },
  { key: 'converted', labelKey: 'leads.tab.converted', sectionKey: 'leads.tab.converted' },
  { key: 'all', labelKey: 'leads.tab.all', sectionKey: 'leads.tab.all' },
];

const EMPTY_KEY: Record<InboxTab, TranslationKey> = {
  reply: 'leads.allAnswered',
  waiting: 'leads.empty.waiting',
  converted: 'leads.empty.converted',
  all: 'leads.empty.noneTitle',
};

/**
 * The inbox: requests under tabs by what they need — an answer, the client's
 * answer, or nothing. Only the two that can still need something carry a
 * count. No sort control: "oldest first" is the only order a queue of people
 * waiting for an answer should have.
 */
export function InboxList({
  inbox,
  selectedKey,
  onSelect,
  search,
  onSearch,
  tab,
  onTab,
  now,
  s,
}: {
  inbox: Inbox;
  selectedKey: string | null;
  onSelect: (_item: InboxItem) => void;
  search: string;
  onSearch: (_q: string) => void;
  tab: InboxTab;
  onTab: (_tab: InboxTab) => void;
  now: Date;
  s: S;
}) {
  const tr = useTranslation();
  const { t } = tr;
  const items = itemsIn(inbox, tab);
  // The search runs over every tab; a match under another one is offered
  // rather than reported as "nothing found".
  const elsewhere = search && items.length === 0 ? itemsIn(inbox, 'all').length : 0;

  const row = (item: InboxItem) => {
    const key = `${item.kind}:${item.id}`;
    const active = key === selectedKey;
    const f = factsOf(item);
    let when: string;
    let late = false;
    if (item.group === 'reply') {
      const days = waitingDays(item.createdAt, now);
      when = days === 0 ? t('leads.wait.today') : tr.tPlural('leads.wait.days', days);
      late = days >= 1;
    } else if (item.group === 'waiting') {
      when = tr.format.dayMonth(item.createdAt);
    } else {
      when = isBooked(item) ? t('leads.row.booked') : t('leads.row.declined');
    }
    const preview = f.message.split('\n')[0];
    return (
      <button
        key={key}
        type="button"
        className="ld-row"
        aria-current={active ? 'true' : undefined}
        onClick={() => onSelect(item)}
        style={{ ...s.row, ...(active ? s.rowActive : null) }}
      >
        <span style={s.rowTop}>
          <span style={s.rowTitle}>
            <span style={s.rowName}>{f.name}</span>
            {f.score === 'HIGH' && item.group !== 'closed' && (
              <span style={s.highTag}>{t('leads.row.high')}</span>
            )}
          </span>
          <span style={late ? s.rowWhenLate : s.rowWhen}>{when}</span>
        </span>
        <span style={s.rowSummary}>{summaryOf(item, tr)}</span>
        {preview && (
          <span style={active ? { ...s.rowPreview, ...s.rowPreviewActive } : s.rowPreview}>
            {preview}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <div style={s.searchWrap}>
        <label style={s.search}>
          <InboxIcon name="search" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t('leads.search.placeholder')}
            aria-label={t('leads.search.aria')}
            style={s.searchInput}
          />
        </label>
      </div>

      <div role="group" aria-label={t('leads.tab.aria')} className="ld-tabs" style={s.tabs}>
        {TABS.map(({ key, labelKey, count }) => {
          const active = key === tab;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              className="ui-tab"
              onClick={() => onTab(key)}
              style={active ? { ...s.tab, ...s.tabActive } : s.tab}
            >
              {t(labelKey)}
              {count && (
                <span style={active ? { ...s.tabCount, ...s.tabCountActive } : s.tabCount}>
                  {count(inbox)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <section aria-label={t(sectionKeyOf(tab))} style={s.rows}>
        {items.map(row)}
        {items.length === 0 && (
          <div style={s.groupEmpty}>
            <p style={{ margin: 0 }}>{t(search ? 'leads.empty.noMatchTitle' : EMPTY_KEY[tab])}</p>
            {elsewhere > 0 && (
              <button
                type="button"
                className="txt-link"
                style={{ ...s.linkButton, marginTop: 8 }}
                onClick={() => onTab('all')}
              >
                {tr.tPlural('leads.empty.inAll', elsewhere)}
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function sectionKeyOf(tab: InboxTab): TranslationKey {
  return TABS.find((x) => x.key === tab)?.sectionKey ?? 'leads.tab.all';
}
