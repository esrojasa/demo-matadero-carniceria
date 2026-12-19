import { useState } from 'react'
import { Kpi } from '../charts.jsx'
import { TARIFA, saldoAbastero } from '../calc.js'
import { ABASTEROS } from '../data.js'
import { clp, descargarCSV, enDias, fecha, hoy, mes, mesActual, nombreMesLargo, num, suma } from '../util.js'

const PERIODOS = [['todo', 'Todo el historial'], ['90', 'Últimos 90 días'], ['30', 'Últimos 30 días']]

export function EstadoCuenta({ db, avisar }) {
  let inicial = 1
  try { inicial = Number(sessionStorage.getItem('estadoAbastero')) || 1 } catch { /* sin almacenamiento */ }
  const [id, setId] = useState(inicial)
  const [per, setPer] = useState('todo')
  const [porDiaVista, setPorDia] = useState(false)
  const nombre = ABASTEROS[id - 1]

  // Movimientos: un cargo por día de faena y un abono por cada pago recibido
  const porDia = {}
  db.faena.filter((a) => a.abastero === id).forEach((a) => { porDia[a.fecha] = (porDia[a.fecha] || 0) + 1 })
  const cargosDia = Object.entries(porDia).map(([f, n]) => ({ fecha: f, detalle: `Faena del ${fecha(f)} · ${n} ${n === 1 ? 'animal' : 'animales'} × ${clp(TARIFA)}`, cargo: n * TARIFA, abono: 0, n }))
  const porMes = {}
  Object.entries(porDia).forEach(([f, n]) => { const m = mes(f); porMes[m] = { fecha: f > (porMes[m]?.fecha || '') ? f : porMes[m].fecha, n: (porMes[m]?.n || 0) + n } })
  const cargosMes = Object.entries(porMes).map(([m, o]) => ({ fecha: o.fecha, detalle: `Faena de ${nombreMesLargo(m)} · ${o.n} animales × ${clp(TARIFA)}`, cargo: o.n * TARIFA, abono: 0, n: o.n }))
  const nombreAbono = (c) => (/^Faena \d{4}-\d{2}$/.test(c || '') ? `Pago de la faena de ${nombreMesLargo(c.slice(6))}` : c || 'Abono')
  const movs = [
    ...(porDiaVista ? cargosDia : cargosMes),
    ...db.abonos.filter((b) => b.abastero === id).map((b) => ({ fecha: b.fecha, detalle: nombreAbono(b.concepto), cargo: 0, abono: b.monto })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha) || b.cargo - a.cargo)
  let saldo = 0
  const conSaldo = movs.map((m) => ({ ...m, saldo: (saldo += m.cargo - m.abono) }))

  const desde = per === 'todo' ? '0000-00-00' : enDias(-Number(per))
  const anterior = conSaldo.filter((m) => m.fecha < desde).slice(-1)[0]?.saldo || 0
  const filas = conSaldo.filter((m) => m.fecha >= desde)
  const cargos = suma(filas, (m) => m.cargo)
  const abonos = suma(filas, (m) => m.abono)
  const saldoFinal = saldoAbastero(db, id)
  const enCurso = suma(filas.filter((m) => mes(m.fecha) === mesActual()), (m) => m.cargo)
  const atrasado = Math.max(0, saldoFinal - enCurso)
  const animales = suma(filas, (m) => m.n || 0)

  const bajar = () => descargarCSV(['Fecha', 'Detalle', 'Cargo', 'Abono', 'Saldo'], filas.map((m) => [m.fecha, m.detalle, m.cargo, m.abono, m.saldo]), `estado-de-cuenta-${nombre}`)
  const enviar = () => avisar('Enviado por WhatsApp', `El estado de cuenta de ${nombre} salió como PDF (simulado).`)

  return (
    <>
      <section className="no-imprimir">
        <div className="barra-titulo">
          <h2>Estado de cuenta de un abastero</h2>
          <div className="acciones">
            <button className="secundario" onClick={bajar}>⬇ CSV</button>
            <button className="secundario" onClick={() => window.print()}>🖨 Imprimir / PDF</button>
            <button onClick={enviar}>Enviar por WhatsApp</button>
          </div>
        </div>
        <div className="controles-linea">
          <label>Abastero
            <select value={id} onChange={(e) => { setId(Number(e.target.value)); try { sessionStorage.setItem('estadoAbastero', e.target.value) } catch { /* nada */ } }}>
              {ABASTEROS.map((n, k) => <option key={n} value={k + 1}>{k + 1} · {n}</option>)}
            </select>
          </label>
          <div className="selector">
            <button className={porDiaVista ? 'activo' : ''} onClick={() => setPorDia(!porDiaVista)}>Detalle por día</button>
            {PERIODOS.map(([v, t]) => <button key={v} className={v === per ? 'activo' : ''} onClick={() => setPer(v)}>{t}</button>)}
          </div>
        </div>
      </section>

      <div className="kpis no-imprimir">
        <Kpi destacado titulo="Saldo por cobrar" valor={saldoFinal} nota={saldoFinal > 0 ? 'lo que debe hoy' : 'sin deuda'} />
        <Kpi titulo="Atrasado" valor={atrasado} nota="de meses anteriores" />
        <Kpi titulo="Faenado en el período" valor={cargos} nota={`${num(animales)} animales`} />
        <Kpi titulo="Abonos en el período" valor={abonos} nota={`${filas.filter((m) => m.abono).length} pagos`} />
      </div>

      <section className="documento">
        <header>
          <div>
            <h2>Doña Ana · Matadero</h2>
            <small>Estado de cuenta · servicio de faena</small>
          </div>
          <div className="doc-der"><b>{nombre}</b><small>Abastero N° {id}</small><small>Emitido el {fecha(hoy())}</small></div>
        </header>

        <Tabla2 anterior={anterior} filas={filas} per={per} />

        <div className="doc-resumen">
          <div><span>Total faena</span><b>{clp(cargos)}</b></div>
          <div><span>Total abonos</span><b>{clp(abonos)}</b></div>
          <div className={saldoFinal > 0 ? 'debe' : ''}><span>Saldo a la fecha</span><b>{clp(saldoFinal)}</b></div>
        </div>
        {atrasado > 0 && <p className="nota rojo-t">Incluye {clp(atrasado)} de meses anteriores. Te pedimos regularizarlo a la brevedad.</p>}
        <p className="nota">Tarifa de faena: {clp(TARIFA)} por animal (valor de ejemplo). Documento generado por el sistema.</p>
      </section>
    </>
  )
}

function Tabla2({ anterior, filas, per }) {
  if (!filas.length && !anterior) return <p className="vacio">Este abastero no tiene movimientos.</p>
  return (
    <div className="scroll">
      <table>
        <thead><tr><th>Fecha</th><th>Detalle</th><th className="num">Cargo</th><th className="num">Abono</th><th className="num">Saldo</th></tr></thead>
        <tbody>
          {per !== 'todo' && <tr className="fila-factura"><td colSpan={4}>Saldo anterior</td><td className="num">{clp(anterior)}</td></tr>}
          {filas.map((m, i) => (
            <tr key={i}>
              <td>{fecha(m.fecha)}</td><td>{m.detalle}</td>
              <td className="num">{m.cargo ? clp(m.cargo) : ''}</td>
              <td className="num verde-t">{m.abono ? clp(m.abono) : ''}</td>
              <td className="num">{clp(m.saldo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
