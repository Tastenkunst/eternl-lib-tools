let _offsetFromServer         = 0

export const now              = () => Date.now() - _offsetFromServer

export const setOffsetFromServer = (ts: number) => {

  _offsetFromServer           = Date.now() - ts
}

export const changeTimezone   = (date: Date, ianaTimezone: string) => {

  // Created to get the time difference between the local timezone and the ianaTimezone.
  // eg. Europe/Berlin to Asia/Tokyo is +8 hours.
  const invDate               = new Date(date.toLocaleString('en-US', { timeZone: ianaTimezone,
    year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))

  // console.log('slots: invDate:', ianaTimezone, invDate)
  // console.log('slots: invDate:', ianaTimezone, date.getTime())
  // console.log('slots: invDate:', ianaTimezone, invDate.getTime())

  const ts                    = date.getTime()
  return new Date(ts + (ts - invDate.getTime()))
}
