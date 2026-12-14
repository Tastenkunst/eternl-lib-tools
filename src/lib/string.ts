export const ensureLength     = (str: string, length: number, char: string = ' ', right: boolean = true) => {

  let i                       = 0

  while (str.length < length && i++ < 100) {

    if (right)                { str = char + str }
    else                      { str = str + char }
  }

  return str
}
export const truncateAddress = (fullAddr: string, strLen: number, separator?: string | null) => {

  if (fullAddr.length <= strLen) return fullAddr;

  separator               = separator || '...';

  const sepLen            = separator.length
  const charsToShow       = strLen - sepLen
  const frontChars        = Math.ceil( charsToShow / 2)
  const backChars         = Math.floor(charsToShow / 2)

  return fullAddr.slice(0, frontChars) +
    separator +
    fullAddr.slice(fullAddr.length - backChars);
}

export const truncateString = (str: string, strLen: number, suffix: string = '...') => {

  if (str.length <= strLen) { return str }

  return str.slice(0, strLen) + suffix
}

/**
 * Simple fast string hash implementation.
 *
 * Adapted from cyrb53 by bryc (2018). See NOTICE for the original source.
 * @param str
 * @param seed
 */
export const createHash       = (str: string, seed: number = 42) => {

  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed

  for (let i = 0, ch; i < str.length; i++) {
    ch                        = str.charCodeAt(i);
    h1                        = Math.imul(h1 ^ ch, 2654435761);
    h2                        = Math.imul(h2 ^ ch, 1597334677);
  }

  h1                          = Math.imul(h1 ^ (h1>>>16), 2246822507) ^ Math.imul(h2 ^ (h2>>>13), 3266489909);
  h2                          = Math.imul(h2 ^ (h2>>>16), 2246822507) ^ Math.imul(h1 ^ (h1>>>13), 3266489909);
  return String(4294967296 * (2097151 & h2) + (h1>>>0))
}

export const trimAllStrings   = (list: string[]) => {

  for (let i = list.length - 1; i >= 0; i--) {

    list[i]                   = list[i]!.trim()

    if (list[i] === '')       { list.splice(i, 1) }
  }

  return list
}

export const trimQuotes       = (str: string) => {

  if (str.startsWith('"'))    { str = str.slice(1) }
  if (str.endsWith('"'))      { str = str.slice(0, -1) }

  return str
}

export const reverseString    = (str: string, delimiter: string = '') => {

  return str.split(delimiter).reverse().join(delimiter)
}
