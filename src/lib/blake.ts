import { blake2b }            from '@noble/hashes/blake2.js'
import { bytesToHex }         from '@noble/hashes/utils.js'

// Preserve the old runtime string input behavior, including UTF-16 replacement.
const toBytes                 = (data: Buffer): Uint8Array => typeof data === 'string' ? new TextEncoder().encode(data) : data

export const blake2b160       = (data: Buffer): Uint8Array => blake2b(toBytes(data), { dkLen: 20 })
export const blake2b224       = (data: Buffer): Uint8Array => blake2b(toBytes(data), { dkLen: 28 })
export const blake2b224Str    = (data: Buffer): string     => bytesToHex(blake2b224(data))
export const blake2b256       = (data: Buffer): Uint8Array => blake2b(toBytes(data), { dkLen: 32 })
export const blake2b256Str    = (data: Buffer): string     => bytesToHex(blake2b256(data))
