// https://github.com/Karakatiza666/ts-practical-fp/blob/8b5ea69208c8b0682e8ff98da7ca0cf4d2b24f6f/src/math.ts
const gcd                     = (a: number, b: number): number => b ? gcd(b, a % b) : a

export const toFraction       = (_decimal: number): { numerator: number, denominator: number } => {

  if (_decimal === parseInt(_decimal.toString())) {

    return {

      numerator:              _decimal,
      denominator:            1
    }

  } else {

    let numerator             = _decimal.toString().includes('.') ? _decimal.toString().replace(/\d+[.]/, '') : 0
    const denominator         = Math.pow(10, numerator.toString().replace('-', '').length)

    if (_decimal >= 1) {

      numerator               = +numerator + (Math.floor(_decimal) * denominator)
    }
    else if (_decimal <= -1) {

      numerator               = +numerator + (Math.ceil(_decimal) * denominator)
    }

    const x = Math.abs(gcd(+numerator, denominator))

    return {

      numerator:              +numerator  / x,
      denominator:            denominator / x
    }
  }
}
