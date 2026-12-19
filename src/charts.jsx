import { useEffect, useState } from 'react'
import { Cifra } from './ui.jsx'
import { clp, compacto, descargarCSV } from './util.js'

// Paleta categórica validada (claro, superficie #fff). El gris es solo para "Otras".
export function useMovil() {
  const [m, setM] = useState(() => window.innerWidth < 700)
  useEffect(() => {
    const f = () => setM(window.innerWidth < 700)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return m
}

export const C = { vino: '#a4161a', ocre: '#c98a1b', verde: '#009aa3', azul: '#3b5bdb', gris: '#b9b2ab' }
export const SERIE = [C.vino, C.ocre, C.verde, C.azul]

function escala(max) {
  if (max <= 0) return { tope: 1, ticks: [0, 1] }
  const exp = Math.pow(10, Math.floor(Math.log10(max)))
  const f = max / exp
  const paso = (f <= 1 ? 0.25 : f <= 2 ? 0.5 : f <= 5 ? 1 : 2) * exp
  const tope = Math.ceil(max / paso) * paso
  const ticks = []
  for (let v = 0; v <= tope + 1e-9; v += paso) ticks.push(v)
  return { tope, ticks }
}

const M = { i: 54, d: 10, s: 12, b: 26 }

function barraPath(x, y, w, h, r = 4) {
  if (h <= 0) return ''
  const rr = Math.min(r, h, w / 2)
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}

function Leyenda({ series }) {
  if (series.length < 2) return null
  return (
    <div className="leyenda">
      {series.map((s) => <span key={s.k}><i style={{ background: s.color }} />{s.nombre}</span>)}
    </div>
  )
}

function Globo({ izq, titulo, filas }) {
  return (
    <div className="globo-g" style={{ left: `${Math.min(Math.max(izq, 12), 88)}%` }}>
      <b>{titulo}</b>
      {filas.map((f) => (
        <span key={f.nombre}>{f.color && <i style={{ background: f.color }} />}{f.nombre}: <b>{f.texto}</b></span>
      ))}
    </div>
  )
}

// datos: [{ etiqueta, valores: { clave: número } }]
export function Barras({ datos, series, apilado = false, formato = clp, alto = 230, cada: cada0 = 1, ancho: ancho0 }) {
  const movil = useMovil()
  const W = ancho0 ? (movil ? Math.min(ancho0, 340) : ancho0) : movil ? 340 : 680
  const cada = movil && !ancho0 ? Math.ceil(cada0 * 1.8) : cada0
  const [h, setH] = useState(null)
  const H = alto
  const plotW = W - M.i - M.d
  const plotH = H - M.s - M.b
  const totales = datos.map((d) => (apilado ? series.reduce((t, s) => t + (d.valores[s.k] || 0), 0) : Math.max(0, ...series.map((s) => d.valores[s.k] || 0))))
  const { tope, ticks } = escala(Math.max(0, ...totales))
  const gw = plotW / Math.max(1, datos.length)
  const bw = apilado ? Math.min(30, gw * 0.62) : Math.min(24, (gw * 0.72) / series.length)
  const y = (v) => M.s + plotH - (v / tope) * plotH

  return (
    <div className="grafico-g" onMouseLeave={() => setH(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfico de barras">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.i} x2={W - M.d} y1={y(t)} y2={y(t)} className="rejilla" />
            <text x={M.i - 8} y={y(t) + 4} textAnchor="end" className="eje">{compacto(t)}</text>
          </g>
        ))}
        {datos.map((d, i) => {
          const x0 = M.i + i * gw
          let acum = 0
          return (
            <g key={i} opacity={h === null || h === i ? 1 : 0.55}>
              {series.map((s, j) => {
                const v = d.valores[s.k] || 0
                const hh = (v / tope) * plotH
                if (apilado) {
                  const yy = y(acum + v)
                  acum += v
                  return <path key={s.k} d={barraPath(x0 + (gw - bw) / 2, yy, bw, hh, j === series.length - 1 ? 4 : 0)} fill={s.color} stroke="#fff" strokeWidth="1.5" />
                }
                const gx = x0 + (gw - bw * series.length) / 2 + j * bw
                return <path key={s.k} d={barraPath(gx, y(v), bw - 2, hh)} fill={s.color} />
              })}
              {i % cada === 0 && <text x={x0 + gw / 2} y={H - 8} textAnchor="middle" className="eje">{d.etiqueta}</text>}
              <rect x={x0} y={M.s} width={gw} height={plotH} fill="transparent" onMouseEnter={() => setH(i)} />
            </g>
          )
        })}
        <line x1={M.i} x2={W - M.d} y1={y(0)} y2={y(0)} className="base" />
      </svg>
      {h !== null && (
        <Globo
          izq={((M.i + h * gw + gw / 2) / W) * 100} titulo={datos[h].titulo || datos[h].etiqueta}
          filas={[
            ...series.map((s) => ({ nombre: s.nombre, color: s.color, texto: formato(datos[h].valores[s.k] || 0) })),
            ...(apilado && series.length > 1 ? [{ nombre: 'Total', texto: formato(totales[h]) }] : []),
          ]}
        />
      )}
      <Leyenda series={series} />
    </div>
  )
}

// series: [{ k, nombre, color, datos: [n], dash }]
export function Lineas({ etiquetas, series, formato = clp, alto = 230, cada: cada0 = 1, area = false, ancho: ancho0 }) {
  const movil = useMovil()
  const W = ancho0 ? (movil ? Math.min(ancho0, 340) : ancho0) : movil ? 340 : 680
  const cada = movil && !ancho0 ? Math.ceil(cada0 * 1.8) : cada0
  const [h, setH] = useState(null)
  const H = alto
  const plotW = W - M.i - M.d
  const plotH = H - M.s - M.b
  const todos = series.flatMap((s) => s.datos)
  const min = Math.min(0, ...todos)
  const { tope, ticks } = escala(Math.max(...todos, 1))
  const rango = tope - min
  const n = etiquetas.length
  const x = (i) => M.i + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW)
  const y = (v) => M.s + plotH - ((v - min) / rango) * plotH
  const mover = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    setH(Math.max(0, Math.min(n - 1, Math.round(((px - M.i) / plotW) * (n - 1)))))
  }

  return (
    <div className="grafico-g" onMouseLeave={() => setH(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfico de líneas" onMouseMove={mover}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.i} x2={W - M.d} y1={y(t)} y2={y(t)} className="rejilla" />
            <text x={M.i - 8} y={y(t) + 4} textAnchor="end" className="eje">{compacto(t)}</text>
          </g>
        ))}
        {min < 0 && <line x1={M.i} x2={W - M.d} y1={y(0)} y2={y(0)} className="base" />}
        {area && (
          <path d={`M${x(0)},${y(0)} ${series[0].datos.map((v, i) => `L${x(i)},${y(v)}`).join(' ')} L${x(n - 1)},${y(0)} Z`} fill={series[0].color} opacity="0.1" />
        )}
        {series.map((s) => (
          <polyline
            key={s.k} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray={s.dash ? '5 4' : undefined} points={s.datos.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          />
        ))}
        {etiquetas.map((e, i) => i % cada === 0 && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="eje">{e}</text>)}
        {h !== null && (
          <g>
            <line x1={x(h)} x2={x(h)} y1={M.s} y2={M.s + plotH} className="cruz" />
            {series.map((s) => <circle key={s.k} cx={x(h)} cy={y(s.datos[h])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
          </g>
        )}
        <rect x={M.i} y={M.s} width={plotW} height={plotH} fill="transparent" />
      </svg>
      {h !== null && (
        <Globo
          izq={(x(h) / W) * 100} titulo={etiquetas[h]}
          filas={series.map((s) => ({ nombre: s.nombre, color: s.color, texto: formato(s.datos[h]) }))}
        />
      )}
      <Leyenda series={series} />
    </div>
  )
}

// items: [{ nombre, valor, color }]
export function Dona({ items, formato = clp, centro, subcentro }) {
  const [h, setH] = useState(null)
  const total = items.reduce((t, x) => t + x.valor, 0) || 1
  const R = 54
  const L = 2 * Math.PI * R
  let acum = 0
  return (
    <div className="dona">
      <svg viewBox="0 0 150 150" role="img" aria-label="Gráfico de torta">
        <circle cx="75" cy="75" r={R} fill="none" stroke="#f0ece7" strokeWidth="20" />
        {items.map((it, i) => {
          const frac = it.valor / total
          const largo = Math.max(0, frac * L - 2)
          const el = (
            <circle
              key={it.nombre} cx="75" cy="75" r={R} fill="none" stroke={it.color} strokeWidth={h === i ? 23 : 20}
              strokeDasharray={`${largo} ${L - largo}`} strokeDashoffset={-acum * L} transform="rotate(-90 75 75)"
              onMouseEnter={() => setH(i)} onMouseLeave={() => setH(null)}
            />
          )
          acum += frac
          return el
        })}
        <text x="75" y="73" textAnchor="middle" className="dona-centro">{h !== null ? `${Math.round((items[h].valor / total) * 100)}%` : centro}</text>
        <text x="75" y="90" textAnchor="middle" className="eje">{h !== null ? items[h].nombre : subcentro}</text>
      </svg>
      <ul>
        {items.map((it, i) => (
          <li key={it.nombre} className={h === i ? 'sel' : ''} onMouseEnter={() => setH(i)} onMouseLeave={() => setH(null)}>
            <span><i style={{ background: it.color }} />{it.nombre}</span>
            <b>{Math.round((it.valor / total) * 100)}%</b><small>{formato(it.valor)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Agrupa en las 4 principales + "Otras" (gris), con los colores en orden fijo.
export function conOtras(items) {
  const ord = [...items].sort((a, b) => b.valor - a.valor).filter((x) => x.valor > 0)
  const top = ord.slice(0, 4).map((x, i) => ({ ...x, color: SERIE[i] }))
  const resto = ord.slice(4).reduce((t, x) => t + x.valor, 0)
  return resto > 0 ? [...top, { nombre: 'Otras', valor: resto, color: C.gris }] : top
}

export function Spark({ datos, color = C.vino }) {
  if (datos.length < 2) return null
  const max = Math.max(...datos)
  const min = Math.min(...datos)
  const r = max - min || 1
  const pts = datos.map((v, i) => `${(i / (datos.length - 1)) * 96 + 2},${26 - ((v - min) / r) * 22}`).join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 30" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Delta({ valor, subeEsBueno = true, sufijo = 'vs. mes anterior' }) {
  if (valor == null) return <small className="delta">sin comparación</small>
  const bueno = valor === 0 ? null : valor > 0 === subeEsBueno
  return (
    <small className="delta">
      <span className={`chip ${bueno === null ? 'gris' : bueno ? 'verde' : 'rojo'}`}>
        {valor >= 0 ? '▲' : '▼'} {Math.abs(Math.round(valor * 100))}%
      </span>{' '}
      {sufijo}
    </small>
  )
}

export function Kpi({ titulo, valor, formato = clp, delta, subeEsBueno, nota, spark, destacado = false, sufijo, ir }) {
  const Tag = ir ? 'a' : 'div'
  return (
    <Tag className={`kpi ${destacado ? 'kpi-dest' : ''} ${ir ? 'enlazado' : ''}`} {...(ir ? { href: `#${ir}`, title: 'Ver detalle' } : {})}>
      <span className="kpi-t">{titulo}</span>
      <strong><Cifra valor={valor} formato={formato} /></strong>
      {delta !== undefined ? <Delta valor={delta} subeEsBueno={subeEsBueno} sufijo={sufijo} /> : <small className="delta">{nota}</small>}
      {spark && <Spark datos={spark} color={destacado ? '#fff' : C.vino} />}
      {ir && <span className="flecha" aria-hidden="true">→</span>}
    </Tag>
  )
}

// Tarjeta de gráfico: alterna gráfico / tabla, exporta CSV y puede llevar al detalle.
export function Panel({ titulo, sub, children, tabla, ancho, ir }) {
  const [ver, setVer] = useState(false)
  const alClic = (e) => { if (ir && e.target.closest('svg, li')) location.hash = ir }
  return (
    <section className={`panel ${ancho || ''}`}>
      <div className="panel-cab">
        <div><h2>{titulo}</h2>{sub && <small>{sub}</small>}</div>
        <div className="panel-acc">
          {tabla && <button className="enlace" onClick={() => setVer(!ver)}>{ver ? 'Ver gráfico' : 'Ver tabla'}</button>}
          {tabla && <button className="enlace" onClick={() => descargarCSV(tabla.columnas, tabla.filas, titulo)}>CSV</button>}
          {ir && <a className="enlace" href={`#${ir}`}>Detalle →</a>}
        </div>
      </div>
      {ver && tabla ? (
        <div className="scroll">
          <table>
            <thead><tr>{tabla.columnas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{tabla.filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} className={j ? 'num' : ''}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className={ir ? 'clicable' : ''} onClick={alClic}>{children}</div>
      )}
    </section>
  )
}
