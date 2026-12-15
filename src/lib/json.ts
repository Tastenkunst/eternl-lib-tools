// Existing tools consumers use these adapters on JSON without loading a ledger codec.
export {
  createCborMetadataJsonFromJson,
  createJsonFromCborJson,
  createJsonFromCborMetadataJson,
}                             from '../metadata/json'

// JSON-compatible records keep their shape. Date, Big and similar values
// serialize through their own toJSON methods, including inside arrays.
type Omitted                  = Function | symbol | undefined
type JsonArrayItem<T>         = T extends Omitted ? null : JsonClone<T>
type JsonClone<T>             = T extends { toJSON(): infer V } ? V
                              : T extends Omitted ? never
                              : T extends readonly unknown[] ? { [K in keyof T]: JsonArrayItem<T[K]> }
                              : T extends object ? {
                                  [K in keyof T as K extends symbol ? never : T[K] extends Omitted ? never : K]: JsonClone<T[K]>
                                }
                              : T

export const json             = <T>(obj: T): JsonClone<T> => JSON.parse(JSON.stringify(obj))

export const getErrorMsg      = (err: unknown): string => {

  if (typeof err === 'string') { return err }

  if (err && typeof err === 'object' && 'message' in err && err.message != null) {

    return String(err.message)
  }

  return JSON.stringify(err) ?? String(err)
}

// https://github.com/saikojosh/Object-Assign-Deep/blob/master/objectAssignDeep.js

type JsonRecord               = Record<string, unknown>
type MergeOptions             = { arrayBehaviour: 'replace' | 'merge' }

const isRecord                = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const cloneValue              = (value: unknown): unknown => {

  if (Array.isArray(value))   { return value.map(cloneValue) }
  if (!isRecord(value))       { return value }

  const copy: JsonRecord      = {}

  for (const [key, item] of Object.entries(value)) {

    copy[key]                 = cloneValue(item)
  }

  return copy
}

export const deepMerge        = (
  target:                     JsonRecord | null | undefined,
  objects:                    readonly (JsonRecord | null | undefined)[] = [],
  options?:                   MergeOptions
): JsonRecord => {

  const output                = target ?? {}

  for (const object of objects) {

    if (!object)              { continue }

    for (const [key, value] of Object.entries(object)) {

      const existing          = output[key]

      if (isRecord(value) && isRecord(existing)) {

        output[key]           = deepMerge({}, [existing, value], options)
      }

      else if (options?.arrayBehaviour === 'merge' && Array.isArray(existing) && Array.isArray(value)) {

        output[key]           = existing.concat(value.map(cloneValue))
      }

      else {

        output[key]           = cloneValue(value)
      }
    }
  }

  return output
}

export const getKeyValue      = (input: string | null) => {

  if (!input)                 { return null }

  const value                 = input.match(/"(.*?)":"(.*)"/)

  return value ? { key: value[1], value: value[2] } : null
}
