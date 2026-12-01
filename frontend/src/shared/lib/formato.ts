const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const pct = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 })

export const fmtNum = (x: number | null | undefined, decimales = 1) =>
  x == null ? '—' : new Intl.NumberFormat('es-CO', { maximumFractionDigits: decimales }).format(x)
export const fmtPesos = (x: number | null | undefined) => (x == null ? '—' : pesos.format(x))
export const fmtPct = (x: number | null | undefined) => (x == null ? '—' : pct.format(x))
export const fmt = (x: number | null | undefined) => (x == null ? '—' : numero.format(x))
