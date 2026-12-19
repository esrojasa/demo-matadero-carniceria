import { useEffect, useRef, useState } from 'react'
import { Kpi } from '../charts.jsx'
import { CAJEROS, CLIENTES, FAMILIAS, PAGOS, PRODUCTOS, itemDe, siguientesFolios } from '../data.js'
import { clp, enDias, fecha, hoy, horaAhora, num, suma } from '../util.js'

const CODIGO = (i) => `PRD-${String(i + 1).padStart(3, '0')}`
const BILLETES = [5000, 10000, 20000]

// Código de barras decorativo, siempre igual para el mismo texto
function Codigo({ texto }) {
  let s = 0
  for (const c of texto) s = (s * 31 + c.charCodeAt(0)) >>> 0
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  const barras = []
  let x = 0
  while (x < 118) {
    const w = 1 + Math.floor(rnd() * 3)
    if (barras.length % 2 === 0) barras.push(<rect key={x} x={x} y="0" width={w} height="30" />)
    x += w
  }
  return <svg viewBox="0 0 120 30" className="codigo" preserveAspectRatio="none" aria-hidden="true">{barras}</svg>
}

function Etiqueta({ l, lote }) {
  const monto = Math.round((l.precio * l.kg) / 10) * 10
  return (
    <div className="etiqueta">
      <b>{l.producto}</b>
      <div className="et-fila"><span>Peso neto</span><strong>{l.kg.toFixed(3)} kg</strong></div>
      <div className="et-fila"><span>Precio por kg</span><strong>{clp(l.precio)}</strong></div>
      <div className="et-total">{clp(monto)}</div>
      <Codigo texto={`${l.producto}${l.kg}`} />
      <small>Envasado {fecha(hoy())} · Vence {fecha(enDias(5))} · Lote {lote}</small>
    </div>
  )
}

function Vale({ doc, recibido, vuelto }) {
  return (
    <div className="vale">
      <div className="vale-centro"><b>DOÑA ANA</b><span>Carnicería y matadero</span><span>RUT 76.000.000-0 (ficticio)</span></div>
      <div className="vale-linea" />
      <div className="vale-fila"><span>{doc.tipo === 'boleta' ? 'BOLETA' : 'FACTURA'} N° {doc.numero}</span><span>{fecha(doc.fecha)} {doc.hora}</span></div>
      <div className="vale-fila"><span>Atiende: {doc.responsable}</span><span>{doc.cliente}</span></div>
      <div className="vale-linea" />
      {doc.items.map((i, k) => (
        <div key={k} className="vale-item"><span>{i.producto}</span><span>{i.kg.toFixed(3)} kg</span><b>{clp(i.monto)}</b></div>
      ))}
      <div className="vale-linea" />
      <div className="vale-fila vale-total"><span>TOTAL</span><b>{clp(doc.total)}</b></div>
      <div className="vale-fila"><span>Pago: {doc.pago}</span><span>{doc.pago === 'efectivo' && recibido ? `Recibido ${clp(recibido)} · Vuelto ${clp(vuelto)}` : doc.pagada ? 'Pagado' : 'A crédito'}</span></div>
      <Codigo texto={`${doc.tipo}${doc.numero}`} />
      <div className="vale-centro"><span>¡Gracias por su compra!</span></div>
    </div>
  )
}

export function PuntoVenta({ db, set, avisar }) {
  const [familia, setFamilia] = useState('Todos')
  const [busca, setBusca] = useState('')
  const [carro, setCarro] = useState([])
  const [bal, setBal] = useState({ peso: 0, estable: true, producto: '' })
  const [disp, setDisp] = useState({ balanza: true, vales: true, etiquetas: true, lector: true, cajon: true })
  const [tipo, setTipo] = useState('boleta')
  const [cliente, setCliente] = useState(CLIENTES[0])
  const [pago, setPago] = useState('efectivo')
  const [recibido, setRecibido] = useState('')
  const [cajero, setCajero] = useState(CAJEROS[0])
  const [etiquetar, setEtiquetar] = useState(true)
  const [ultima, setUltima] = useState(null)
  const [imprimiendo, setImprimiendo] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [cajon, setCajon] = useState(false)
  const refCarro = useRef(null)
  const timer = useRef(null)
  const impTimer = useRef(null)

  useEffect(() => () => { clearInterval(timer.current); clearTimeout(impTimer.current) }, [])

  const total = suma(carro, (l) => Math.round((l.precio * l.kg) / 10) * 10)
  const pagoReal = tipo === 'boleta' && pago === 'crédito' ? 'efectivo' : pago
  const vuelto = pagoReal === 'efectivo' && recibido !== '' ? Number(recibido) - total : 0
  const faltaPlata = pagoReal === 'efectivo' && recibido !== '' && Number(recibido) < total

  const hoyV = db.ventas.filter((v) => v.fecha === hoy())
  const efectivoHoy = suma(hoyV.filter((v) => v.pago === 'efectivo'), (v) => v.total)
  const visibles = PRODUCTOS.map((p, i) => ({ ...p, codigo: CODIGO(i) }))
    .filter((p) => (familia === 'Todos' || p.familia === familia) && p.nombre.toLowerCase().includes(busca.toLowerCase()))

  // Pone el producto en la balanza: el peso fluctúa unos instantes y luego se estabiliza
  const pesar = (p) => {
    if (!disp.balanza) { avisar('Balanza desconectada', 'Ingresa el peso a mano en el carro.'); setCarro((c) => [...c, { ...p, kg: 1 }]); return }
    clearInterval(timer.current)
    const final = Math.round((0.3 + Math.random() * 2.9) * 1000) / 1000
    let n = 0
    setBal({ peso: 0, estable: false, producto: p.nombre })
    timer.current = setInterval(() => {
      n++
      if (n < 7) setBal({ peso: Math.round(final * (0.4 + Math.random() * 0.7) * 1000) / 1000, estable: false, producto: p.nombre })
      else {
        clearInterval(timer.current)
        setBal({ peso: final, estable: true, producto: p.nombre })
        setCarro((c) => [...c, { nombre: p.nombre, producto: p.nombre, familia: p.familia, precio: p.precio, kg: final }])
      }
    }, 90)
  }
  const escanear = (e) => {
    e.preventDefault()
    const i = PRODUCTOS.findIndex((_, k) => CODIGO(k).toLowerCase() === codigo.trim().toLowerCase())
    if (i < 0) { avisar('Código no encontrado', codigo); return }
    pesar(PRODUCTOS[i]); setCodigo('')
  }
  const cambiarKg = (i, kg) => setCarro((c) => c.map((l, k) => (k === i ? { ...l, kg } : l)))
  const quitar = (i) => setCarro((c) => c.filter((_, k) => k !== i))

  const imprimir = (clase) => {
    document.body.classList.add(`imprime-${clase}`)
    window.print()
    setTimeout(() => document.body.classList.remove(`imprime-${clase}`), 500)
  }

  const cobrar = () => {
    const folios = siguientesFolios(db.ventas)
    const items = carro.map((l) => itemDe({ nombre: l.producto, familia: l.familia, precio: l.precio }, Math.round(l.kg * 1000) / 1000))
    const credito = pagoReal === 'crédito'
    const doc = {
      id: `v-${tipo}-${folios[tipo]}`, fecha: hoy(), hora: horaAhora(), tipo, numero: folios[tipo],
      cliente: tipo === 'factura' ? cliente : 'Mostrador', items, total: suma(items, (i) => i.monto), pago: pagoReal,
      responsable: cajero, pagada: !credito, fechaPago: credito ? null : hoy(), origen: 'punto de venta',
    }
    set((d) => ({ ...d, ventas: [...d.ventas, doc] }))   // ← la venta queda registrada al instante
    setUltima({ doc, recibido: Number(recibido) || 0, vuelto: Math.max(0, vuelto), lineas: carro, lote: `L${hoy().slice(5).replace('-', '')}`, impreso: disp.vales, etiquetado: etiquetar && disp.etiquetas })
    setImprimiendo(disp.vales)
    clearTimeout(impTimer.current)
    impTimer.current = setTimeout(() => setImprimiendo(false), 2200)
    if (pagoReal === 'efectivo' && disp.cajon) { setCajon(true); setTimeout(() => setCajon(false), 2500) }
    avisar(`${tipo === 'boleta' ? 'Boleta' : 'Factura'} ${doc.numero} registrada`, `${doc.cliente} · ${clp(doc.total)}${disp.vales ? ' · vale impreso' : ' · impresora sin conexión, la venta quedó guardada'}`)
    setCarro([]); setRecibido(''); setBal({ peso: 0, estable: true, producto: '' })
  }

  const ultimas = [...db.ventas].reverse().slice(0, 8)
  const DISP = [['balanza', 'Balanza'], ['vales', 'Impresora de vales'], ['etiquetas', 'Impresora de etiquetas'], ['lector', 'Lector de códigos'], ['cajon', 'Cajón de dinero']]

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Ventas de hoy" valor={suma(hoyV, (v) => v.total)} nota={`${hoyV.length} documentos`} />
        <Kpi titulo="Ticket promedio" valor={hoyV.length ? suma(hoyV, (v) => v.total) / hoyV.length : 0} nota="de hoy" />
        <Kpi titulo="Efectivo en el cajón" valor={efectivoHoy} nota="para el cierre de caja" ir="carniceria-caja" />
        <Kpi titulo="Última venta" valor={ultimas[0]?.total || 0} nota={ultimas[0] ? `${ultimas[0].tipo} ${ultimas[0].numero} · ${ultimas[0].hora}` : 'sin ventas'} />
      </div>

      <section className="dispositivos">
        <div className="barra-titulo"><h2>Equipos conectados</h2><small>Toca un equipo para simular que se desconecta: la venta igual queda registrada.</small></div>
        <div className="disp-lista">
          {DISP.map(([k, n]) => (
            <button key={k} className={`disp ${disp[k] ? 'on' : 'off'}`} onClick={() => setDisp({ ...disp, [k]: !disp[k] })}>
              <i /> {n} <small>{disp[k] ? 'conectado' : 'sin conexión'}</small>
            </button>
          ))}
        </div>
      </section>

      <div className="pos">
        <section className="pos-productos">
          <div className="barra-titulo">
            <h2>Productos</h2>
            <form className="escaner" onSubmit={escanear}>
              <input placeholder={disp.lector ? 'Escanea o escribe un código (ej. PRD-006)' : 'Lector desconectado'} value={codigo} onChange={(e) => setCodigo(e.target.value)} disabled={!disp.lector} />
            </form>
          </div>
          <div className="balanza" aria-live="polite">
            <div className={`pantalla ${bal.estable ? 'estable' : ''}`}>
              <span>{bal.producto || 'Balanza lista'}</span>
              <strong>{bal.peso.toFixed(3)} <small>kg</small></strong>
              <em>{!disp.balanza ? 'SIN CONEXIÓN' : bal.estable ? (bal.peso ? '● ESTABLE' : 'ESPERANDO') : 'PESANDO…'}</em>
            </div>
            <small>Toca un producto para ponerlo en la balanza: el peso se lee solo y se agrega al carro.</small>
          </div>
          <div className="selector">
            {['Todos', ...FAMILIAS].map((f) => <button key={f} className={f === familia ? 'activo' : ''} onClick={() => setFamilia(f)}>{f}</button>)}
            <input className="mini" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="productos">
            {visibles.map((p) => (
              <button key={p.nombre} className="producto" onClick={() => pesar(p)}>
                <small>{p.codigo}</small>
                <b>{p.nombre}</b>
                <span>{clp(p.precio)} / kg</span>
              </button>
            ))}
          </div>
        </section>

        <section className="pos-carro" ref={refCarro}>
          <h2>Venta en curso</h2>
          {!carro.length ? <p className="vacio">El carro está vacío. Selecciona un producto para pesarlo.</p> : (
            <ul className="carro">
              {carro.map((l, i) => (
                <li key={i}>
                  <div><b>{l.producto}</b><small>{clp(l.precio)} / kg</small></div>
                  <input className="mini corto" type="number" step="0.001" min="0.001" value={l.kg} onChange={(e) => cambiarKg(i, Number(e.target.value) || 0)} aria-label="Kilos" />
                  <b>{clp(Math.round((l.precio * l.kg) / 10) * 10)}</b>
                  <button className="enlace" onClick={() => quitar(i)} aria-label="Quitar">✕</button>
                </li>
              ))}
            </ul>
          )}
          <div className="pos-total"><span>Total</span><strong>{clp(total)}</strong></div>

          <div className="pos-form">
            <div className="selector">
              {[['boleta', 'Boleta'], ['factura', 'Factura']].map(([v, n]) => <button key={v} className={tipo === v ? 'activo' : ''} onClick={() => { setTipo(v); if (v === 'boleta' && pago === 'crédito') setPago('efectivo') }}>{n}</button>)}
            </div>
            {tipo === 'factura' && (
              <label>Cliente
                <select value={cliente} onChange={(e) => setCliente(e.target.value)}>{CLIENTES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            )}
            <div className="selector">
              {PAGOS.filter((p) => tipo === 'factura' || p !== 'crédito').map((p) => <button key={p} className={pago === p ? 'activo' : ''} onClick={() => setPago(p)}>{p}</button>)}
            </div>
            {pagoReal === 'efectivo' && (
              <div className="efectivo">
                <label>Efectivo recibido
                  <input type="number" min="0" step="500" value={recibido} onChange={(e) => setRecibido(e.target.value)} placeholder={String(total)} />
                </label>
                <div className="acciones">
                  <button className="secundario" onClick={() => setRecibido(String(total))}>Exacto</button>
                  {BILLETES.filter((b) => b >= total).slice(0, 2).map((b) => <button key={b} className="secundario" onClick={() => setRecibido(String(b))}>{clp(b)}</button>)}
                </div>
                {recibido !== '' && <p className={faltaPlata ? 'rojo-t' : 'verde-t'}><b>{faltaPlata ? `Faltan ${clp(-vuelto)}` : `Vuelto: ${clp(vuelto)}`}</b></p>}
              </div>
            )}
            <div className="pos-op">
              <label>Cajero/a<select value={cajero} onChange={(e) => setCajero(e.target.value)}>{CAJEROS.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="check"><input type="checkbox" checked={etiquetar} onChange={(e) => setEtiquetar(e.target.checked)} /> Imprimir etiqueta de cada producto</label>
            </div>
            <button className="cobrar" disabled={!carro.length || faltaPlata} onClick={cobrar}>Cobrar {carro.length ? clp(total) : ''}</button>
            {cajon && <p className="cajon">🔓 Cajón de dinero abierto</p>}
          </div>
        </section>
      </div>

      {carro.length > 0 && (
        <button className="barra-carro" onClick={() => refCarro.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <span>🛒 {carro.length} {carro.length === 1 ? 'producto' : 'productos'}</span><b>{clp(total)} · Ir a cobrar</b>
        </button>
      )}

      <div className="columnas fila-impresion">
        <section className="vale-caja">
          <div className="barra-titulo">
            <h2>Vale impreso</h2>
            {ultima && <button className="secundario" onClick={() => imprimir('vale')}>🖨 Reimprimir</button>}
          </div>
          <div className="impresora">
            <div className="boca" />
            <div className="salida">
              {ultima ? <div className={imprimiendo ? 'papel saliendo' : 'papel'}><Vale doc={ultima.doc} recibido={ultima.recibido} vuelto={ultima.vuelto} /></div> : <p className="vacio">Aquí sale el vale cuando cobres una venta.</p>}
            </div>
          </div>
          {ultima && !ultima.impreso && <p className="nota rojo-t">La impresora no tenía conexión: la venta quedó guardada y puedes reimprimir el vale.</p>}
        </section>

        <section className="etiquetas-caja">
          <div className="barra-titulo">
            <h2>Etiquetas</h2>
            {ultima?.etiquetado && <button className="secundario" onClick={() => imprimir('etiq')}>🖨 Reimprimir</button>}
          </div>
          {ultima?.etiquetado ? <div className="etiquetas">{ultima.lineas.map((l, i) => <Etiqueta key={i} l={l} lote={ultima.lote} />)}</div>
            : <p className="vacio">{ultima ? 'Esta venta no llevó etiquetas.' : 'Las etiquetas con peso, precio y código de barras salen con cada producto.'}</p>}
        </section>
      </div>

      <section>
        <div className="barra-titulo"><h2>Ventas en vivo</h2><small>Cada cobro aparece aquí al instante, en Caja y en los paneles.</small></div>
        <table>
          <thead><tr><th>Hora</th><th>Documento</th><th>Cliente</th><th>Pago</th><th>Cajero/a</th><th className="num">Total</th></tr></thead>
          <tbody>
            {ultimas.map((v) => (
              <tr key={v.id} className={ultima?.doc.id === v.id ? 'nuevo' : ''}>
                <td className="mono">{v.hora}</td><td>{v.tipo === 'boleta' ? 'Boleta' : 'Factura'} {v.numero} {v.origen && <span className="chip verde">POS</span>}</td>
                <td>{v.cliente}</td><td>{v.pago}</td><td>{v.responsable}</td><td className="num">{clp(v.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="nota">{num(hoyV.length)} documentos hoy. <a className="enlace" href="#carniceria-caja">Ir al cierre de caja →</a></p>
      </section>
    </>
  )
}
