import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  Compass,
  LocateFixed,
  MapPin,
  Moon,
  Route,
  Sun,
  X,
} from './icons'
import { sectors, type Seat, type Sector } from '../data/inventory'
import { entranceMarkers, entrances } from '../navigation/entrances'
import { rankEntrances, type SeatRoute } from '../navigation/route'
import { exposureNames, type Exposure } from '../solar/exposure'
import {
  clockLabel,
  inStadiumTime,
  shiftTime,
  type FixtureMode,
  type SunReading,
  type WallClock,
  zone,
} from '../solar/position'

export type Panel = 'finder' | 'light' | 'route'
export type LightSettings = {
  clock: WallClock
  enabled: boolean
  mode: FixtureMode
  intensity: number
  threshold: number
}
export const initialLighting = (): LightSettings => ({
  clock: { ...inStadiumTime(), minute: 840 },
  enabled: false,
  mode: 'auto',
  intensity: 0.82,
  threshold: 1,
})
const signed = (n: number) => n.toFixed(1).replace('.', ',') + '°'
const destination = (seat: Seat) =>
  sectors[seat.sector].short + ' · Fila ' + seat.row + ' · Asiento ' + seat.number

export function Tools({ panel, select }: { panel?: Panel; select: (p?: Panel) => void }) {
  return (
    <nav className="experience-tools" aria-label="Experiencia del estadio">
      <button aria-label="Explorar estadio" aria-pressed={!panel} onClick={() => select()}>
        <Compass size={17} />
        <span>
          Explorar<span className="tool-wide"> estadio</span>
        </span>
      </button>
      <button className="finder-tool" aria-pressed={panel === 'finder'} onClick={() => select('finder')}>
        <LocateFixed size={17} />
        Encuentra tu asiento
      </button>
      <button aria-pressed={panel === 'light'} onClick={() => select('light')}>
        <Sun size={17} />
        Luz y sombras
      </button>
      <button
        aria-label="Cómo llegar a mi asiento"
        aria-pressed={panel === 'route'}
        onClick={() => select('route')}
      >
        <Route size={17} />
        <span>
          Cómo llegar<span className="tool-wide"> a mi asiento</span>
        </span>
      </button>
    </nav>
  )
}

export function Sidebar({
  kind,
  close,
  children,
}: {
  kind: Panel
  close: () => void
  children: ReactNode
}) {
  return (
    <aside
      className="experience-panel"
      aria-label={
        kind === 'light'
          ? 'Luz y sombras'
          : kind === 'finder'
            ? 'Encuentra tu asiento'
            : 'Cómo llegar a mi asiento'
      }
    >
      <button className="experience-close" type="button" aria-label="Cerrar panel" onClick={close}>
        <X size={19} />
      </button>
      {children}
    </aside>
  )
}

export function LightPanel({
  settings,
  update,
  sun,
  power,
  seat,
  exposure,
}: {
  settings: LightSettings
  update: (value: LightSettings) => void
  sun: SunReading
  power: number
  seat?: Seat
  exposure?: Exposure
}) {
  const { clock, enabled, mode, intensity, threshold } = settings
  const [tab, setTab] = useState<'sun' | 'lights'>('sun')
  const setClock = (value: WallClock) => update({ ...settings, clock: value, enabled: true })
  return (
    <>
      <div className="panel-tabs" aria-label="Tipo de iluminación">
        <button aria-pressed={tab === 'sun'} onClick={() => setTab('sun')}>
          <Sun size={16} />
          Luz natural
        </button>
        <button aria-pressed={tab === 'lights'} onClick={() => setTab('lights')}>
          <Moon size={16} />
          Luz artificial
        </button>
      </div>
      {tab === 'sun' ? (
        <>
          <h2>Simulador de iluminación natural</h2>
          <div className="simulation-context">
            <span>{zone}</span>
            <span>UTC{sun.offset}</span>
          </div>
          <div className="time-fields">
            <label>
              Fecha
              <input
                aria-label="Fecha"
                type="date"
                value={clock.date}
                onChange={(e) => {
                  if (e.target.value && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value))
                    setClock({ ...clock, date: e.target.value })
                }}
              />
            </label>
            <label>
              Hora
              <input
                aria-label="Hora"
                type="time"
                value={clockLabel(clock.minute)}
                onChange={(e) => {
                  if (!e.target.value) return
                  const [h, m] = e.target.value.split(':').map(Number)
                  setClock({ ...clock, minute: h * 60 + m })
                }}
              />
            </label>
          </div>
          <label className="range-control">
            <span>
              Hora del día <output>{clockLabel(clock.minute)}</output>
            </span>
            <input
              type="range"
              aria-label="Hora del día"
              min={0}
              max={1439}
              step={1}
              value={clock.minute}
              onChange={(e) => setClock({ ...clock, minute: e.target.valueAsNumber })}
            />
          </label>
          <div className="time-buttons">
            <button aria-label="Retroceder 15 minutos" onClick={() => setClock(shiftTime(clock, -15))}>
              <ArrowLeft size={14} />
              15 min
            </button>
            <button onClick={() => setClock(inStadiumTime())}>
              <LocateFixed size={14} />
              Ahora
            </button>
            <button aria-label="Avanzar 15 minutos" onClick={() => setClock(shiftTime(clock, 15))}>
              15 min
              <ArrowRight size={14} />
            </button>
          </div>
          <label className="toggle-control">
            <span>Simular luz y sombras solares</span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => update({ ...settings, enabled: e.target.checked })}
            />
          </label>
          {sun.actualTime !== clockLabel(clock.minute) && (
            <p className="panel-note">Por el cambio de horario se muestra {sun.actualTime}.</p>
          )}
          <dl className="sun-readout">
            <div>
              <dt>Azimut desde el norte</dt>
              <dd>{signed(sun.azimuth)}</dd>
            </div>
            <div>
              <dt>Altitud solar</dt>
              <dd>{signed(sun.altitude)}</dd>
            </div>
            <div>
              <dt>Amanecer</dt>
              <dd>{sun.sunrise}</dd>
            </div>
            <div>
              <dt>Atardecer</dt>
              <dd>{sun.sunset}</dd>
            </div>
          </dl>
          <div className="exposure-card">
            <h3>Exposición estimada de tu asiento</h3>
            {seat ? (
              <>
                <p>{destination(seat)}</p>
                <div role="status" className={'exposure-result ' + (exposure?.state ?? 'unknown')}>
                  <span>{exposureNames[exposure?.state ?? 'unknown']}</span>
                  {exposure && <strong>{exposure.index}% luz directa</strong>}
                </div>
                {enabled && exposure?.incidence && <p>Con la vista hacia la cancha · {exposure.incidence}</p>}
                <small>
                  {!enabled
                    ? 'Activa la luz solar para estimar la exposición.'
                    : exposure?.lowSun
                      ? 'El sol está bajo el horizonte.'
                      : 'Índice visual de 0 a 100 según la incidencia y las obstrucciones del modelo.'}
                </small>
              </>
            ) : (
              <p>Elige una butaca para consultar su exposición.</p>
            )}
          </div>
          <div className="exposure-legend" aria-label="Leyenda de exposición">
            {Object.entries(exposureNames).map(([key, label]) => (
              <span key={key} className={key}>
                {label}
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2>Iluminación artificial</h2>
          <p className="panel-note">
            {clock.date.split('-').reverse().join('/')} · {sun.actualTime} en Calama
          </p>
          <label className="field-control">
            Modo de luminarias
            <select
              value={mode}
              onChange={(e) => update({ ...settings, mode: e.target.value as FixtureMode })}
            >
              <option value="auto">Automático</option>
              <option value="on">Encendido manual</option>
              <option value="off">Apagado manual</option>
            </select>
          </label>
          <label className="range-control">
            <span>
              Intensidad artificial <output>{Math.round(intensity * 100)}%</output>
            </span>
            <input
              type="range"
              aria-label="Intensidad artificial"
              min={0}
              max={100}
              value={Math.round(intensity * 100)}
              onChange={(e) => update({ ...settings, intensity: e.target.valueAsNumber / 100 })}
            />
          </label>
          <label className="range-control">
            <span>
              Umbral solar automático <output>{threshold}°</output>
            </span>
            <input
              type="range"
              aria-label="Umbral solar automático"
              min={-8}
              max={12}
              value={threshold}
              disabled={mode !== 'auto'}
              onChange={(e) => update({ ...settings, threshold: e.target.valueAsNumber })}
            />
          </label>
          <div className="exposure-card">
            <h3>
              Potencia simulada <output>{Math.round(power * 100)}%</output>
            </h3>
            <p>{power > 0.005 ? 'Focos encendidos en el visor.' : 'Focos apagados en el visor.'}</p>
            <small>
              El encendido automático aumenta de forma gradual durante los 5° bajo el umbral elegido. La
              simulación es visual.
            </small>
          </div>
        </>
      )}
    </>
  )
}

export const markerData = entranceMarkers()
export function RoutePanel({
  seat,
  entry,
  setEntry,
  onRoute,
  onFollow,
  autoStart,
}: {
  seat?: Seat
  entry: Sector
  setEntry: (e: Sector) => void
  onRoute: (plan?: SeatRoute) => void
  onFollow: (step?: SeatRoute['steps'][number]) => void
  autoStart: boolean
}) {
  const [avoid, setAvoid] = useState(false)
  const [generated, setGenerated] = useState(autoStart)
  const [playback, setPlayback] = useState<{ route: SeatRoute; index: number }>()
  const ranked = useMemo(() => (seat ? rankEntrances(seat, avoid) : []), [seat, avoid])
  const route = generated ? ranked.find((option) => option.entry === entry)?.route : undefined
  const active = playback?.route === route ? playback?.index : undefined
  useEffect(() => {
    onRoute(route)
    return () => onRoute()
  }, [onRoute, route])

  function follow(index: number) {
    if (!route) return
    setPlayback({ route, index })
    onFollow(route.steps[index])
  }

  function overview() {
    setPlayback(undefined)
    onFollow()
  }
  function cancel() {
    setGenerated(false)
    overview()
  }
  return (
    <>
      <h2>Cómo llegar a mi asiento</h2>
      {seat ? (
        <p className="route-destination">
          <MapPin size={15} />
          {destination(seat)}
        </p>
      ) : (
        <p className="panel-note">
          Localiza una butaca con el buscador o selecciónala en el estadio para trazar el recorrido.
        </p>
      )}
      <label className="field-control">
        Punto de partida
        <select
          value={entry}
          onChange={(e) => {
            setEntry(e.target.value as Sector)
            overview()
          }}
        >
          {markerData.map((e) => (
            <option value={e.key} key={e.key}>
              {e.id} · {e.name}
              {e.key === ranked[0]?.entry ? ' · Recomendado' : ''}
            </option>
          ))}
        </select>
      </label>
      <p className="panel-note">{entrances[entry].detail}</p>
      <label className="toggle-control">
        <span>Buscar sin escaleras</span>
        <input
          type="checkbox"
          checked={avoid}
          onChange={(e) => {
            setAvoid(e.target.checked)
            overview()
          }}
        />
      </label>
      {!generated ? (
        <button className="primary route-action" disabled={!seat} onClick={() => setGenerated(true)}>
          <Route size={17} />
          Trazar recorrido
        </button>
      ) : (
        <>
          {route ? (
            <div className="navigation-results">
              <div className="route-summary">
                <strong>{Math.round(route.length)} m en el modelo</strong>
                <span>{route.steps.length} tramos</span>
              </div>
              <div className="route-control">
                <button onClick={overview}>Ver recorrido completo</button>
                <button onClick={cancel}>Cancelar</button>
              </div>
              <ol className="route-steps">
                {route.steps.map((s, index) => (
                  <li key={s.from + '-' + index}>
                    <button
                      onClick={() => follow(index)}
                      aria-current={active === index ? 'step' : undefined}
                    >
                      <span className="step-num">{index + 1}</span>
                      <span>
                        <strong>
                          {s.name}
                          {s.kind === 'stairs'
                            ? ' · ' +
                              (s.change > 0 ? '+' : '−') +
                              Math.abs(s.change).toFixed(1).replace('.', ',') +
                              ' m'
                            : ''}
                        </strong>
                        <small>{s.text}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  </li>
                ))}
              </ol>
              {active !== undefined && (
                <div className="route-control">
                  <button onClick={() => follow(active - 1)} disabled={active === 0}>
                    <ArrowLeft size={14} />
                    Anterior
                  </button>
                  <button onClick={() => follow(active + 1)} disabled={active >= route.steps.length - 1}>
                    Siguiente
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="exposure-card" role="status">
              <h3>Ruta sin escaleras no disponible</h3>
              <p>La red disponible carece de un recorrido continuo sin peldaños hasta esta butaca.</p>
              <button onClick={cancel}>Cancelar búsqueda</button>
            </div>
          )}
        </>
      )}
      <p className="panel-note route-note">
        <CircleHelp size={15} />
        Recorrido orientativo. Consulta los accesos publicados para tu evento y usa la señalización del
        recinto.
      </p>
    </>
  )
}
