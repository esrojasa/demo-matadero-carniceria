import { useEffect, useRef, useState } from 'react'
import { ABASTEROS, CLIENTES, PROVEEDORES } from './data.js'
import { clp, descargarCSV, diasPara, fecha } from './util.js'

export function Vence({ f }) {
  const d = diasPara(f)
  const [clase, texto] =
    d < 0 ? ['rojo', `vencido hace ${-d} d`]
    : d === 0 ? ['rojo', 'vence hoy']
    : d <= 7 ? ['amarillo', `en ${d} d`]
    : ['gris', `en ${d} d`]
  return (
    <>
      {fecha(f)} <span className={`chip ${clase}`}>{texto}</span>
    </>
  )
}

// Cifra que "corre" hasta su nuevo valor
export function Cifra({ valor, formato = clp }) {
  const [v, setV] = useState(0)
  const actual = useRef(0)
  useEffect(() => {
    const desde = actual.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      actual.current = valor
      setV(valor)
      return
    }
    const inicio = performance.now()
    let cuadro
    const paso = (t) => {
      const p = Math.min(1, Math.max(0, (t - inicio) / 700))
      actual.current = desde + (valor - desde) * (1 - (1 - p) ** 3)
      setV(actual.current)
      if (p < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
  }, [valor])
  return formato(Math.round(v))
}

export function Tarjeta({ titulo, valor, nota, formato }) {
  return (
    <div className="tarjeta">
      <span>{titulo}</span>
      <strong><Cifra valor={valor} formato={formato} /></strong>
      <small>{nota}</small>
    </div>
  )
}

export function Tabla({ columnas, vacio, children, mensaje = 'Nada pendiente.', clase = '', exportar }) {
  const ref = useRef(null)
  if (vacio) return <p className="vacio">{mensaje}</p>
  const bajar = () => {
    const filas = [...ref.current.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.cells].map((td) => {
        const campo = td.querySelector('select, input')
        return campo ? (campo.tagName === 'SELECT' ? campo.selectedOptions[0]?.text : campo.value) : td.innerText
      }))
    descargarCSV(columnas.filter((c) => c), filas.map((f) => f.filter((_, i) => columnas[i])), exportar)
  }
  return (
    <div className="scroll">
      {exportar && <div className="exportar"><button className="enlace" onClick={bajar}>⬇ Exportar CSV</button></div>}
      <table className={clase} ref={ref}>
        <thead>
          <tr>{columnas.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

// Barras horizontales con porcentaje. items = [{ nombre, valor, texto }]
export function Cortes({ items, formato = clp }) {
  const total = Math.max(1, items.reduce((t, x) => t + x.valor, 0))
  const max = Math.max(1, ...items.map((x) => x.valor))
  return (
    <ul className="cortes">
      {items.map((c) => (
        <li key={c.nombre}>
          <span>{c.nombre}</span>
          <div><i style={{ width: `${(c.valor / max) * 100}%` }} /></div>
          <b>{Math.round((c.valor / total) * 100)}%</b>
          <small>{c.texto ?? formato(c.valor)}</small>
        </li>
      ))}
    </ul>
  )
}

export function Fichas({ children }) {
  return <div className="fichas">{children}</div>
}
export function Ficha({ titulo, valor, tono = '' }) {
  return (
    <div className="ficha">
      <small>{titulo}</small>
      <b className={tono}>{valor}</b>
    </div>
  )
}

// campos: [{ n, l, t, v, o, lista, step, min, req }]
export function Formulario({ campos, boton, onGuardar }) {
  const enviar = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    const datos = {}
    campos.forEach((c) => {
      const v = f.get(c.n)
      datos[c.n] = c.t === 'number' ? Number(v) : v
    })
    onGuardar(datos)
    e.target.reset()
  }
  return (
    <form onSubmit={enviar}>
      {campos.map((c) => (
        <label key={c.n}>
          {c.l}
          {c.t === 'select' ? (
            <select name={c.n} defaultValue={c.v}>
              {c.o.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input
              name={c.n} type={c.t} defaultValue={c.v} list={c.lista} step={c.step}
              min={c.t === 'number' ? (c.min ?? 1) : undefined} required={c.req !== false}
            />
          )}
        </label>
      ))}
      <button>{boton}</button>
    </form>
  )
}

export function Listas() {
  return (
    <>
      <datalist id="lista-proveedores">{PROVEEDORES.map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="lista-destinatarios">{[...PROVEEDORES, 'Arriendo local'].map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="lista-clientes">{['Mostrador', ...CLIENTES].map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="lista-abasteros">{ABASTEROS.map((p) => <option key={p} value={p} />)}</datalist>
    </>
  )
}

export function Selector({ opciones, valor, onCambio }) {
  return (
    <div className="selector">
      {opciones.map(([v, etiqueta]) => (
        <button key={v} className={v === valor ? 'activo' : ''} onClick={() => onCambio(v)}>{etiqueta}</button>
      ))}
    </div>
  )
}
