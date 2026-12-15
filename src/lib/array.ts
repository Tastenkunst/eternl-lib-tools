export const replaceItemsInList = <T>(list: T[], itemList: readonly NoInfer<T>[], doSplice: boolean = true) => {

  let i                       = 0

  if (doSplice) {

    list.length               = itemList.length

  } else {

    i                         = list.length
    list.length               = list.length + itemList.length
  }

  // Can't use ... operator on potential huge reactive array.
  // e.g., filteredList.splice(0, filteredList.length, ...utxoList)
  for (let k = 0; k < itemList.length; k++, i++) {

    list[i]                   = itemList[k]!
  }
}

export const removeNumberFromArray  = (list: number[], item: number) => {

  for (let i = list.length - 1; i >= 0; i--) {

    if (list[i] === item) {

      list.splice(i, 1)
    }
  }
}

export const removeMissingNumbersFromArray = (dst: number[], src: number[]) => {

  for (let i = dst.length - 1; i >= 0; i--) {

    if (!src.includes(dst[i]!)) {

      dst.splice(i, 1)
    }
  }
}

export const copyToNewArray   = <T>(_utxoList: readonly T[]): T[] => {

  const numUtxos              = _utxoList.length
  const utxoList              = new Array<T>(numUtxos)

  let numActualUtxos          = 0

  for (let i = 0; i < numUtxos; i++) {

    const utxo                = _utxoList[i]

    if (utxo)  {

      utxoList[numActualUtxos] = utxo

      numActualUtxos++
    }
  }

  utxoList.length             = numActualUtxos

  return utxoList
}

export const isSameArray      = <T>(a1: T[], a2: T[]): boolean => {

  return a1.length === a2.length && a1.every((v, i) => v === a2[i])
}

export const removeDuplicates = <T>(array: T[]) => {

  for (let i = array.length - 1; i >= 0; i--) {

    const item                = array[i]

    for (let j = i - 1; j >= 0; j--) {

      if (array[j] === item) {

        array.splice(i, 1)
        break
      }
    }
  }
}
