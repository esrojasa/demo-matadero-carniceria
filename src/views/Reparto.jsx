import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { C, Barras, Kpi, Panel } from '../charts.jsx'
import { CAMIONES, DESTINOS, ORIGEN } from '../data.js'
import { Cortes, Formulario } from '../ui.jsx'
import { diaCorto, enDias, hoy, nuevoId, num, suma } from '../util.js'

const destino = (cliente) => DESTINOS.find((d) => d.cliente === cliente)
const ESTADOS = { programado: ['gris', 'Programado'], 'en ruta': ['amarillo', 'En ruta'], completado: ['verde', 'Completado'] }
function puntos(v) {
  return [ORIGEN, ...v.paradas.map((p) => destino(p.cliente)).filter(Boolean), ORIGEN]
}
const rad = (g) => (g * Math.PI) / 180
function km(v) {
  const p = puntos(v)
  let t = 0
  for (let i = 1; i < p.length; i++) {
    const a = rad(p[i].lat - p[i - 1].lat), b = rad(p[i].lng - p[i - 1].lng)
    const h = Math.sin(a / 2) ** 2 + Math.cos(rad(p[i - 1].lat)) * Math.cos(rad(p[i].lat)) * Math.sin(b / 2) ** 2
    t += 6371 * 2 * Math.asin(Math.sqrt(h))
  }
  return t * 1.3
}

// Mapa real (OpenStreetMap). La ruta se pide al servicio público de OSRM; si no responde, se dibuja en línea recta.
function Mapa({ viaje }) {
  const caja = useRef(null)
  const firma = viaje.paradas.map((p) => `${p.cliente}:${p.entregada ? 1 : 0}`).join('|')
  useEffect(() => {
    const mapa = L.map(caja.current, { scrollWheelZoom: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mapa)
    const pts = puntos(viaje)
    const ll = pts.map((q) => [q.lat, q.lng])
    const linea = L.polyline(ll, { color: C.vino, weight: 4, opacity: 0.85, dashArray: '8 8' }).addTo(mapa)
    L.marker(ll[0], { icon: L.divIcon({ className: '', html: '<div class="pin pin-origen">⌂</div>', iconSize: [28, 28] }) }).addTo(mapa).bindTooltip(ORIGEN.nombre)
    viaje.paradas.forEach((q, i) => {
      const d = destino(q.cliente)
      if (!d) return
      L.marker([d.lat, d.lng], { icon: L.divIcon({ className: '', html: `<div class="pin ${q.entregada ? 'pin-ok' : ''}">${i + 1}</div>`, iconSize: [28, 28] }) })
        .addTo(mapa).bindTooltip(`${i + 1}. ${q.cliente}`)
    })
    mapa.fitBounds(L.latLngBounds(ll), { padding: [28, 28] })
    let vivo = true
    if (pts.length > 2) {
      const ruta = pts.map((q) => `${q.lng},${q.lat}`).join(';')
      fetch(`https://router.project-osrm.org/route/v1/driving/${ruta}?overview=full&geometries=geojson`)
        .then((r) => r.json())
        .then((d) => {
          if (!vivo || !d.routes?.[0]) return
          linea.remove()
          L.geoJSON(d.routes[0].geometry, { style: { color: C.vino, weight: 4, opacity: 0.85 } }).addTo(mapa)
        })
        .catch(() => {})
    }
    return () => { vivo = false; mapa.remove() }
  }, [firma, viaje.ruta]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={caja} className="mapa" role="img" aria-label={`Mapa de la ruta ${viaje.ruta}`} />
}

function Viaje({ v, set, avisar }) {
  const cam = CAMIONES.find((c) => c.id === v.camion)
  const kg = suma(v.paradas, (p) => p.kg)
  const hechas = v.paradas.filter((p) => p.entregada).length
  const [clase, texto] = ESTADOS[v.estado]
  const cambiar = (fn) => set((d) => ({ ...d, viajes: d.viajes.map((x) => (x.id === v.id ? fn(x) : x)) }))

  const iniciar = () => { cambiar((x) => ({ ...x, estado: 'en ruta' })); avisar('Viaje iniciado', `${cam.chofer} salió con ${cam.nombre}`) }
  const entregar = (id) => {
    cambiar((x) => {
      const paradas = x.paradas.map((p) => (p.id === id ? { ...p, entregada: true } : p))
      return { ...x, paradas, estado: paradas.every((p) => p.entregada) ? 'completado' : 'en ruta' }
    })
    avisar('Entrega registrada', v.paradas.find((p) => p.id === id).cliente)
  }
  const agregar = ({ cliente, kg: k }) => {
    cambiar((x) => {
      const ultima = x.paradas[x.paradas.length - 1]
      const h = ultima ? Number(ultima.eta.slice(0, 2)) * 60 + Number(ultima.eta.slice(3)) + 25 : 8 * 60
      const eta = `${String(Math.floor(h / 60)).padStart(2, '0')}:${String(h % 60).padStart(2, '0')}`
      return { ...x, paradas: [...x.paradas, { id: `p-${nuevoId()}`, cliente, kg: k, eta, entregada: false }] }
    })
    avisar('Parada agregada', cliente)
  }

  return (
    <article className="viaje">
      <header>
        <div>
          <h3>{v.ruta}</h3>
          <small>{cam.nombre} · {cam.patente} · {cam.chofer} · salida {v.salida}</small>
        </div>
        <span className={`chip ${clase}`}>{texto}</span>
      </header>
      <div className="viaje-cuerpo">
        <div>
          <div className="capacidad">
            <span>{num(kg)} kg de {num(cam.capacidad)} kg</span>
            <div><i style={{ width: `${Math.min(100, (kg / cam.capacidad) * 100)}%`, background: kg > cam.capacidad ? '#b91c1c' : undefined }} /></div>
            <small>{hechas} de {v.paradas.length} entregas · {km(v).toFixed(1)} km aprox.</small>
          </div>
          <ol className="paradas">
            {v.paradas.map((p, i) => (
              <li key={p.id} className={p.entregada ? 'hecha' : ''}>
                <b>{i + 1}</b>
                <div>
                  <strong>{p.cliente}</strong>
                  <small>{destino(p.cliente)?.direccion} · {destino(p.cliente)?.sector}</small>
                </div>
                <span className="mono">{p.eta}</span>
                <span className="mono">{num(p.kg)} kg</span>
                {p.entregada
                  ? <span className="chip verde">Entregado</span>
                  : v.estado === 'en ruta' ? <button className="mini-b" onClick={() => entregar(p.id)}>Entregar</button> : <span className="chip gris">Pendiente</span>}
              </li>
            ))}
          </ol>
          {v.estado === 'programado' && (
            <div className="acciones">
              <button onClick={iniciar} disabled={!v.paradas.length}>Iniciar ruta</button>
            </div>
          )}
          {v.estado !== 'completado' && (
            <details className="agregar">
              <summary>+ Agregar parada</summary>
              <Formulario
                boton="Agregar"
                campos={[
                  { n: 'cliente', l: 'Cliente', t: 'select', o: DESTINOS.map((d) => d.cliente) },
                  { n: 'kg', l: 'Kilos', t: 'number', v: 60 },
                ]}
                onGuardar={agregar}
              />
            </details>
          )}
        </div>
        <Mapa viaje={v} />
      </div>
    </article>
  )
}

export function Reparto({ db: base, set, avisar }) {
  const db = { ...base, viajes: base.viajes || [] }
  const [dia, setDia] = useState(hoy())
  const dias = [-3, -2, -1, 0, 1, 2, 3].map((n) => enDias(n))
  const delDia = db.viajes.filter((v) => v.fecha === dia)
  const paradas = delDia.flatMap((v) => v.paradas)
  const semana = Array.from({ length: 7 }, (_, i) => enDias(i - 6))

  const porCamion = semana.map((f) => ({
    etiqueta: diaCorto(f).split(',')[0], titulo: diaCorto(f),
    valores: Object.fromEntries(CAMIONES.map((c) => [`c${c.id}`, suma(db.viajes.filter((v) => v.fecha === f && v.camion === c.id).flatMap((v) => v.paradas), (p) => p.kg)])),
  }))
  const visitas = {}
  db.viajes.filter((v) => v.fecha >= enDias(-30) && v.fecha <= hoy()).forEach((v) => v.paradas.forEach((p) => { visitas[p.cliente] = (visitas[p.cliente] || 0) + 1 }))
  const frecuentes = Object.entries(visitas).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([nombre, valor]) => ({ nombre, valor, texto: `${valor} visitas` }))

  const crear = ({ camion, ruta, salida }) => {
    const c = CAMIONES.find((x) => x.nombre === camion)
    set((d) => ({ ...d, viajes: [...d.viajes, { id: `v-${nuevoId()}`, fecha: dia, camion: c.id, ruta, salida, estado: 'programado', paradas: [] }] }))
    avisar('Viaje creado', `${ruta} · ${camion}`)
  }

  return (
    <>
      <div className="kpis">
        <Kpi titulo="Viajes del día" valor={delDia.length} formato={num} nota={`${delDia.filter((v) => v.estado === 'en ruta').length} en ruta ahora`} />
        <Kpi titulo="Entregas" valor={paradas.filter((p) => p.entregada).length} formato={num} nota={`de ${paradas.length} programadas`} />
        <Kpi titulo="Kilos a despachar" valor={suma(paradas, (p) => p.kg)} formato={(n) => `${num(n)} kg`} nota="en todos los viajes del día" />
        <Kpi titulo="Camiones sin viaje" valor={CAMIONES.length - new Set(delDia.map((v) => v.camion)).size} formato={num} nota={`de ${CAMIONES.length} vehículos`} />
      </div>

      <section>
        <div className="barra-titulo">
          <h2>Viajes y rutas de reparto</h2>
        </div>
        <div className="dias">
          {dias.map((f) => (
            <button key={f} className={f === dia ? 'activo' : ''} onClick={() => setDia(f)}>
              {f === hoy() ? 'Hoy' : diaCorto(f)} · {db.viajes.filter((v) => v.fecha === f).length}
            </button>
          ))}
        </div>
        {delDia.length === 0 && <p className="vacio">No hay viajes este día.</p>}
        <div className="viajes">
          {delDia.map((v) => <Viaje key={v.id} v={v} set={set} avisar={avisar} />)}
        </div>
        <details className="agregar">
          <summary>+ Programar un viaje nuevo para este día</summary>
          <Formulario
            boton="Crear viaje"
            campos={[
              { n: 'camion', l: 'Vehículo', t: 'select', o: CAMIONES.map((c) => c.nombre) },
              { n: 'ruta', l: 'Nombre de la ruta', t: 'text', v: 'Ruta especial' },
              { n: 'salida', l: 'Hora de salida', t: 'time', v: '09:00' },
            ]}
            onGuardar={crear}
          />
        </details>
      </section>

      <div className="columnas">
        <Panel titulo="Kilos despachados por vehículo" sub="Últimos 7 días"
          tabla={{ columnas: ['Día', ...CAMIONES.map((c) => c.nombre)], filas: porCamion.map((d) => [d.titulo, ...CAMIONES.map((c) => `${num(d.valores[`c${c.id}`])} kg`)]) }}>
          <Barras datos={porCamion} apilado formato={(n) => `${num(n)} kg`}
            series={CAMIONES.map((c, i) => ({ k: `c${c.id}`, nombre: c.nombre, color: [C.vino, C.ocre, C.verde][i] }))} />
        </Panel>
        <Panel titulo="Destinos más visitados" sub="Últimos 30 días">
          <Cortes items={frecuentes} />
        </Panel>
      </div>
    </>
  )
}
