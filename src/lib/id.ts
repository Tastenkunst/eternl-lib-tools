// Only local, not security related
export const getRandomId      = () => ( Math.floor(Math.random() * 999999) + '-' + Math.floor(Math.random() * 999999) + '-' + Math.floor(Math.random() * 999999) )
export const getShortId       = () => ( Math.floor(Math.random() * 9999)   + '-' + Math.floor(Math.random() * 9999) )
