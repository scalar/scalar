import type { ThemeId } from '@scalar/themes'

/**
 * A calendar day that recurs every year. `month` runs from 1 (January) to 12 (December).
 */
type MonthDay = {
  month: number
  day: number
}

/** The calendar year is needed for celebrations whose dates move. */
type CalendarDate = MonthDay & { year: number }

/** The weekday counts from Sunday (0) and the occurrence counts from 1. */
type NthWeekday = { month: number; weekday: number; nth: number }

/**
 * A celebration that swaps the default theme while it is on.
 *
 * A celebration can specify a single moving day or an inclusive date window.
 * A window that ends before it starts wraps across the new year.
 */
export type Celebration = {
  name: string
} & ({ theme: ThemeId; plugin?: false } | { theme: `${string}-${string}`; plugin: true }) &
  ({ start: MonthDay; end: MonthDay } | { on: NthWeekday | { dayOfYear: number } })

/**
 * The celebrations galaxy.scalar.com dresses up for. Add an entry here to add one.
 */
const CELEBRATIONS: readonly Celebration[] = [
  {
    name: "Valentine's Day",
    theme: 'valentines-day',
    plugin: true,
    start: { month: 2, day: 14 },
    end: { month: 2, day: 14 },
  },
  {
    name: 'Pi Day',
    theme: 'pi-day',
    plugin: true,
    start: { month: 3, day: 14 },
    end: { month: 3, day: 14 },
  },
  {
    name: 'National Hot Dog Day',
    theme: 'hot-dog-day',
    plugin: true,
    on: { month: 7, weekday: 3, nth: 3 },
  },
  {
    name: "Programmer's Day",
    theme: 'programmers-day',
    plugin: true,
    on: { dayOfYear: 256 },
  },
  {
    name: 'Halloween',
    theme: 'halloween',
    start: { month: 10, day: 1 },
    end: { month: 10, day: 31 },
  },
  {
    name: 'Winter Holidays',
    theme: 'winter-holidays',
    plugin: true,
    start: { month: 12, day: 1 },
    end: { month: 1, day: 6 },
  },
]

/** The theme used outside every celebration window. */
const FALLBACK_THEME = 'default'

/**
 * Read the calendar day of `date` in the given IANA time zone.
 *
 * An unknown time zone makes `Intl.DateTimeFormat` throw, so we fall back to UTC rather than
 * failing the whole page over a cosmetic choice.
 */
const getCalendarDate = (date: Date, timeZone: string): CalendarDate => {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date)
    const year = Number(parts.find((part) => part.type === 'year')?.value)
    const month = Number(parts.find((part) => part.type === 'month')?.value)
    const day = Number(parts.find((part) => part.type === 'day')?.value)

    if (Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day)) {
      return { year, month, day }
    }
  } catch {
    // Fall through to UTC below.
  }

  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

/** Turn a month and day into a number that sorts in calendar order, for example October 31 is 1031. */
const toOrdinal = ({ month, day }: MonthDay): number => month * 100 + day

/** Whether `today` falls inside the inclusive window, including windows that wrap across the new year. */
const isWithinWindow = (today: MonthDay, { start, end }: { start: MonthDay; end: MonthDay }): boolean => {
  const current = toOrdinal(today)
  const from = toOrdinal(start)
  const to = toOrdinal(end)

  return from <= to ? current >= from && current <= to : current >= from || current <= to
}

/** Whether the visitor's calendar date matches the celebration. */
const isCelebratedOn = (today: CalendarDate, celebration: Celebration): boolean => {
  if (!('on' in celebration)) {
    return isWithinWindow(today, celebration)
  }

  const { year, month, day } = today
  const { on } = celebration
  if ('dayOfYear' in on) {
    // Count calendar days in UTC so daylight saving time cannot shift the result.
    const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86_400_000 + 1
    return dayOfYear === on.dayOfYear
  }

  const firstWeekday = new Date(Date.UTC(year, on.month - 1, 1)).getUTCDay()
  const dayOfMonth = 1 + ((on.weekday - firstWeekday + 7) % 7) + (on.nth - 1) * 7
  return month === on.month && day === dayOfMonth
}

/**
 * Pick the theme for a given moment: the first celebration that falls on that day, or
 * `'default'` when none does.
 *
 * The day is read in `timeZone` (UTC unless told otherwise), because a celebration is a calendar
 * date for the person looking at the page. In UTC, Halloween would end at 8pm on October 31 in
 * New York, right in the middle of trick-or-treating.
 *
 * @example
 * getSeasonalTheme(new Date('2026-10-15T12:00:00Z')) // 'halloween'
 * getSeasonalTheme(new Date('2026-11-01T03:00:00Z'), { timeZone: 'America/New_York' }) // 'halloween'
 */
export const getSeasonalTheme = (
  date: Date,
  { timeZone = 'UTC', celebrations = CELEBRATIONS }: { timeZone?: string; celebrations?: readonly Celebration[] } = {},
): Celebration['theme'] => {
  const today = getCalendarDate(date, timeZone)

  return celebrations.find((celebration) => isCelebratedOn(today, celebration))?.theme ?? FALLBACK_THEME
}

/** Resolve assets only for the opt-in themes Galaxy actually serves. */
export const getSeasonalThemePluginUrl = (theme: string): string | undefined =>
  CELEBRATIONS.some((celebration) => celebration.theme === theme && celebration.plugin)
    ? `/scalar/themes/${theme}.js`
    : undefined
