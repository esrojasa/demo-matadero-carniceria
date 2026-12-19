// Datos ficticios. Las fechas se calculan desde hoy para que la demo siempre se vea actual.
import { enDias, enMes, hoy, iso, mes, mesDesplazado } from './util.js'
import { TARIFA, faenaPorAbastero } from './calc.js'

export const ABASTEROS = [
  'Estancia Los Coigües', 'Agrícola Río Claro', 'Ganadera El Mirador', 'Hermanos Soto Ltda.',
  'Criadero La Vega', 'Sociedad Pampa Alta', 'Fundo San Gabriel', 'Ganadera Lago Verde',
  'Cabañas del Cerro', 'Agropecuaria Paine', 'Don Aurelio Reyes', 'Comercial Tehuelche',
]
export const CLIENTES = [
  'Restaurante El Fogón', 'Minimarket La Esquina', 'Cocinería Doña Rosa', 'Hotel Patagonia Sur',
  'Casino Los Pinos', 'Pizzería Don Luigi', 'Parrilla El Ñire', 'Panadería Trigal',
  'Almacén San Pedro', 'Cafetería Mirador',
]
export const PROVEEDORES = [
  'Frigorífico Los Andes', 'Avícola del Valle', 'Cecinas San José', 'Porcinos del Sur', 'Carbón y Leña El Roble',
]
export const PLANTAS = ['Cochrane', 'Bilbao']
export const ESPECIES = [
  ['corderos', 'Corderos'], ['vacuno', 'Vacuno V'], ['ovejas', 'Ovejas'], ['u', 'Cat. U'], ['cerdos', 'Cerdos'],
]
export const FAMILIAS = ['Vacuno', 'Cerdo', 'Pollo', 'Cecinas', 'Subproductos']
export const PRODUCTOS = [
  { nombre: 'Carne molida corriente', familia: 'Vacuno', precio: 6500 },
  { nombre: 'Posta paleta', familia: 'Vacuno', precio: 8900 },
  { nombre: 'Cazuela corriente', familia: 'Vacuno', precio: 6200 },
  { nombre: 'Sobrecostilla', familia: 'Vacuno', precio: 7900 },
  { nombre: 'Asado de tira', familia: 'Vacuno', precio: 9800 },
  { nombre: 'Lomo vetado', familia: 'Vacuno', precio: 13500 },
  { nombre: 'Pollo entero', familia: 'Pollo', precio: 3900 },
  { nombre: 'Pechuga de pollo', familia: 'Pollo', precio: 6900 },
  { nombre: 'Costillar de cerdo', familia: 'Cerdo', precio: 6800 },
  { nombre: 'Pulpa de cerdo', familia: 'Cerdo', precio: 7200 },
  { nombre: 'Longaniza', familia: 'Cecinas', precio: 6900 },
  { nombre: 'Chorizo parrillero', familia: 'Cecinas', precio: 7400 },
  { nombre: 'Chunchules y guata', familia: 'Subproductos', precio: 3200 },
]
export const CAJEROS = ['Rosa', 'Tomás', 'Ignacia']
export const PAGOS = ['efectivo', 'tarjeta', 'transferencia', 'crédito']

// clase, categoría, peso base, frecuencia, dientes posibles
const CLASES = [
  ['VQ', 'V', 250, 0.30, ['DLN', '2D']], ['VAQ', 'V', 255, 0.18, ['DLN', '2D']],
  ['NTO', 'N', 275, 0.16, ['2D', 'DLN']], ['VC', 'C', 275, 0.12, ['4D', '6D']],
  ['VV', 'U', 230, 0.08, ['8D', '8DN']], ['VJ', 'V', 265, 0.06, ['4D', '6D']],
  ['NOV', 'N', 255, 0.05, ['4D']], ['TR', 'U', 330, 0.03, ['8D', '4D']], ['TORO', 'U', 390, 0.02, ['8D']],
]

function prng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const dosDig = (n) => String(n).padStart(2, '0')
const elegir = (r, lista) => lista[Math.floor(r() * lista.length)]

export const pesoSimulado = (clase, r = Math.random) => {
  const base = (CLASES.find((c) => c[0] === clase) || CLASES[0])[2]
  return Math.round(base + (r() - 0.5) * 70)
}

// ---------- Faena ----------

const rupDe = (id) => `11.1.01.${String(200 + ((id * 137) % 2800)).padStart(4, '0')}`

export function animalesDelDia(fechaDia, r, corrInicial, importado = false) {
  const n = 14 + Math.floor(r() * 20)
  const k = 2 + Math.floor(r() * 3)
  const ids = []
  while (ids.length < k) {
    const id = Math.floor(Math.pow(r(), 1.6) * ABASTEROS.length) + 1
    if (!ids.includes(id)) ids.push(id)
  }
  const fmas = ids.map(() => String(50000 + Math.floor(r() * 900)))
  const out = []
  for (let i = 0; i < n; i++) {
    const g = Math.min(k - 1, Math.floor((i / n) * k))
    let x = r()
    const c = CLASES.find((c) => (x -= c[3]) < 0) || CLASES[0]
    out.push({
      id: `${fechaDia}-${corrInicial + i}`, fecha: fechaDia, corr: corrInicial + i,
      abastero: importado ? null : ids[g],
      diio: '152 0000' + String(22000000 + Math.floor(r() * 7000000)),
      fma: fmas[g], rup: rupDe(ids[g]),
      peso: importado ? null : pesoSimulado(c[0], r),
      dientes: elegir(r, c[4]), cg: 1 + Math.floor(r() * 3), clase: c[0], categoria: c[1],
    })
  }
  return out
}

// "Importa" la faena del día desde el sistema oficial: sin abastero ni peso.
export function importarFaenaDia(fechaDia, faenaActual) {
  const m = mes(fechaDia)
  const corr = Math.max(0, ...faenaActual.filter((a) => mes(a.fecha) === m).map((a) => a.corr)) + 1
  return animalesDelDia(fechaDia, Math.random, corr, true)
}

// ---------- Ventas ----------

export const itemDe = (p, kg) => ({
  producto: p.nombre, familia: p.familia, kg, monto: Math.round((p.precio * kg) / 10) * 10,
})

function itemsAzar(r, tipo) {
  const n = tipo === 'factura' ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2)
  const usados = new Set()
  const items = []
  while (items.length < n) {
    const p = PRODUCTOS[Math.floor(Math.pow(r(), 1.4) * PRODUCTOS.length)]
    if (usados.has(p.nombre)) continue
    usados.add(p.nombre)
    const kg = tipo === 'factura' ? 3 + Math.floor(r() * 13) / 2 : 1 + Math.floor(r() * 8) / 2
    items.push(itemDe(p, kg))
  }
  return items
}

export function ventaAzar(r, fechaV, hora, folios) {
  const tipo = r() < 0.25 ? 'factura' : 'boleta'
  const cliente = tipo === 'factura' ? CLIENTES[Math.floor(Math.pow(r(), 1.3) * CLIENTES.length)] : 'Mostrador'
  let pago
  if (tipo === 'factura') pago = r() < 0.65 ? 'crédito' : 'transferencia'
  else { const x = r(); pago = x < 0.5 ? 'efectivo' : x < 0.8 ? 'tarjeta' : 'transferencia' }
  const items = itemsAzar(r, tipo)
  const numero = folios[tipo]++
  const pagada = pago !== 'crédito'
  return {
    id: `v-${tipo}-${numero}`, fecha: fechaV, hora, tipo, numero, cliente, items,
    total: items.reduce((t, i) => t + i.monto, 0), pago,
    responsable: elegir(r, CAJEROS), pagada, fechaPago: pagada ? fechaV : null,
  }
}

export const siguientesFolios = (ventas) => ({
  boleta: Math.max(3000, ...ventas.filter((v) => v.tipo === 'boleta').map((v) => v.numero)) + 1,
  factura: Math.max(4000, ...ventas.filter((v) => v.tipo === 'factura').map((v) => v.numero)) + 1,
})

// ---------- Todo junto ----------

export function datosIniciales() {
  const r = prng(20261218)
  const hoyS = hoy()
  const d0 = new Date()
  const inicio = new Date(d0.getFullYear(), d0.getMonth() - 3, 1)

  // Faena: lunes, martes, jueves y sábado, sin incluir hoy (hoy se "importa" en la demo).
  const faena = []
  const corrPorMes = {}
  for (let d = new Date(inicio); iso(d) < hoyS; d.setDate(d.getDate() + 1)) {
    if (![1, 2, 4, 6].includes(d.getDay())) continue
    const f = iso(d)
    const corr = (corrPorMes[mes(f)] || 0) + 1
    const dia = animalesDelDia(f, r, corr)
    corrPorMes[mes(f)] = corr + dia.length - 1
    faena.push(...dia)
  }
  // Errores típicos del Excel, para que la validación tenga qué mostrar.
  const fechasFaena = [...new Set(faena.map((a) => a.fecha))]
  const ultimo = faena.filter((a) => a.fecha === fechasFaena.at(-1))
  ultimo[3].abastero = null
  ultimo[5].cg = 22
  ultimo[7].diio = ultimo[8].diio
  ultimo[9].diio = '24264071'
  faena.filter((a) => a.fecha === fechasFaena.at(-3))[2].peso = null

  // Cuadratura: guías por planta, mes pasado y actual.
  const guias = []
  const kgPor = { corderos: 8, vacuno: 245, ovejas: 18, u: 400, cerdos: 75 }
  PLANTAS.forEach((planta, pi) => {
    let n = 15600 + pi * 3
    for (let d = new Date(d0.getFullYear(), d0.getMonth() - 1, 1); iso(d) <= hoyS; d.setDate(d.getDate() + 1)) {
      if (r() > 0.5) continue
      const x = r()
      const esp = x < 0.4 ? 'corderos' : x < 0.7 ? 'vacuno' : x < 0.88 ? 'ovejas' : x < 0.95 ? 'u' : 'cerdos'
      const cant = { corderos: 10 + Math.floor(r() * 31), vacuno: 2 + Math.floor(r() * 6), ovejas: 8 + Math.floor(r() * 13), u: 1 + Math.floor(r() * 2), cerdos: 1 + Math.floor(r() * 4) }[esp]
      const kg = Math.round(cant * kgPor[esp] * (esp === 'vacuno' || esp === 'u' ? 0.95 + r() * 0.1 : 1))
      guias.push({ id: `g-${planta}-${n}`, planta, fecha: iso(d), guia: (n += 2), esp, n: cant, kg })
    }
  })
  const mesPasado = mesDesplazado(-1)
  const facturasMatadero = PLANTAS.map((planta, pi) => {
    const lineas = {}
    ESPECIES.forEach(([e]) => {
      const g = guias.filter((x) => x.planta === planta && mes(x.fecha) === mesPasado && x.esp === e)
      lineas[e] = [g.reduce((t, x) => t + x.n, 0), g.reduce((t, x) => t + x.kg, 0)]
    })
    if (planta === 'Bilbao') { lineas.vacuno[1] += 945; lineas.ovejas[0] -= 2 }
    return { id: `fm-${planta}`, mes: mesPasado, planta, numero: 1872 + pi, lineas }
  })

  // Ventas de la carnicería
  const ventas = []
  const folios = { boleta: 3000, factura: 4000 }
  const ahora = new Date()
  for (let d = new Date(inicio); iso(d) <= hoyS; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0) continue
    const f = iso(d)
    const esHoy = f === hoyS
    const n = esHoy ? 5 : 8 + Math.floor(r() * 6)
    const hMax = esHoy ? Math.min(19, Math.max(9, ahora.getHours())) : 19
    const edad = Math.round((new Date(hoyS) - new Date(f)) / 86400000)
    for (let i = 0; i < n; i++) {
      const hora = `${dosDig(9 + Math.floor(r() * (hMax - 8)))}:${dosDig(Math.floor(r() * 60))}`
      const v = ventaAzar(r, f, hora, folios)
      if (v.pago === 'crédito') {
        const quedan = edad > 60 ? 0.05 : edad > 28 ? 0.1 : 1
        v.pagada = r() >= quedan
        v.fechaPago = v.pagada ? enDias(10 + Math.floor(r() * 15), f) : null
      }
      ventas.push(v)
    }
  }
  ventas.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))

  // Cierres de caja de los últimos días
  const cierres = [...new Set(ventas.map((v) => v.fecha))].filter((f) => f < hoyS).slice(-5).map((f) => {
    const del = ventas.filter((v) => v.fecha === f)
    return {
      id: `c-${f}`, fecha: f, hora: '19:40',
      total: del.reduce((t, v) => t + v.total, 0),
      efectivo: del.filter((v) => v.pago === 'efectivo').reduce((t, v) => t + v.total, 0),
    }
  })

  // Abonos de abasteros: pagan el mes siguiente; dos abasteros quedan debiendo.
  const abonos = []
  for (let k = 3; k >= 1; k--) {
    const m = mesDesplazado(-k)
    const por = faenaPorAbastero(faena, m)
    ABASTEROS.forEach((_, i) => {
      const id = i + 1
      if (!por[id]) return
      const total = por[id].n * TARIFA
      const parcial = k === 1 && (id === 4 || id === 8)
      const fecha = enMes(k - 1, 20)
      abonos.push({
        id: `ab-${m}-${id}`, abastero: id, fecha, concepto: `Faena ${m}`,
        monto: parcial ? Math.round((total * 0.5) / 1000) * 1000 : total,
      })
    })
  }

  // Finanzas: facturas de proveedores, cheques y gastos fijos
  const facturas = []
  for (let atras = 5; atras >= 1; atras--) {
    PROVEEDORES.forEach((proveedor, p) => {
      const monto = Math.round((1.6 * (420000 + ((p * 97000 + atras * 53000) % 380000))) / 1000) * 1000
      facturas.push({
        id: `f-${atras}-${p}`, proveedor, numero: String(1000 + atras * 10 + p), monto,
        fecha: enMes(atras, 4 + p * 4), vence: enMes(atras, 20), estado: 'pagada', fechaPago: enMes(atras, 20),
      })
    })
  }
  ;[[0, 1368600, 'pagada'], [2, 437000, 'pagada']].forEach(([p, monto, estado], i) => {
    facturas.push({
      id: `f-pag-${i}`, proveedor: PROVEEDORES[p], numero: String(2100 + i), monto,
      fecha: enMes(1, 25), vence: enMes(0, 2), estado, fechaPago: enMes(0, 2 + i),
    })
  })
  ;[[0, 1368600, -12, -2], [1, 905800, -9, 3], [2, 437000, -6, 8], [3, 1834000, -4, 19], [4, 752800, -2, 34], [0, 1058000, -1, 45]]
    .forEach(([p, monto, emitida, vence], i) => {
      facturas.push({
        id: `f-ab-${i}`, proveedor: PROVEEDORES[p], numero: String(2200 + i), monto,
        fecha: enDias(emitida), vence: enDias(vence), estado: 'pendiente',
      })
    })

  const cheques = [
    ['004521', PROVEEDORES[1], 770000, 2], ['004522', PROVEEDORES[3], 1280000, 6],
    ['004523', 'Arriendo local', 1100000, 15], ['004524', PROVEEDORES[0], 1424000, 33],
  ].map(([numero, destinatario, monto, dias]) => ({
    id: `ch-${numero}`, numero, destinatario, monto, fecha: enDias(dias), cobrado: false,
  }))
  cheques.push({ id: 'ch-004519', numero: '004519', destinatario: PROVEEDORES[4], monto: 950000, fecha: enMes(0, 1), cobrado: true, fechaCobro: enMes(0, 1) })

  const gastos = []
  for (let k = 3; k >= 0; k--) {
    gastos.push(
      { id: `g1-${k}`, fecha: enMes(k, 1), concepto: 'Arriendo local', monto: 1100000 },
      { id: `g2-${k}`, fecha: enMes(k, 5), concepto: 'Sueldos', monto: 3200000 + ((k * 61000) % 150000) },
      { id: `g3-${k}`, fecha: enMes(k, 5), concepto: 'Luz, agua y gas', monto: 410000 + ((k * 37000) % 90000) },
    )
  }
  // Cobros de faena de meses anteriores a los de la demo (sin abastero asociado)
  abonos.push({ id: 'ab-ant', abastero: 0, fecha: enMes(3, 20), concepto: 'Faena período anterior', monto: 6240000 })

  return {
    saldoInicial: 8000000, ventas, faena, guias, facturasMatadero, abonos, cierres,
    viajes: generarViajes(), facturas, cheques, gastos, historico: { [mesDesplazado(-5)]: 11200000, [mesDesplazado(-4)]: 11900000 },
  }
}

// ---------------------------------------------------------------- Reparto (camiones y rutas)
export const CAMIONES = [
  { id: 1, nombre: 'Camión 1', patente: 'LKTR-42', modelo: 'Hyundai HD65', capacidad: 3000, chofer: 'Mauricio Soto' },
  { id: 2, nombre: 'Camión 2', patente: 'PBVD-18', modelo: 'Chevrolet NHR', capacidad: 1800, chofer: 'Jorge Peña' },
  { id: 3, nombre: 'Furgón 3', patente: 'HXSL-07', modelo: 'Kia Frontier', capacidad: 1200, chofer: 'Ricardo Vera' },
]
// Ubicaciones ficticias situadas en Coyhaique (solo para la demo)
export const ORIGEN = { nombre: 'Planta y carnicería', lat: -45.5872, lng: -72.0705 }
export const DESTINOS = [
  { cliente: 'Restaurante El Fogón', direccion: 'Av. Los Carrera 1250', sector: 'Centro', lat: -45.5712, lng: -72.0662 },
  { cliente: 'Minimarket La Esquina', direccion: 'Pasaje Los Arrayanes 340', sector: 'Villa Norte', lat: -45.556, lng: -72.072 },
  { cliente: 'Cocinería Doña Rosa', direccion: 'Calle Prat 88', sector: 'Centro', lat: -45.5725, lng: -72.069 },
  { cliente: 'Hotel Patagonia Sur', direccion: 'Costanera 2100', sector: 'Costanera', lat: -45.565, lng: -72.05 },
  { cliente: 'Casino Los Pinos', direccion: 'Ruta 7 km 4', sector: 'Salida norte', lat: -45.544, lng: -72.06 },
  { cliente: 'Pizzería Don Luigi', direccion: 'Mackay 560', sector: 'Centro', lat: -45.5735, lng: -72.065 },
  { cliente: 'Parrilla El Ñire', direccion: 'Camino al Lago 1800', sector: 'Lago', lat: -45.556, lng: -72.03 },
  { cliente: 'Panadería Trigal', direccion: 'Av. Industrial 920', sector: 'Industrial', lat: -45.583, lng: -72.082 },
  { cliente: 'Almacén San Pedro', direccion: 'Población San Pedro, pasaje 5', sector: 'Poniente', lat: -45.569, lng: -72.087 },
  { cliente: 'Cafetería Mirador', direccion: 'Subida al Mirador s/n', sector: 'Mirador', lat: -45.578, lng: -72.054 },
]
const RUTAS = [
  { nombre: 'Ruta Norte', salida: '07:30', clientes: [1, 4, 6] },
  { nombre: 'Centro y costanera', salida: '08:15', clientes: [0, 2, 5, 3] },
  { nombre: 'Poniente e industrial', salida: '09:00', clientes: [8, 7] },
  { nombre: 'Lago y Mirador', salida: '10:30', clientes: [6, 9] },
]
const sumarMin = (h, m) => {
  const t = Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) + m
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

export function generarViajes() {
  const r = prng(777)
  const viajes = []
  for (let d = -6; d <= 3; d++) {
    const f = enDias(d)
    if (new Date(f + 'T12:00:00').getDay() === 0) continue
    const rutas = [0, 1, 2].map((i) => RUTAS[(Math.abs(d) + i) % RUTAS.length])
    rutas.forEach((ruta, i) => {
      const estadoDia = d < 0 ? 'completado' : d > 0 ? 'programado' : ['completado', 'en ruta', 'programado'][i]
      const paradas = ruta.clientes.map((c, k) => ({
        id: `p-${f}-${i}-${k}`, cliente: DESTINOS[c].cliente, kg: 40 + Math.round(r() * 180),
        eta: sumarMin(ruta.salida, 25 * (k + 1) + Math.round(r() * 10)),
        entregada: estadoDia === 'completado' || (estadoDia === 'en ruta' && k < 1),
      }))
      viajes.push({ id: `v-${f}-${i}`, fecha: f, camion: i + 1, ruta: ruta.nombre, salida: ruta.salida, estado: estadoDia, paradas })
    })
  }
  return viajes
}
