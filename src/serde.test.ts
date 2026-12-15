import {
  describe,
  expect,
  it,
}                             from 'vitest'

import Big                    from '@eternl/big'

import {
  fromDbJson,
  toDbJson,
  toUIJson,
}                             from './serde'

describe('UI serialization', () => {

  it('honors the byte policy through nested objects and arrays', () => {

    const bytes               = Buffer.from('abc')
    const input               = { bytes, items: [ bytes, { bytes, coin: Big(42) } ] }

    expect(toUIJson(input, false)).toEqual({ bytes, items: [ bytes, { bytes, coin: '42' } ] })
    expect(toUIJson(input)).toEqual({ items: [ null, { coin: '42' } ] })
    expect(toUIJson(input, true)).toEqual(toUIJson(input))
    expect(input.bytes).toBe(bytes)
  })
})

describe('db serde', () => {

  it('roundtrips Big scalar values', () => {

    const source             = { coin: Big('123456789012345678901234567890') }

    const stored             = toDbJson(source)
    const revived            = fromDbJson(stored)

    expect(stored.coin).toEqual({
      __eternlSerde:         'big.v1',
      v:                     source.coin.toFixed(0)
    })
    expect(revived.coin instanceof Big).toBe(true)
    expect(revived.coin.eq(source.coin)).toBe(true)
  })

  it('roundtrips Buffer scalar values', () => {

    const source             = { cbor: Buffer.from('deadbeef', 'hex') }

    const stored             = toDbJson(source)
    const revived            = fromDbJson(stored)

    expect(stored.cbor).toEqual({
      __eternlSerde:         'buffer.v1',
      v:                     source.cbor.toString('base64')
    })
    expect(Buffer.isBuffer(revived.cbor)).toBe(true)
    expect(revived.cbor.equals(source.cbor)).toBe(true)
  })

  it('roundtrips nested arrays and objects', () => {

    const source             = {
      level1: {
        list: [
          Big('1'),
          { amount: Big('2') },
          [ Big('3') ]
        ]
      }
    } as const

    const stored             = toDbJson(source)
    const revived            = fromDbJson(stored)

    expect(revived.level1.list[0] instanceof Big).toBe(true)
    expect(revived.level1.list[1].amount instanceof Big).toBe(true)
    expect(revived.level1.list[2][0] instanceof Big).toBe(true)
    expect(revived.level1.list[2][0].eq('3')).toBe(true)
  })

  it('preserves tx/report-like Big fields', () => {

    const source             = {
      tx: {
        coin:               Big('1000'),
        f:                  Big('12'),
        ow:                 Big('44'),
      },
      report: {
        total: {
          coin:             Big('5000')
        }
      }
    } as const

    const revived            = fromDbJson(toDbJson(source))

    expect(revived.tx.coin instanceof Big).toBe(true)
    expect(revived.tx.f    instanceof Big).toBe(true)
    expect(revived.tx.ow   instanceof Big).toBe(true)
    expect(revived.report.total.coin instanceof Big).toBe(true)
  })

  it('roundtrips mixed Big and Buffer in nested objects', () => {

    const source             = {
      tx: {
        fee:                Big('77'),
        cbor:               Buffer.from('00aa55', 'hex')
      },
      list: [
        Buffer.from('ffff', 'hex'),
        { amount: Big('99') }
      ]
    } as const

    const revived            = fromDbJson(toDbJson(source))

    expect(revived.tx.fee instanceof Big).toBe(true)
    expect(Buffer.isBuffer(revived.tx.cbor)).toBe(true)
    expect(revived.tx.cbor.equals(source.tx.cbor)).toBe(true)
    expect(Buffer.isBuffer(revived.list[0])).toBe(true)
    expect(revived.list[0].equals(source.list[0])).toBe(true)
    expect(revived.list[1].amount instanceof Big).toBe(true)
  })

  it('does not mutate original input', () => {

    const source             = { coin: Big('77'), nested: { fee: Big('1') } } as const

    void toDbJson(source)

    expect(source.coin instanceof Big).toBe(true)
    expect(source.nested.fee instanceof Big).toBe(true)
    expect(source).not.toHaveProperty('__eternlSerde')
  })

  it('keeps untagged legacy strings unchanged', () => {

    const source             = { coin: '123456', rewards: '22' }
    const revived            = fromDbJson(source)

    expect(typeof revived.coin).toBe('string')
    expect(typeof revived.rewards).toBe('string')
  })

  it('revives value-only Big without cbor metadata', () => {

    const revived            = fromDbJson({
      __eternlSerde:         'big.v1',
      v:                     '42'
    })

    if (!(revived instanceof Big)) { throw new Error('Expected a Big value') }

    expect(revived.eq(42)).toBe(true)
    expect(revived).not.toHaveProperty('additionalInfo')
  })
})
