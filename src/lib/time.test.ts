import { expect, it }         from 'vitest'

import { changeTimezone }     from './time'

it('interprets local wall time with the offset at Sydney midnight', () => {

  const start                 = new Date(2026, 9, 4, 0, 0, 0, 123)

  expect(changeTimezone(start, 'Australia/Sydney').toISOString()).toBe('2026-10-03T14:00:00.123Z')
  expect(changeTimezone(new Date(NaN), 'UTC').getTime()).toBeNaN()
})

it.each([
  ['2026-04-05T02:30:00Z', 'Australia/Sydney', '2026-04-04T15:30:00.000Z'],
  ['2026-10-04T02:30:00Z', 'Australia/Sydney', '2026-10-03T16:30:00.000Z'],
  ['2026-10-04T00:00:00Z', 'Asia/Kathmandu', '2026-10-03T18:15:00.000Z'],
  ['2011-12-30T00:00:00Z', 'Pacific/Apia', '2011-12-30T10:00:00.000Z'],
])('resolves %s in %s without parsing locale strings', (wall, zone, expected) => {

  expect(changeTimezone(new Date(wall), zone, 'utc').toISOString()).toBe(expected)
})
