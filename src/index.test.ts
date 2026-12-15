import {
  describe,
  expect,
  it,
}                             from 'vitest'

import {
  blake2b224Str,
  blake2b256Str,
  createCborMetadataJsonFromJson,
  createJsonFromCborMetadataJson,
  decodeBech32,
  decodeBech32Key,
  decodeHex,
  el,
  encodeBech32,
  er,
  getRandomId,
  isNumber,
  isTxHash,
  json,
  PREFIX_BECH32,
  prefix0x,
  removeMissingNumbersFromArray,
  removeNumberFromArray,
  sl,
  sortHexList,
  toFraction,
  toHexString,
  toHexStringBuffer,
}                             from './index'

describe('@eternl/tools/log', () => {

  it('preserves the alignment of log labels', () => {

    expect(el('id', 5, '.')).toBe('...id')
    expect(er('id', 5, '.')).toBe('id...')
    expect(sl('id', 5, '.')).toBe('...id')
  })

  it('clones JSON-safe data with json helper', () => {

    const source              = { name: 'A', nested: { key: 'value' } }
    const clone               = json(source)

    clone.nested.key          = 'changed'

    expect(source.nested.key).toBe('value')
    expect(clone).not.toBe(source)
  })

  it('converts cbor metadata json into plain metadata json', () => {

    const entry               = [
      '3692',
      {
        type:                 'map',
        map:                  [
          [
            {
              type:           'text',
              text:           'donationBasisPoints'
            },
            {
              type:           'integer',
              value:          '50'
            }
          ]
        ]
      }
    ]
    const source              = [
      entry
    ]

    expect(createJsonFromCborMetadataJson(entry)).toEqual([
      '3692',
      {
        donationBasisPoints: 50
      }
    ])
    expect(createJsonFromCborMetadataJson(source)).toEqual([
      [
        '3692',
        {
          donationBasisPoints: 50
        }
      ]
    ])
  })

  it('converts plain metadata json into cbor metadata json', () => {

    const source              = [
      [
        3692,
        {
          donationBasisPoints: 50
        }
      ]
    ]

    expect(createCborMetadataJsonFromJson(source)).toEqual([
      [
        '3692',
        {
          type:               'map',
          map:                [
            [
              {
                type:         'text',
                text:         'donationBasisPoints'
              },
              {
                type:         'integer',
                value:        '50'
              }
            ]
          ]
        }
      ]
    ])
  })

  it('rejects unsafe numbers at every metadata depth and preserves exact integers', () => {

    for (const unsafe of [ Number('9007199254740993'), Number.MIN_SAFE_INTEGER - 1, 1e21 ]) {

      expect(() => createCborMetadataJsonFromJson(unsafe)).toThrow('bigint')
      expect(() => createCborMetadataJsonFromJson([ 674, { list: [ unsafe ] } ])).toThrow('metadata.674.list[0]')
      expect(() => createCborMetadataJsonFromJson([ unsafe, 'label' ])).toThrow('bigint')
    }

    const values              = [ Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER, 9007199254740993n, -9007199254740993n ]
    const encoded             = createCborMetadataJsonFromJson(values)

    expect(createJsonFromCborMetadataJson(encoded)).toEqual([
      Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER, '9007199254740993', '-9007199254740993'
    ])
    expect(() => createCborMetadataJsonFromJson(0.5)).toThrow('floats')
  })

  it('roundtrips nested plain metadata values through cbor metadata json', () => {

    const source              = [
      [
        '674',
        {
          msg:                [ 'hello', 'world' ],
          nested:             {
            count:            2
          }
        }
      ]
    ]

    expect(createJsonFromCborMetadataJson(createCborMetadataJsonFromJson(source))).toEqual(source)
  })

})

describe('@eternl/tools/lib', () => {

  it('supports base array utility mutations', () => {

    const numbers             = [ 1, 2, 2, 3 ]

    removeNumberFromArray(numbers, 2)

    expect(numbers).toEqual([ 1, 3 ])

    const dst                 = [ 1, 3, 5, 7 ]

    removeMissingNumbersFromArray(dst, [ 7, 1 ])

    expect(dst).toEqual([ 1, 7 ])
  })

  it('supports selected id/number/hex helpers', () => {

    const randomId            = getRandomId()

    expect(randomId.split('-')).toHaveLength(3)
    expect(prefix0x('abcd')).toBe('0xabcd')
    expect(decodeHex('68656c6c6f')).toBe('hello')
    expect(isTxHash('a'.repeat(64))).toBe(true)
    expect(isNumber(42)).toBe(true)
    expect(isNumber('42')).toBe(false)
    expect(toFraction(1.25)).toEqual({ numerator: 5, denominator: 4 })
    expect(toHexStringBuffer(null)).toBe('')
    expect(toHexStringBuffer(Buffer.from('ab', 'hex'))).toBe('ab')
    expect(toHexString(new Uint8Array([ 0xab, 0xcd ]))).toBe('abcd')
    expect(sortHexList([ 'bb', 'aa', 'bb' ])).toEqual([ 'aa', 'bb' ])
  })

  it('supports bech32 codec and prefixes', () => {

    const payload             = Buffer.from('ab'.repeat(28), 'hex')
    const encoded             = encodeBech32(PREFIX_BECH32.POOL, payload)
    const decoded             = decodeBech32Key(encoded)

    expect(decoded.prefix).toBe(PREFIX_BECH32.POOL)
    expect(decoded.bytes.equals(payload)).toBe(true)
    expect(decodeBech32(encoded)).toBe(payload.toString('hex'))
  })

  it('supports blake helper outputs', () => {

    const value               = Buffer.from('abc')

    expect(blake2b224Str(value)).toHaveLength(56)
    expect(blake2b256Str(value)).toHaveLength(64)
  })
})
