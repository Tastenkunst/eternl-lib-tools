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

export const createJsonFromCborJson = (source: any, target: any, index?: number, doDecodeHex: boolean = true): void => {

  try {

    if ('bytes' in source && !Number.isNaN(index)) {              // raw bytes value, must be an array, decode hex

      target[index!]          = doDecodeHex ? decodeHex(source.bytes) : prefix0x(source.bytes)

    } else if ('int' in source && !Number.isNaN(index)) {         // raw int value, must be an array

      target[index!]          = source.int

    } else if ('string' in source && !Number.isNaN(index)) {      // raw string value, must be an array

      target[index!]          = source.string

    } else if (source?.k?.bytes || source?.k?.string || source?.k?.int) { // key/value pair

      const key               = source?.k?.bytes ? (doDecodeHex ? decodeHex(source.k.bytes) : source.k.bytes) : source?.k?.string || source?.k?.int.toString()
      const value             = source.v

      if ('bytes' in value) {                                     // bytes value, decode hex

        target[key]           = doDecodeHex ? decodeHex(value.bytes) : prefix0x(value.bytes)

      } else if ('int' in value) {                                // int value

        target[key]           = value.int

      } else if ('string' in value) {                             // string value

        target[key]           = value.string

      } else if ('list' in value) {                               // array, init array and recursively add entries

        target[key]           = new Array(value.list.length)

        createJsonFromCborJson(value, target[key], index, doDecodeHex)

      } else if ('map' in value) {                                // map, init object and recursively parse

        target[key]           = {}

        createJsonFromCborJson(value, target[key], index, doDecodeHex)
      }

    } else if ('map' in source) {                                 // object in list format

      for (let i = 0; i < source.map.length; i++) {

        createJsonFromCborJson(source.map[i], target, index, doDecodeHex)
      }

    } else if ('list' in source) {                                // array

      for (let i = 0; i < source.list.length; i++) {

        if ('map' in source.list[i]) {                            // array of objects

          target[i]             = {}

          createJsonFromCborJson(source.list[i], target[i], index, doDecodeHex)

        } else {                                                  // array of raw values

          createJsonFromCborJson(source.list[i], target, i, doDecodeHex)
        }
      }
    }

  } catch (e: any) { }
}
