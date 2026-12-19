const pad = (n) => String(n).padStart(2, '0')

export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoy = () => iso(new Date())

export const enDias = (n, base) => {
  const d = base ? new Date(base + 'T12:00:00') : new Date()
  d.setDate(d.getDate() + n)
  return iso(d)
}

// Día `dia` del mes que está `atras` meses antes del actual, sin pasarse de hoy.
export const enMes = (atras, dia) => {
  const d = new Date()
  const f = iso(new Date(d.getFullYear(), d.getMonth() - atras, dia))
  return f > hoy() ? hoy() : f
}

export const mesDesplazado = (k) => {
  const d = new Date()
  const x = new Date(d.getFullYear(), d.getMonth() + k, 1)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`
}
export const mesActual = () => mesDesplazado(0)

const fmtClp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
export const clp = (n) => (n < 0 ? '-' : '') + fmtClp.format(Math.abs(n))
export const num = (n) => new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(n)

export const fecha = (s) => (s ? s.split('-').reverse().join('-') : '')
export const mes = (s) => s.slice(0, 7)

export const nombreMes = (clave) => {
  const [a, m] = clave.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('es-CL', { month: 'short', year: '2-digit' })
}
export const nombreMesLargo = (clave) => {
  const [a, m] = clave.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
}
export const diaCorto = (s) =>
  new Date(s + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'short', day: '2-digit', month: '2-digit' })

export const suma = (lista, f = (x) => x.monto) => lista.reduce((t, x) => t + f(x), 0)
export const nuevoId = () => Date.now() + Math.random()
export const diasPara = (s) => Math.round((new Date(s) - new Date(hoy())) / 86400000)
export const horaAhora = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const compacto = (n) => {
  const a = Math.abs(n)
  if (a >= 1e6) return `${(n / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 1 })} M`
  if (a >= 1e3) return `${Math.round(n / 1e3)} mil`
  return String(Math.round(n))
}
export const variacion = (actual, previo) => (previo ? (actual - previo) / previo : null)
export const lunes = (s) => {
  const d = new Date(s + 'T12:00:00')
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return iso(d)
}
export const corto = (s) => s.slice(8) + '/' + s.slice(5, 7)

// ---- Período global (filtro de los paneles) ----
export const PERIODOS = [['mes', 'Mes en curso'], ['7', '7 días'], ['30', '30 días']]
export function periodoDe(id) {
  if (id === '7' || id === '30') {
    const n = Number(id)
    return { id, nombre: `Últimos ${n} días`, vs: `vs. ${n} días anteriores`, a: [enDias(-(n - 1)), hoy()], p: [enDias(-(2 * n - 1)), enDias(-n)] }
  }
  const pm = mesDesplazado(-1)
  return { id: 'mes', nombre: 'Mes en curso', vs: 'vs. mismo período mes anterior', a: [`${mesActual()}-01`, hoy()], p: [`${pm}-01`, `${pm}-${hoy().slice(8)}`] }
}
export const enPeriodo = (f, r) => f >= r[0] && f <= r[1]

// ---- Exportar a CSV (separador ; para que Excel en español lo abra bien) ----
export function descargarCSV(columnas, filas, nombre) {
  const celda = (c) => {
    let t = String(c ?? '').replace(/\s+/g, ' ').trim()
    if (/^-?\$\s?[\d.]+$/.test(t)) t = String(Number(t.replace(/[^\d-]/g, '')))
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  const texto = [columnas, ...filas].map((f) => f.map(celda).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nombre.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')}-${hoy()}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
