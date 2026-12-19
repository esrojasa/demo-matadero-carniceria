import { TARIFA, cajaActual, entradas, faenaPorAbastero, proyeccion, saldoAbastero, salidas } from '../calc.js'
import { C, Barras, Dona, Kpi, Lineas, Panel, conOtras } from '../charts.jsx'
import { FAMILIAS } from '../data.js'
import { ABASTEROS } from '../data.js'
import { Tabla, Vence } from '../ui.jsx'
import { clp, corto, fecha, hoy, lunes, mes, mesActual, mesDesplazado, nombreMes, num, suma, variacion } from '../util.js'

const hasta = (f, m) => mes(f) === m && Number(f.slice(8)) <= Number(hoy().slice(8))

export function Resumen({ db }) {
  const mA = mesActual()
  const mP = mesDesplazado(-1)
  const ent = entradas(db)
  const sal = salidas(db)
  const mtd = (l, m) => suma(l.filter((x) => hasta(x.fecha, m)))
  const caja = cajaActual(db)
  const proy = proyeccion(db)

  const pendientes = db.facturas.filter((f) => f.estado === 'pendiente')
  const cheques = db.cheques.filter((c) => !c.cobrado).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const sinCobrar = db.ventas.filter((v) => !v.pagada)
  const abasteros = ABASTEROS.map((nombre, i) => ({ nombre, saldo: saldoAbastero(db, i + 1) })).filter((a) => a.saldo > 0)
  const faenaA = db.faena.filter((a) => hasta(a.fecha, mA))
  const faenaP = db.faena.filter((a) => hasta(a.fecha, mP))
  const ventasA = db.ventas.filter((v) => hasta(v.fecha, mA))
  const ventasP = db.ventas.filter((v) => hasta(v.fecha, mP))

  const serie = [-5, -4, -3, -2, -1, 0].map(mesDesplazado).map((x) => ({
    etiqueta: nombreMes(x), titulo: x,
    valores: {
      v: db.historico[x] ?? suma(db.ventas.filter((v) => mes(v.fecha) === x), (v) => v.total),
      c: suma(db.facturas.filter((f) => mes(f.fecha) === x)),
    },
  }))

  const mesV = db.ventas.filter((v) => mes(v.fecha) === mA)
  const familias = conOtras(FAMILIAS.map((f) => ({ nombre: f, valor: suma(mesV.flatMap((v) => v.items).filter((i) => i.familia === f), (i) => i.monto) })))

  const sem = {}
  db.faena.forEach((a) => { const l = lunes(a.fecha); sem[l] = (sem[l] || 0) + 1 })
  const semanas = Object.keys(sem).sort().slice(-14)

  const venc = [
    ...pendientes.map((f) => ({ id: f.id, que: `Factura ${f.numero}`, quien: f.proveedor, monto: f.monto, f: f.vence })),
    ...cheques.map((c) => ({ id: c.id, que: `Cheque ${c.numero}`, quien: c.destinatario, monto: c.monto, f: c.fecha })),
  ].sort((a, b) => a.f.localeCompare(b.f)).slice(0, 6)

  const deudores = [
    ...Object.entries(sinCobrar.reduce((o, v) => ({ ...o, [v.cliente]: (o[v.cliente] || 0) + v.total }), {})).map(([nombre, saldo]) => ({ nombre, saldo, tipo: 'Cliente' })),
    ...abasteros.map((a) => ({ ...a, tipo: 'Abastero' })),
  ].sort((a, b) => b.saldo - a.saldo).slice(0, 6)

  return (
    <>
      <div className="kpis">
        <Kpi destacado ir="carniceria-caja" titulo="Caja hoy" valor={caja} nota="saldo estimado" spark={proy.con.slice(0, 15)} />
        <Kpi ir="carniceria-ventas" titulo="Entra en el mes" valor={mtd(ent, mA)} delta={variacion(mtd(ent, mA), mtd(ent, mP))} sufijo="vs. mismo período mes anterior" />
        <Kpi ir="finanzas-pagar" titulo="Sale en el mes" valor={mtd(sal, mA)} delta={variacion(mtd(sal, mA), mtd(sal, mP))} subeEsBueno={false} sufijo="vs. mismo período mes anterior" />
        <Kpi ir="carniceria-ventas" titulo="Ventas de la carnicería" valor={suma(ventasA, (v) => v.total)} delta={variacion(suma(ventasA, (v) => v.total), suma(ventasP, (v) => v.total))} sufijo="vs. mismo período mes anterior" />
        <Kpi ir="matadero-faena" titulo="Animales faenados" valor={faenaA.length} formato={num} delta={variacion(faenaA.length, faenaP.length)} sufijo="vs. mismo período mes anterior" />
        <Kpi ir="carniceria-cobrar" titulo="Por cobrar" valor={suma(sinCobrar, (v) => v.total) + suma(abasteros, (a) => a.saldo)} nota={`${sinCobrar.length} facturas y ${abasteros.length} abasteros`} />
        <Kpi ir="finanzas-pagar" titulo="Por pagar" valor={suma(pendientes) + suma(cheques)} nota={`${pendientes.length} facturas y ${cheques.length} cheques`} />
        <Kpi ir="finanzas-panel" titulo="Caja mínima en 30 días" valor={proy.minimo} nota="sin contar ventas nuevas" />
      </div>

      {proy.minimo < 0 && (
        <div className="alerta">
          <b>Atención:</b> sin ventas nuevas, la caja llegaría a {clp(proy.minimo)} dentro de los próximos 30 días. Con las ventas promedio se mantiene en {clp(Math.min(...proy.con))}.
        </div>
      )}

      <div className="rejilla-paneles">
        <Panel ir="finanzas-panel" titulo="Ventas vs. compras" sub="Últimos 6 meses" ancho="doble"
          tabla={{ columnas: ['Mes', 'Ventas', 'Compras'], filas: serie.map((s) => [s.etiqueta, clp(s.valores.v), clp(s.valores.c)]) }}>
          <Barras datos={serie} series={[{ k: 'v', nombre: 'Ventas carnicería', color: C.vino }, { k: 'c', nombre: 'Compras', color: C.ocre }]} />
        </Panel>
        <Panel titulo="Próximos vencimientos" sub="Facturas y cheques">
          <Tabla columnas={['Vence', 'Detalle', 'Monto']} vacio={!venc.length}>
            {venc.map((v) => (
              <tr key={v.id}><td><Vence f={v.f} /></td><td>{v.que}<br /><small>{v.quien}</small></td><td className="num">{clp(v.monto)}</td></tr>
            ))}
          </Tabla>
        </Panel>
        <Panel ir="finanzas-panel" titulo="Proyección de caja" sub="Próximos 30 días" ancho="doble"
          tabla={{ columnas: ['Día', 'Sin ventas', 'Con ventas'], filas: proy.etiquetas.map((e, i) => [e, clp(proy.sin[i]), clp(proy.con[i])]) }}>
          <Lineas etiquetas={proy.etiquetas} cada={5} series={[
            { k: 'con', nombre: 'Con ventas promedio', color: C.verde, datos: proy.con },
            { k: 'sin', nombre: 'Sin ventas nuevas', color: C.vino, datos: proy.sin, dash: true },
          ]} />
        </Panel>
        <Panel titulo="Quién nos debe más" sub="Clientes y abasteros">
          <Tabla columnas={['Nombre', 'Tipo', 'Saldo']} vacio={!deudores.length}>
            {deudores.map((d) => (
              <tr key={d.tipo + d.nombre}><td>{d.nombre}</td><td>{d.tipo}</td><td className="num">{clp(d.saldo)}</td></tr>
            ))}
          </Tabla>
        </Panel>
        <Panel ir="carniceria-panel" titulo="Ventas por familia" sub="Mes en curso"
          tabla={{ columnas: ['Familia', 'Monto'], filas: familias.map((p) => [p.nombre, clp(p.valor)]) }}>
          <Dona items={familias} centro={`${Math.round((familias[0]?.valor / Math.max(1, suma(familias, (x) => x.valor))) * 100)}%`} subcentro={familias[0]?.nombre} />
        </Panel>
        <Panel ir="matadero-panel" titulo="Animales faenados por semana" sub="Últimas 14 semanas" ancho="doble"
          tabla={{ columnas: ['Semana del', 'Animales'], filas: semanas.map((s) => [corto(s), sem[s]]) }}>
          <Lineas etiquetas={semanas.map(corto)} cada={2} area formato={num} series={[{ k: 'n', nombre: 'Animales', color: C.vino, datos: semanas.map((s) => sem[s]) }]} />
        </Panel>
      </div>
    </>
  )
}
