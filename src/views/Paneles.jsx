import { TARIFA, entradas, faenaPorAbastero, proyeccion, saldoAbastero, salidas, validar, cajaActual } from '../calc.js'
import { C, Barras, Dona, Kpi, Lineas, Panel, SERIE, conOtras } from '../charts.jsx'
import { ABASTEROS, ESPECIES, FAMILIAS, PLANTAS } from '../data.js'
import { Cortes } from '../ui.jsx'
import {
  clp, corto, diaCorto, diasPara, enDias, enPeriodo, hoy, lunes, mes, mesActual, mesDesplazado, nombreMes, num, suma, variacion,
} from '../util.js'

const diaHoy = () => Number(hoy().slice(8))
const hasta = (f, m) => mes(f) === m && Number(f.slice(8)) <= diaHoy()
const pct = (n) => `${Math.round(n)}%`
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

// =============================================================== Matadero

export function PanelMatadero({ db, periodo: P }) {
  const mA = mesActual()
  const mP = mesDesplazado(-1)
  const fA = db.faena.filter((a) => enPeriodo(a.fecha, P.a))
  const fP = db.faena.filter((a) => enPeriodo(a.fecha, P.p))
  const kg = (l) => suma(l, (a) => a.peso || 0)
  const prom = (l) => { const c = l.filter((a) => a.peso).length; return c ? kg(l) / c : 0 }

  const saldos = ABASTEROS.map((nombre, i) => ({ nombre, saldo: saldoAbastero(db, i + 1) })).filter((a) => a.saldo > 0)
  const probs = validar(db.faena)
  const delMes = fA
  const conProb = delMes.filter((a) => probs.has(a.id)).length
  const limpio = delMes.length ? ((delMes.length - conProb) / delMes.length) * 100 : 100

  // Cuadratura del mes anterior: cuántas casillas no cuadran
  let descuadres = 0
  PLANTAS.forEach((planta) => {
    const f = db.facturasMatadero.find((x) => x.planta === planta && x.mes === mP)
    if (!f) return
    ESPECIES.forEach(([e]) => {
      const g = db.guias.filter((x) => x.planta === planta && mes(x.fecha) === mP && x.esp === e)
      if (f.lineas[e][0] !== suma(g, (x) => x.n)) descuadres++
      if (f.lineas[e][1] !== suma(g, (x) => x.kg)) descuadres++
    })
  })

  const fechas = [...new Set(db.faena.map((a) => a.fecha))].sort()
  const porDia = fechas.slice(-24).map((f) => ({ etiqueta: corto(f), titulo: diaCorto(f), valores: { n: db.faena.filter((a) => a.fecha === f).length } }))
  const spark = porDia.slice(-12).map((d) => d.valores.n)

  const sem = {}
  db.faena.forEach((a) => { const l = lunes(a.fecha); sem[l] = (sem[l] || 0) + 1 })
  const semanas = Object.keys(sem).sort().slice(-14)

  const clases = {}
  fA.forEach((a) => { clases[a.clase] = (clases[a.clase] || 0) + 1 })
  const donaClases = conOtras(Object.entries(clases).map(([nombre, valor]) => ({ nombre, valor })))

  const cats = {}
  fA.forEach((a) => { cats[a.categoria] = (cats[a.categoria] || 0) + 1 })
  const donaCats = conOtras(Object.entries(cats).map(([nombre, valor]) => ({ nombre: `Cat. ${nombre}`, valor })))

  const bins = []
  for (let b = 160; b < 440; b += 20) bins.push(b)
  const hist = bins.map((b) => ({
    etiqueta: String(b), titulo: `${b}–${b + 19} kg`,
    valores: { n: db.faena.filter((a) => a.peso >= b && a.peso < b + 20).length },
  }))

  const mesesF = [-3, -2, -1, 0].map(mesDesplazado)
  const facturadoCobrado = mesesF.map((m) => ({
    etiqueta: nombreMes(m), titulo: m,
    valores: {
      fact: db.faena.filter((a) => a.abastero && mes(a.fecha) === m).length * TARIFA,
      cob: suma(db.abonos.filter((b) => mes(b.fecha) === m)),
    },
  }))

  const por = faenaPorAbastero(fA, null)
  const top = ABASTEROS.map((nombre, i) => ({ nombre, valor: por[i + 1]?.n || 0 })).sort((a, b) => b.valor - a.valor).slice(0, 8)

  return (
    <>
      <div className="kpis">
        <Kpi ir="matadero-faena" titulo="Animales faenados" valor={fA.length} formato={num} delta={variacion(fA.length, fP.length)} spark={spark} sufijo={P.vs} />
        <Kpi ir="matadero-faena" titulo="Kilos faenados" valor={kg(fA)} formato={(n) => `${num(n)} kg`} delta={variacion(kg(fA), kg(fP))} sufijo={P.vs} />
        <Kpi ir="matadero-faena" titulo="Peso promedio" valor={prom(fA)} formato={(n) => `${num(n)} kg`} delta={variacion(prom(fA), prom(fP))} sufijo={P.vs} />
        <Kpi ir="matadero-abasteros" titulo="Facturación de faena" valor={fA.filter((a) => a.abastero).length * TARIFA} delta={variacion(fA.length, fP.length)} sufijo={P.vs} />
        <Kpi ir="matadero-abasteros" titulo="Por cobrar a abasteros" valor={suma(saldos, (a) => a.saldo)} nota={`${saldos.length} abasteros con saldo`} />
        <Kpi ir="matadero-faena" titulo="Calidad de los datos" valor={limpio} formato={pct} nota={`${conProb} animales con observaciones`} />
        <Kpi ir="matadero-cuadratura" titulo="Descuadres de cuadratura" valor={descuadres} formato={num} nota={`mes de ${nombreMes(mP)}`} />
        <Kpi ir="matadero-faena" titulo="Días de faena" valor={new Set(fA.map((a) => a.fecha)).size} formato={num} nota={P.nombre.toLowerCase()} />
      </div>

      <div className="rejilla-paneles">
        <Panel ir="matadero-faena" titulo="Animales por día de faena" sub="Últimas 24 faenas" ancho="doble"
          tabla={{ columnas: ['Día', 'Animales'], filas: porDia.map((d) => [d.titulo, d.valores.n]) }}>
          <Barras datos={porDia} series={[{ k: 'n', nombre: 'Animales', color: C.vino }]} formato={num} cada={3} />
        </Panel>
        <Panel titulo="Clases de animal" sub={P.nombre}
          tabla={{ columnas: ['Clase', 'Animales'], filas: donaClases.map((d) => [d.nombre, d.valor]) }}>
          <Dona items={donaClases} formato={(n) => `${num(n)}`} centro={num(donaClases.reduce((t, x) => t + x.valor, 0))} subcentro="animales" />
        </Panel>
        <Panel titulo="Animales por semana" sub="Últimas 14 semanas" ancho="doble"
          tabla={{ columnas: ['Semana del', 'Animales'], filas: semanas.map((s) => [corto(s), sem[s]]) }}>
          <Lineas etiquetas={semanas.map(corto)} series={[{ k: 'n', nombre: 'Animales', color: C.vino, datos: semanas.map((s) => sem[s]) }]} formato={num} area cada={2} />
        </Panel>
        <Panel ir="matadero-abasteros" titulo="Mayores abasteros" sub={P.nombre}>
          <Cortes items={top} formato={(n) => `${n} animales`} />
        </Panel>
        <Panel titulo="Distribución de pesos" sub="Kilos por animal, todos los meses" ancho="doble"
          tabla={{ columnas: ['Rango', 'Animales'], filas: hist.map((h) => [h.titulo, h.valores.n]) }}>
          <Barras datos={hist} series={[{ k: 'n', nombre: 'Animales', color: C.verde }]} formato={num} cada={2} />
        </Panel>
        <Panel ir="matadero-faena" titulo="Calidad de los datos" sub={P.nombre}
          tabla={{ columnas: ['Estado', 'Animales'], filas: [['Sin observaciones', delMes.length - conProb], ['Con observaciones', conProb]] }}>
          <Dona
            items={[{ nombre: 'Sin observaciones', valor: delMes.length - conProb, color: C.verde }, { nombre: 'Con observaciones', valor: conProb, color: C.vino }]}
            formato={num} centro={pct(limpio)} subcentro="datos limpios"
          />
        </Panel>
        <Panel titulo="Categorías de animal" sub={P.nombre}
          tabla={{ columnas: ['Categoría', 'Animales'], filas: donaCats.map((d) => [d.nombre, d.valor]) }}>
          <Dona items={donaCats} formato={num} centro={num(donaCats.reduce((t, x) => t + x.valor, 0))} subcentro="animales" />
        </Panel>
        <Panel ir="matadero-abasteros" titulo="Facturado vs. cobrado" sub="Servicio de faena por mes" ancho="doble"
          tabla={{ columnas: ['Mes', 'Facturado', 'Cobrado'], filas: facturadoCobrado.map((d) => [d.etiqueta, clp(d.valores.fact), clp(d.valores.cob)]) }}>
          <Barras datos={facturadoCobrado} series={[{ k: 'fact', nombre: 'Facturado', color: C.vino }, { k: 'cob', nombre: 'Cobrado', color: C.verde }]} />
        </Panel>
      </div>
    </>
  )
}

// =============================================================== Carnicería

export function PanelCarniceria({ db, periodo: P }) {
  const mA = mesActual()
  const mP = mesDesplazado(-1)
  const vA = db.ventas.filter((v) => enPeriodo(v.fecha, P.a))
  const vP = db.ventas.filter((v) => enPeriodo(v.fecha, P.p))
  const tot = (l) => suma(l, (v) => v.total)
  const ticket = (l) => (l.length ? tot(l) / l.length : 0)
  const kgs = (l) => suma(l.flatMap((v) => v.items), (i) => i.kg)
  const hoyV = db.ventas.filter((v) => v.fecha === hoy())
  const sinCobrar = db.ventas.filter((v) => !v.pagada)
  const credito = vA.filter((v) => v.pago === 'crédito')
  const mesCompleto = vA

  const dias30 = Array.from({ length: 30 }, (_, i) => enDias(i - 29))
  const diario = dias30.map((f) => {
    const l = db.ventas.filter((v) => v.fecha === f)
    return { etiqueta: corto(f), titulo: diaCorto(f), valores: { boleta: tot(l.filter((v) => v.tipo === 'boleta')), factura: tot(l.filter((v) => v.tipo === 'factura')) } }
  })
  const spark = diario.slice(-14).map((d) => d.valores.boleta + d.valores.factura)

  const horas = Array.from({ length: 11 }, (_, i) => 9 + i)
  const porHora = horas.map((h) => ({
    etiqueta: `${h}h`, titulo: `${h}:00 a ${h}:59`,
    valores: { t: tot(db.ventas.filter((v) => Number(v.hora.slice(0, 2)) === h)) },
  }))

  const porDow = [1, 2, 3, 4, 5, 6].map((d) => {
    const dias = [...new Set(db.ventas.filter((v) => new Date(v.fecha + 'T12:00:00').getDay() === d && v.fecha !== hoy()).map((v) => v.fecha))]
    const t = suma(db.ventas.filter((v) => dias.includes(v.fecha)), (v) => v.total)
    return { etiqueta: DIAS[d - 1], titulo: DIAS[d - 1], valores: { t: dias.length ? Math.round(t / dias.length) : 0 } }
  })

  const pagos = conOtras(['efectivo', 'tarjeta', 'transferencia', 'crédito'].map((p) => ({ nombre: p, valor: tot(mesCompleto.filter((v) => v.pago === p)) })))
  const familias = conOtras(FAMILIAS.map((f) => ({ nombre: f, valor: suma(mesCompleto.flatMap((v) => v.items).filter((i) => i.familia === f), (i) => i.monto) })))

  const prods = {}
  mesCompleto.forEach((v) => v.items.forEach((i) => { prods[i.producto] = (prods[i.producto] || 0) + i.monto }))
  const topProd = Object.entries(prods).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([nombre, valor]) => ({ nombre, valor }))
  const cli = {}
  mesCompleto.filter((v) => v.tipo === 'factura').forEach((v) => { cli[v.cliente] = (cli[v.cliente] || 0) + v.total })
  const tipos = [
    { nombre: 'Boletas', valor: tot(mesCompleto.filter((v) => v.tipo === 'boleta')), color: C.verde },
    { nombre: 'Facturas', valor: tot(mesCompleto.filter((v) => v.tipo === 'factura')), color: C.vino },
  ]
  const topCli = Object.entries(cli).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([nombre, valor]) => ({ nombre, valor }))

  return (
    <>
      <div className="kpis">
        <Kpi ir="carniceria-ventas" titulo="Ventas del período" valor={tot(vA)} delta={variacion(tot(vA), tot(vP))} spark={spark} sufijo={P.vs} />
        <Kpi ir="carniceria-ventas" titulo="Documentos emitidos" valor={vA.length} formato={num} delta={variacion(vA.length, vP.length)} sufijo={P.vs} />
        <Kpi ir="carniceria-ventas" titulo="Ticket promedio" valor={ticket(vA)} delta={variacion(ticket(vA), ticket(vP))} sufijo={P.vs} />
        <Kpi ir="carniceria-ventas" titulo="Kilos vendidos" valor={kgs(vA)} formato={(n) => `${num(n)} kg`} delta={variacion(kgs(vA), kgs(vP))} sufijo={P.vs} />
        <Kpi ir="carniceria-caja" titulo="Ventas de hoy" valor={tot(hoyV)} nota={`${hoyV.length} documentos`} />
        <Kpi ir="carniceria-cobrar" titulo="Por cobrar a clientes" valor={tot(sinCobrar)} nota={`${sinCobrar.length} facturas pendientes`} />
        <Kpi ir="carniceria-cobrar" titulo="Ventas a crédito" valor={vA.length ? (credito.length / vA.length) * 100 : 0} formato={pct} nota="de los documentos del período" />
        <Kpi ir="carniceria-cobrar" titulo="Clientes con factura" valor={new Set(vA.filter((v) => v.tipo === 'factura').map((v) => v.cliente)).size} formato={num} nota={P.nombre.toLowerCase()} />
      </div>

      <div className="rejilla-paneles">
        <Panel ir="carniceria-ventas" titulo="Ventas diarias" sub="Últimos 30 días, boletas y facturas" ancho="doble"
          tabla={{ columnas: ['Día', 'Boletas', 'Facturas'], filas: diario.map((d) => [d.titulo, clp(d.valores.boleta), clp(d.valores.factura)]) }}>
          <Barras datos={diario} apilado cada={3} series={[{ k: 'boleta', nombre: 'Boletas', color: C.verde }, { k: 'factura', nombre: 'Facturas', color: C.vino }]} />
        </Panel>
        <Panel ir="carniceria-caja" titulo="Formas de pago" sub={P.nombre}
          tabla={{ columnas: ['Forma', 'Monto'], filas: pagos.map((p) => [p.nombre, clp(p.valor)]) }}>
          <Dona items={pagos} centro={`${pagos.length}`} subcentro="formas de pago" />
        </Panel>
        <Panel titulo="Ventas por hora" sub="Todo el historial, para planificar turnos" ancho="doble"
          tabla={{ columnas: ['Hora', 'Ventas'], filas: porHora.map((d) => [d.titulo, clp(d.valores.t)]) }}>
          <Barras datos={porHora} series={[{ k: 't', nombre: 'Ventas', color: C.ocre }]} />
        </Panel>
        <Panel titulo="Familias de producto" sub={P.nombre}
          tabla={{ columnas: ['Familia', 'Monto'], filas: familias.map((p) => [p.nombre, clp(p.valor)]) }}>
          <Dona items={familias} centro={`${Math.round((familias[0]?.valor / Math.max(1, suma(familias, (x) => x.valor))) * 100)}%`} subcentro={familias[0]?.nombre} />
        </Panel>
        <Panel titulo="Venta promedio por día de la semana" sub="Pesos por día" ancho="doble"
          tabla={{ columnas: ['Día', 'Promedio'], filas: porDow.map((d) => [d.titulo, clp(d.valores.t)]) }}>
          <Barras datos={porDow} series={[{ k: 't', nombre: 'Promedio', color: C.azul }]} />
        </Panel>
        <Panel ir="carniceria-ventas" titulo="Productos que más venden" sub={P.nombre}>
          <Cortes items={topProd} />
        </Panel>
        <Panel ir="carniceria-cobrar" titulo="Mejores clientes con factura" sub={P.nombre} ancho="doble">
          <Cortes items={topCli} />
        </Panel>
        <Panel titulo="Boletas vs. facturas" sub={P.nombre}>
          <Dona items={tipos} centro={`${Math.round((tipos[1].valor / Math.max(1, tipos[0].valor + tipos[1].valor)) * 100)}%`} subcentro="en facturas" />
        </Panel>
      </div>
    </>
  )
}

// =============================================================== Finanzas

export function PanelFinanzas({ db, periodo: P }) {
  const mA = mesActual()
  const mP = mesDesplazado(-1)
  const ent = entradas(db)
  const sal = salidas(db)
  const mtd = (l, r) => suma(l.filter((x) => enPeriodo(x.fecha, r)))
  const delMes = (l, m) => suma(l.filter((x) => mes(x.fecha) === m))
  const caja = cajaActual(db)
  const proy = proyeccion(db)

  const pendientes = db.facturas.filter((f) => f.estado === 'pendiente')
  const cheques = db.cheques.filter((c) => !c.cobrado)
  const sinCobrar = db.ventas.filter((v) => !v.pagada)
  const saldosAb = ABASTEROS.map((_, i) => saldoAbastero(db, i + 1)).map((s, i) => ({ s, enCurso: (faenaPorAbastero(db.faena, mA)[i + 1]?.n || 0) * TARIFA }))
  const porCobrarAb = suma(saldosAb.filter((x) => x.s > 0), (x) => x.s)
  const atrasadoAb = suma(saldosAb, (x) => Math.max(0, x.s - x.enCurso))
  const edad = (v) => Math.round((new Date(hoy()) - new Date(v.fecha)) / 86400000)
  const cliAtras = suma(sinCobrar.filter((v) => edad(v) > 30), (v) => v.total)

  const flujo = [-3, -2, -1, 0].map(mesDesplazado).map((m) => ({
    etiqueta: nombreMes(m), titulo: m, valores: { e: delMes(ent, m), s: delMes(sal, m) },
  }))
  const resultadoMes = mtd(ent, P.a) - mtd(sal, P.a)

  const tramo = (d) => (d < 0 ? 0 : d <= 7 ? 1 : d <= 15 ? 2 : d <= 30 ? 3 : 4)
  const nombresTramo = ['Vencido', '0–7 días', '8–15 días', '16–30 días', 'Más de 30']
  const venc = nombresTramo.map((n, i) => ({
    etiqueta: n, valores: {
      f: suma(pendientes.filter((f) => tramo(diasPara(f.vence)) === i)),
      c: suma(cheques.filter((c) => tramo(diasPara(c.fecha)) === i)),
    },
  }))

  const cobrar = [
    { etiqueta: 'Clientes', valores: { corr: suma(sinCobrar, (v) => v.total) - cliAtras, atr: cliAtras } },
    { etiqueta: 'Abasteros', valores: { corr: Math.max(0, porCobrarAb - atrasadoAb), atr: atrasadoAb } },
  ]

  const egresos = {}
  db.facturas.filter((f) => f.estado === 'pagada' && enPeriodo(f.fechaPago || '', P.a)).forEach((f) => { egresos.Proveedores = (egresos.Proveedores || 0) + f.monto })
  db.cheques.filter((c) => c.cobrado && enPeriodo(c.fechaCobro || c.fecha, P.a)).forEach((c) => { egresos.Proveedores = (egresos.Proveedores || 0) + c.monto })
  db.gastos.filter((g) => enPeriodo(g.fecha, P.a)).forEach((g) => { egresos[g.concepto] = (egresos[g.concepto] || 0) + g.monto })
  const egresosL = Object.entries(egresos).sort((a, b) => b[1] - a[1]).map(([nombre, valor]) => ({ nombre, valor }))

  const prov = {}
  db.facturas.forEach((f) => { prov[f.proveedor] = (prov[f.proveedor] || 0) + f.monto })
  const topProv = Object.entries(prov).sort((a, b) => b[1] - a[1]).map(([nombre, valor]) => ({ nombre, valor }))

  const gasto = (m, c) => suma(db.gastos.filter((g) => mes(g.fecha) === m && g.concepto === c))
  const filaRes = (m) => {
    const vent = suma(db.ventas.filter((v) => hasta(v.fecha, m)), (v) => v.total)
    const fae = db.faena.filter((a) => a.abastero && hasta(a.fecha, m)).length * TARIFA
    const comp = suma(db.facturas.filter((f) => hasta(f.fecha, m)))
    const sue = gasto(m, 'Sueldos')
    const arr = gasto(m, 'Arriendo local')
    const luz = gasto(m, 'Luz, agua y gas')
    const ing = vent + fae
    const cos = comp + sue + arr + luz
    return { vent, fae, ing, comp, sue, arr, luz, cos, res: ing - cos, mar: ing ? ((ing - cos) / ing) * 100 : 0 }
  }
  const rA = filaRes(mA)
  const rP = filaRes(mP)
  const filasRes = [
    ['Ventas de la carnicería', 'vent'], ['Ingresos por faena', 'fae'], ['Total ingresos', 'ing', true],
    ['Compras de mercadería', 'comp'], ['Remuneraciones', 'sue'], ['Arriendo', 'arr'], ['Luz, agua y gas', 'luz'],
    ['Total costos y gastos', 'cos', true], ['Resultado', 'res', true],
  ]

  return (
    <>
      <div className="kpis">
        <Kpi destacado ir="carniceria-caja" titulo="Caja hoy" valor={caja} nota="saldo estimado" />
        <Kpi ir="carniceria-ventas" titulo="Entra en el período" valor={mtd(ent, P.a)} delta={variacion(mtd(ent, P.a), mtd(ent, P.p))} sufijo={P.vs} />
        <Kpi ir="finanzas-pagar" titulo="Sale en el período" valor={mtd(sal, P.a)} delta={variacion(mtd(sal, P.a), mtd(sal, P.p))} subeEsBueno={false} sufijo={P.vs} />
        <Kpi ir="finanzas-cheques" titulo="Resultado de caja" valor={resultadoMes} nota="entra menos sale" />
        <Kpi ir="carniceria-cobrar" titulo="Por cobrar" valor={suma(sinCobrar, (v) => v.total) + porCobrarAb} nota={`${sinCobrar.length} facturas y ${saldosAb.filter((x) => x.s > 0).length} abasteros`} />
        <Kpi ir="finanzas-pagar" titulo="Por pagar" valor={suma(pendientes) + suma(cheques)} nota={`${pendientes.length} facturas y ${cheques.length} cheques`} />
        <Kpi ir="finanzas-cheques" titulo="Caja mínima proyectada" valor={proy.minimo} nota="en 30 días, sin ventas nuevas" />
        <Kpi titulo="Margen del mes" valor={rA.mar} formato={pct} nota="resultado sobre ingresos" />
      </div>

      <div className="rejilla-paneles">
        <Panel titulo="Flujo de caja mensual" sub="Entra vs. sale" ancho="doble"
          tabla={{ columnas: ['Mes', 'Entra', 'Sale', 'Neto'], filas: flujo.map((d) => [d.etiqueta, clp(d.valores.e), clp(d.valores.s), clp(d.valores.e - d.valores.s)]) }}>
          <Barras datos={flujo} series={[{ k: 'e', nombre: 'Entra', color: C.verde }, { k: 's', nombre: 'Sale', color: C.vino }]} />
        </Panel>
        <Panel titulo="Egresos del período" sub={P.nombre}>
          <Cortes items={egresosL} />
        </Panel>
        <Panel ir="finanzas-cheques" titulo="Proyección de caja a 30 días" sub="Con y sin ventas nuevas" ancho="doble"
          tabla={{ columnas: ['Día', 'Sin ventas', 'Con ventas'], filas: proy.etiquetas.map((e, i) => [e, clp(proy.sin[i]), clp(proy.con[i])]) }}>
          <Lineas etiquetas={proy.etiquetas} cada={5} series={[
            { k: 'con', nombre: 'Con ventas promedio', color: C.verde, datos: proy.con },
            { k: 'sin', nombre: 'Sin ventas nuevas', color: C.vino, datos: proy.sin, dash: true },
          ]} />
        </Panel>
        <Panel ir="finanzas-pagar" titulo="Compras por proveedor" sub="Últimos 6 meses">
          <Cortes items={topProv} />
        </Panel>
        <Panel ir="finanzas-pagar" titulo="Compromisos por vencer" sub="Facturas y cheques" ancho="doble"
          tabla={{ columnas: ['Plazo', 'Facturas', 'Cheques'], filas: venc.map((d) => [d.etiqueta, clp(d.valores.f), clp(d.valores.c)]) }}>
          <Barras datos={venc} apilado series={[{ k: 'f', nombre: 'Facturas', color: C.ocre }, { k: 'c', nombre: 'Cheques', color: C.azul }]} />
        </Panel>
        <Panel ir="carniceria-cobrar" titulo="Por cobrar" sub="Corriente vs. atrasado"
          tabla={{ columnas: ['Quién', 'Corriente', 'Atrasado'], filas: cobrar.map((d) => [d.etiqueta, clp(d.valores.corr), clp(d.valores.atr)]) }}>
          <Barras ancho={340} datos={cobrar} apilado series={[{ k: 'corr', nombre: 'Corriente', color: C.verde }, { k: 'atr', nombre: 'Atrasado', color: C.vino }]} />
        </Panel>
      </div>

      <section className="panel">
        <div className="panel-cab"><div><h2>Estado de resultados simplificado</h2><small>Ingresos y compras hasta el día {diaHoy()} de cada mes; gastos fijos del mes completo</small></div></div>
        <div className="scroll">
          <table>
            <thead><tr><th>Concepto</th><th>{nombreMes(mA)}</th><th>{nombreMes(mP)}</th></tr></thead>
            <tbody>
              {filasRes.map(([n, k, fuerte]) => (
                <tr key={k} className={fuerte ? 'total' : ''}>
                  <td>{n}</td><td className="num">{clp(rA[k])}</td><td className="num">{clp(rP[k])}</td>
                </tr>
              ))}
              <tr><td>Margen sobre ingresos</td><td className="num">{pct(rA.mar)}</td><td className="num">{pct(rP.mar)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
