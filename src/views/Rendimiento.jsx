import { useState } from 'react'
import { C, Kpi, Dona } from '../charts.jsx'
import { ABASTEROS } from '../data.js'
import { CORTES, despiece } from '../rendimiento.js'
import { Tabla } from '../ui.jsx'
import { clp, enDias, num, suma } from '../util.js'

const CLASES = ['VQ', 'VAQ', 'NTO', 'VC', 'VV', 'VJ', 'NOV', 'TR', 'TORO']
const CUERPO = 'M130 100 C190 80 300 84 400 88 C450 90 500 98 530 128 C545 160 538 200 515 216 L470 222 C440 226 400 226 370 222 C320 226 260 226 215 222 L160 218 C135 204 118 160 130 100 Z'

// Zonas del dibujo, recortadas a la silueta. Cada una corresponde al corte con el mismo id.
const ZONAS = {
  1: '112,90 195,86 205,150 118,162',
  2: '195,86 285,88 285,140 205,150',
  3: '205,150 285,140 285,200 198,200',
  4: '118,162 205,150 198,200 218,232 118,232',
  5: '196,200 258,200 258,320 196,320',
  6: '285,88 392,88 392,112 285,112',
  7: '285,112 392,112 392,140 285,140',
  8: '285,140 392,140 392,192 285,200',
  9: '285,200 392,192 392,232 285,232',
  10: '392,88 445,88 445,112 392,112',
  11: '392,112 465,112 465,140 392,140',
  12: '392,140 465,140 465,232 392,232',
  13: '445,88 545,88 545,128 465,128 465,112 445,112',
  14: '465,128 545,128 545,168 465,168',
  15: '465,168 545,168 545,232 465,232',
}
const CENTRO = {
  1: [155, 122], 2: [240, 116], 3: [243, 172], 4: [165, 200], 5: [228, 258], 6: [338, 100], 7: [338, 126], 8: [338, 166],
  9: [338, 214], 10: [418, 100], 11: [428, 127], 12: [428, 188], 13: [500, 108], 14: [505, 148], 15: [505, 200],
}

function Vaca({ filas, sel, setSel }) {
  const precios = CORTES.map((c) => c.precio)
  const min = Math.min(...precios), max = Math.max(...precios)
  const tono = (p) => 0.18 + 0.78 * ((p - min) / (max - min))
  return (
    <svg viewBox="0 0 620 330" className="vaca" role="img" aria-label="Dibujo de una res con sus cortes">
      <defs>
        <clipPath id="recorte-vaca">
          <path d={CUERPO} />
          <rect x="196" y="215" width="62" height="95" rx="6" />
          <rect x="452" y="215" width="70" height="95" rx="6" />
        </clipPath>
      </defs>
      {/* cabeza, cola y patas */}
      <path d="M132 100 L96 104 C58 112 38 142 44 170 L58 182 C82 186 108 172 128 150 Z" fill="#e9dfd3" stroke="#8d7f72" strokeWidth="2" />
      <path d="M108 100 L96 74 L116 90 Z" fill="#f5efe6" stroke="#8d7f72" strokeWidth="2" />
      <circle cx="82" cy="126" r="4" fill="#3a2f2a" />
      <ellipse cx="50" cy="170" rx="9" ry="6" fill="#d8c9b8" />
      <path d="M534 130 C556 150 556 190 548 226" fill="none" stroke="#8d7f72" strokeWidth="5" strokeLinecap="round" />
      <path d="M548 226 l-6 22 l12 0 z" fill="#3a2f2a" />
      <rect x="198" y="214" width="26" height="96" rx="6" fill="#e9dfd3" stroke="#8d7f72" strokeWidth="2" />
      <rect x="232" y="214" width="26" height="92" rx="6" fill="#e9dfd3" stroke="#8d7f72" strokeWidth="2" />
      <rect x="454" y="214" width="28" height="96" rx="6" fill="#e9dfd3" stroke="#8d7f72" strokeWidth="2" />
      <rect x="490" y="214" width="28" height="92" rx="6" fill="#e9dfd3" stroke="#8d7f72" strokeWidth="2" />
      <g fill="#3a2f2a"><rect x="198" y="304" width="26" height="8" rx="3" /><rect x="232" y="300" width="26" height="8" rx="3" /><rect x="454" y="304" width="28" height="8" rx="3" /><rect x="490" y="300" width="28" height="8" rx="3" /></g>
      <path d={CUERPO} fill="#f3ece3" />
      <g clipPath="url(#recorte-vaca)">
        {filas.map((f) => (
          <polygon
            key={f.id} points={ZONAS[f.id]} fill={C.vino} fillOpacity={tono(f.precio)}
            stroke="#fff" strokeWidth={sel === f.id ? 0 : 2.5} className={`zona ${sel === f.id ? 'zona-sel' : ''}`}
            onClick={() => setSel(f.id)} onMouseEnter={() => setSel(f.id)}
          />
        ))}
        <polygon points="440,226 524,226 524,320 440,320" fill={C.vino} fillOpacity={tono(filas[4].precio)} stroke="#fff" strokeWidth="2.5" className="zona" onClick={() => setSel(5)} onMouseEnter={() => setSel(5)} />
      </g>
      <path d={CUERPO} fill="none" stroke="#6b5d52" strokeWidth="2.5" pointerEvents="none" />
      {sel && <polygon points={ZONAS[sel]} fill="none" stroke="#1d1416" strokeWidth="3" clipPath="url(#recorte-vaca)" pointerEvents="none" />}
      {filas.map((f) => (
        <g key={f.id} pointerEvents="none">
          <circle cx={CENTRO[f.id][0]} cy={CENTRO[f.id][1]} r="9.5" fill="#fff" stroke="#1d1416" strokeWidth="1.2" />
          <text x={CENTRO[f.id][0]} y={CENTRO[f.id][1] + 3.8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1d1416">{f.id}</text>
        </g>
      ))}
    </svg>
  )
}

export function Rendimiento({ db }) {
  const [clase, setClase] = useState('VQ')
  const delaClase = db.faena.filter((a) => a.clase === clase && a.peso)
  const prom = delaClase.length ? Math.round(suma(delaClase, (a) => a.peso) / delaClase.length) : 260
  const [canalManual, setCanal] = useState(null)
  const [costo, setCosto] = useState(5200)
  const [sel, setSel] = useState(6)
  const canal = canalManual ?? prom

  const d = despiece(clase, canal)
  const actual = d.filas.find((f) => f.id === sel)
  const cortesKg = suma(d.filas, (f) => f.kg)
  const margen = d.valorTotal - costo * canal

  const donaItems = [
    { nombre: 'Cortes', valor: cortesKg, color: C.vino },
    ...d.extras.map((x, i) => ({ nombre: x.nombre.split(' (')[0], valor: x.kg, color: [C.ocre, C.verde, C.azul, C.gris][i] })),
  ]

  // Rendimiento por abastero: con la mezcla real de clases y pesos de los últimos 90 días
  const desde = enDias(-90)
  const abasteros = ABASTEROS.map((nombre, i) => {
    const l = db.faena.filter((a) => a.abastero === i + 1 && a.peso && a.fecha >= desde)
    if (!l.length) return null
    const res = l.map((a) => despiece(a.clase, a.peso))
    const kg = suma(l, (a) => a.peso)
    const valor = suma(res, (r) => r.valorTotal)
    return { nombre, n: l.length, prom: kg / l.length, comercial: suma(res.map((r, k) => r.comercial * l[k].peso), (x) => x) / kg, valor: valor / l.length, porKg: valor / kg }
  }).filter(Boolean).sort((a, b) => b.porKg - a.porKg)

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Peso de la canal" valor={canal} formato={(n) => `${num(n)} kg`} nota={`clase ${clase}`} />
        <Kpi titulo="Rendimiento comercial" valor={d.comercial} formato={(n) => `${n.toFixed(1)}%`} nota="carne vendible sobre la canal" />
        <Kpi titulo="Valor de la canal despiezada" valor={d.valorTotal} nota={`${clp(d.valorTotal / canal)} por kg de canal`} />
        <Kpi destacado titulo="Margen bruto estimado" valor={margen} nota={`con costo de ${clp(costo)} por kg de canal`} />
      </div>

      <section>
        <div className="barra-titulo">
          <h2>Despiece de la canal</h2>
          <small>Cada corte se pinta según su precio por kilo: más oscuro, más caro.</small>
        </div>
        <div className="vaca-caja">
          <div>
            <Vaca filas={d.filas} sel={sel} setSel={setSel} />
            <div className="escala"><span>$ por kg:</span><i /><small>{clp(Math.min(...CORTES.map((c) => c.precio)))}</small><small>→</small><small>{clp(Math.max(...CORTES.map((c) => c.precio)))}</small></div>
          </div>
          <div className="vaca-lado">
            <div className="ficha-corte">
              <small>Corte seleccionado</small>
              <h3><span className="num-corte">{actual.id}</span> {actual.nombre}</h3>
              <dl>
                <div><dt>Rinde</dt><dd>{actual.pct.toFixed(1)}% de la canal</dd></div>
                <div><dt>Kilos</dt><dd>{actual.kg.toFixed(1)} kg</dd></div>
                <div><dt>Precio</dt><dd>{clp(actual.precio)} / kg</dd></div>
                <div><dt>Aporta</dt><dd>{clp(actual.valor)}</dd></div>
              </dl>
            </div>
            <div className="controles">
              <label>Clase del animal
                <select value={clase} onChange={(e) => { setClase(e.target.value); setCanal(null) }}>{CLASES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
              <label>Peso de la canal (kg)
                <input type="number" min="100" max="500" value={canal} onChange={(e) => setCanal(Number(e.target.value) || 0)} />
              </label>
              <label>Costo por kg de canal
                <input type="number" min="0" step="100" value={costo} onChange={(e) => setCosto(Number(e.target.value) || 0)} />
              </label>
              <small>El peso inicial es el promedio real de la clase {clase} en tu faena ({num(prom)} kg).</small>
            </div>
          </div>
        </div>
      </section>

      <div className="columnas">
        <section>
          <h2>¿Dónde va el peso de la canal?</h2>
          <Dona items={donaItems} formato={(n) => `${n.toFixed(1)} kg`} centro={`${d.comercial.toFixed(0)}%`} subcentro="vendible" />
        </section>
        <section>
          <h2>Cortes que más aportan</h2>
          <ul className="cortes">
            {[...d.filas].sort((a, b) => b.valor - a.valor).slice(0, 6).map((f) => (
              <li key={f.id} onClick={() => setSel(f.id)} style={{ cursor: 'pointer' }}>
                <span>{f.id}. {f.nombre}</span>
                <div><i style={{ width: `${(f.valor / Math.max(...d.filas.map((x) => x.valor))) * 100}%` }} /></div>
                <b>{Math.round((f.valor / d.valorTotal) * 100)}%</b>
                <small>{clp(f.valor)}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <h2>Detalle por corte</h2>
        <Tabla clase="der3" exportar={`despiece-${clase}`} columnas={['N°', 'Corte', '% de la canal', 'Kilos', 'Precio por kg', 'Valor', '% del valor']}>
          {d.filas.map((f) => (
            <tr key={f.id} className={f.id === sel ? 'fila-sel' : ''} onClick={() => setSel(f.id)}>
              <td>{f.id}</td><td><b>{f.nombre}</b></td><td className="num">{f.pct.toFixed(1)}%</td><td className="num">{f.kg.toFixed(1)}</td>
              <td className="num">{clp(f.precio)}</td><td className="num">{clp(f.valor)}</td><td className="num">{((f.valor / d.valorTotal) * 100).toFixed(1)}%</td>
            </tr>
          ))}
          {d.extras.map((x) => (
            <tr key={x.nombre}><td></td><td>{x.nombre}</td><td className="num">{x.pct.toFixed(1)}%</td><td className="num">{x.kg.toFixed(1)}</td><td className="num">—</td><td className="num">{clp(x.valor)}</td><td className="num">{((x.valor / d.valorTotal) * 100).toFixed(1)}%</td></tr>
          ))}
          <tr className="total"><td></td><td>Total</td><td className="num">100%</td><td className="num">{num(canal)}</td><td></td><td className="num">{clp(d.valorTotal)}</td><td className="num">100%</td></tr>
        </Tabla>
        <p className="nota">Porcentajes y precios de ejemplo. En el sistema real se ajustan con los rendimientos y la lista de precios de tu carnicería.</p>
      </section>

      <section>
        <h2>Rendimiento por abastero</h2>
        <small>Últimos 90 días, con la mezcla real de clases y pesos de cada proveedor. Sirve para saber a quién conviene comprarle.</small>
        <Tabla clase="der2" exportar="rendimiento-abasteros" columnas={['Abastero', 'Animales', 'Canal promedio', 'Rendimiento comercial', 'Valor por animal', 'Valor por kg de canal']}>
          {abasteros.map((a, i) => (
            <tr key={a.nombre}>
              <td>{i === 0 && <span className="chip verde">Mejor</span>} {a.nombre}</td>
              <td className="num">{a.n}</td><td className="num">{num(a.prom)} kg</td>
              <td className="num">{a.comercial.toFixed(1)}%</td><td className="num">{clp(a.valor)}</td><td className="num"><b>{clp(a.porKg)}</b></td>
            </tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}
