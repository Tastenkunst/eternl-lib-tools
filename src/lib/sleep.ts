import { now }                from './time'

export const DEFAULT_SLEEP_MS = 240

export const sleep            = (ms: number)      => ( new Promise(resolve => setTimeout(resolve, ms)) )
export const sleepDefault     = ()                => ( new Promise(resolve => setTimeout(resolve, DEFAULT_SLEEP_MS)) )
export const elapsedTime      = (msStart: number) => ( now() - msStart )
export const elapsedSeconds   = (msStart: number) => ( elapsedTime(msStart) / 1000 )

export const canUpdate        = (msStart: number, delay: number) => ( ( now() - msStart ) > delay )
