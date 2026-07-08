const base = import.meta.env.BASE_URL || '/'
const normalizedBase = base.endsWith('/') ? base : base + '/'

export const logoUrl = `${normalizedBase}nnn.svg`
