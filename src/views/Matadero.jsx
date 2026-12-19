import { useMemo, useState } from 'react'
import { TARIFA, faenaPorAbastero, saldoAbastero, validar } from '../calc.js'
import { ABASTEROS, ESPECIES, PLANTAS, importarFaenaDia, pesoSimulado } from '../data.js'
import { Kpi } from '../charts.jsx'
import { Cortes, Ficha, Fichas, Formulario, Selector, Tabla } from '../ui.jsx'
import {
  clp, diaCorto, fecha, hoy, mes, mesActual, mesDesplazado, nombreMes, nombreMesLargo, num, suma,
} from '../util.js'


const CLASES_OPC = ['VQ', 'VAQ', 'NTO', 'VC', 'VV', 'VJ', 'NOV', 'TR', 'TORO']
const CATEGORIAS = ['V', 'U', 'N', 'C', 'O']
const DIENTES = ['DLN', '2D', '4D', '6D', '8D', '8DN']

// Interpreta lo pegado desde la planilla: "abastero DIIO" por línea, o solo el DIIO.
function leerPegado(texto, porDefecto) {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(\d{1,3})[\s;,]+(.+)$/)
    let ab = porDefecto
    let diio = l
    if (m && !/^\d{1,3}\s\d{12}$/.test(l)) { ab = Number(m[1]); diio = m[2].trim() }
    const solo = diio.replace(/\s/g, '')
    if (/^152\d{12}$/.test(solo)) diio = `152 ${solo.slice(3)}`
    else if (/^\d{12}$/.test(solo)) diio = `152 ${solo}`
    return { abastero: ab >= 1 && ab <= ABASTEROS.length ? ab : null, diio }
  })
}

function IngresoRapido({ dia, db, set, avisar }) {
  const [texto, setTexto] = useState('')
  const [porDefecto, setPorDefecto] = useState(0)
  const filas = leerPegado(texto, porDefecto)
  const existentes = new Set(db.faena.map((a) => a.diio))
  const vistos = new Set()
  let malos = 0, dups = 0
  filas.forEach((f) => {
    if (!/^152 \d{12}$/.test(f.diio)) malos++
    if (existentes.has(f.diio) || vistos.has(f.diio)) dups++
    vistos.add(f.diio)
  })
  const cargar = () => {
    set((d) => {
      const m = mes(dia)
      let corr = Math.max(0, ...d.faena.filter((a) => mes(a.fecha) === m).map((a) => a.corr))
      const nuevos = filas.map((f) => ({
        id: `${dia}-${++corr}-${Math.random().toString(36).slice(2, 6)}`, fecha: dia, corr, abastero: f.abastero, diio: f.diio,
        fma: '', rup: '', peso: null, dientes: '', cg: '', clase: '', categoria: '',
      }))
      return { ...d, faena: [...d.faena, ...nuevos] }
    })
    avisar('Animales cargados', `${filas.length} animales agregados al ${fecha(dia)}. Falta peso, dientes, C/G y clase.`)
    setTexto('')
  }
  return (
    <details className="agregar">
      <summary>+ Ingreso rápido: pegar animales desde la planilla</summary>
      <p className="nota">Pega una línea por animal: <b>abastero DIIO</b> (como en tu planilla) o solo el DIIO. El abastero 0 o desconocido queda sin asignar.</p>
      <label>Abastero por defecto
        <select className="mini" value={porDefecto} onChange={(e) => setPorDefecto(Number(e.target.value))}>
          <option value={0}>0 · Sin asignar</option>
          {ABASTEROS.map((n, k) => <option key={n} value={k + 1}>{k + 1} · {n}</option>)}
        </select>
      </label>
      <textarea
        className="pegado" rows={5} value={texto} onChange={(e) => setTexto(e.target.value)}
        placeholder={'22\t152 000024270098\n22\t152 000024270055\n0\t152 000011199119\n2651'}
      />
      {filas.length > 0 && (
        <p className="nota">
          {filas.length} animales
          {malos > 0 && <span className="chip rojo">{malos} DIIO mal formado</span>}
          {dups > 0 && <span className="chip rojo">{dups} duplicado</span>}
          {filas.filter((f) => !f.abastero).length > 0 && <span className="chip amarillo">{filas.filter((f) => !f.abastero).length} sin abastero</span>}
        </p>
      )}
      <button disabled={!filas.length} onClick={cargar}>Cargar {filas.length || ''} animales al {fecha(dia)}</button>
    </details>
  )
}

const MESES = [-3, -2, -1, 0].map(mesDesplazado)

// ---------------------------------------------------------------- Faena diaria

export function Faena({ db, set, avisar }) {
  const [m, setM] = useState(mesActual())
  const [dia, setDia] = useState(null)
  const problemas = useMemo(() => validar(db.faena), [db.faena])

  const dias = useMemo(
    () => [...new Set(db.faena.filter((a) => mes(a.fecha) === m).map((a) => a.fecha))].sort().reverse(),
    [db.faena, m],
  )
  const diaSel = dias.includes(dia) ? dia : dias[0]
  const animales = db.faena.filter((a) => a.fecha === diaSel).sort((a, b) => a.corr - b.corr)
  const delMes = db.faena.filter((a) => mes(a.fecha) === m)
  const yaImportada = db.faena.some((a) => a.fecha === hoy())

  const conProblema = (f) => db.faena.some((a) => a.fecha === f && problemas.has(a.id))
  const editar = (id, parche) =>
    set((d) => ({ ...d, faena: d.faena.map((a) => (a.id === id ? { ...a, ...parche } : a)) }))

  const importar = () => {
    set((d) => ({ ...d, faena: [...d.faena, ...importarFaenaDia(hoy(), d.faena)] }))
    setM(mesActual())
    setDia(hoy())
    avisar('Faena importada', 'Llegaron los animales de hoy sin abastero ni peso.')
  }
  const pesar = () => {
    set((d) => ({
      ...d,
      faena: d.faena.map((a) => (a.fecha === diaSel && a.peso == null ? { ...a, peso: pesoSimulado(a.clase) } : a)),
    }))
    avisar('Pesaje cargado', 'Se completaron los pesos faltantes del día.')
  }
  const asignarGrupo = (fma, abastero) =>
    set((d) => ({
      ...d,
      faena: d.faena.map((a) => (a.fecha === diaSel && a.fma === fma && !a.abastero ? { ...a, abastero } : a)),
    }))

  const sinAbastero = animales.filter((a) => !a.abastero)
  const grupos = [...new Set(sinAbastero.map((a) => a.fma))]
  const conPeso = animales.filter((a) => a.peso != null)
  const kg = suma(conPeso, (a) => a.peso)

  const delMesConPeso = delMes.filter((a) => a.peso != null)
  const porClase = Object.entries(
    delMes.reduce((o, a) => ({ ...o, [a.clase]: (o[a.clase] || 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1])
  const tiposProblema = {}
  delMes.forEach((a) => (problemas.get(a.id) || []).forEach((p) => (tiposProblema[p] = (tiposProblema[p] || 0) + 1)))
  const diasConProblema = [...new Set(delMes.filter((a) => problemas.has(a.id)).map((a) => a.fecha))].sort().reverse()

  return (
    <>
      <section>
        <div className="barra-titulo">
          <h2>Faena diaria</h2>
          <div className="acciones">
            <button disabled={yaImportada} onClick={importar}>
              {yaImportada ? 'Faena de hoy ya importada' : '⬇ Importar FAENA de hoy'}
            </button>
          </div>
        </div>

        <Selector
          valor={m} onCambio={(v) => { setM(v); setDia(null) }}
          opciones={MESES.map((x) => [x, nombreMesLargo(x)])}
        />
        <div className="dias">
          {dias.map((f) => (
            <button key={f} className={f === diaSel ? 'activo' : ''} onClick={() => setDia(f)}>
              {diaCorto(f)} {conProblema(f) && <span title="Tiene datos por corregir">⚠</span>}
            </button>
          ))}
          {!dias.length && <p className="vacio">No hay faenas este mes.</p>}
        </div>

        {diaSel && (
          <>
            <Fichas>
              <Ficha titulo="Fecha" valor={fecha(diaSel)} />
              <Ficha titulo="Animales" valor={animales.length} />
              <Ficha titulo="Kilos" valor={`${num(kg)} kg`} />
              <Ficha titulo="Peso promedio" valor={conPeso.length ? `${Math.round(kg / conPeso.length)} kg` : '—'} />
              <Ficha titulo="Sin abastero" valor={sinAbastero.length} tono={sinAbastero.length ? 'rojo-t' : 'verde-t'} />
              <Ficha titulo="Sin peso" valor={animales.length - conPeso.length} tono={animales.length - conPeso.length ? 'rojo-t' : 'verde-t'} />
            </Fichas>

            {grupos.length > 0 && (
              <div className="panel-aviso">
                <b>Asignar abastero por guía de movimiento (FMA)</b>
                <div className="grupos">
                  {grupos.map((fma) => (
                    <label key={fma}>
                      FMA {fma} · {sinAbastero.filter((a) => a.fma === fma).length} {sinAbastero.filter((a) => a.fma === fma).length === 1 ? 'animal' : 'animales'}
                      <select className="mini" value="" onChange={(e) => asignarGrupo(fma, Number(e.target.value))}>
                        <option value="">— elegir abastero —</option>
                        {ABASTEROS.map((n, i) => <option key={n} value={i + 1}>{i + 1} · {n}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {animales.length - conPeso.length > 0 && (
              <p><button className="secundario" onClick={pesar}>⚖ Simular pesaje de los {animales.length - conPeso.length} animales sin peso</button></p>
            )}

            <IngresoRapido dia={diaSel} db={db} set={set} avisar={avisar} />
            <Tabla exportar="faena-diaria" columnas={['N°', 'Corr.', 'Abastero', 'DIIO', 'FMA', 'RUP origen', 'Peso kg', 'Dientes', 'C/G', 'Clase', 'Cat.', 'Revisión']}>
              {animales.map((a, i) => (
                <tr key={a.id} className={problemas.has(a.id) ? 'fila-alerta' : ''}>
                  <td>{i + 1}</td>
                  <td>{a.corr}</td>
                  <td>
                    <select
                      className="mini" value={a.abastero ?? ''}
                      onChange={(e) => editar(a.id, { abastero: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">— elegir —</option>
                      {ABASTEROS.map((n, k) => <option key={n} value={k + 1}>{k + 1} · {n}</option>)}
                    </select>
                  </td>
                  <td><input className="mini mono diio" value={a.diio} onChange={(e) => editar(a.id, { diio: e.target.value })} /></td>
                  <td>{a.fma}</td>
                  <td>{a.rup}</td>
                  <td>
                    <input
                      className="mini corto" type="number" value={a.peso ?? ''}
                      onChange={(e) => editar(a.id, { peso: e.target.value === '' ? null : Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <select className="mini" value={a.dientes} onChange={(e) => editar(a.id, { dientes: e.target.value })}>
                      <option value="">—</option>{DIENTES.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td><input className="mini corto" type="number" min="1" max="3" value={a.cg} onChange={(e) => editar(a.id, { cg: e.target.value === '' ? '' : Number(e.target.value) })} /></td>
                  <td>
                    <select className="mini" value={a.clase} onChange={(e) => editar(a.id, { clase: e.target.value })}>
                      <option value="">—</option>{CLASES_OPC.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td>
                    <select className="mini" value={a.categoria} onChange={(e) => editar(a.id, { categoria: e.target.value })}>
                      <option value="">—</option>{CATEGORIAS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td>{(problemas.get(a.id) || []).map((p) => <span key={p} className="chip rojo">{p}</span>)}</td>
                </tr>
              ))}
            </Tabla>
          </>
        )}
      </section>

      <div className="columnas">
        <section>
          <h2>Resumen de {nombreMesLargo(m)}</h2>
          <Fichas>
            <Ficha titulo="Días de faena" valor={dias.length} />
            <Ficha titulo="Animales" valor={num(delMes.length)} />
            <Ficha titulo="Kilos" valor={`${num(suma(delMesConPeso, (a) => a.peso))} kg`} />
            <Ficha titulo="Promedio" valor={delMesConPeso.length ? `${Math.round(suma(delMesConPeso, (a) => a.peso) / delMesConPeso.length)} kg` : '—'} />
          </Fichas>
          <h2 className="sub">Animales por clase</h2>
          <Cortes items={porClase.slice(0, 6).map(([nombre, valor]) => ({ nombre, valor, texto: `${valor} animales` }))} />
        </section>

        <section>
          <h2>Calidad de los datos</h2>
          {!Object.keys(tiposProblema).length && <p className="vacio">Todo en orden este mes. ✔</p>}
          <ul className="problemas">
            {Object.entries(tiposProblema).map(([tipo, n]) => (
              <li key={tipo}><span className="chip rojo">{tipo}</span> {n} {n === 1 ? 'animal' : 'animales'}</li>
            ))}
          </ul>
          {diasConProblema.length > 0 && (
            <>
              <small>Ir al día:</small>
              <div className="dias">
                {diasConProblema.map((f) => <button key={f} className="secundario" onClick={() => setDia(f)}>{diaCorto(f)}</button>)}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- Abasteros

export function Abasteros({ db, set, avisar }) {
  const [m, setM] = useState(mesActual())
  const [sel, setSel] = useState(null)
  const delMes = faenaPorAbastero(db.faena, m)

  const filas = ABASTEROS.map((nombre, i) => {
    const id = i + 1
    const o = delMes[id] || { n: 0, kg: 0 }
    const saldo = saldoAbastero(db, id)
    const enCurso = (faenaPorAbastero(db.faena, mesActual())[id]?.n || 0) * TARIFA
    return { id, nombre, ...o, facturado: o.n * TARIFA, saldo, atrasado: Math.max(0, saldo - enCurso) }
  }).sort((a, b) => b.n - a.n || b.saldo - a.saldo)

  const sinAsignar = db.faena.filter((a) => mes(a.fecha) === m && !a.abastero).length
  const totalAnimales = suma(filas, (f) => f.n)
  const detalle = sel && filas.find((f) => f.id === sel)

  const abonar = ({ monto }) => {
    set((d) => ({
      ...d,
      abonos: [...d.abonos, { id: `ab-${Date.now()}`, abastero: sel, fecha: hoy(), concepto: 'Abono', monto }],
    }))
    avisar('Abono registrado', `${detalle.nombre} · ${clp(monto)}`)
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Animales faenados" valor={totalAnimales} formato={num} nota={nombreMes(m)} />
        <Kpi titulo="Facturado por faena" valor={suma(filas, (f) => f.facturado)} nota={`tarifa ${clp(TARIFA)} por animal`} />
        <Kpi titulo="Saldo por cobrar" valor={suma(filas.filter((f) => f.saldo > 0), (f) => f.saldo)} nota={`${filas.filter((f) => f.saldo > 0).length} abasteros con saldo`} />
        <Kpi titulo="Atrasado" valor={suma(filas, (f) => f.atrasado)} nota="de meses anteriores" />
      </div>

      <section>
        <div className="barra-titulo">
          <h2>Abasteros</h2>
          <small>Tarifa de faena ficticia: {clp(TARIFA)} por animal</small>
        </div>
        <Selector valor={m} onCambio={setM} opciones={MESES.map((x) => [x, nombreMesLargo(x)])} />
        {sinAsignar > 0 && <p className="nota rojo-t">{sinAsignar} animales del mes sin abastero asignado.</p>}

        <Tabla exportar="abasteros" columnas={['N°', 'Abastero', 'Animales', 'Kilos', 'Promedio', 'Facturado mes', 'Saldo por cobrar', 'Atrasado']}>
          {filas.map((f) => (
            <tr key={f.id} className={`clic ${f.id === sel ? 'fila-sel' : ''}`} onClick={() => setSel(f.id === sel ? null : f.id)}>
              <td>{f.id}</td>
              <td>{f.nombre}</td>
              <td className="num">{f.n}</td>
              <td className="num">{num(f.kg)}</td>
              <td className="num">{f.n ? Math.round(f.kg / f.n) : '—'}</td>
              <td className="num">{clp(f.facturado)}</td>
              <td className="num">{f.saldo > 0 ? clp(f.saldo) : <span className="chip gris">al día</span>}</td>
              <td className="num">{f.atrasado > 0 ? <span className="chip rojo">{clp(f.atrasado)}</span> : '—'}</td>
            </tr>
          ))}
        </Tabla>
        <small>Toca un abastero para ver su historial y registrar un abono.</small>
      </section>

      {detalle && (
        <section>
          <h2>{detalle.nombre}</h2>
          <div className="columnas">
            <div>
              <Tabla columnas={['Mes', 'Animales', 'Kilos', 'Facturado']}>
                {MESES.map((x) => {
                  const o = faenaPorAbastero(db.faena, x)[detalle.id] || { n: 0, kg: 0 }
                  return (
                    <tr key={x}>
                      <td>{nombreMes(x)}</td><td className="num">{o.n}</td>
                      <td className="num">{num(o.kg)}</td><td className="num">{clp(o.n * TARIFA)}</td>
                    </tr>
                  )
                })}
              </Tabla>
            </div>
            <div>
              <Fichas>
                <Ficha titulo="Saldo por cobrar" valor={clp(detalle.saldo)} tono={detalle.saldo > 0 ? 'rojo-t' : 'verde-t'} />
              </Fichas>
              <p><button className="secundario" onClick={() => { try { sessionStorage.setItem('estadoAbastero', detalle.id) } catch { /* nada */ } location.hash = 'matadero-estado' }}>📄 Ver estado de cuenta</button></p>
              <h2 className="sub">Registrar abono</h2>
              <Formulario
                boton="Guardar abono" onGuardar={abonar}
                campos={[{ n: 'monto', l: 'Monto', t: 'number', min: 1000, step: 1000 }]}
              />
              <h2 className="sub">Últimos abonos</h2>
              <Tabla columnas={['Fecha', 'Concepto', 'Monto']} vacio={!db.abonos.some((b) => b.abastero === detalle.id)} mensaje="Sin abonos.">
                {db.abonos.filter((b) => b.abastero === detalle.id).slice(-4).reverse().map((b) => (
                  <tr key={b.id}><td>{fecha(b.fecha)}</td><td>{b.concepto}</td><td className="num">{clp(b.monto)}</td></tr>
                ))}
              </Tabla>
            </div>
          </div>
        </section>
      )}
    </>
  )
}

// ---------------------------------------------------------------- Cuadratura

const sumaEsp = (guias, e) => [
  suma(guias.filter((g) => g.esp === e), (g) => g.n),
  suma(guias.filter((g) => g.esp === e), (g) => g.kg),
]
