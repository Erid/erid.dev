/** "1:43 PM" in the given time zone. */
export function formatTime(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now)
}

/** Minutes ahead of UTC at the given moment, so daylight saving is taken into account. */
export function utcOffsetMinutes(now: Date, timeZone: string): number {
  const name = timeZonePart(now, timeZone, 'longOffset')
  const match = /([+-])(\d{2}):(\d{2})/.exec(name)
  if (!match) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === '-' ? -minutes : minutes
}

/** Compares the two places from the reader's side, such as "1 hr behind you". */
export function describeDifference(placeOffset: number, readerOffset: number): string {
  const difference = placeOffset - readerOffset
  if (difference === 0) return 'Same time as you'
  const hours = Math.floor(Math.abs(difference) / 60)
  const minutes = Math.abs(difference) % 60
  const parts = [
    hours > 0 && `${hours} ${hours === 1 ? 'hr' : 'hrs'}`,
    minutes > 0 && `${minutes} min`,
  ]
  return `${parts.filter(Boolean).join(' ')} ${difference < 0 ? 'behind' : 'ahead of'} you`
}

/** What the page shows before (or without) JavaScript, such as "UTC-6" and its full name. */
export function describeTimeZone(now: Date, timeZone: string): { offset: string; name: string } {
  return {
    offset: timeZonePart(now, timeZone, 'shortOffset').replace('GMT', 'UTC'),
    name: timeZonePart(now, timeZone, 'long'),
  }
}

function timeZonePart(
  now: Date,
  timeZone: string,
  timeZoneName: 'long' | 'longOffset' | 'shortOffset',
): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName }).formatToParts(now)
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? ''
}
