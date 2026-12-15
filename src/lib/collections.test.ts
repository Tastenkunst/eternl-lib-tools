import { expect, it }         from 'vitest'

import {
  copyToNewArray,
  removeDuplicates,
  replaceItemsInList,
}                             from './array'
import {
  createJsonFromCborJson,
  deepMerge,
  getErrorMsg,
  json,
}                             from './json'
import { isNumber }           from './number'

it('keeps later items when copying a sparse list and mutates only the destination', () => {

  const source                = new Array<number>(3)
  const destination           = [9]

  source[0]                   = 1
  source[2]                   = 2
  replaceItemsInList(destination, copyToNewArray(source))
  expect(destination).toEqual([1, 2])
  replaceItemsInList(destination, [1, 3], false)
  removeDuplicates(destination)
  expect(destination).toEqual([1, 2, 3])
  expect(1 in source).toBe(false)
})

it('keeps JSON serialization rules for omitted properties and array slots', () => {

  const date                  = new Date('2026-01-01T00:00:00Z')
  const input                 = { date, action: () => true, items: [undefined, date] }

  expect(json(input)).toStrictEqual({ date: date.toISOString(), items: [null, date.toISOString()] })
})

it('merges nested records and copies arrays with either array policy', () => {

  const source                = { nested: { list: [{ id: 2 }], label: 'new' } }
  const target                = { nested: { list: [{ id: 1 }], keep: true } }
  const result                = deepMerge(target, [null, source], { arrayBehaviour: 'merge' })

  expect(result).toBe(target)
  expect(result).toEqual({ nested: { list: [{ id: 1 }, { id: 2 }], keep: true, label: 'new' } })
  source.nested.list[0]!.id   = 3
  expect(target.nested.list[1]?.id).toBe(2)
  expect(deepMerge(target, [source])).toEqual({ nested: { list: [{ id: 3 }], keep: true, label: 'new' } })
})

it('reads nested datum JSON, including zero and empty keys, without losing adjacent entries', () => {

  const source                = { map: [
    { k: { int: 0 }, v: { list: [{ int: 0 }, { list: [{ string: 'nested' }] }] } },
    null,
    { k: { string: '' }, v: { bytes: '4142' } },
    { k: { bytes: '4142' }, v: { map: [{ k: { string: 'key' }, v: { string: 'value' } }] } },
  ] }
  const decoded               = {}
  const encoded               = {}

  createJsonFromCborJson(source, decoded)
  createJsonFromCborJson(source, encoded, undefined, false)
  expect(decoded).toEqual({ 0: [0, ['nested']], '': 'AB', AB: { key: 'value' } })
  expect(encoded).toEqual({ 0: [0, ['nested']], '': '0x4142', '4142': { key: 'value' } })
})

it('handles unknown error and numeric inputs without assuming their shape', () => {

  expect(getErrorMsg(new Error('failed'))).toBe('failed')
  expect(getErrorMsg({ message: 0 })).toBe('0')
  expect(getErrorMsg(undefined)).toBe('undefined')
  expect(isNumber(Symbol())).toBe(false)
  expect(isNumber(NaN)).toBe(false)
  expect(isNumber(0)).toBe(true)
})
