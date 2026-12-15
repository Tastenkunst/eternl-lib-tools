import { ensureLength }       from '../lib/string'

export { json }               from '../lib/json'

export const el               = (msg: string, length: number = 30, space: string = ' ') => ensureLength(msg, length, space)
export const er               = (msg: string, length: number = 30, space: string = ' ') => ensureLength(msg, length, space, false)
export const sl               = (msg: string, length: number = 30, space: string = ' ') =>           el(msg, length, space)

export const warn             = (msg: string, ...args: unknown[]) => {

  console.warn(msg, ...args)
}

export const error            = (msg: string, ...args: unknown[]) => {

  console.error(msg, ...args)
}
