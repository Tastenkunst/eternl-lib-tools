export const byteaToHex       = (bytea: string | String):             string      =>        bytea.startsWith('\\x') ? bytea.substring(2) : bytea.toString()
export const hexToBytea       = (  hex: string | String):             string      =>          hex.startsWith('\\x') ? hex.toString()     : ( '\\x' + hex )
export const prefix0x         = (  hex: string | String):             string      =>          hex.startsWith( '0x') ? hex.toString()     : (  '0x' + hex )

const toBufferView            = (  arr: Uint8Array):                  Buffer      => Buffer.isBuffer(arr)
  ? arr
  : Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength)

export const encodeHex        = (  str: string | String):             string      =>       Buffer.from(str).toString('hex')
export const toHexStringBuffer= (  arr: Buffer     | null):           string      => arr ? arr.toString('hex') : ''
export const toHexString      = (  arr: Uint8Array | null):           string      => arr ? toBufferView(arr).toString('hex') : ''
export const toB64String      = (  arr: Uint8Array):                  string      =>       Buffer.from(arr).toString('base64')
export const toBuffer         = (  hex: string | String):             Buffer      =>       toHexBuffer(hex)
export const toHexBuffer      = (  hex: string | String):             Buffer      =>       Buffer.from(byteaToHex(hex), 'hex')
export const toB64Buffer      = (  str: string | String):             Buffer      =>       Buffer.from(str, 'base64')
export const toBufferFromArray= (  arr: Uint8Array):                  Buffer      =>       Buffer.from(arr)
export const toHexArray       = (  hex: string | String):             Uint8Array  =>   Uint8Array.from(toHexBuffer(hex))
export const toB64Array       = (  str: string | String):             Uint8Array  =>   Uint8Array.from(toB64Buffer(str))
export const toStringArray    = (  str: string | String):             Uint8Array  =>   Uint8Array.from(toBuffer(str))
export const sortHexList      = (  arr: Iterable<string>):            string[]    =>        Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b, 'en-US'))

export const hexToDataView    = (  hex: string | String):             DataView    => new DataView(toHexArray(hex).buffer)
export const dataViewToArray  = (   dv: DataView):                    Uint8Array  => new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)

export const decodeHex        = (  str: string | String):             string      => {

  const decoded               = toHexBuffer(str).toString()

  return !isASCII(decoded) || hasUnicode(decoded) ? prefix0x(str) : decoded
}
export const isASCII          = (  str: string | String, ext: boolean = true): boolean => (ext ? /^[\x00-\xFF]*$/ : /^[\x00-\x7F]*$/).test(str.toString())
export const isHexString      = (  str: string | String):             boolean     => str.length % 2 === 0 && /^[0-9a-fA-F]*$/.test(str.toString())
export const isTxHash         = (  str: string | String):             boolean     => str.length === 64 && isHexString(str)
export const hasUnicode       = (  str: string | String):             boolean     =>     (JSON.stringify(str).match(/\\u[\dA-F]{4}/gi)?.length ?? 0) > 0

export const normalizeHex     = (value: string | undefined | null): string => {

  if (!value)                 { return '' }

  return byteaToHex(value).toLowerCase()
}

export const normalizeHexList = (list: string[] | null | undefined): string[] => {

  if (!list || !Array.isArray(list)) { return [] }

  return list
    .map((item) => typeof item === 'string' ? normalizeHex(item) : '')
    .filter((item) => item.length > 0)
}

// Buffer decoding preserves a leading BOM and the exact byte range of subarray views.
export const uint8ArrayToUtf8String = (array: Uint8Array): string => toBufferView(array).toString('utf8')
