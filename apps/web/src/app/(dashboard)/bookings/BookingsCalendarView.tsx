'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import FullCalendar, {
  joinClassNames,
  type ButtonInfo,
  type DateClickInfo,
  type DayCellInfo,
  type DayHeaderInfo,
  type EventClickInfo,
  type EventDisplayInfo,
  type EventInput,
  type PluginInput,
} from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import deLocale from '@fullcalendar/react/locales/de';
// FullCalendar 7 no longer injects its CSS at runtime, and its look is a theme
// plugin plus a stylesheet pair. Classic is the v6 look the overrides below
// were written against; palette.css supplies the defaults for every variable
// we do not remap.
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';

import { Booking } from '@/types/api';
import { todayIso } from '@/lib/helpers';
import { useTranslation } from '@/lib/i18n';
import { fontSize, radius, space } from '@/lib/design-tokens';
import {
  getBookingStatusMeta,
  getCustomerBookingStatusLabelKey,
  getPaymentStateMeta,
  isNotHappening,
  toneToVisual,
  type BookingStatusKey,
  type StatusTone,
} from '@/lib/booking-status';
import { getBookingsColors } from './bookings.styles';

type Colors = ReturnType<typeof getBookingsColors>;

/** A status tone, plus `off` for bookings that are not happening. */
type CalendarTone = StatusTone | 'off';

const CALENDAR_TONES: readonly CalendarTone[] = [
  'neutral',
  'warning',
  'success',
  'info',
  'danger',
  'off',
];

function toneFor(status: string): CalendarTone {
  return isNotHappening(status) ? 'off' : getBookingStatusMeta(status).tone;
}

/**
 * Status → calendar palette, resolved through the same tone system the badges
 * use ({@link toneToVisual}). It used to be a hand-written hex table, which
 * meant the calendar drifted from the rest of the product and shipped light-mode
 * values into dark mode (a cancelled booking painted a pale pink block on a
 * near-black grid).
 *
 * <p><b>Colour encodes the lifecycle and nothing else.</b> It previously also
 * carried payment: `paymentState === 'PAID'` overrode the block to the success
 * tone — the same green CONFIRMED already uses, so the legend listed two
 * entries in one colour and a confirmed-but-unpaid shoot was indistinguishable
 * from a paid one. Payment is a second, independent dimension, so it gets a
 * second channel: the € glyph rendered on the event (see {@link EventContent}).
 *
 * <p>Cancelled/declined are deliberately muted rather than red. A cancelled
 * shoot is not an emergency — it is an absence — and painting it in the alarm
 * colour makes a month full of noise. It stays findable (strikethrough, dimmed)
 * without competing with live work.
 */
function paletteForTone(tone: CalendarTone, c: Colors) {
  if (tone === 'off') {
    return { bg: c.neutralBg, border: c.neutral, text: c.textMuted };
  }
  const visual = toneToVisual(tone, c);
  return { bg: visual.bg, border: visual.dot, text: visual.color };
}

function paletteFor(status: string, c: Colors) {
  return paletteForTone(toneFor(status), c);
}

/**
 * Normalise the API's `LocalTime` ("15:00" / "15:00:00") into the `HH:mm:ss`
 * an ISO datetime needs.
 *
 * <p>Returns null for anything else, and the caller then renders the booking as
 * an all-day block. This matters because FullCalendar drops events whose start
 * it cannot parse *without warning*: one malformed time meant a booking that
 * exists, is counted in the stats and shows in the list simply was not on the
 * calendar. A shoot silently missing from a calendar is the worst failure this
 * screen can have, so an unreadable time degrades to "this day" instead.
 */
function normaliseTime(value: string | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const [, h, m, s] = match;
  const hours = Number(h);
  if (hours > 23 || Number(m) > 59) return null;
  return `${String(hours).padStart(2, '0')}:${m}:${s ?? '00'}`;
}

/**
 * Construct a FullCalendar event from a booking, built client-side from the
 * same list the table view uses — this saves a second round-trip and keeps
 * both views in sync when status changes happen via the detail panel. (This is
 * a deliberate choice over a server-side calendar feed: the list is already
 * loaded for the table, so reusing it avoids a redundant request.)
 *
 * <p>An event with {@code event_time} renders as a timed pill; without one it
 * renders as an all-day block. The "End at start" trick is intentional —
 * FullCalendar treats single-instant events as 30-min by default, which is
 * misleading for a shoot whose actual length we don't track yet.
 */
function bookingToEvent(b: Booking, c: Colors): EventInput {
  const tone = toneFor(b.status);
  const palette = paletteForTone(tone, c);
  const time = normaliseTime(b.eventTime);
  const titleParts = [b.clientName];
  if (b.eventType) titleParts.push(b.eventType);
  return {
    id: b.id,
    title: titleParts.join(' — '),
    start: time ? `${b.eventDate}T${time}` : b.eventDate,
    allDay: !time,
    // FullCalendar 7 takes one `color` for fill and border alike, so the left
    // accent bar gets its colour from the tone class instead (see themeCss).
    color: palette.bg,
    contrastColor: palette.text,
    extendedProps: {
      status: b.status,
      paymentState: b.paymentState,
      clientEmail: b.clientEmail,
    },
    className: joinClassNames(`bk-cal-tone-${tone}`, tone === 'off' && 'booking-cancelled'),
  };
}

const PLUGINS: PluginInput[] = [
  dayGridPlugin,
  timeGridPlugin,
  interactionPlugin,
  classicThemePlugin,
];

/**
 * FullCalendar 7 dropped the dates from the week view's title and column
 * headers ("Nov – Dec 2026", "Mon 30"). Pinned back to the v6 formats: on a
 * week that spans two months, "Mon 30" alone does not say which month.
 */
const VIEW_OPTIONS = {
  timeGridWeek: {
    titleFormat: { year: 'numeric', month: 'short', day: 'numeric' },
    dayHeaderFormat: { weekday: 'short', month: 'numeric', day: 'numeric', omitCommas: true },
  },
  timeGridDay: { dayHeaderFormat: { weekday: 'long' } },
} as const;

/*
 * Class hooks. FullCalendar 7 renders no `fc-*` class names of its own, so the
 * overrides in the component's <style> block hang off these `bk-cal-*` names
 * instead. Module-level so their identity is stable across renders.
 */

/** Sat/Sun wherever a day is drawn: header, month cell, week column. */
function isWeekend(info: { dow: number }): boolean {
  return info.dow === 0 || info.dow === 6;
}

function dayClass(info: { dow: number; isToday: boolean }): string {
  return joinClassNames(isWeekend(info) && 'bk-cal-weekend', info.isToday && 'bk-cal-today');
}

function dayCellClass(info: DayCellInfo): string {
  return joinClassNames(
    dayClass(info),
    !info.inPopover &&
      (info.view.type === 'dayGridMonth' ? 'bk-cal-month-cell' : 'bk-cal-all-day-cell'),
    // Only a day that can take a new booking shows the "+" affordance.
    !info.isPast && !info.isOther && !info.inPopover && 'bk-cal-day-open',
    info.isPast && 'bk-cal-day-past'
  );
}

function dayNumberClass(info: DayCellInfo): string {
  return joinClassNames(
    'bk-cal-day-number',
    info.isOther && 'bk-cal-day-number-other',
    info.isToday && 'bk-cal-day-number-today'
  );
}

// The "+N more" popover's title is a day header too; it keeps the theme's look.
function dayHeaderClass(info: DayHeaderInfo): string {
  return info.inPopover ? '' : dayClass(info);
}

function dayHeaderInnerClass(info: DayHeaderInfo): string {
  if (info.inPopover) return '';
  return joinClassNames('bk-cal-day-header', isWeekend(info) && 'bk-cal-day-header-weekend');
}

function buttonClass(info: ButtonInfo): string {
  return joinClassNames(
    'bk-cal-button',
    info.buttonGroup && 'bk-cal-button-grouped',
    info.isSelected && 'bk-cal-button-active',
    info.isDisabled && 'bk-cal-button-disabled'
  );
}

/** Statuses shown in the colour key, in pipeline order. */
const LEGEND_STATUSES: BookingStatusKey[] = [
  'ENQUIRY',
  'CONFIRMED',
  'POSTPONED',
  'COMPLETED',
  'CANCELLED',
];

/** Where an event popover is anchored, in viewport coordinates. */
type PopoverAnchor = { booking: Booking; rect: DOMRect };

export function BookingsCalendarView({
  bookings,
  selectedId,
  onSelect,
  onOpenDetails,
  onDateClick,
  isPhotographer,
  styles,
  colors,
  isDark,
}: Readonly<{
  bookings: Booking[];
  selectedId: string | null;
  onSelect: (_id: string) => void;
  /** Hand off to the full detail view (switches the page back to table mode). */
  onOpenDetails: (_id: string) => void;
  // Clicking an empty day opens the create-booking modal pre-filled with that
  // date. Optional so the calendar stays usable for read-only (customer) views.
  onDateClick?: (_dateStr: string) => void;
  isPhotographer: boolean;
  styles: Record<string, React.CSSProperties>;
  colors: Colors;
  isDark: boolean;
}>) {
  const { t, lang } = useTranslation();

  // Statuses toggled off through the legend. Calendar-local and deliberately
  // not in the URL: this is a lens on the grid ("hide the cancelled noise"),
  // not the page's status filter, which lives with the list.
  const [hiddenStatuses, setHiddenStatuses] = useState<BookingStatusKey[]>([]);
  const toggleStatus = useCallback((status: BookingStatusKey) => {
    setHiddenStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  }, []);

  const events = useMemo(
    () =>
      bookings
        .filter((b) => !hiddenStatuses.includes(b.status as BookingStatusKey))
        .map((b) => bookingToEvent(b, colors)),
    [bookings, colors, hiddenStatuses]
  );

  // Clicking an event opens an anchored summary instead of driving a side rail
  // — that rail cost ~30% of the width permanently, for a panel that was only
  // relevant after a click.
  const [popover, setPopover] = useState<PopoverAnchor | null>(null);
  const closePopover = useCallback(() => setPopover(null), []);

  useEffect(() => {
    if (!popover) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closePopover();
    }
    // Any scroll moves the anchor out from under the popover, so dismiss
    // rather than trying to track it.
    window.addEventListener('scroll', closePopover, true);
    window.addEventListener('resize', closePopover);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', closePopover, true);
      window.removeEventListener('resize', closePopover);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [popover, closePopover]);

  // FullCalendar's classic theme styles itself via CSS custom properties; remap
  // them to our design tokens here so the calendar respects light/dark mode
  // without us shipping a separate stylesheet per theme. Declared on the
  // "+N more" popover as well: FullCalendar portals it to <body>, outside the
  // calendar root, where these would otherwise not reach.
  const themeCss = useMemo(
    () => `
      .bk-cal-root, .bk-cal-popover {
        --fc-classic-border: ${colors.border};
        --fc-classic-strong-border: ${colors.border};
        --fc-classic-background: ${colors.surface};
        --fc-classic-foreground: ${colors.text};
        --fc-classic-muted: ${colors.surfaceAlt};
        --fc-classic-muted-foreground: ${colors.text};
        --fc-classic-today: ${isDark ? 'rgba(255, 255, 255, 0.05)' : '#F3F2F0'};
        --fc-classic-button: ${colors.surface};
        --fc-classic-button-border: ${colors.border};
        --fc-classic-button-foreground: ${colors.text};
        --fc-classic-button-strong: ${colors.surfaceHover};
        --fc-classic-button-strong-border: ${colors.border};
        --fc-classic-now: ${colors.primary};
      }
      ${CALENDAR_TONES.map(
        (tone) =>
          `.bk-cal-tone-${tone} { border-left-color: ${paletteForTone(tone, colors).border} !important; }`
      ).join('\n')}
    `,
    [colors, isDark]
  );

  // Highlight the currently-selected booking so the right-hand detail panel
  // and the calendar grid stay visually correlated.
  const eventClass = useCallback(
    (info: EventDisplayInfo) =>
      joinClassNames('bk-cal-event', info.event.id === selectedId && 'bk-cal-event-selected'),
    [selectedId]
  );

  return (
    <section
      aria-label={t('calendar.aria')}
      style={{
        background: colors.surface,
        borderRadius: '14px',
        border: `1px solid ${colors.border}`,
        padding: '16px',
        color: colors.text,
        minHeight: '600px',
        boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.4)' : '0 1px 3px rgba(15,23,42,0.06)',
      }}
    >
      {/* Inline scoped styles. FullCalendar's default header text + day numbers
          ignore the parent color, so we override the few selectors needed for
          legibility in both themes. */}
      {/* All FullCalendar overrides live here. Each rule has a clear reason —
          removing one should be a deliberate choice, not a cleanup pass.
          FullCalendar 7 renders no fc-* class names to target, so the bk-cal-*
          names come from the class hooks passed to it below (dayCellClass,
          buttonClass, …). This block sits later in the document than the
          theme's stylesheet, so it wins over the theme's single-class rules. */}
      <style>{`
        ${themeCss}

        /* Cancelled bookings: struck through and dimmed. The date stays visibly
           held (you can still find it) without reading as active capacity. */
        .booking-cancelled { opacity: 0.6; }
        .booking-cancelled .bk-cal-event-title { text-decoration: line-through; }

        /* Weekends carry the money in this business — a photographer's first
           question of a month grid is "which Saturdays are still free?". They
           get a tinted column so the eye can answer that without reading. */
        .bk-cal-weekend { background: ${colors.surfaceAlt}; }
        .bk-cal-weekend.bk-cal-today { background: var(--fc-classic-today); }
        .bk-cal-day-header-weekend { color: ${colors.text} !important; }

        /* Toolbar */
        .bk-cal-root { gap: 14px; }
        .bk-cal-toolbar {
          gap: ${space.md};
          flex-wrap: wrap;
        }
        /* Arrows, month and Today travel together on the left: pressing an
           arrow used to change a title sitting at the other end of the screen. */
        .bk-cal-toolbar-section:first-child {
          display: flex;
          align-items: center;
          gap: ${space.sm};
        }
        .bk-cal-title {
          font-size: 1.15rem !important;
          font-weight: 700;
          color: ${colors.text};
          letter-spacing: -0.01em;
          margin: 0 ${space.xs} !important;
        }
        .bk-cal-button {
          padding: 5px 12px;
          font-size: 0.82rem;
          font-weight: 600;
          line-height: 1.5;
          border-width: 1px;
          border-style: solid;
          border-radius: 8px;
          box-shadow: none !important;
        }
        /* Grouped buttons share their inner edges, as one segmented control. */
        .bk-cal-button-grouped { position: relative; border-radius: 0; }
        .bk-cal-button-grouped:not(:first-child) { margin-inline-start: -1px; }
        .bk-cal-button-grouped:first-child {
          border-start-start-radius: 8px;
          border-end-start-radius: 8px;
        }
        .bk-cal-button-grouped:last-child {
          border-start-end-radius: 8px;
          border-end-end-radius: 8px;
        }
        .bk-cal-button-active,
        .bk-cal-button:not(.bk-cal-button-disabled):active {
          /* Match the page's segmented control: muted primary, not solid. */
          z-index: 1;
          background: ${colors.primaryBg};
          border-color: ${colors.primaryBorder};
          color: ${colors.primaryText};
        }
        .bk-cal-button-disabled { opacity: 0.5; }

        /* Day grid. Headers are left-aligned (dayHeaderAlign) to sit directly
           above the day numbers — centred headers over left-aligned numbers
           made the eye track two different columns inside the same cell. */
        .bk-cal-day-header {
          color: ${colors.textMuted};
          text-decoration: none;
          font-size: ${fontSize.sm};
          font-weight: 500;
          margin: 0 !important;
          padding: ${space.sm} ${space.sm} !important;
        }
        /* Day numbers sit top-left, where every other calendar puts them —
           right-aligned numbers under centred weekday headers meant the eye
           had to hunt in two different places per cell. */
        .bk-cal-day-top {
          flex-direction: row;
          justify-content: flex-start;
          align-items: center;
          gap: ${space.sm};
          padding-inline-start: ${space.xs};
        }
        .bk-cal-day-number {
          color: ${colors.text};
          text-decoration: none;
          font-size: ${fontSize.base};
          font-weight: 600;
          margin: 0;
          padding: ${space.xs} ${space.sm} !important;
        }
        .bk-cal-day-number-other { color: ${colors.textMuted}; opacity: 0.55; }
        .bk-cal-day-number-today {
          color: #FFFFFF;
          font-weight: 800;
          background: ${colors.primarySolid};
          border-radius: ${radius.pill};
          min-width: 22px;
          text-align: center;
          margin: ${space.xs};
          padding: 1px 6px !important;
        }

        /* Month rows are as tall as their bookings, with a floor for an empty
           week, and the all-day row likewise — the FullCalendar 6 layout. v7
           sizes month rows from aspectRatio instead (see the prop), which made
           every row ~140px. !important: the cells carry a skeleton utility
           that resets min-height with !important. */
        .bk-cal-month-cell { min-height: 75px !important; }
        .bk-cal-all-day-cell { min-height: 49px !important; }
        .bk-cal-day-bottom { min-height: 1em; }

        /* Empty days are clickable (they open the create form pre-filled), but
           nothing said so. A faint + on hover is the affordance — and it is
           deliberately absent on past days, which cannot take a new booking. */
        .bk-cal-day-open { position: relative; }
        .bk-cal-day-past { cursor: default; }
        .bk-cal-day-open:hover::after {
          content: '+';
          position: absolute;
          top: 2px;
          inset-inline-end: 6px;
          font-size: ${fontSize.md};
          font-weight: 700;
          line-height: 1;
          color: ${colors.textMuted};
          opacity: 0.65;
          pointer-events: none;
        }

        /* Events */
        .bk-cal-event {
          border-radius: 6px !important;
          font-size: ${fontSize.sm};
          padding: 1px 4px;
          cursor: pointer;
          border-width: 0 !important;
          border-left-width: 3px !important;
          border-left-style: solid !important;
        }
        .bk-cal-event-inner { font-size: inherit; line-height: inherit; padding: 0; }
        .bk-cal-event-title { font-weight: 600; }
        .bk-cal-row-event { margin-top: 2px !important; margin-bottom: 0 !important; }
        .bk-cal-more-link {
          font-size: ${fontSize.xs};
          font-weight: 700;
          color: ${colors.primaryText};
        }

        /* Selected event: a subtle ring matched to the design system instead
           of the harsh full-blue outline that was reading as "broken". */
        .bk-cal-event-selected {
          box-shadow: 0 0 0 2px ${colors.surface}, 0 0 0 3px ${colors.primary};
        }

        /* Time grid (Week / Day views). The now-indicator takes its colour
           from --fc-classic-now above. */
        .bk-cal-axis {
          color: ${colors.textMuted};
          font-size: ${fontSize.sm};
          font-weight: 600;
        }
      `}</style>

      <FullCalendar
        plugins={PLUGINS}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          // List view intentionally removed: the page-level "Table" tab
          // already provides a sortable, filterable list of bookings with
          // full actions. Offering both was redundant and pushed users into
          // FullCalendar's list view, which doesn't match the rest of the UI.
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        // FullCalendar renders its own chrome (weekday headers, the month
        // title); handing it the matching locale translates those, while
        // `buttons` keeps our own wording for the toolbar buttons.
        locale={lang === 'de' ? deLocale : undefined}
        buttons={{
          today: { text: t('calendar.today') },
          dayGridMonth: { text: t('calendar.month') },
          timeGridWeek: { text: t('calendar.week') },
          timeGridDay: { text: t('calendar.day') },
        }}
        events={events}
        // 24-hour times. FullCalendar's en default renders 15:00 as "3p",
        // which is wrong for a German-market product (and unreadable next to
        // a truncated client name); both locales get "15:00".
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        slotHeaderFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        views={VIEW_OPTIONS}
        // v6's 1.5em slot; v7 sizes slots to their label (~22px), which
        // squeezed a working day of the week view into less height.
        slotMinHeight={24}
        className="bk-cal-root"
        popoverClass="bk-cal-popover"
        toolbarClass="bk-cal-toolbar"
        toolbarSectionClass="bk-cal-toolbar-section"
        toolbarTitleClass="bk-cal-title"
        buttonClass={buttonClass}
        dayHeaderAlign="start"
        dayHeaderClass={dayHeaderClass}
        dayHeaderInnerClass={dayHeaderInnerClass}
        dayCellClass={dayCellClass}
        dayCellTopClass="bk-cal-day-top"
        dayCellTopInnerClass={dayNumberClass}
        dayCellBottomClass="bk-cal-day-bottom"
        dayLaneClass={dayClass}
        eventClass={eventClass}
        eventInnerClass="bk-cal-event-inner"
        rowEventClass="bk-cal-row-event"
        moreLinkInnerClass="bk-cal-more-link"
        slotHeaderInnerClass="bk-cal-axis"
        allDayHeaderInnerClass="bk-cal-axis"
        // Payment rides on its own channel: the block's colour is the lifecycle,
        // the € glyph is the money. One mark can't carry two dimensions.
        eventContent={(arg) => (
          <EventContent
            title={arg.event.title}
            timeText={arg.timeText}
            paymentState={arg.event.extendedProps.paymentState as string | undefined}
            colors={colors}
          />
        )}
        eventClick={(arg: EventClickInfo) => {
          // Prevent FullCalendar from following an href if one ever sneaks in;
          // we always handle navigation via React state.
          arg.jsEvent.preventDefault();
          const booking = bookings.find((b) => b.id === arg.event.id);
          onSelect(arg.event.id);
          if (booking) {
            setPopover({ booking, rect: arg.el.getBoundingClientRect() });
          }
        }}
        dateClick={
          onDateClick
            ? // Week/Day views append a time to dateStr; the create form's date
              // input wants a bare YYYY-MM-DD, so keep just the date part.
              (arg: DateClickInfo) => {
                closePopover();
                const date = arg.dateStr.slice(0, 10);
                // A booking is scheduled work, so it cannot start in the past.
                // Clicking a past day simply does nothing rather than opening a
                // form the backend would reject on submit.
                if (date < todayIso()) return;
                onDateClick(date);
              }
            : undefined
        }
        // Paging or switching views leaves the anchor behind.
        datesSet={closePopover}
        height="auto"
        // With height:auto, FullCalendar 7 gives every month row a floor of
        // width / aspectRatio / 6. A ratio this wide makes that floor ~0, so
        // rows size to their bookings (and .bk-cal-month-cell) as they did in v6.
        aspectRatio={100}
        // Per-event color is set on the EventInput; FullCalendar's defaults
        // would otherwise paint the unified blue for everything.
        eventDisplay="block"
        // Without a cap, one busy day stretches its row until the month grid
        // loses its shape; the overflow collapses into a "+N more" link.
        dayMaxEvents={3}
        moreLinkContent={(arg) => t('calendar.moreEvents', { count: arg.num })}
        nowIndicator
        // Months that fit in five rows render in five. The default pads every
        // month to a fixed six weeks, which is where the trailing row of empty
        // cells came from — a whole band of grid holding one real day.
        fixedWeekCount={false}
        firstDay={1}
      />

      {/* Colour key that does something. In calendar mode the list panel — and
          with it the search + status filter — is not on screen, so a passive
          legend was both the only explanation of the palette *and* a wasted
          row. Each entry toggles its status off the grid. */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: space.sm,
          marginTop: space.md,
          paddingTop: space.md,
          borderTop: `1px solid ${colors.divider}`,
        }}
      >
        <span
          style={{
            fontSize: fontSize.xs,
            fontWeight: 550,
            color: colors.textMuted,
            marginRight: space.xs,
          }}
        >
          {t('calendar.legend')}
        </span>
        {LEGEND_STATUSES.map((status) => {
          const palette = paletteFor(status, colors);
          const active = !hiddenStatuses.includes(status);
          const count = bookings.filter((b) => b.status === status).length;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(status)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: space.xs,
                padding: `${space.xxs} ${space.sm}`,
                borderRadius: radius.pill,
                border: `1px solid ${active ? colors.border : 'transparent'}`,
                background: active ? colors.surface : 'transparent',
                fontSize: fontSize.sm,
                fontWeight: 600,
                fontFamily: 'inherit',
                color: active ? colors.text : colors.textMuted,
                opacity: active ? 1 : 0.5,
                cursor: 'pointer',
                transition: 'opacity 0.16s ease, background 0.16s ease',
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '3px',
                  background: palette.bg,
                  borderLeft: `3px solid ${palette.border}`,
                }}
              />
              {t(getBookingStatusMeta(status).labelKey)}
              {count > 0 && (
                <span style={{ color: colors.textMuted, fontWeight: 600 }}>{count}</span>
              )}
            </button>
          );
        })}
        {/* Payment is a separate dimension, so it is explained separately —
            not as another colour competing with the lifecycle ones. */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: space.xs,
            marginLeft: space.xs,
            paddingLeft: space.md,
            borderLeft: `1px solid ${colors.divider}`,
            fontSize: fontSize.sm,
            color: colors.textMuted,
            fontWeight: 600,
          }}
        >
          <span aria-hidden style={{ color: colors.success, fontWeight: 600 }}>
            €
          </span>
          {t('paymentState.PAID')}
          <span
            aria-hidden
            style={{ color: colors.warning, fontWeight: 600, marginLeft: space.sm }}
          >
            €
          </span>
          {t('paymentState.OPEN')}
        </span>
      </div>

      {popover && (
        <EventPopover
          booking={popover.booking}
          rect={popover.rect}
          isPhotographer={isPhotographer}
          styles={styles}
          colors={colors}
          onClose={closePopover}
          onOpenDetails={() => {
            closePopover();
            onOpenDetails(popover.booking.id);
          }}
        />
      )}
    </section>
  );
}

/**
 * An event's own row: time, title, and the payment glyph.
 *
 * The glyph is the second encoding channel. Colour says where the *shoot* is
 * (enquiry → confirmed → completed); € says where the *money* is. Green € for
 * settled, amber for outstanding, and nothing at all before an invoice exists
 * — so an unbilled booking doesn't imply a debt.
 */
function EventContent({
  title,
  timeText,
  paymentState,
  colors,
}: Readonly<{
  title: string;
  timeText: string;
  paymentState: string | undefined;
  colors: Colors;
}>) {
  const money =
    paymentState === 'PAID'
      ? colors.success
      : paymentState === 'OVERDUE'
        ? colors.danger
        : paymentState === 'OPEN' || paymentState === 'PARTIALLY_PAID'
          ? colors.warning
          : null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        // FullCalendar lays the event's inner box out as a flex row; without a
        // full width this shrinks to its text and the € no longer sits at the end.
        width: '100%',
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      {timeText && (
        <span style={{ flexShrink: 0, opacity: 0.85, fontWeight: 600 }}>{timeText}</span>
      )}
      <span
        className="bk-cal-event-title"
        style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {title}
      </span>
      {money && (
        <span
          aria-hidden
          style={{ marginLeft: 'auto', flexShrink: 0, color: money, fontWeight: 600 }}
        >
          €
        </span>
      )}
    </div>
  );
}

const POPOVER_WIDTH = 320;
/** Enough for the tallest content the popover renders; used to decide flip. */
const POPOVER_ESTIMATED_HEIGHT = 260;

/**
 * Summary card anchored to a clicked event: identity, when/where, money, and a
 * single way through to the full record. Deliberately a *summary* and not the
 * detail panel in miniature — duplicating the detail's actions here would mean
 * two places to keep the state machine correct.
 */
function EventPopover({
  booking,
  rect,
  isPhotographer,
  styles,
  colors,
  onClose,
  onOpenDetails,
}: Readonly<{
  booking: Booking;
  rect: DOMRect;
  isPhotographer: boolean;
  styles: Record<string, React.CSSProperties>;
  colors: Colors;
  onClose: () => void;
  onOpenDetails: () => void;
}>) {
  const { t, format } = useTranslation();
  const ref = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) onClose();
    }
    // Deferred: the click that opened the popover is still propagating.
    const id = window.setTimeout(() => document.addEventListener('mousedown', onPointerDown), 0);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [onClose]);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  // Clamp into the viewport, and flip above the event when there isn't room
  // below it — a popover that opens off-screen is worse than no popover.
  const flipUp = rect.bottom + POPOVER_ESTIMATED_HEIGHT > window.innerHeight;
  const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - POPOVER_WIDTH - 8));

  const statusMeta = getBookingStatusMeta(booking.status);
  const statusVisual = toneToVisual(statusMeta.tone, colors);
  const paymentMeta = getPaymentStateMeta(booking.paymentState);
  const paymentVisual = toneToVisual(paymentMeta.tone, colors);
  const statusLabel = isPhotographer
    ? t(statusMeta.labelKey)
    : t(getCustomerBookingStatusLabelKey(booking.status));

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={booking.clientName}
      tabIndex={-1}
      style={{
        position: 'fixed',
        left,
        ...(flipUp
          ? { bottom: Math.max(8, window.innerHeight - rect.top + 8) }
          : { top: rect.bottom + 8 }),
        width: POPOVER_WIDTH,
        maxWidth: 'calc(100vw - 16px)',
        zIndex: 60,
        padding: space.lg,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: colors.elevatedShadow,
        display: 'flex',
        flexDirection: 'column',
        gap: space.md,
        outline: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: space.sm }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: fontSize.lg,
              fontWeight: 600,
              color: colors.text,
              letterSpacing: '-0.015em',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {isPhotographer
              ? booking.clientName
              : (booking.eventType ?? t('bookings.sessionFallback'))}
          </div>
          <div style={{ marginTop: space.xs }}>
            <span
              style={{ ...styles.badge, background: statusVisual.bg, color: statusVisual.color }}
            >
              <span style={{ ...styles.badgeDot, background: statusVisual.dot }} />
              {statusLabel}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          style={{
            width: 28,
            height: 28,
            flexShrink: 0,
            borderRadius: radius.control,
            border: `1px solid ${colors.border}`,
            background: colors.surface,
            color: colors.textMuted,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: space.xs }}>
        <PopoverRow
          colors={colors}
          icon={
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          }
          text={[format.dayMonthYearLong(booking.eventDate), booking.eventTime]
            .filter(Boolean)
            .join(' · ')}
        />
        {booking.location && (
          <PopoverRow
            colors={colors}
            icon={
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            }
            text={booking.location}
          />
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space.sm,
          paddingTop: space.md,
          borderTop: `1px solid ${colors.divider}`,
        }}
      >
        <span style={{ fontSize: fontSize.lg, fontWeight: 600, color: colors.text }}>
          {format.eur(booking.totalAmountCents)}
        </span>
        <span style={{ ...styles.badge, background: paymentVisual.bg, color: paymentVisual.color }}>
          <span style={{ ...styles.badgeDot, background: paymentVisual.dot }} />
          {t(paymentMeta.labelKey)}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenDetails}
        style={{ ...styles.primaryButton, width: '100%' }}
      >
        {t('calendar.openDetails')}
      </button>
    </div>
  );
}

function PopoverRow({
  icon,
  text,
  colors,
}: Readonly<{ icon: React.ReactNode; text: string; colors: Colors }>) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: space.sm,
        fontSize: fontSize.base,
        color: colors.textMuted,
        minWidth: 0,
      }}
    >
      <span style={{ display: 'inline-flex', flexShrink: 0, color: colors.textMuted }}>{icon}</span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {text}
      </span>
    </div>
  );
}
