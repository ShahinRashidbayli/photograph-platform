'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import multiMonthPlugin from '@fullcalendar/multimonth';
import interactionPlugin from '@fullcalendar/interaction';
import type {
  DatesSetArg,
  DayCellContentArg,
  DayCellMountArg,
  EventInput,
  EventClickArg,
} from '@fullcalendar/core';
import type { DateClickArg } from '@fullcalendar/interaction';
import deLocale from '@fullcalendar/core/locales/de';

import { Booking } from '@/types/api';
import { localIsoDate, todayIso } from '@/lib/helpers';
import { useTranslation } from '@/lib/i18n';
import { fontSize, radius, space } from '@/lib/design-tokens';
import {
  getBookingStatusMeta,
  getCustomerBookingStatusLabelKey,
  getPaymentStateMeta,
  isNotHappening,
  toneToVisual,
  type BookingStatusKey,
} from '@/lib/booking-status';
import { getBookingsColors } from './bookings.styles';
import {
  YEAR_MAX_MARKS,
  bookingsByDay,
  dayClickAction,
  normaliseTime,
  yearDayLine,
} from './bookings.calendar';

type Colors = ReturnType<typeof getBookingsColors>;

const YEAR_VIEW = 'multiMonthYear';
const NO_BOOKINGS: Booking[] = [];
const NO_EVENTS: EventInput[] = [];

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
function paletteFor(status: string, c: Colors) {
  if (isNotHappening(status)) {
    return { bg: c.neutralBg, border: c.neutral, text: c.textMuted };
  }
  const visual = toneToVisual(getBookingStatusMeta(status).tone, c);
  return { bg: visual.bg, border: visual.dot, text: visual.color };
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
  const palette = paletteFor(b.status, c);
  const time = normaliseTime(b.eventTime);
  const titleParts = [b.clientName];
  if (b.eventType) titleParts.push(b.eventType);
  return {
    id: b.id,
    title: titleParts.join(' — '),
    start: time ? `${b.eventDate}T${time}` : b.eventDate,
    allDay: !time,
    backgroundColor: palette.bg,
    borderColor: palette.border,
    textColor: palette.text,
    extendedProps: {
      status: b.status,
      paymentState: b.paymentState,
      clientEmail: b.clientEmail,
    },
    classNames: isNotHappening(b.status) ? ['booking-cancelled'] : [],
  };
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

  const visibleBookings = useMemo(
    () => bookings.filter((b) => !hiddenStatuses.includes(b.status as BookingStatusKey)),
    [bookings, hiddenStatuses]
  );
  const events = useMemo(
    () => visibleBookings.map((b) => bookingToEvent(b, colors)),
    [visibleBookings, colors]
  );
  const byDay = useMemo(() => bookingsByDay(visibleBookings), [visibleBookings]);

  const calendarRef = useRef<FullCalendar>(null);
  // Which view is on screen, for the parts outside FullCalendar that differ
  // per view (the legend's payment key).
  const [viewType, setViewType] = useState('dayGridMonth');

  // The year is an availability overview: whether a day is taken, not what is
  // on it. With twelve months sharing the width a day cell is ~35px, where an
  // event block could only ever read "+2", so the cell draws its own marks and
  // gets no events. (Not `eventDisplay: 'none'` in `views`: FullCalendar reads
  // that option calendar-wide, so per view it is silently ignored.)
  const calendarEvents = viewType === YEAR_VIEW ? NO_EVENTS : events;
  const descriptionIdPrefix = useId();
  const views = useMemo(
    () => ({
      [YEAR_VIEW]: {
        dayCellContent: (arg: DayCellContentArg) => (
          <YearDay
            dayNumberText={arg.dayNumberText}
            bookings={byDay.get(localIsoDate(arg.date)) ?? NO_BOOKINGS}
            descriptionId={`${descriptionIdPrefix}-${localIsoDate(arg.date)}`}
            statusLabel={(status) => t(getBookingStatusMeta(status).labelKey)}
            colors={colors}
          />
        ),
        // The cell is named after the day number link, which FullCalendar
        // gives an aria-label of the bare date; an aria-label beats the link's
        // content, so a list rendered inside it is never read. The bookings
        // therefore become the cell's description. Set once per cell: the id
        // depends only on the date, while the list behind it re-renders.
        dayCellDidMount: (arg: DayCellMountArg) => {
          if (!arg.isDisabled) {
            arg.el.setAttribute(
              'aria-describedby',
              `${descriptionIdPrefix}-${localIsoDate(arg.date)}`
            );
          }
        },
        dayCellClassNames: (arg: DayCellContentArg) =>
          byDay.has(localIsoDate(arg.date)) ? ['day-has-bookings'] : [],
        // Months sharing a row line up only if each is six weeks tall; the
        // global fixedWeekCount={false} is for the single month grid.
        fixedWeekCount: true,
        multiMonthMaxColumns: 4,
        multiMonthMinWidth: 240,
      },
    }),
    [byDay, colors, descriptionIdPrefix, t]
  );

  // A month title in the year view opens that month. FullCalendar renders the
  // title as a plain <div> with no navLink hook, so the click is picked up here.
  const openMonthFromTitle = useCallback((target: EventTarget) => {
    const title = (target as HTMLElement).closest('.fc-multimonth-title');
    const month = title?.closest<HTMLElement>('.fc-multimonth-month')?.dataset.date;
    if (!month) return false;
    calendarRef.current?.getApi().changeView('dayGridMonth', month);
    return true;
  }, []);

  // ...and the keyboard has to reach it too: a title underlined on hover but out
  // of the tab order is a link only a mouse can follow. FullCalendar offers no
  // hook for the title, so each one becomes a button as it is rendered, and
  // again whenever paging the year replaces them.
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const makeTitlesButtons = () => {
      for (const title of root.querySelectorAll<HTMLElement>('.fc-multimonth-title:not([role])')) {
        title.setAttribute('role', 'button');
        title.tabIndex = 0;
      }
    };
    makeTitlesButtons();
    // childList only, so setting the attributes does not call this again.
    const observer = new MutationObserver(makeTitlesButtons);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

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

  // FullCalendar styles itself via a handful of CSS custom properties; remap
  // them to our design tokens here so the calendar respects light/dark mode
  // without us shipping a separate stylesheet per theme.
  const themeVars = useMemo(() => {
    return {
      '--fc-border-color': colors.border,
      '--fc-page-bg-color': colors.surface,
      '--fc-neutral-bg-color': colors.surfaceAlt,
      '--fc-neutral-text-color': colors.text,
      '--fc-today-bg-color': isDark ? 'rgba(255, 255, 255, 0.05)' : '#F3F2F0',
      '--fc-button-bg-color': colors.surface,
      '--fc-button-border-color': colors.border,
      '--fc-button-text-color': colors.text,
      '--fc-button-hover-bg-color': colors.surfaceHover,
      '--fc-button-hover-border-color': colors.border,
      '--fc-button-active-bg-color': colors.primary,
      '--fc-button-active-border-color': colors.primary,
      '--fc-list-event-hover-bg-color': colors.surfaceHover,
    } as React.CSSProperties;
  }, [colors, isDark]);

  return (
    <section
      ref={sectionRef}
      aria-label={t('calendar.aria')}
      onClick={(event) => openMonthFromTitle(event.target)}
      onKeyDown={(event) => {
        if ((event.key === 'Enter' || event.key === ' ') && openMonthFromTitle(event.target)) {
          event.preventDefault();
        }
      }}
      style={{
        ...themeVars,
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
          removing one should be a deliberate choice, not a cleanup pass. */}
      <style>{`
        /* Cancelled bookings: struck through and dimmed. The date stays visibly
           held (you can still find it) without reading as active capacity. */
        .booking-cancelled { opacity: 0.6; }
        .booking-cancelled .fc-event-title,
        .booking-cancelled .fc-event-time { text-decoration: line-through; }

        /* Weekends carry the money in this business — a photographer's first
           question of a month grid is "which Saturdays are still free?". They
           get a tinted column so the eye can answer that without reading. */
        .fc .fc-day-sat, .fc .fc-day-sun { background: ${colors.surfaceAlt}; }
        .fc .fc-day-sat.fc-day-today, .fc .fc-day-sun.fc-day-today {
          background: var(--fc-today-bg-color);
        }
        .fc .fc-col-header-cell.fc-day-sat .fc-col-header-cell-cushion,
        .fc .fc-col-header-cell.fc-day-sun .fc-col-header-cell-cushion {
          color: ${colors.text};
        }

        /* Toolbar */
        .fc .fc-toolbar.fc-header-toolbar {
          margin-bottom: 14px;
          gap: ${space.md};
          flex-wrap: wrap;
        }
        /* Arrows, month and Today travel together on the left: pressing an
           arrow used to change a title sitting at the other end of the screen. */
        .fc .fc-toolbar-chunk:first-child {
          display: flex;
          align-items: center;
          gap: ${space.sm};
        }
        .fc .fc-toolbar-title {
          font-size: 1.15rem !important;
          font-weight: 600;
          color: ${colors.text};
          letter-spacing: -0.01em;
          margin: 0 ${space.xs} !important;
        }
        .fc .fc-button {
          padding: 5px 12px;
          font-size: 0.82rem;
          font-weight: 600;
          border-radius: 8px;
          box-shadow: none !important;
        }
        .fc .fc-button-primary:not(:disabled).fc-button-active,
        .fc .fc-button-primary:not(:disabled):active {
          /* Match the page's segmented control: muted primary, not solid. */
          background: ${colors.primaryBg};
          border-color: ${colors.primaryBorder};
          color: ${colors.primaryText};
        }
        .fc .fc-button-primary:disabled { opacity: 0.5; }

        /* Day grid. Headers are left-aligned to sit directly above the day
           numbers — centred headers over left-aligned numbers made the eye
           track two different columns inside the same cell. */
        .fc .fc-col-header-cell { text-align: start; }
        .fc-col-header-cell-cushion {
          color: ${colors.textMuted};
          text-decoration: none;
          font-size: ${fontSize.sm};
          font-weight: 500;
          padding: ${space.sm} ${space.sm} !important;
        }
        /* Day numbers sit top-left, where every other calendar puts them —
           right-aligned numbers under centred weekday headers meant the eye
           had to hunt in two different places per cell. */
        .fc .fc-daygrid-day-top {
          flex-direction: row;
          align-items: center;
          gap: ${space.sm};
          padding-inline-start: ${space.xs};
        }
        .fc-daygrid-day-number {
          color: ${colors.text};
          text-decoration: none;
          font-size: ${fontSize.base};
          font-weight: 600;
          padding: ${space.xs} ${space.sm} !important;
        }
        .fc-day-other .fc-daygrid-day-number { color: ${colors.textMuted}; opacity: 0.55; }
        /* onPrimary, not white: dark mode inverts the ink fill to near-white,
           and a fixed white left today's number blank there. */
        .fc-day-today .fc-daygrid-day-number {
          color: ${colors.onPrimary};
          font-weight: 600;
          background: ${colors.primarySolid};
          border-radius: ${radius.pill};
          min-width: 22px;
          text-align: center;
          margin: ${space.xs};
          padding: 1px 6px !important;
        }

        /* Empty days are clickable (they open the create form pre-filled), but
           nothing said so. A faint + on hover is the affordance — and it is
           deliberately absent on past days, which cannot take a new booking.
           A year-view day with bookings opens that day instead, so no + there,
           nor on the blank cells padding each month of the year view, which
           FullCalendar marks disabled rather than past or other. */
        .fc .fc-daygrid-day-frame { position: relative; }
        .fc .fc-day-past { cursor: default; }
        .fc .day-has-bookings { cursor: pointer; }
        .fc .fc-daygrid-day:not(.fc-day-other):not(.fc-day-past):not(.fc-day-disabled):not(.day-has-bookings):hover .fc-daygrid-day-frame::after {
          content: '+';
          position: absolute;
          top: 2px;
          inset-inline-end: 6px;
          font-size: ${fontSize.md};
          font-weight: 600;
          line-height: 1;
          color: ${colors.textMuted};
          opacity: 0.65;
          pointer-events: none;
        }

        /* Events */
        .fc-event {
          border-radius: 6px !important;
          font-size: ${fontSize.sm};
          padding: 1px 4px;
          cursor: pointer;
          border-width: 0 !important;
          border-left-width: 3px !important;
          border-left-style: solid !important;
        }
        .fc-event-title { font-weight: 600; }
        .fc-daygrid-event { margin-top: 2px !important; }
        .fc .fc-daygrid-more-link {
          font-size: ${fontSize.xs};
          font-weight: 600;
          color: ${colors.primaryText};
        }

        /* Selected event: a subtle ring matched to the design system instead
           of the harsh full-blue outline that was reading as "broken". */
        .fc-event-selected {
          box-shadow: 0 0 0 2px ${colors.surface}, 0 0 0 3px ${colors.primary};
        }

        /* Time grid (Week / Day views) */
        .fc-timegrid-slot-label-cushion,
        .fc-timegrid-axis-cushion {
          color: ${colors.textMuted};
          font-size: ${fontSize.sm};
          font-weight: 600;
        }
        .fc-timegrid-now-indicator-line { border-color: ${colors.primary}; }
        .fc-timegrid-now-indicator-arrow { border-color: ${colors.primary}; }

        /* Year view. The month title opens that month, so it reads as a link.
           It is as wide as its word and spaced by margin, not padding: the
           focus ring then hugs "March" instead of boxing the whole header, and
           stays clear of the scrolling container's edge, which clipped it. */
        .fc .fc-multimonth-title {
          font-size: ${fontSize.base};
          font-weight: 600;
          color: ${colors.text};
          text-align: start;
          width: fit-content;
          margin: ${space.md} 0 ${space.sm};
          padding: 0 ${space.xxs};
          border-radius: ${radius.control};
          cursor: pointer;
        }
        .fc .fc-multimonth-title:hover { text-decoration: underline; }
        .fc .fc-multimonth .fc-col-header-cell-cushion { padding: 2px 4px !important; }
        /* Twelve ruled grids read as a spreadsheet; the weekend columns and the
           marks are what the eye needs, so the year drops its cell lines and
           the frame around them. */
        .fc .fc-multimonth { border: none; }
        .fc .fc-multimonth td, .fc .fc-multimonth th { border: none; }
        /* The blank cells padding each month to six weeks are not days. Shaded
           like a weekend they read as one, and turned a light year mostly grey. */
        .fc .fc-multimonth .fc-day-disabled { background: none; }
        /* The day's own content fills the cell, so its tooltip answers wherever
           the pointer lands, not only over the number. Out of the flow it no
           longer gives the row a height, so the frame does: without it each
           month's first week rendered at half height. */
        .fc .fc-multimonth .fc-daygrid-day-frame { min-height: 34px; }
        .fc .fc-multimonth .fc-daygrid-day-top {
          position: absolute;
          inset: 0;
          padding: 0;
        }
        /* A free day is set regular and a booked one semibold: with every
           number bold the booked days, the point of the view, did not stand out. */
        .fc .fc-multimonth .fc-daygrid-day-number {
          flex: 1;
          display: flex;
          padding: 0 !important;
          font-size: ${fontSize.sm};
          font-weight: 400;
        }
        .fc .fc-multimonth .day-has-bookings .fc-daygrid-day-number { font-weight: 600; }
        /* The today pill belongs on the number alone; the link around it also
           holds the marks. */
        .fc .fc-multimonth .fc-day-today .fc-daygrid-day-number {
          background: none;
          color: inherit;
          font-weight: 600;
          min-width: 0;
          margin: 0;
          padding: 0 !important;
        }
        .year-day {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 3px;
          width: 100%;
          padding: 3px 4px;
        }
        .year-day-number { line-height: 1.25; }
        .fc-day-today .year-day-number {
          color: ${colors.onPrimary};
          background: ${colors.primarySolid};
          border-radius: ${radius.pill};
          padding: 0 5px;
        }
        .year-day-marks {
          display: flex;
          align-items: center;
          gap: 2px;
          font-size: ${fontSize.xs};
          font-weight: 600;
          line-height: 1;
          color: ${colors.textMuted};
        }
      `}</style>

      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, multiMonthPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          // List view intentionally removed: the page-level "Table" tab
          // already provides a sortable, filterable list of bookings with
          // full actions. Offering both was redundant and pushed users into
          // FullCalendar's list view, which doesn't match the rest of the UI.
          right: `${YEAR_VIEW},dayGridMonth,timeGridWeek,timeGridDay`,
        }}
        views={views}
        // FullCalendar renders its own chrome (weekday headers, the month
        // title); handing it the matching locale translates those, while
        // buttonText keeps our own wording for the toolbar buttons.
        locale={lang === 'de' ? deLocale : undefined}
        buttonText={{
          today: t('calendar.today'),
          year: t('calendar.year'),
          month: t('calendar.month'),
          week: t('calendar.week'),
          day: t('calendar.day'),
        }}
        events={calendarEvents}
        // 24-hour times. FullCalendar's en default renders 15:00 as "3p",
        // which is wrong for a German-market product (and unreadable next to
        // a truncated client name); both locales get "15:00".
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        // Highlight the currently-selected booking so the right-hand detail
        // panel and the calendar grid stay visually correlated.
        eventClassNames={(arg) => (arg.event.id === selectedId ? ['fc-event-selected'] : [])}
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
        eventClick={(arg: EventClickArg) => {
          // Prevent FullCalendar from following an href if one ever sneaks in;
          // we always handle navigation via React state.
          arg.jsEvent.preventDefault();
          const booking = bookings.find((b) => b.id === arg.event.id);
          onSelect(arg.event.id);
          if (booking) {
            setPopover({ booking, rect: arg.el.getBoundingClientRect() });
          }
        }}
        dateClick={(arg: DateClickArg) => {
          closePopover();
          // Week/Day views append a time to dateStr; the create form's date
          // input wants a bare YYYY-MM-DD, so keep just the date part.
          const date = arg.dateStr.slice(0, 10);
          const action = dayClickAction({
            date,
            today: todayIso(),
            opensDay: arg.view.type === YEAR_VIEW && byDay.has(date),
            canCreate: Boolean(onDateClick),
          });
          if (action === 'openDay') arg.view.calendar.changeView('timeGridDay', date);
          else if (action === 'create') onDateClick?.(date);
        }}
        datesSet={(arg: DatesSetArg) => {
          // Paging or switching views leaves the anchor behind.
          closePopover();
          setViewType(arg.view.type);
        }}
        height="auto"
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
            not as another colour competing with the lifecycle ones. The year
            view's marks carry no € at all, so there is nothing to explain. */}
        {viewType !== YEAR_VIEW && (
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
        )}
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
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      {timeText && (
        <span style={{ flexShrink: 0, opacity: 0.85, fontWeight: 600 }}>{timeText}</span>
      )}
      <span
        className="fc-event-title"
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

/**
 * A day of the year view: its number and one mark per booking, in the status
 * colour. A Not happening booking no longer holds its date, so it is a hollow
 * ring: still findable, but it does not read as a taken day.
 *
 * <p>The marks are decoration. Screen readers get the visually hidden list
 * under `descriptionId`, which the cell points at with `aria-describedby`.
 */
function YearDay({
  dayNumberText,
  bookings,
  descriptionId,
  statusLabel,
  colors,
}: Readonly<{
  dayNumberText: string;
  bookings: Booking[];
  descriptionId: string;
  statusLabel: (_status: string) => string;
  colors: Colors;
}>) {
  const lines = bookings.map((b) => yearDayLine(b, statusLabel(b.status)));
  return (
    <span className="year-day" title={lines.length > 0 ? lines.join('\n') : undefined}>
      <span className="year-day-number">{dayNumberText}</span>
      {bookings.length > 0 && (
        <span aria-hidden className="year-day-marks">
          {bookings.slice(0, YEAR_MAX_MARKS).map((b) => (
            <span key={b.id} style={markStyle(b.status, colors)} />
          ))}
          {bookings.length > YEAR_MAX_MARKS && '+'}
        </span>
      )}
      {/* Rendered even when empty: the cell's aria-describedby was set when it
          mounted and keeps pointing here as bookings come and go. */}
      <span id={descriptionId} style={SR_ONLY}>
        {lines.join('; ')}
      </span>
    </span>
  );
}

const MARK: React.CSSProperties = {
  width: 6,
  height: 6,
  borderRadius: '50%',
  boxSizing: 'border-box',
  flexShrink: 0,
};

function markStyle(status: string, c: Colors): React.CSSProperties {
  const { border } = paletteFor(status, c);
  return isNotHappening(status)
    ? { ...MARK, border: `1.5px solid ${border}` }
    : { ...MARK, background: border };
}

const SR_ONLY: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0,0,0,0)',
  whiteSpace: 'nowrap',
  border: 0,
};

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
          {format.eurExact(booking.totalAmountCents)}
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
