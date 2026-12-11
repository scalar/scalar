/** The browser module served from Galaxy's deployment assets. */
export const HALLOWEEN_PLUGIN_URL = '/scalar/themes/halloween.js'

/** Whether it is October in the visitor's time zone. Invalid or missing time zones use UTC. */
export const isHalloweenSeason = (date: Date, timeZone = 'UTC'): boolean => {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, month: 'numeric' }).format(date) === '10'
  } catch {
    return date.getUTCMonth() === 9
  }
}
