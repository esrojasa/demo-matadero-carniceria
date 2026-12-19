import { useState } from 'react'
import { Kpi } from '../charts.jsx'
import { Formulario, Tabla, Vence } from '../ui.jsx'
import { clp, diasPara, enDias, fecha, hoy, nuevoId, num, suma } from '../util.js'

export function PorPagar({ db, set, avisar }) {
  const [conCheque, setConCheque] = useState(null)
  const porPagar = db.facturas.filter((f) => f.estado === 'pendiente').sort((a, b) => a.vence.localeCompare(b.vence))

  const agregar = (f) => {
    set((d) => ({ ...d, facturas: [...d.facturas, { id: nuevoId(), ...f, estado: 'pendiente' }] }))
    avisar('Factura ingresada', `${f.proveedor} · ${clp(f.monto)}`)
  }
  const pagar = (f) => {
    set((d) => ({ ...d, facturas: d.facturas.map((x) => (x.id === f.id ? { ...x, estado: 'pagada', fechaPago: hoy() } : x)) }))
    avisar('Pago registrado', `${f.proveedor} · ${clp(f.monto)}`)
  }
  const pagarConCheque = (f, numero, fechaCheque) => {
    set((d) => ({
      ...d,
      facturas: d.facturas.map((x) => (x.id === f.id ? { ...x, estado: 'cheque' } : x)),
      cheques: [...d.cheques, { id: nuevoId(), numero, destinatario: f.proveedor, monto: f.monto, fecha: fechaCheque, cobrado: false }],
    }))
    avisar('Cheque girado', `${f.proveedor} · ${clp(f.monto)}`)
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Total por pagar" valor={suma(porPagar)} nota={`${porPagar.length} facturas`} />
        <Kpi titulo="Vencidas" valor={suma(porPagar.filter((f) => diasPara(f.vence) < 0))} nota={`${porPagar.filter((f) => diasPara(f.vence) < 0).length} facturas`} />
        <Kpi titulo="Vencen en 7 días" valor={suma(porPagar.filter((f) => diasPara(f.vence) >= 0 && diasPara(f.vence) <= 7))} nota="prepara el pago" />
        <Kpi titulo="Proveedores" valor={new Set(porPagar.map((f) => f.proveedor)).size} formato={num} nota="con facturas pendientes" />
      </div>

      <section>
        <h2>Ingresar factura de compra</h2>
        <Formulario
          boton="Agregar" onGuardar={agregar}
          campos={[
            { n: 'proveedor', l: 'Proveedor', t: 'text', lista: 'lista-proveedores' },
            { n: 'numero', l: 'N° factura', t: 'text' },
            { n: 'monto', l: 'Monto', t: 'number' },
            { n: 'fecha', l: 'Emisión', t: 'date', v: hoy() },
            { n: 'vence', l: 'Vence', t: 'date', v: enDias(30) },
          ]}
        />
      </section>

      <section>
        <h2>Facturas pendientes · {clp(suma(porPagar))}</h2>
        <Tabla exportar="por-pagar" columnas={['Proveedor', 'N°', 'Vence', 'Monto', '']} vacio={!porPagar.length}>
          {porPagar.map((f) => (
            <tr key={f.id}>
              <td>{f.proveedor}</td>
              <td>{f.numero}</td>
              <td><Vence f={f.vence} /></td>
              <td className="num">{clp(f.monto)}</td>
              <td className="num">
                {conCheque === f.id ? (
                  <form
                    className="enlinea"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const d = new FormData(e.target)
                      pagarConCheque(f, d.get('numero'), d.get('fecha'))
                      setConCheque(null)
                    }}
                  >
                    <input name="numero" placeholder="N° cheque" required />
                    <input name="fecha" type="date" defaultValue={f.vence < hoy() ? hoy() : f.vence} required />
                    <button>Girar</button>
                    <button type="button" className="secundario" onClick={() => setConCheque(null)}>Cancelar</button>
                  </form>
                ) : (
                  <span className="acciones">
                    <button onClick={() => pagar(f)}>Transferencia</button>
                    <button className="secundario" onClick={() => setConCheque(f.id)}>Con cheque</button>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}

export function Cheques({ db, set, avisar }) {
  const pendientes = db.cheques.filter((c) => !c.cobrado).sort((a, b) => a.fecha.localeCompare(b.fecha))

  const agregar = (c) => {
    set((d) => ({ ...d, cheques: [...d.cheques, { id: nuevoId(), ...c, cobrado: false }] }))
    avisar('Cheque registrado', `${c.destinatario} · ${clp(c.monto)}`)
  }
  const cobrar = (id) => {
    set((d) => ({ ...d, cheques: d.cheques.map((c) => (c.id === id ? { ...c, cobrado: true, fechaCobro: hoy() } : c)) }))
    avisar('Cheque cobrado', 'La caja se actualizó.')
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Cheques por cobrar" valor={suma(pendientes)} nota={`${pendientes.length} cheques girados`} />
        <Kpi titulo="Vencen en 7 días" valor={suma(pendientes.filter((c) => diasPara(c.fecha) >= 0 && diasPara(c.fecha) <= 7))} nota="deja fondos en la cuenta" />
        <Kpi titulo="Vencidos sin cobrar" valor={suma(pendientes.filter((c) => diasPara(c.fecha) < 0))} nota="revisar con el banco" />
        <Kpi titulo="Más de 30 días" valor={suma(pendientes.filter((c) => diasPara(c.fecha) > 30))} nota="compromisos a futuro" />
      </div>

      <section>
        <h2>Registrar cheque</h2>
        <Formulario
          boton="Agregar" onGuardar={agregar}
          campos={[
            { n: 'numero', l: 'N° cheque', t: 'text' },
            { n: 'destinatario', l: 'Para', t: 'text', lista: 'lista-destinatarios' },
            { n: 'monto', l: 'Monto', t: 'number' },
            { n: 'fecha', l: 'Fecha de cobro', t: 'date', v: enDias(30) },
          ]}
        />
      </section>

      <section>
        <h2>Cheques sin cobrar · {clp(suma(pendientes))}</h2>
        <Tabla exportar="cheques" columnas={['N°', 'Para', 'Fecha', 'Monto', '']} vacio={!pendientes.length}>
          {pendientes.map((c) => (
            <tr key={c.id}>
              <td>{c.numero}</td>
              <td>{c.destinatario}</td>
              <td><Vence f={c.fecha} /></td>
              <td className="num">{clp(c.monto)}</td>
              <td className="num"><button onClick={() => cobrar(c.id)}>Marcar cobrado</button></td>
            </tr>
          ))}
        </Tabla>
      </section>
    </>
  )
}
