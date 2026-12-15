import {
  copyToNewArray,
  createJsonFromCborJson,
  deepMerge,
  error,
  getErrorMsg,
  isNumber,
  json,
  removeDuplicates,
  replaceItemsInList,
  warn,
}                             from '@eternl/tools'

const ids: number[]           = copyToNewArray([1, 2])
// @ts-expect-error A copy retains its element type.
const texts: string[]         = copyToNewArray([1, 2])
// @ts-expect-error The source must fit the destination.
replaceItemsInList(ids, ['3'])
removeDuplicates(ids)

const clone                   = json({ name: 'Ada', created: new Date(), action: () => true })
const name: string            = clone.name
const timestamp: string       = clone.created
// @ts-expect-error Values with a toJSON method are serialized.
clone.created.getTime()
// @ts-expect-error JSON drops function-valued fields.
clone.action()
// @ts-expect-error Cloning a record does not add fields.
clone.missing

const merged                  = deepMerge({}, [{ size: 12 }])
// @ts-expect-error A dynamically merged property needs narrowing.
const size: string            = merged.size
// @ts-expect-error The adapter writes to a container.
createJsonFromCborJson({}, 'invalid')

type Input                    = Parameters<typeof getErrorMsg>[0] | Parameters<typeof isNumber>[0]
                              | Parameters<typeof createJsonFromCborJson>[0]
                              | Parameters<typeof warn>[1] | Parameters<typeof error>[1]
declare const input:          Input
// @ts-expect-error An unchecked input cannot be used as a string.
const unchecked: string       = input
