import { useEffect, useState } from 'react'
import { datosIniciales, siguientesFolios, ventaAzar } from './data.js'
import { Listas } from './ui.jsx'
import { PERIODOS, clp, fecha, hoy, horaAhora, periodoDe } from './util.js'
import { Caja, PorCobrar, Ventas } from './views/Carniceria.jsx'
import { Cheques, PorPagar } from './views/Finanzas.jsx'
import { EstadoCuenta } from './views/EstadoCuenta.jsx'
import { Rendimiento } from './views/Rendimiento.jsx'
import { Cuadratura } from './views/Cuadratura.jsx'
import { Abasteros, Faena } from './views/Matadero.jsx'
import { PanelCarniceria, PanelFinanzas, PanelMatadero } from './views/Paneles.jsx'
import { PuntoVenta } from './views/PuntoVenta.jsx'
import { Reparto } from './views/Reparto.jsx'
import { Resumen } from './views/Resumen.jsx'

const CLAVE = 'demo-carniceria-v5'

const NAV = [
  { id: 'resumen', nombre: 'Resumen', subs: [] },
  { id: 'matadero', nombre: 'Matadero', subs: [['panel', 'Panel'], ['faena', 'Faena diaria'], ['abasteros', 'Abasteros'], ['estado', 'Estado de cuenta'], ['rendimiento', 'Rendimiento por corte'], ['cuadratura', 'Cuadratura mensual']] },
  { id: 'carniceria', nombre: 'Carnicería', subs: [['panel', 'Panel'], ['pos', 'Punto de venta'], ['ventas', 'Ventas'], ['caja', 'Caja y pagos'], ['cobrar', 'Clientes por cobrar'], ['reparto', 'Reparto y rutas']] },
  { id: 'finanzas', nombre: 'Finanzas', subs: [['panel', 'Panel'], ['pagar', 'Por pagar'], ['cheques', 'Cheques']] },
]
const VISTAS = {
  'resumen-': Resumen,
  'matadero-panel': PanelMatadero, 'matadero-faena': Faena, 'matadero-abasteros': Abasteros, 'matadero-cuadratura': Cuadratura, 'matadero-estado': EstadoCuenta, 'matadero-rendimiento': Rendimiento,
  'carniceria-panel': PanelCarniceria, 'carniceria-pos': PuntoVenta, 'carniceria-ventas': Ventas, 'carniceria-caja': Caja, 'carniceria-cobrar': PorCobrar, 'carniceria-reparto': Reparto,
  'finanzas-panel': PanelFinanzas, 'finanzas-pagar': PorPagar, 'finanzas-cheques': Cheques,
}

function leerRuta() {
  const [a = 'resumen', s = ''] = location.hash.replace('#', '').split('-')
  const area = NAV.find((x) => x.id === a) || NAV[0]
  const sub = area.subs.find((x) => x[0] === s)?.[0] || area.subs[0]?.[0] || ''
  return { area: area.id, sub }
}

function cargar() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE))
    if (!g) return datosIniciales()
    return g.viajes ? g : { ...g, viajes: datosIniciales().viajes }
  } catch {
    return datosIniciales()
  }
}

const ICONOS = {
  resumen: <path d="M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z" />,
  matadero: <path d="M6 20V9l6-5 6 5v11M10 20v-6h4v6M3 20h18" />,
  carniceria: <path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3" />,
  finanzas: <path d="M3 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0V6a2 2 0 0 1 2-2h12M16 14h2" />,
}
const NOMBRE_CORTO = { resumen: 'Resumen', matadero: 'Matadero', carniceria: 'Carnicería', finanzas: 'Finanzas' }

export default function App() {
  const [db, setDb] = useState(cargar)
  const [ruta, setRuta] = useState(leerRuta)
  const [aviso, setAviso] = useState(null)
  const [per, setPer] = useState('mes')
  const [guardado, setGuardado] = useState(horaAhora())

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(db))
      setGuardado(horaAhora())
    } catch {
      /* si no cabe, la demo sigue funcionando sin guardar */
    }
  }, [db])

  useEffect(() => {
    const alCambiar = () => setRuta(leerRuta())
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2800)
    return () => clearTimeout(t)
  }, [aviso])

  const avisar = (titulo, texto) => setAviso({ id: Math.random(), titulo, texto })
  const ir = (area, sub = '') => {
    location.hash = sub ? `${area}-${sub}` : area
  }

  const simularVenta = () => {
    const v = ventaAzar(Math.random, hoy(), horaAhora(), siguientesFolios(db.ventas))
    setDb((d) => ({ ...d, ventas: [...d.ventas, v] }))
    avisar('¡Venta!', `${v.tipo === 'boleta' ? 'Boleta' : 'Factura'} ${v.numero} · ${v.cliente} · ${clp(v.total)}`)
  }

  if (!db.viajes) setDb((d) => ({ ...d, viajes: datosIniciales().viajes }))
  const selectorPeriodo = (cls) => (
    <div className={cls} role="group" aria-label="Período">
      {PERIODOS.map(([id, n]) => <button key={id} className={per === id ? 'activo' : ''} onClick={() => setPer(id)}>{n}</button>)}
    </div>
  )
  const area = NAV.find((x) => x.id === ruta.area)
  const Vista = VISTAS[`${ruta.area}-${ruta.sub}`]
  const titulo = area.subs.find((x) => x[0] === ruta.sub)?.[1] || 'Resumen general'

  return (
    <div className="shell">
      <Listas />
      <aside className="lateral">
        <div className="logo">
          <span className="monograma">DA</span>
          <div><b>Doña Ana</b><small>Matadero y carnicería</small></div>
        </div>
        <nav>
          <button className={ruta.area === 'resumen' ? 'activo' : ''} onClick={() => ir('resumen')}>Resumen general</button>
          {NAV.filter((x) => x.subs.length).map((x) => (
            <div key={x.id} className="grupo-nav">
              <span>{x.nombre}</span>
              {x.subs.map(([id, nombre]) => (
                <button key={id} className={x.id === ruta.area && id === ruta.sub ? 'activo' : ''} onClick={() => ir(x.id, id)}>{nombre}</button>
              ))}
            </div>
          ))}
        </nav>
        <div className="pie-lateral">
          <small>Demo con datos ficticios</small>
          <button className="fantasma" onClick={() => setDb(datosIniciales())}>Reiniciar demo</button>
        </div>
      </aside>

      <div className="contenido">
        <header className="tope">
          <div>
            <small className="migas">{area.id === 'resumen' ? 'Doña Ana' : area.nombre}</small>
            <h1>{titulo}</h1>
          </div>
          <div className="tope-der">
            {ruta.sub === 'panel' && selectorPeriodo('seg solo-pc')}
            <span className="guardado" title="Los cambios se guardan solos; no se pierde nada al cerrar la pestaña">✔ Guardado automático · {guardado}</span>
            <span className="fecha-chip">{fecha(hoy())}</span>
            <button onClick={simularVenta}><span className="solo-pc">+ Simular venta</span><span className="solo-movil">+ Venta</span></button>
          </div>
        </header>
        {area.subs.length > 0 && (
          <div className="subnav" role="tablist">
            {area.subs.map(([id, nombre]) => (
              <button key={id} role="tab" aria-selected={id === ruta.sub} className={id === ruta.sub ? 'activo' : ''} onClick={(e) => { ir(area.id, id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>{nombre}</button>
            ))}
          </div>
        )}
        {ruta.sub === 'panel' && selectorPeriodo('seg solo-movil')}
        <main key={`${ruta.area}-${ruta.sub}`}>
          <Vista db={db} set={setDb} avisar={avisar} periodo={periodoDe(per)} />
        </main>
      </div>

      <nav className="tab-inferior" aria-label="Secciones">
        {NAV.map((x) => (
          <button key={x.id} className={ruta.area === x.id ? 'activo' : ''} onClick={() => ir(x.id, x.subs[0]?.[0] || '')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONOS[x.id]}</svg>
            <span>{NOMBRE_CORTO[x.id]}</span>
          </button>
        ))}
      </nav>

      {aviso && (
        <div key={aviso.id} className="aviso" role="status"><b>{aviso.titulo}</b> {aviso.texto}</div>
      )}
    </div>
  )
}
