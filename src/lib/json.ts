// Existing tools consumers use these adapters on JSON without loading a ledger codec.
export {
  createCborMetadataJsonFromJson,
  createJsonFromCborJson,
  createJsonFromCborMetadataJson,
}                             from '../metadata/json'

export const json             = (obj: any) => JSON.parse(JSON.stringify(obj))

export const getErrorMsg      = (err: any): string => err?.message ?? (typeof err === 'string' ? err : JSON.stringify(err))

// https://github.com/saikojosh/Object-Assign-Deep/blob/master/objectAssignDeep.js

export const deepMerge        =  (target: any, _objects: any[] = [], _options?: { arrayBehaviour: 'replace' | 'merge' }) => {

  const options = {

    arrayBehaviour:           _options?.arrayBehaviour ?? 'replace',

  };

  const objects               = _objects.map(object => object || {})
  const output                = target || {}

  for (let i = 0; i < objects.length; i++) {

    const object              = objects[i]
    const keys                = Object.keys(object)

    for (let k = 0; k < keys.length; k++) {

      const key               = keys[k]!
      const value             = object[key]
      const type              = getTypeOf(value)

      const existingValueType = getTypeOf(output[key])

      if (type === 'object') {

        if (existingValueType !== 'undefined') {

          const existingValue = (existingValueType === 'object' ? output[key] : {})

          output[key]         = deepMerge({}, [existingValue, quickCloneObject(value)], options)

        } else {

          output[key]         = quickCloneObject(value)
        }

      } else if (type === 'array') {

        if (existingValueType === 'array') {

          const newValue      = quickCloneArray(value)

          output[key]         = (options.arrayBehaviour === 'merge' ? output[key].concat(newValue) : newValue)

        } else {

          output[key]         = quickCloneArray(value)
        }

      } else {

        output[key]           = value
      }
    }
  }

  return output

}

const getTypeOf               = (input: any) => {

       if (       input ===        null) { return 'null' }
  else if (typeof input === 'undefined') { return 'undefined' }
  else if (typeof input ===    'object') { return (Array.isArray(input) ? 'array' : 'object') }

  return typeof input
}

const quickCloneObject        = (input: any) => {

  const output: any           = {}

  for (const key in input) {

    if (!input.hasOwnProperty(key)) { continue }

    output[key]               = cloneValue(input[key])
  }

  return output
}

const quickCloneArray         = (input: any[]): any[] => {

  return input.map(cloneValue)
}

const cloneValue              = (value: any) => {

       if (getTypeOf(value) === 'object') { return quickCloneObject(value) }
  else if (getTypeOf(value) === 'array')  { return quickCloneArray( value)  }

  return value
}

export const getKeyValue      = (input: string | null) => {

  if (!input)                 { return null }

  const value                 = input.match(/"(.*?)":"(.*)"/)

  return value ? { key: value[1], value: value[2] } : null
}
