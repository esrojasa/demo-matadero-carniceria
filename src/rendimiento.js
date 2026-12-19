// Despiece de una canal de vacuno (datos de ejemplo para la demo; el porcentaje es sobre el peso de la canal)
export const CORTES = [
  { id: 1, nombre: 'Palanqueta', pct: 2.0, precio: 7500 },
  { id: 2, nombre: 'Huachalomo', pct: 6.0, precio: 6900 },
  { id: 3, nombre: 'Choclillo', pct: 3.0, precio: 6500 },
  { id: 4, nombre: 'Plateada', pct: 4.5, precio: 8500 },
  { id: 5, nombre: 'Osobuco', pct: 3.5, precio: 6200 },
  { id: 6, nombre: 'Lomo vetado', pct: 5.5, precio: 11500 },
  { id: 7, nombre: 'Sobrecostilla', pct: 3.0, precio: 7200 },
  { id: 8, nombre: 'Asado de tira', pct: 12.0, precio: 9500 },
  { id: 9, nombre: 'Tapabarriga', pct: 4.0, precio: 5900 },
  { id: 10, nombre: 'Lomo liso', pct: 3.8, precio: 10500 },
  { id: 11, nombre: 'Filete', pct: 2.2, precio: 14500 },
  { id: 12, nombre: 'Posta negra', pct: 6.0, precio: 8200 },
  { id: 13, nombre: 'Punta de ganso', pct: 3.5, precio: 8900 },
  { id: 14, nombre: 'Ganso', pct: 3.8, precio: 7800 },
  { id: 15, nombre: 'Posta rosada', pct: 5.5, precio: 8200 },
]
export const PRECIO_MOLIDA = 5200
export const PRECIO_HUESO = 400
export const PRECIO_GRASA = 300

// Cuánto cambia el rendimiento de los cortes según la clase del animal
const FACTOR = { VQ: 1, VAQ: 1.01, NTO: 1.03, VC: 0.94, VV: 0.96, VJ: 1, NOV: 1.02, TR: 0.97, TORO: 1.0 }
export const factorClase = (c) => FACTOR[c] ?? 1

export function despiece(clase, canal) {
  const f = factorClase(clase)
  const filas = CORTES.map((c) => {
    const pct = c.pct * f
    const kg = (canal * pct) / 100
    return { ...c, pct, kg, valor: kg * c.precio }
  })
  const hueso = 13
  const grasa = clase === 'VC' ? 8 : 6
  const merma = 2.7
  const pctCortes = filas.reduce((t, x) => t + x.pct, 0)
  const molida = 100 - pctCortes - hueso - grasa - merma
  const kgDe = (p) => (canal * p) / 100
  const extras = [
    { nombre: 'Carne para molida', pct: molida, kg: kgDe(molida), valor: kgDe(molida) * PRECIO_MOLIDA },
    { nombre: 'Hueso', pct: hueso, kg: kgDe(hueso), valor: kgDe(hueso) * PRECIO_HUESO },
    { nombre: 'Grasa y recortes', pct: grasa, kg: kgDe(grasa), valor: kgDe(grasa) * PRECIO_GRASA },
    { nombre: 'Merma (agua y pérdidas)', pct: merma, kg: kgDe(merma), valor: 0 },
  ]
  const valorTotal = filas.reduce((t, x) => t + x.valor, 0) + extras.reduce((t, x) => t + x.valor, 0)
  return { filas, extras, comercial: pctCortes + molida, valorTotal }
}
