import {
  describe,
  expect,
  it,
}                             from 'vitest'

import {
  uint8ArrayToUtf8String,
}                             from './hex'

describe('UTF-8 decoding', () => {

  it.each([ '', 'wallet-root', '秘密 päss💡\0', '\uFEFFtext', '𐀀𐐷👩🏽‍💻\u{10FFFF}' ])(
    'preserves all Unicode code points in %j', text => {

      expect(uint8ArrayToUtf8String(new TextEncoder().encode(text))).toBe(text)
    }
  )

  it('decodes only the bytes in a subarray view', () => {

    const bytes               = new TextEncoder().encode('before💡after')

    expect(uint8ArrayToUtf8String(bytes.subarray(6, 10))).toBe('💡')
  })

  it('replaces malformed sequences without dropping subsequent text', () => {

    expect(uint8ArrayToUtf8String(Uint8Array.of(0xf0, 0x9f, 0x41))).toBe('\uFFFDA')
    expect(uint8ArrayToUtf8String(Uint8Array.of(0x80, 0x61))).toBe('\uFFFDa')
  })
})
