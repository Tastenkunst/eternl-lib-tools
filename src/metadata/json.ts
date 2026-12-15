import {
  decodeHex,
  prefix0x,
}                             from '../lib/hex'

const CBOR_METADATA_JSON_TYPE = {

  MAP:                        'map',
  LIST:                       'list',
  INTEGER:                    'integer',
  BYTES:                      'bytes',
  TEXT:                       'text'
} as const

const INTEGER_PATTERN         = /^-?\d+$/
const METADATA_LABEL_PATTERN  = /^\d+$/

type CborMetadataJsonType     = typeof CBOR_METADATA_JSON_TYPE[keyof typeof CBOR_METADATA_JSON_TYPE]

type JsonRecord               = Record<string, unknown>

const isPlainObject           = (
  value:                      unknown
): value is JsonRecord => {

  if (!value || typeof value !== 'object' || Array.isArray(value)) { return false }

  const proto                 = Object.getPrototypeOf(value)

  return proto === Object.prototype || proto === null
}

const isCborMetadataJsonType  = (
  type:                       unknown
): type is CborMetadataJsonType =>
  type === CBOR_METADATA_JSON_TYPE.MAP     ||
  type === CBOR_METADATA_JSON_TYPE.LIST    ||
  type === CBOR_METADATA_JSON_TYPE.INTEGER ||
  type === CBOR_METADATA_JSON_TYPE.BYTES   ||
  type === CBOR_METADATA_JSON_TYPE.TEXT

const isCborMetadataJsonMetadatum = (
  value:                      unknown
): value is JsonRecord => isPlainObject(value) && isCborMetadataJsonType(value.type)

const isCborMetadataJsonEntry = (
  value:                      unknown
): value is [unknown, JsonRecord] =>
  Array.isArray(value) && value.length === 2 && isCborMetadataJsonMetadatum(value[1])

const isJsonMetadataEntry     = (
  value:                      unknown
): value is [unknown, unknown] =>
  Array.isArray(value) && value.length === 2 && isMetadataLabelJson(value[0])

const toStringValue           = (
  value:                      unknown
): string => {

  if (typeof value === 'string') { return value }

  if (value instanceof String)   { return value.toString() }

  if (typeof value === 'number' || typeof value === 'bigint') { return value.toString() }

  const valueWithToString     = value as { toString?: () => string } | null | undefined

  if (typeof valueWithToString?.toString === 'function') { return valueWithToString.toString() }

  return String(value)
}

const toSafeIntegerJson       = (
  value:                      unknown
): number | string => {

  const text                  = toStringValue(value)

  if (!INTEGER_PATTERN.test(text)) { return text }

  const numberValue           = Number(text)

  if (Number.isSafeInteger(numberValue) && BigInt(numberValue) === BigInt(text)) {

    return numberValue
  }

  return text
}

const isMetadataLabelJson     = (
  value:                      unknown
): boolean => {

       if (typeof value === 'number') { return Number.isSafeInteger(value) && Number.isInteger(value) && value >= 0 }
  else if (typeof value === 'bigint') { return value >= 0n }
  else if (typeof value === 'string') { return METADATA_LABEL_PATTERN.test(value) }

  return false
}

const createJsonFromCborMetadataLabelJson = (
  value:                      unknown
): string => toStringValue(value)

const createCborMetadataLabelJsonFromJson = (
  value:                      unknown
): string => {

  if (!isMetadataLabelJson(value)) { throw new Error(`Invalid metadata label: ${toStringValue(value)}`) }

  return toStringValue(value)
}

const createPropertyKeyFromMetadataJson = (
  value:                      unknown
): string => {

  if (typeof value === 'string') { return value }
  if (typeof value === 'number') { return value.toString() }

  return JSON.stringify(value)
}

const createJsonFromCborMetadataMetadatumJson = (
  source:                     JsonRecord
): unknown => {

  const type                  = source.type

  if (type === CBOR_METADATA_JSON_TYPE.MAP) {

    const target: JsonRecord  = {}
    const entries             = Array.isArray(source.map) ? source.map : []

    for (const entry of entries) {

      if (!Array.isArray(entry) || entry.length !== 2) { continue }

      const key               = createJsonFromCborMetadataJson(entry[0])
      const value             = createJsonFromCborMetadataJson(entry[1])

      target[createPropertyKeyFromMetadataJson(key)] = value
    }

    return target
  }

  if (type === CBOR_METADATA_JSON_TYPE.LIST) {

    const entries             = Array.isArray(source.list) ? source.list : []

    return entries.map((entry) => createJsonFromCborMetadataJson(entry))
  }

  if (type === CBOR_METADATA_JSON_TYPE.INTEGER) { return toSafeIntegerJson(source.value) }
  if (type === CBOR_METADATA_JSON_TYPE.BYTES)   { return toStringValue(source.bytes) }
  if (type === CBOR_METADATA_JSON_TYPE.TEXT)    { return toStringValue(source.text) }

  return source
}

export const createJsonFromCborMetadataJson = (
  source:                     unknown
): unknown => {

  if (isCborMetadataJsonEntry(source)) {

    return [
      createJsonFromCborMetadataLabelJson(source[0]),
      createJsonFromCborMetadataJson(source[1])
    ]
  }

  if (isCborMetadataJsonMetadatum(source)) {

    return createJsonFromCborMetadataMetadatumJson(source)
  }

  if (Array.isArray(source)) {

    return source.map((entry) => createJsonFromCborMetadataJson(entry))
  }

  if (isPlainObject(source)) {

    const target: JsonRecord  = {}

    for (const [ key, value ] of Object.entries(source)) {

      target[key]             = createJsonFromCborMetadataJson(value)
    }

    return target
  }

  return source
}

const createCborMetadataMetadatumJsonFromJson = (
  source:                     unknown,
  label:                      string = 'metadata'
): unknown => {

  if (source === null)        { throw new Error(`${label}: null not allowed in metadata`) }
  if (typeof source === 'boolean') { throw new Error(`${label}: bools not allowed in metadata`) }

  if (typeof source === 'bigint') {

    return {
      type:                   CBOR_METADATA_JSON_TYPE.INTEGER,
      value:                  source.toString()
    }
  }

  if (typeof source === 'number') {

    if (!Number.isInteger(source)) { throw new Error(`${label}: floats not allowed in metadata`) }

    if (!Number.isSafeInteger(source)) {

      throw new Error(`${label}: use bigint for metadata integers outside the safe number range`)
    }

    return {
      type:                   CBOR_METADATA_JSON_TYPE.INTEGER,
      value:                  source.toString()
    }
  }

  if (typeof source === 'string' || source instanceof String) {

    return {
      type:                   CBOR_METADATA_JSON_TYPE.TEXT,
      text:                   source.toString()
    }
  }

  if (Array.isArray(source)) {

    return {
      type:                   CBOR_METADATA_JSON_TYPE.LIST,
      list:                   source.map((entry, index) => createCborMetadataMetadatumJsonFromJson(entry, `${label}[${index}]`))
    }
  }

  if (isPlainObject(source)) {

    return {
      type:                   CBOR_METADATA_JSON_TYPE.MAP,
      map:                    Object.entries(source).map(([ key, value ]) => ([
        {
          type:               CBOR_METADATA_JSON_TYPE.TEXT,
          text:               key
        },
        createCborMetadataMetadatumJsonFromJson(value, `${label}.${key}`)
      ]))
    }
  }

  throw new Error(`${label}: unsupported metadata type`)
}

export const createCborMetadataJsonFromJson = (
  source:                     unknown
): unknown => {

  if (isJsonMetadataEntry(source)) {

    return [
      createCborMetadataLabelJsonFromJson(source[0]),
      createCborMetadataMetadatumJsonFromJson(source[1], `metadata.${toStringValue(source[0])}`)
    ]
  }

  if (Array.isArray(source) && source.every(isJsonMetadataEntry)) {

    return source.map((entry) => createCborMetadataJsonFromJson(entry))
  }

  return createCborMetadataMetadatumJsonFromJson(source)
}

const readDatumKey            = (key: unknown, doDecodeHex: boolean): string | undefined => {

  if (!isPlainObject(key))    { return undefined }

  if (typeof key.bytes === 'string') { return doDecodeHex ? decodeHex(key.bytes) : key.bytes }
  if (typeof key.string === 'string') { return key.string }

  if (typeof key.int === 'number' || typeof key.int === 'bigint' || typeof key.int === 'string') {

    return String(key.int)
  }

  return undefined
}

const readDatumValue          = (source: unknown, doDecodeHex: boolean): unknown => {

  if (!isPlainObject(source)) { return undefined }

  if (typeof source.bytes === 'string') { return doDecodeHex ? decodeHex(source.bytes) : prefix0x(source.bytes) }
  if ('int' in source)        { return source.int }
  if ('string' in source)     { return source.string }

  if (Array.isArray(source.list) || Array.isArray(source.map)) {

    const child               = Array.isArray(source.list) ? new Array<unknown>(source.list.length) : {}

    createJsonFromCborJson(source, child, undefined, doDecodeHex)

    return child
  }

  return undefined
}

// Populate an existing application record or list from ledger-style datum JSON.
export const createJsonFromCborJson = (
  source:                     unknown,
  target:                     object,
  index?:                     number,
  doDecodeHex:                boolean = true,
): void => {

  if (!isPlainObject(source)) { return }

  try {

    if (Array.isArray(source.map)) {

      for (const entry of source.map) {

        createJsonFromCborJson(entry, target, undefined, doDecodeHex)
      }

      return
    }

    if (Array.isArray(source.list)) {

      for (const [i, item] of source.list.entries()) {

        const value           = readDatumValue(item, doDecodeHex)

        if (value !== undefined) { Reflect.set(target, i, value) }
      }

      return
    }

    const key                 = 'k' in source ? readDatumKey(source.k, doDecodeHex) : index

    if (key === undefined || Number.isNaN(key)) { return }

    const value               = readDatumValue('k' in source ? source.v : source, doDecodeHex)

    if (value !== undefined) {

      Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true })
    }
  }

  catch {

    // This legacy adapter skips unreadable entries and keeps the remaining data.
  }
}
