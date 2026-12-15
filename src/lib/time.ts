let _offsetFromServer         = 0

export const now              = () => Date.now() - _offsetFromServer

export const setOffsetFromServer = (ts: number) => {

  _offsetFromServer           = Date.now() - ts
}

const formatters              = new Map<string, Intl.DateTimeFormat>()

const zonedClock              = (timezone: string) => {

  let formatter               = formatters.get(timezone)

  if (!formatter) {

    formatter                 = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', fractionalSecondDigits: 3
    })

    formatters.set(timezone, formatter)
  }

  return (timestamp: number) => {

    const parts               = formatter.formatToParts(timestamp)
    const field               = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value)

    return Date.UTC(field('year'), field('month') - 1, field('day'), field('hour'), field('minute'), field('second'), field('fractionalSecond'))
  }
}

// Interpret wall-clock fields in the target zone. Calendar callers can supply
// UTC fields to avoid normalizing a missing midnight in the host time zone.
export const changeTimezone   = (date: Date, ianaTimezone: string, fields: 'local' | 'utc' = 'local') => {

  if (!Number.isFinite(date.getTime())) { return new Date(NaN) }

  const wall                  = fields === 'utc' ? date.getTime() : Date.UTC(
    date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(),
    date.getMinutes(), date.getSeconds(), date.getMilliseconds()
  )
  const clock                 = zonedClock(ianaTimezone)
  const day                   = 86400000
  const before                = clock(wall - day) - (wall - day)
  const after                 = clock(wall + day) - (wall + day)

  // Prefer the earlier instant in an overlap. In a gap, advance by the
  // skipped interval, including when a whole calendar date was skipped.
  if (before === after || clock(wall - before) === wall) { return new Date(wall - before) }

  return new Date(clock(wall - after) === wall ? wall - after : wall - before)
}
