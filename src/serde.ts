import { Big }                from '@eternl/big'

import { json }               from './lib/json'

const DB_SERDE_TYPE_KEY       = '__eternlSerde'
const DB_SERDE_BIG_TYPE       = 'big.v1'
const DB_SERDE_BUFFER_TYPE    = 'buffer.v1'

interface DbSerdeBig {

  [DB_SERDE_TYPE_KEY]:        typeof DB_SERDE_BIG_TYPE
  v:                          string
}
interface DbSerdeBuffer {

  [DB_SERDE_TYPE_KEY]:        typeof DB_SERDE_BUFFER_TYPE
  v:                          string
}

const isObject                = (value: unknown): value is Record<string, unknown> => {

  return !!value && typeof value === 'object'
}

const isBufferObject          = (value: unknown): value is Buffer => {

  return (typeof Buffer !== 'undefined') && Buffer.isBuffer(value)
}

const canCreateBuffer         = (): boolean => {

  return (typeof Buffer !== 'undefined') && typeof Buffer.from === 'function'
}

const isPlainObject           = (value: unknown): value is Record<string, unknown> => {

  if (!isObject(value) || Array.isArray(value)) { return false }

  const proto                 = Object.getPrototypeOf(value)

  return proto === Object.prototype || proto === null
}

const serializeValue          = (value: unknown): unknown => {

  if (isBufferObject(value)) {

    return <DbSerdeBuffer>{
      [DB_SERDE_TYPE_KEY]:   DB_SERDE_BUFFER_TYPE,
      v:                      value.toString('base64')
    }
  }

  if (value instanceof Big) {

    const bigValue            = value as Big

    return <DbSerdeBig>{
      [DB_SERDE_TYPE_KEY]:   DB_SERDE_BIG_TYPE,
      v:                      bigValue.toFixed(0)
    }
  }

  if (Array.isArray(value)) {

    return value.map(item => serializeValue(item))
  }

  if (!isPlainObject(value))  { return value }

  const copy: Record<string, unknown> = {}

  for (const [ key, item ] of Object.entries(value)) {

    copy[key]                 = serializeValue(item)
  }

  return copy
}

const deserializeValue        = (value: unknown): unknown => {

  if (Array.isArray(value)) {

    return value.map(item => deserializeValue(item))
  }

  if (!isPlainObject(value))  { return value }

  if (value[DB_SERDE_TYPE_KEY] === DB_SERDE_BIG_TYPE && typeof value.v === 'string') {

    return Big(value.v)
  }

  if (value[DB_SERDE_TYPE_KEY] === DB_SERDE_BUFFER_TYPE && typeof value.v === 'string' && canCreateBuffer()) {

    return Buffer.from(value.v, 'base64')
  }

  const copy: Record<string, unknown> = {}

  for (const [ key, item ] of Object.entries(value)) {

    copy[key]                 = deserializeValue(item)
  }

  return copy
}

const trimUIJson              = (value: unknown, stripBytes: boolean = true): unknown => {

  if (Array.isArray(value))   { return value.map(item => trimUIJson(item)) }

  if (!isPlainObject(value))  { return value }

  if (value[DB_SERDE_TYPE_KEY] === DB_SERDE_BIG_TYPE    && typeof value.v === 'string') { return value.v }

  if (value[DB_SERDE_TYPE_KEY] === DB_SERDE_BUFFER_TYPE && typeof value.v === 'string' && canCreateBuffer()) {

    if (!stripBytes) {

      return Buffer.from(value.v, 'base64')
    }

    return null
  }

  const copy: Record<string, unknown> = {}

  for (const [ key, item ] of Object.entries(value)) {

    //
    // if (stripBytes && key === 'bytes') {
    //
    //   continue
    // }

    const value               = trimUIJson(item)

    if (value === null) {

      delete copy[key]

    }

    else {

      copy[key]               = value
    }
  }

  return copy
}

// TODO: fix: check all usage for where we can prevent recreating the same objects again to save on allocations.
export const   toDbJson       = <T>(value: T): T =>            json(serializeValue(value))       as T
export const   toUIJson       = <T>(value: T, stripBytes: boolean = true): T => trimUIJson(json(serializeValue(value)), stripBytes) as T
export const fromDbJson       = <T>(value: T): T => deserializeValue(value) as T

export const fromDbJsonArray  = <T>(value: T[]): T[] => {

  return value.map(item => fromDbJson(item))
}
