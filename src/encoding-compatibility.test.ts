import {
  describe,
  expect,
  it,
}                             from 'vitest'

import { readFileSync }       from 'node:fs'
import {
  decodeBech32Buffer,
  decodeBech32Key,
  encodeBech32,
}                             from './lib/bech32'
import {
  blake2b160,
  blake2b224,
  blake2b224Str,
  blake2b256,
  blake2b256Str,
}                             from './lib/blake'

// Preserve intentional lone UTF-16 surrogate vectors through Node JSON
// parsing; the bundler JSON transform cannot represent those input strings.
const baseline                = JSON.parse(readFileSync(new URL('./encoding.testdata.json', import.meta.url), 'utf8')) as typeof import('./encoding.testdata.json')

describe('encoding and hash migration compatibility', () => {

  for (const vector of baseline.vectors) {

    it(`preserves ${vector.dataHex.length / 2}-byte input encodings and digest lengths`, () => {

      const data              = Buffer.from(vector.dataHex, 'hex')

      expect(encodeBech32('xprv', data)).toBe(vector.bech32)
      expect(decodeBech32Key(vector.bech32)).toEqual({ prefix: 'xprv', bytes: data })
      expect(decodeBech32Key(vector.bech32.toUpperCase())).toEqual({ prefix: 'xprv', bytes: data })
      expect(Buffer.from(blake2b160(data)).toString('hex')).toBe(vector.blake[0]!.hex)
      expect(Buffer.from(blake2b224(data)).toString('hex')).toBe(vector.blake[1]!.hex)
      expect(blake2b224Str(data)).toBe(vector.blake[1]!.hex)
      expect(Buffer.from(blake2b256(data)).toString('hex')).toBe(vector.blake[2]!.hex)
      expect(blake2b256Str(data)).toBe(vector.blake[2]!.hex)
    })
  }

  it('retains the long-key limit and the stricter hex-helper limit', () => {

    const longest             = encodeBech32('xprv', Buffer.alloc(632))

    expect(longest.length).toBe(1023)
    expect(decodeBech32Key(longest).bytes.length).toBe(632)
    expect(() => encodeBech32('xprv', Buffer.alloc(633))).toThrow()
    expect(decodeBech32Buffer(encodeBech32('xprv', Buffer.alloc(73))).length).toBe(73)
    expect(() => decodeBech32Buffer(encodeBech32('xprv', Buffer.alloc(74)))).toThrow()
    expect(() => decodeBech32Key(longest, 1022)).toThrow()
  })

  it('preserves legacy string hash inputs without truncating a 64-byte digest', () => {

    for (const vector of baseline.stringHashes) {

      // The public type is Buffer; legacy runtime callers also supplied strings.
      const input             = vector.input as unknown as Buffer

      expect(Buffer.from(blake2b160(input)).toString('hex')).toBe(vector.blake[0]!.hex)
      expect(blake2b224Str(input)).toBe(vector.blake[1]!.hex)
      expect(blake2b256Str(input)).toBe(vector.blake[2]!.hex)
    }
  })

  it('rejects mixed case and checksum corruption', () => {

    const encoded             = baseline.vectors[2]!.bech32

    expect(() => decodeBech32Key('X' + encoded.slice(1))).toThrow()
    expect(() => decodeBech32Key(encoded.slice(0, -1) + (encoded.endsWith('q') ? 'p' : 'q'))).toThrow()
  })

  it('rejects excess/nonzero padding and characters outside the Bech32 alphabet', () => {

    for (const encoded of baseline.invalidBech32) {

      expect(() => decodeBech32Key(encoded)).toThrow()
    }

    expect(() => decodeBech32Key('xprv1b' + baseline.vectors[2]!.bech32.slice(6))).toThrow()
  })
})
