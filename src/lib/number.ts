export const isNumber         = (n: unknown): n is number => typeof n === 'number' && !Number.isNaN(n)
