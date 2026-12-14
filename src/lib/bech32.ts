import { bech32 }             from '@scure/base'

const DEFAULT_BECH32_LIMIT    = 1023
const DEFAULT_HEX_LIMIT       = 128

export const PREFIX_BECH32    = {
  ASSET:                      'asset',
  POOL:                       'pool',
  DREP:                       'drep',
  DREP_SCRIPT:                'drep_script',
  CC_COLD:                    'cc_cold',
  CC_HOT:                     'cc_hot',
  CALIDUS:                    'calidus',
  GOV_ACTION:                 'gov_action',
  XPUB:                       'xpub',
  XPRV:                       'xprv',
  ACCT_XVK:                   'acct_xvk',
  ACCT_SHARED_XVK:            'acct_shared_xvk'
} as const

export const decodeBech32Key  = (
  data:                       String | string,
  limit:                      number = DEFAULT_BECH32_LIMIT
): {
  prefix:                     string
  bytes:                      Buffer
} => {

  const decoded               = bech32.decode(data.toString(), limit)
  const bytes                 = Buffer.from(bech32.fromWords(decoded.words))

  return {
    prefix:                   decoded.prefix,
    bytes
  }
}

export const decodeBech32     = (
  data:                       String | string
): string => {

  return decodeBech32Key(data, DEFAULT_HEX_LIMIT).bytes.toString('hex')
}

export const decodeBech32Buffer = (
  data:                       String | string
): Buffer => {

  return decodeBech32Key(data, DEFAULT_HEX_LIMIT).bytes
}

export const encodeBech32     = (
  prefix:                     String | string,
  data:                       Buffer | Uint8Array,
  limit:                      number = DEFAULT_BECH32_LIMIT
): string => {

  return bech32.encode(prefix.toString(), bech32.toWords(data), limit)
}
