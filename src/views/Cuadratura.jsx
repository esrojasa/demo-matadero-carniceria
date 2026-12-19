import { useState } from 'react'
import { C, Barras, Kpi, Panel } from '../charts.jsx'
import { ESPECIES, PLANTAS } from '../data.js'
import { Cortes, Formulario } from '../ui.jsx'
import { corto, descargarCSV, diaCorto, enDias, fecha, hoy, mes, mesDesplazado, nombreMes, nombreMesLargo, num, suma } from '../util.js'

const MESES = [-1, 0].map(mesDesplazado)
const total = (guias, e) => [suma(guias.filter((g) => g.esp === e), (g) => g.n), suma(guias.filter((g) => g.esp === e), (g) => g.kg)]
const signo = (x) => (x > 0 ? `+${num(x)}` : num(x))

// Calcula la cuadratura de un mes: por planta, guías vs. factura, especie por especie.
function calcular(db, m) {
  return PLANTAS.map((planta) => {
    const guias = db.guias.filter((g) => g.planta === planta && mes(g.fecha) === m).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.guia - b.guia)
    const factura = db.facturasMatadero.find((f) => f.planta === planta && f.mes === m)
    const filas = ESPECIES.map(([e, nombre]) => {
      const [gn, gk] = total(guias, e)
      const [fn, fk] = factura ? factura.lineas[e] : [null, null]
      return { e, nombre, gn, gk, fn, fk, dn: factura ? fn - gn : null, dk: factura ? fk - gk : null }
    }).filter((f) => f.gn || f.gk || f.fn || f.fk)
    const casillas = factura ? filas.flatMap((f) => [f.dn, f.dk]) : []
    const malas = casillas.filter((x) => x !== 0).length
    return { planta, guias, factura, filas, casillas: casillas.length, malas }
  })
}

function Estado({ ok, texto }) {
  return <span className={`chip ${ok ? 'verde' : 'rojo'}`}>{ok ? '✔ ' : '⚠ '}{texto}</span>
}

export function Cuadratura({ db, set, avisar }) {
  const [m, setM] = useState(mesDesplazado(-1))
  const bloques = calcular(db, m)
  const cierre = (db.cuadraturaCierre || {})[m] || {}
  const guiasMes = bloques.flatMap((b) => b.guias)

  const descuadres = suma(bloques, (b) => b.malas)
  const sinFactura = bloques.filter((b) => !b.factura && b.guias.length).length
  const kgDif = suma(bloques.flatMap((b) => b.filas), (f) => Math.abs(f.dk || 0))
  const casillas = suma(bloques, (b) => b.casillas)
  const avance = casillas ? Math.round(((casillas - descuadres) / casillas) * 100) : 0
  const lista = descuadres === 0 && sinFactura === 0 && guiasMes.length > 0

  const estadoMes = (mm) => {
    const bl = calcular(db, mm)
    const pend = suma(bl, (b) => b.malas) + bl.filter((b) => !b.factura && b.guias.length).length
    return bl.some((b) => b.guias.length) ? ((db.cuadraturaCierre || {})[mm]?.cerrada ? 'cerrada' : pend ? `${pend} por resolver` : 'lista para cerrar') : 'sin guías'
  }

  const cambiarFactura = (id, fn) => set((d) => ({ ...d, facturasMatadero: d.facturasMatadero.map((f) => (f.id === id ? fn(f) : f)) }))
  const ponerLinea = (f, e, k, v) => cambiarFactura(f.id, (x) => ({ ...x, lineas: { ...x.lineas, [e]: x.lineas[e].map((y, j) => (j === k ? v : y)) } }))
  const usarGuias = (b, filas) => {
    cambiarFactura(b.factura.id, (x) => ({ ...x, lineas: { ...x.lineas, ...Object.fromEntries(filas.map((f) => [f.e, [f.gn, f.gk]])) } }))
    avisar('Factura ajustada', `${b.planta}: se igualó a las guías (${filas.map((f) => f.nombre).join(', ')}).`)
  }
  const crearFactura = (planta, guias, vacia) => {
    const lineas = Object.fromEntries(ESPECIES.map(([e]) => [e, vacia ? [0, 0] : total(guias, e)]))
    const numero = Math.max(1879, ...db.facturasMatadero.map((f) => f.numero)) + 1
    set((d) => ({ ...d, facturasMatadero: [...d.facturasMatadero, { id: `fm-${planta}-${m}`, mes: m, planta, numero, lineas }] }))
    avisar('Factura cargada', vacia ? `${planta}: ingresa los datos de la factura del matadero.` : `${planta}: se copiaron los totales de las guías.`)
  }
  const agregarGuia = ({ planta, especie, fecha: f, guia, n, kg }) => {
    const esp = ESPECIES.find(([, nombre]) => nombre === especie)[0]
    set((d) => ({ ...d, guias: [...d.guias, { id: `g-${Date.now()}`, planta, fecha: f, guia, esp, n, kg }] }))
    avisar('Guía agregada', `${planta} · ${especie} · ${n} animales`)
  }
  const quitarGuia = (id) => set((d) => ({ ...d, guias: d.guias.filter((g) => g.id !== id) }))
  const guardarCierre = (parche) => set((d) => ({ ...d, cuadraturaCierre: { ...(d.cuadraturaCierre || {}), [m]: { ...(d.cuadraturaCierre?.[m] || {}), ...parche } } }))
  const cerrar = () => { guardarCierre({ cerrada: true, fecha: hoy() }); avisar('Cuadratura cerrada', `${nombreMesLargo(m)} quedó conciliada.`) }

  const exportar = () => {
    const filas = bloques.flatMap((b) => b.filas.map((f) => [b.planta, f.nombre, f.gn, f.gk, f.fn ?? '', f.fk ?? '', f.dn ?? '', f.dk ?? '']))
    descargarCSV(['Planta', 'Especie', 'Guías (cant.)', 'Guías (kg)', 'Factura (cant.)', 'Factura (kg)', 'Dif. cant.', 'Dif. kg'], filas, `cuadratura-${m}`)
  }

  // Gráficos
  const dias = [...new Set(guiasMes.map((g) => g.fecha))].sort()
  const porDia = dias.map((f) => ({
    etiqueta: corto(f), titulo: diaCorto(f),
    valores: Object.fromEntries(PLANTAS.map((p) => [p, suma(guiasMes.filter((g) => g.fecha === f && g.planta === p), (g) => g.n)])),
  }))
  const porEspecie = ESPECIES.map(([e, nombre]) => ({ nombre, valor: suma(guiasMes.filter((g) => g.esp === e), (g) => g.kg) })).filter((x) => x.valor).sort((a, b) => b.valor - a.valor)

  return (
    <>
      <div className="kpis">
        <Kpi destacado={lista || cierre.cerrada} titulo="Estado del mes" valor={cierre.cerrada ? 1 : lista ? 1 : 0} formato={() => (cierre.cerrada ? 'Cerrada' : lista ? 'Lista' : 'Pendiente')}
          nota={cierre.cerrada ? `cerrada el ${fecha(cierre.fecha)}` : lista ? 'todo cuadra, puedes cerrar' : `${descuadres + sinFactura} cosas por resolver`} />
        <Kpi titulo="Avance de la cuadratura" valor={avance} formato={(n) => `${n}%`} nota={`${casillas - descuadres} de ${casillas} casillas cuadran`} />
        <Kpi titulo="Casillas que no cuadran" valor={descuadres} formato={num} nota={sinFactura ? `y ${sinFactura} planta sin factura` : 'entre guías y factura'} />
        <Kpi titulo="Diferencia en kilos" valor={kgDif} formato={(n) => `${num(n)} kg`} nota="suma de diferencias absolutas" />
      </div>

      <section>
        <div className="barra-titulo">
          <h2>Cuadratura mensual</h2>
          <div className="acciones">
            <button className="secundario" onClick={exportar}>⬇ Exportar CSV</button>
            <button className="secundario" onClick={() => window.print()}>🖨 Imprimir</button>
          </div>
        </div>
        <div className="selector">
          {MESES.map((x) => (
            <button key={x} className={x === m ? 'activo' : ''} onClick={() => setM(x)}>
              {nombreMesLargo(x)} <small className="est">{estadoMes(x)}</small>
            </button>
          ))}
        </div>
        <p className="nota">Se compara cada guía de despacho del matadero con lo que cobra la factura mensual, por planta y por especie. Una casilla en verde cuadra; en rojo hay diferencia.</p>
      </section>

      {bloques.map((b) => (
        <section key={b.planta} className={b.malas ? 'planta mala' : 'planta'}>
          <div className="barra-titulo">
            <div>
              <h2>Planta {b.planta}</h2>
              <small>{b.guias.length} guías en {nombreMes(m)}</small>
            </div>
            {b.factura
              ? <div className="acciones"><Estado ok={b.malas === 0} texto={b.malas === 0 ? 'Cuadra' : `${b.malas} diferencias`} />
                  <label className="enlinea-l">Factura N°
                    <input className="mini corto" type="number" value={b.factura.numero} onChange={(e) => cambiarFactura(b.factura.id, (x) => ({ ...x, numero: Number(e.target.value) }))} />
                  </label></div>
              : b.guias.length ? <Estado ok={false} texto="Falta la factura" /> : null}
          </div>

          {b.factura && b.casillas > 0 && (
            <div className="avance"><div><i style={{ width: `${((b.casillas - b.malas) / b.casillas) * 100}%` }} /></div><small>{b.casillas - b.malas} de {b.casillas} casillas cuadran</small></div>
          )}

          {b.factura && b.malas > 0 && <p className="solo-movil"><button className="secundario" onClick={() => usarGuias(b, b.filas)}>Igualar todo a las guías</button></p>}

          {!b.guias.length && <p className="vacio">No hay guías este mes.</p>}

          {b.guias.length > 0 && !b.factura && (
            <div className="panel-aviso">
              <b>Todavía no hay factura del matadero para esta planta.</b>
              <div className="acciones">
                <button onClick={() => crearFactura(b.planta, b.guias, false)}>Copiar los totales de las guías</button>
                <button className="secundario" onClick={() => crearFactura(b.planta, b.guias, true)}>Ingresar la factura a mano</button>
              </div>
            </div>
          )}

          {b.guias.length > 0 && (
            <div className="scroll">
              <table className="cuadre">
                <thead>
                  <tr><th rowSpan={2}>Especie</th><th colSpan={2}>Animales</th><th colSpan={2}>Kilos</th><th rowSpan={2} className="m-oculta">Estado</th><th rowSpan={2} className="m-oculta"></th></tr>
                  <tr><th>Guías</th><th>Factura</th><th>Guías</th><th>Factura</th></tr>
                </thead>
                <tbody>
                  {b.filas.map((f) => {
                    const ok = b.factura && f.dn === 0 && f.dk === 0
                    return (
                      <tr key={f.e} className={b.factura && !ok ? 'fila-alerta' : ''}>
                        <td><b>{f.nombre}</b></td>
                        <td className="num">{num(f.gn)}</td>
                        <td className="num">{b.factura ? <Celda dif={f.dn} valor={f.fn} onCambio={(v) => ponerLinea(b.factura, f.e, 0, v)} /> : '—'}</td>
                        <td className="num">{num(f.gk)} kg</td>
                        <td className="num">{b.factura ? <Celda dif={f.dk} valor={f.fk} onCambio={(v) => ponerLinea(b.factura, f.e, 1, v)} /> : '—'}</td>
                        <td className="m-oculta">{b.factura ? <Estado ok={ok} texto={ok ? 'Cuadra' : 'Revisar'} /> : <span className="chip gris">Sin factura</span>}</td>
                        <td className="m-oculta">{b.factura && !ok && <button className="enlace" onClick={() => usarGuias(b, [f])}>Igualar a guías</button>}</td>
                      </tr>
                    )
                  })}
                  <tr className="total">
                    <td>Total</td>
                    <td className="num">{num(suma(b.filas, (f) => f.gn))}</td>
                    <td className="num">{b.factura ? num(suma(b.filas, (f) => f.fn)) : '—'}</td>
                    <td className="num">{num(suma(b.filas, (f) => f.gk))} kg</td>
                    <td className="num">{b.factura ? `${num(suma(b.filas, (f) => f.fk))} kg` : '—'}</td>
                    <td colSpan={2} className="m-oculta">{b.factura && b.malas > 0 && <button className="enlace" onClick={() => usarGuias(b, b.filas)}>Igualar todo a las guías</button>}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <details className="agregar">
            <summary>Ver las {b.guias.length} guías de {b.planta}</summary>
            <div className="scroll">
              <table className="compacta">
                <thead><tr><th>Fecha</th><th>Guía N°</th><th>Especie</th><th>Animales</th><th>Kilos</th><th></th></tr></thead>
                <tbody>
                  {b.guias.map((g) => (
                    <tr key={g.id}>
                      <td>{fecha(g.fecha)}</td><td>{g.guia}</td><td>{ESPECIES.find(([e]) => e === g.esp)?.[1]}</td>
                      <td className="num">{g.n}</td><td className="num">{num(g.kg)}</td>
                      <td><button className="enlace" onClick={() => quitarGuia(g.id)}>Quitar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      ))}

      <section>
        <h2>Agregar una guía de despacho</h2>
        <Formulario
          boton="Agregar guía"
          campos={[
            { n: 'planta', l: 'Planta', t: 'select', o: PLANTAS },
            { n: 'fecha', l: 'Fecha', t: 'date', v: m === mesDesplazado(0) ? hoy() : enDias(-12) },
            { n: 'guia', l: 'N° de guía', t: 'number', v: 15700, min: 1 },
            { n: 'especie', l: 'Especie', t: 'select', o: ESPECIES.map(([, n]) => n) },
            { n: 'n', l: 'Animales', t: 'number', v: 10 },
            { n: 'kg', l: 'Kilos', t: 'number', v: 100 },
          ]}
          onGuardar={agregarGuia}
        />
        <p className="nota">La guía se suma al mes de su fecha y la cuadratura se recalcula al instante.</p>
      </section>

      <div className="columnas">
        <Panel titulo="Animales por día de guía" sub={nombreMesLargo(m)}
          tabla={{ columnas: ['Día', ...PLANTAS], filas: porDia.map((d) => [d.titulo, ...PLANTAS.map((p) => d.valores[p])]) }}>
          <Barras datos={porDia} apilado formato={num} cada={Math.ceil(porDia.length / 8)} series={PLANTAS.map((p, i) => ({ k: p, nombre: p, color: [C.vino, C.verde][i] }))} />
        </Panel>
        <Panel titulo="Kilos por especie" sub={nombreMesLargo(m)}>
          <Cortes items={porEspecie} formato={(n) => `${num(n)} kg`} />
        </Panel>
      </div>

      <section>
        <h2>Cierre del mes</h2>
        <label>Observaciones
          <textarea className="pegado" rows={3} value={cierre.nota || ''} onChange={(e) => guardarCierre({ nota: e.target.value })}
            placeholder="Ej.: Diferencia de 4 corderos en Bilbao; se pidió nota de crédito al matadero." />
        </label>
        <div className="acciones">
          {cierre.cerrada
            ? <><Estado ok texto={`Cerrada el ${fecha(cierre.fecha)}`} /><button className="secundario" onClick={() => guardarCierre({ cerrada: false })}>Reabrir</button></>
            : <><button disabled={!lista} onClick={cerrar}>Cerrar la cuadratura de {nombreMes(m)}</button>
                {!lista && <small>Resuelve las diferencias y carga las facturas para poder cerrar.</small>}</>}
        </div>
      </section>
    </>
  )
}

// Casilla de la factura: se edita y muestra al lado la diferencia contra las guías.
function Celda({ valor, dif, onCambio }) {
  return (
    <span className="celda">
      <input className="mini corto" type="number" value={valor} onChange={(e) => onCambio(Number(e.target.value))} />
      <small className={dif === 0 ? 'dif-ok' : 'dif-mal'}>{dif === 0 ? '✔' : signo(dif)}</small>
    </span>
  )
}
