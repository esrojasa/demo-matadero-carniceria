import { corto, diasPara, enDias, hoy, mes, mesActual, suma } from './util.js'

// Tarifa ficticia de faena por animal (el valor real está por confirmar con el cliente).
export const TARIFA = 15000

export function faenaPorAbastero(faena, m) {
  const out = {}
  for (const a of faena) {
    if (m && mes(a.fecha) !== m) continue
    if (!a.abastero) continue
    const o = (out[a.abastero] ||= { n: 0, kg: 0 })
    o.n++
    o.kg += a.peso || 0
  }
  return out
}

export const saldoAbastero = (db, id) =>
  db.faena.filter((a) => a.abastero === id).length * TARIFA -
  suma(db.abonos.filter((b) => b.abastero === id))

// Lo que entra: ventas cobradas y abonos de abasteros.
export const entradas = (db) => [
  ...db.ventas.filter((v) => v.pagada).map((v) => ({ fecha: v.fechaPago || v.fecha, monto: v.total })),
  ...db.abonos.map((a) => ({ fecha: a.fecha, monto: a.monto })),
]

// Lo que sale: facturas pagadas, cheques cobrados y gastos fijos.
export const salidas = (db) => [
  ...db.facturas.filter((f) => f.estado === 'pagada').map((f) => ({ fecha: f.fechaPago, monto: f.monto })),
  ...db.cheques.filter((c) => c.cobrado).map((c) => ({ fecha: c.fechaCobro || c.fecha, monto: c.monto })),
  ...db.gastos.map((g) => ({ fecha: g.fecha, monto: g.monto })),
]

export function validar(faena) {
  const cuenta = {}
  faena.forEach((a) => {
    cuenta[a.diio] = (cuenta[a.diio] || 0) + 1
  })
  const m = new Map()
  for (const a of faena) {
    const p = []
    if (!a.abastero) p.push('Sin abastero')
    if (a.peso == null) p.push('Sin peso')
    if (![1, 2, 3].includes(Number(a.cg))) p.push('C/G fuera de 1–3')
    if (!/^152 \d{12}$/.test(a.diio)) p.push('DIIO mal formado')
    if (cuenta[a.diio] > 1) p.push('DIIO duplicado')
    if (p.length) m.set(a.id, p)
  }
  return m
}

export const cajaActual = (db) => {
  const m = mesActual()
  const delMes = (l) => suma(l.filter((x) => mes(x.fecha) === m))
  return db.saldoInicial + delMes(entradas(db)) - delMes(salidas(db))
}

// Saldo de caja día a día durante 30 días: sin ventas nuevas y con ventas promedio.
export function proyeccion(db) {
  const caja = cajaActual(db)
  const hace14 = enDias(-14)
  const promedio = suma(db.ventas.filter((v) => v.pagada && (v.fechaPago || v.fecha) > hace14 && (v.fechaPago || v.fecha) <= hoy()), (v) => v.total) / 12
  const mov = {}
  const poner = (f, monto) => {
    const k = f < hoy() ? hoy() : f
    mov[k] = (mov[k] || 0) - monto
  }
  db.facturas.filter((f) => f.estado === 'pendiente').forEach((f) => poner(f.vence, f.monto))
  db.cheques.filter((c) => !c.cobrado).forEach((c) => poner(c.fecha, c.monto))
  const dias = Array.from({ length: 31 }, (_, i) => enDias(i))
  dias.forEach((f) => {
    if (f.slice(8) === '01') mov[f] = (mov[f] || 0) - 1100000
    if (f.slice(8) === '05') mov[f] = (mov[f] || 0) - 3650000
  })
  let a = caja
  let b = caja
  const sin = []
  const con = []
  dias.forEach((f, i) => {
    const m = mov[f] || 0
    const hayVenta = new Date(f + 'T12:00:00').getDay() !== 0 && i > 0
    a += m
    b += m + (hayVenta ? promedio : 0)
    sin.push(Math.round(a))
    con.push(Math.round(b))
  })
  return { etiquetas: dias.map(corto), sin, con, minimo: Math.min(...sin), promedio }
}
