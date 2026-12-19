import { useState } from 'react'
import { Kpi } from '../charts.jsx'
import { CAJEROS, FAMILIAS, PAGOS, PRODUCTOS, itemDe, siguientesFolios } from '../data.js'
import { Cortes, Ficha, Fichas, Formulario, Selector, Tabla } from '../ui.jsx'
import { Vence } from '../ui.jsx'
import { clp, enDias, fecha, hoy, horaAhora, mes, mesActual, nombreMesLargo, num, suma } from '../util.js'

const delMes = (ventas) => ventas.filter((v) => mes(v.fecha) === mesActual())
const porProducto = (ventas) => {
  const o = {}
  ventas.forEach((v) =>
    v.items.forEach((i) => {
      const x = (o[i.producto] ||= { producto: i.producto, familia: i.familia, kg: 0, monto: 0 })
      x.kg += i.kg
      x.monto += i.monto
    }),
  )
  return Object.values(o).sort((a, b) => b.monto - a.monto)
}

// ---------------------------------------------------------------- Ventas

export function Ventas({ db, set, avisar }) {
  const [filtro, setFiltro] = useState('todos')
  const mesV = delMes(db.ventas)
  const hoyV = db.ventas.filter((v) => v.fecha === hoy())
  const prod = porProducto(mesV)

  const familias = FAMILIAS.map((f) => ({
    nombre: f, valor: suma(prod.filter((p) => p.familia === f), (p) => p.monto),
  })).filter((f) => f.valor > 0).sort((a, b) => b.valor - a.valor)

  const clientes = {}
  mesV.filter((v) => v.tipo === 'factura').forEach((v) => (clientes[v.cliente] = (clientes[v.cliente] || 0) + v.total))
  const topClientes = Object.entries(clientes).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const registrar = (f) => {
    const p = PRODUCTOS.find((x) => x.nombre === f.producto)
    const folios = siguientesFolios(db.ventas)
    const tipo = f.tipo
    const item = itemDe(p, f.kg)
    const pago = tipo === 'boleta' && f.pago === 'crédito' ? 'efectivo' : f.pago
    const cliente = tipo === 'factura' ? f.cliente : 'Mostrador'
    const credito = pago === 'crédito'
    const doc = {
      id: `v-${tipo}-${folios[tipo]}`, fecha: hoy(), hora: horaAhora(), tipo, numero: folios[tipo],
      cliente, items: [item], total: item.monto, pago, responsable: f.responsable,
      pagada: !credito, fechaPago: credito ? null : hoy(),
    }
    set((d) => ({ ...d, ventas: [...d.ventas, doc] }))
    avisar(`${tipo === 'boleta' ? 'Boleta' : 'Factura'} ${doc.numero}`, `${cliente} · ${clp(doc.total)}`)
  }

  const ultimas = [...db.ventas].reverse().filter((v) => filtro === 'todos' || v.tipo === filtro).slice(0, 14)

  return (
    <>
      <section>
        <h2>Ventas de la carnicería</h2>
        <Fichas>
          <Ficha titulo="Ventas de hoy" valor={clp(suma(hoyV, (v) => v.total))} />
          <Ficha titulo="Documentos hoy" valor={hoyV.length} />
          <Ficha titulo={`Ventas de ${nombreMesLargo(mesActual())}`} valor={clp(suma(mesV, (v) => v.total))} />
          <Ficha titulo="Ticket promedio" valor={clp(mesV.length ? suma(mesV, (v) => v.total) / mesV.length : 0)} />
        </Fichas>
      </section>

      <section>
        <h2>Registrar venta</h2>
        <Formulario
          boton="Registrar"
          onGuardar={registrar}
          campos={[
            { n: 'tipo', l: 'Documento', t: 'select', v: 'boleta', o: ['boleta', 'factura'] },
            { n: 'cliente', l: 'Cliente (solo factura)', t: 'text', v: 'Restaurante El Fogón', lista: 'lista-clientes' },
            { n: 'producto', l: 'Producto', t: 'select', v: PRODUCTOS[0].nombre, o: PRODUCTOS.map((p) => p.nombre) },
            { n: 'kg', l: 'Kilos', t: 'number', v: 2, min: 0.5, step: 0.5 },
            { n: 'pago', l: 'Forma de pago', t: 'select', v: 'efectivo', o: PAGOS },
            { n: 'responsable', l: 'Responsable', t: 'select', v: CAJEROS[0], o: CAJEROS },
          ]}
        />
      </section>

      <div className="columnas">
        <section>
          <h2>Lo que más se vende, por familia</h2>
          <Cortes items={familias} />
        </section>
        <section>
          <h2>Mejores clientes con factura</h2>
          <Tabla columnas={['Cliente', 'Facturado']} vacio={!topClientes.length}>
            {topClientes.map(([c, t]) => (
              <tr key={c}><td>{c}</td><td className="num">{clp(t)}</td></tr>
            ))}
          </Tabla>
        </section>
      </div>

      <section>
        <h2>Productos más vendidos del mes</h2>
        <Tabla columnas={['Producto', 'Familia', 'Kilos', 'Total']}>
          {prod.slice(0, 7).map((p) => (
            <tr key={p.producto}>
              <td>{p.producto}</td><td>{p.familia}</td>
              <td className="num">{num(p.kg)}</td><td className="num">{clp(p.monto)}</td>
            </tr>
          ))}
        </Tabla>
      </section>

      <section>
        <div className="barra-titulo">
          <h2>Últimos documentos</h2>
          <Selector valor={filtro} onCambio={setFiltro} opciones={[['todos', 'Todos'], ['boleta', 'Boletas'], ['factura', 'Facturas']]} />
        </div>
        <Tabla exportar="ventas" columnas={['Documento', 'Fecha', 'Cliente', 'Pago', 'Responsable', 'Total']}>
          {ultimas.map((v) => (
            <tr key={v.id}>
              <td>{v.tipo === 'boleta' ? 'Boleta' : 'Factura'} {v.numero}</td>
              <td>{fecha(v.fecha)} {v.hora}</td>
              <td>{v.cliente}</td>
              <td>{v.pago}</td>
              <td>{v.responsable}</td>
              <td className="num">{clp(v.total)}</td>
            </tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}

// ---------------------------------------------------------------- Caja y pagos

export function Caja({ db, set, avisar }) {
  const hoyV = db.ventas.filter((v) => v.fecha === hoy())
  const mesV = delMes(db.ventas)
  const cierre = db.cierres.find((c) => c.fecha === hoy())
  const porPago = (lista, p) => suma(lista.filter((v) => v.pago === p), (v) => v.total)
  const efectivo = porPago(hoyV, 'efectivo')

  const cerrar = () => {
    set((d) => ({
      ...d,
      cierres: [...d.cierres, { id: `c-${hoy()}`, fecha: hoy(), hora: horaAhora(), total: suma(hoyV, (v) => v.total), efectivo }],
    }))
    avisar('Caja cerrada', `Total del día ${clp(suma(hoyV, (v) => v.total))}`)
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Ventas de hoy" valor={suma(hoyV, (v) => v.total)} nota={`${hoyV.length} documentos`} />
        <Kpi titulo="Efectivo en caja" valor={efectivo} nota="para cuadrar el cierre" />
        <Kpi titulo="Ventas del mes" valor={suma(mesV, (v) => v.total)} nota={`${mesV.length} documentos`} />
        <Kpi titulo="Cierre de hoy" valor={cierre ? cierre.total : 0} nota={cierre ? `cerrada a las ${cierre.hora}` : 'caja aún abierta'} />
      </div>

      <section>
        <div className="barra-titulo">
          <h2>Caja de hoy</h2>
          {cierre
            ? <span className="chip gris">Caja cerrada a las {cierre.hora}</span>
            : <button onClick={cerrar}>🔒 Cerrar caja del día</button>}
        </div>
        <Fichas>
          {PAGOS.map((p) => <Ficha key={p} titulo={p[0].toUpperCase() + p.slice(1)} valor={clp(porPago(hoyV, p))} />)}
          <Ficha titulo="Total del día" valor={clp(suma(hoyV, (v) => v.total))} />
        </Fichas>
        <p className="nota">Efectivo que debería haber en el cajón: <b>{clp(efectivo)}</b></p>
      </section>

      <div className="columnas">
        <section>
          <h2>Pagos del mes por forma de pago</h2>
          <Cortes items={PAGOS.map((p) => ({ nombre: p, valor: porPago(mesV, p) })).filter((x) => x.valor)} />
        </section>
        <section>
          <h2>Ventas de hoy por responsable</h2>
          <Tabla columnas={['Responsable', 'Documentos', 'Efectivo', 'Total']} vacio={!hoyV.length} mensaje="Todavía no hay ventas hoy.">
            {CAJEROS.map((c) => {
              const l = hoyV.filter((v) => v.responsable === c)
              return (
                <tr key={c}>
                  <td>{c}</td><td className="num">{l.length}</td>
                  <td className="num">{clp(porPago(l, 'efectivo'))}</td><td className="num">{clp(suma(l, (v) => v.total))}</td>
                </tr>
              )
            })}
          </Tabla>
        </section>
      </div>

      <section>
        <h2>Cierres anteriores</h2>
        <Tabla exportar="cierres-de-caja" columnas={['Fecha', 'Hora', 'Efectivo', 'Total del día']} vacio={!db.cierres.length}>
          {[...db.cierres].reverse().slice(0, 6).map((c) => (
            <tr key={c.id}><td>{fecha(c.fecha)}</td><td>{c.hora}</td><td className="num">{clp(c.efectivo)}</td><td className="num">{clp(c.total)}</td></tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}

// ---------------------------------------------------------------- Clientes por cobrar

export function PorCobrar({ db, set, avisar }) {
  const pendientes = db.ventas.filter((v) => !v.pagada)
  const edad = (v) => Math.round((new Date(hoy()) - new Date(v.fecha)) / 86400000)
  const tramo = (v) => (edad(v) <= 30 ? 0 : edad(v) <= 60 ? 1 : 2)
  const clientes = [...new Set(pendientes.map((v) => v.cliente))].sort()

  const cobrar = (v) => {
    set((d) => ({ ...d, ventas: d.ventas.map((x) => (x.id === v.id ? { ...x, pagada: true, fechaPago: hoy() } : x)) }))
    avisar('Pago recibido', `${v.cliente} · ${clp(v.total)}`)
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Total por cobrar" valor={suma(pendientes, (v) => v.total)} nota={`${pendientes.length} facturas`} />
        <Kpi titulo="Clientes con deuda" valor={clientes.length} formato={(n) => String(n)} nota="distintos clientes" />
        <Kpi titulo="Pasado de 30 días" valor={suma(pendientes.filter((v) => edad(v) > 30), (v) => v.total)} nota={`${pendientes.filter((v) => edad(v) > 30).length} facturas`} />
        <Kpi titulo="Pasado de 60 días" valor={suma(pendientes.filter((v) => edad(v) > 60), (v) => v.total)} nota="gestión de cobranza urgente" />
      </div>

      <section>
        <h2>Clientes por cobrar</h2>
        <Tabla exportar="clientes-por-cobrar" columnas={['Cliente', 'Corriente (0–30)', '31–60 días', 'Más de 60', 'Total']} vacio={!clientes.length} mensaje="No hay facturas por cobrar. ✔">
          {clientes.map((c) => {
            const l = pendientes.filter((v) => v.cliente === c)
            const t = [0, 1, 2].map((k) => suma(l.filter((v) => tramo(v) === k), (v) => v.total))
            return (
              <tr key={c}>
                <td>{c}</td>
                {t.map((x, i) => <td key={i} className="num">{x ? clp(x) : '—'}</td>)}
                <td className="num"><b>{clp(suma(l, (v) => v.total))}</b></td>
              </tr>
            )
          })}
        </Tabla>
      </section>

      <section>
        <h2>Facturas pendientes</h2>
        <Tabla exportar="facturas-por-cobrar" columnas={['Factura', 'Cliente', 'Emitida', 'Vence', 'Monto', '']} vacio={!pendientes.length}>
          {[...pendientes].sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 14).map((v) => (
            <tr key={v.id}>
              <td>{v.numero}</td><td>{v.cliente}</td><td>{fecha(v.fecha)}</td>
              <td><Vence f={enDias(30, v.fecha)} /></td>
              <td className="num">{clp(v.total)}</td>
              <td className="num"><button onClick={() => cobrar(v)}>Registrar pago</button></td>
            </tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}
