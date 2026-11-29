import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { listDays } from '../utils/calendar.js'
import { categoryEmoji } from '../utils/format.js'
import { eventPath } from '../utils/routes.js'
import { eventEnd } from '../utils/schedule.js'

// List view of the schedule page, laid out like a phone calendar's list: one
// sticky header per day ("Monday – Nov 30", today in red), and a row per
// event with its times on the right ("All day" for all-day events). `items`
// are { event, kind } with kind 'joined' or 'hosted'. It opens scrolled to
// today, so past events are above it; the floating "Today" button scrolls back.
// It scrolls inside its own frame, so give it a height and a position
// (`relative` or `absolute`, for the floating button) through `className`.

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const formatTime = (seconds) => timeFormat.format(new Date(seconds * 1000))

function dayLabel(day) {
  const weekday = day.toLocaleDateString(undefined, { weekday: 'long' })
  const sameYear = day.getFullYear() === new Date().getFullYear()
  const date = day.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' })
  return `${weekday} – ${date}`
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The right-hand column: start over end, "All day", or "Starts"/"Ends" plus the
// time on the first and last day of an event that runs past midnight.
function Times({ event, part }) {
  if (event.all_day || part === 'middle') return <p className="text-muted">All day</p>
  if (part === 'start' || part === 'end') {
    return (
      <>
        <p className="text-xs text-muted">{part === 'start' ? 'Starts' : 'Ends'}</p>
        <p className="text-ink">{formatTime(part === 'start' ? event.start_time : event.end_time)}</p>
      </>
    )
  }
  return (
    <>
      <p className="text-ink">{formatTime(event.start_time)}</p>
      {event.end_time != null && <p className="text-muted">{formatTime(event.end_time)}</p>}
    </>
  )
}

function Row({ entry, conflict, past }) {
  const { item, part } = entry
  const { event, kind } = item
  const hosted = kind === 'hosted'
  const allDay = event.all_day
  const details = [hosted && 'You’re hosting', event.location].filter(Boolean).join(' · ')
  return (
    <li>
      <a
        href={eventPath(event.event_id)}
        className={`flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 ${
          past ? 'opacity-60' : ''
        }`}
      >
        {allDay ? (
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs"
          >
            {categoryEmoji(event.category_id)}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className={`w-1 shrink-0 self-stretch rounded-full ${hosted ? 'bg-brand-700' : 'bg-brand-500'}`}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">
            {conflict && <span aria-label="Overlaps another event">⚠️ </span>}
            {event.event_title}
          </p>
          {details && <p className="truncate text-sm text-muted">{details}</p>}
        </div>
        <div className="shrink-0 text-right text-sm leading-snug tabular-nums">
          <Times event={event} part={part} />
        </div>
      </a>
    </li>
  )
}

export default function ScheduleList({ items, conflicts, now, onClose, className = '' }) {
  // `now` ticks every minute; only a new day changes the list.
  const todayTime = new Date(now * 1000).setHours(0, 0, 0, 0)
  const today = useMemo(() => new Date(todayTime), [todayTime])
  const days = useMemo(() => listDays(items, today), [items, today])

  const listRef = useRef(null)
  const todayRef = useRef(null)

  const scrollToToday = useCallback((smooth) => {
    const list = listRef.current
    const target = todayRef.current
    if (!list || !target) return
    list.scrollTo({ top: target.offsetTop, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' })
  }, [])

  // Open on today, before the first paint, so it never flashes the oldest events.
  useLayoutEffect(() => scrollToToday(false), [scrollToToday])

  return (
    <section
      aria-label="Event list"
      className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-bold text-ink">All your events</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide list"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-lg leading-none text-muted hover:bg-brand-50 hover:text-ink"
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {/* `relative` so each day's offsetTop is measured from the top of the list. */}
      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-16">
        {days.map(({ day, entries }) => {
          const isToday = day.getTime() === today.getTime()
          return (
            <section key={day.getTime()} ref={isToday ? todayRef : undefined} aria-label={dayLabel(day)}>
              <h3
                className={`sticky top-0 z-10 border-b border-line bg-surface px-4 pb-2 pt-4 text-sm font-semibold ${
                  isToday ? 'text-brand-600' : 'text-ink'
                }`}
              >
                {dayLabel(day)}
                {isToday && <span className="sr-only"> (today)</span>}
              </h3>
              {entries.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted">Nothing planned today.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {entries.map((entry) => (
                    <Row
                      key={`${entry.item.kind}-${entry.item.event.event_id}`}
                      entry={entry}
                      conflict={conflicts[entry.item.event.event_id]}
                      past={eventEnd(entry.item.event) < now}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
        <p className="px-4 pt-6 text-center text-xs text-muted">That’s everything on your schedule.</p>
      </div>

      <button
        type="button"
        onClick={() => scrollToToday(true)}
        className="absolute bottom-3 left-3 z-20 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-md hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        Today
      </button>
    </section>
  )
}
