import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Box,
  ChevronRight,
  CircleHelp,
  Expand,
  Layers,
  LoaderCircle,
  Map,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Mouse,
  Plus,
  RotateCcw,
  ScanEye,
} from './ui/icons'
import '@fontsource-variable/inter/index.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { demo, sectorIds, sectors, type Inventory, type Seat, type Sector } from './data/inventory'
import { initial, type View } from './view/camera'
import { Modal, Sectors, Selection, accent } from './ui/Panels'
import { SeatFinder } from './ui/SeatFinder'
import VisitorContent, { VisitorLinks } from './ui/VisitorContent'
import type { Engine } from './view/engine'
import {
  initialLighting,
  LightPanel,
  markerData,
  RoutePanel,
  Sidebar,
  Tools,
  type Panel,
} from './ui/Experience'
import { calculateSun, fixtureLevel, type SunReading } from './solar/position'
import type { Exposure } from './solar/exposure'
import { rankEntrances, type SeatRoute } from './navigation/route'
import './experience.css'
import './calama.css'

export default function App() {
  const [panel, setPanel] = useState<Panel>()
  useLayoutEffect(() => {
    // The initial fragment can resolve before React has mounted its destination.
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <>
      <a className="calama-skip" href="#explorar">Ir al explorador</a>
      <header className="calama-header">
        <div className="calama-shell calama-nav">
          <a href="#inicio" className="calama-brand"><img src="/marca.svg" width="38" height="38" alt="" /> Zorros del Desierto <b>3D</b></a>
          <VisitorLinks />
        </div>
      </header>
      <main id="inicio">
        <div className="calama-shell">
          <section className="calama-hero" aria-labelledby="nombre-estadio">
            <div className="calama-intro">
              <p className="calama-location"><MapPin size={16} aria-hidden="true" /> Calama, Chile</p>
              <h1 id="nombre-estadio">Zorros del<br /><span>Desierto</span></h1>
              <p>Explora el estadio de Cobreloa y mira la cancha desde la localidad que elijas.</p>
              <div className="calama-actions">
                <a href="#explorar" className="primary" onClick={() => setPanel(undefined)}>Explorar estadio <ChevronRight size={16} aria-hidden="true" /></a>
                <a href="#explorar" onClick={() => setPanel('finder')}>Abrir plano de asientos</a>
              </div>
            </div>
            <img className="calama-hero-image" src="/presentacion/estadio-3d.jpg" width="1280" height="588" alt="Modelo 3D del estadio de Calama, con las graderías naranjas alrededor de la cancha" fetchPriority="high" />
          </section>
          <Stadium panel={panel} setPanel={setPanel} />
        </div>
        <VisitorContent />
      </main>
    </>
  )
}

function Stadium({ panel, setPanel }: { panel?: Panel; setPanel: (panel?: Panel) => void }) {
  const viewer = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    engine = useRef<Engine | null>(null)
  const [inventory, setInventory] = useState<Inventory>()
  const [view, setView] = useState<View>(initial)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [full, setFull] = useState(false)
  const [modal, setModal] = useState<'help' | 'review' | 'done'>()
  const [err, setErr] = useState('')
  const [compared, setCompared] = useState<{ current?: Seat; previous?: Seat }>({})
  const [entry, setEntry] = useState<Sector>('sur')
  const [autoRoute, setAutoRoute] = useState(false)
  const [lighting, setLighting] = useState(initialLighting)
  const [exposure, setExposure] = useState<{ seatId: string; sun: SunReading; result: Exposure }>()
  const sun = useMemo(() => calculateSun(lighting.clock), [lighting.clock])
  const power = fixtureLevel(lighting.mode, sun.altitude, lighting.threshold, lighting.intensity)
  const navigating = panel === 'route'
  const choose = useCallback(
    (id: Sector) =>
      setView((v) => {
        const s = sectors[id],
          saved = v.seat?.sector === id ? v.seat : undefined
        return {
          ...v,
          sector: id,
          block: saved?.block ?? Math.ceil(s.blocks / 2),
          row: saved?.row ?? Math.floor(s.rows * 0.42),
          inside: false,
          focused: false,
        }
      }),
    [],
  )
  const remember = useCallback((seat: Seat) => {
    setCompared((pair) => pair.current?.id === seat.id ? pair : { current: seat, previous: pair.current })
  }, [])
  const select = useCallback((seat: Seat) => {
    if (seat.available) {
      remember(seat)
      setView((v) => ({
        ...v,
        sector: seat.sector,
        row: seat.row,
        block: seat.block,
        inside: true,
        focused: false,
        seat,
      }))
    }
  }, [remember])
  const back = useCallback(
    () => setView((v) => ({ ...v, sector: undefined, inside: false, focused: false })),
    [],
  )
  function locate(seat: Seat, inside = false) {
    if (inside) remember(seat)
    setView((v) => ({
      ...v,
      sector: seat.sector,
      block: seat.block,
      row: seat.row,
      seat,
      inside,
      focused: true,
    }))
  }
  useEffect(() => {
    let alive = true
    Promise.all([import('./view/engine'), demo.load()])
      .then(([m, inv]) => {
        if (!alive) return
        engine.current = m.createEngine(stage.current!, inv, {
          choose,
          select,
          ready: () => setReady(true),
        })
        setInventory(inv)
      })
      .catch((error) => {
        console.error(error)
        setFailed(true)
      })
    const fs = () => setFull(document.fullscreenElement === viewer.current)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      alive = false
      engine.current?.destroy()
      document.removeEventListener('fullscreenchange', fs)
    }
  }, [choose, select])
  useEffect(() => {
    if (inventory)
      engine.current?.update(
        navigating
          ? {
              ...view,
              sector: undefined,
              inside: false,
              aerial: false,
              fullRoof: false,
              focused: false,
              navigation: true,
            }
          : view,
      )
  }, [view, inventory, navigating])
  useEffect(() => {
    if (inventory) engine.current?.route(navigating)
  }, [inventory, navigating])
  useEffect(() => {
    if (inventory) engine.current?.illuminate(sun, lighting.enabled, power)
  }, [inventory, sun, lighting.enabled, power])
  useEffect(() => {
    const seat = view.seat
    if (!inventory || !lighting.enabled || !seat || panel !== 'light') return
    // Coalesce rapidly changing time inputs before testing the geometry.
    const frame = requestAnimationFrame(() => {
      const result = engine.current?.exposure(seat, sun)
      if (result) setExposure({ seatId: seat.id, sun, result })
    })
    return () => cancelAnimationFrame(frame)
  }, [inventory, lighting.enabled, view.seat, panel, sun])
  const showRoute = useCallback((route?: SeatRoute) => {
    engine.current?.showRoute(route)
  }, [])
  const followRoute = useCallback(
    (step?: SeatRoute['steps'][number]) => engine.current?.follow(step),
    [],
  )
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modal) {
        if (panel) setPanel(undefined)
        else back()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [modal, back, panel, setPanel])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled && viewer.current) await viewer.current.requestFullscreen()
      else setFull(!full)
    } catch {
      setFull(!full)
    }
  }
  const { sector, seat, inside, aerial, fullRoof } = view
  const currentExposure =
    lighting.enabled && exposure?.seatId === seat?.id && exposure?.sun === sun
      ? exposure.result
      : undefined
  const hover = (s?: Sector) => engine.current?.highlight(s)
  const toggleRoof = () => setView({ ...view, fullRoof: !fullRoof })
  function openTool(next?: Panel, trace = false) {
    if (next === 'route') {
      setAutoRoute(trace)
      if (panel !== 'route' && seat) setEntry(rankEntrances(seat)[0]?.entry ?? seat.sector)
    }
    setPanel(next)
  }
  return (
    <section
      id="explorar"
      ref={viewer}
      aria-labelledby="titulo-estadio"
      tabIndex={-1}
      className={
        'stadium-experience' +
        (!navigating && inside ? ' inside' : !navigating && sector ? ' focus' : '') +
        (full && !document.fullscreenElement ? ' immersive' : '')
      }
    >
      <header>
        <h2 id="titulo-estadio">Explora el estadio</h2>
        <button className="help" onClick={() => setModal('help')} aria-label="Cómo explorar">
          <CircleHelp size={19} />
          <span>Cómo explorar</span>
        </button>
        <button
          className="square full"
          onClick={fullscreen}
          aria-label={full ? 'Salir de pantalla completa' : 'Pantalla completa'}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </header>
      <Tools panel={panel} select={openTool} />
      <div
        className={
          'experience-workspace' +
          (panel && inventory ? ' with-panel' : '') +
          (navigating ? ' navigating' : '')
        }
      >
        <div className="stage" ref={stage}>
          <canvas aria-label="Estadio interactivo en 3D" tabIndex={0} />
          <div className="controls">
            {navigating ? (
              <button className="back" onClick={() => setPanel(undefined)}>
                <ArrowLeft size={18} />
                Volver a explorar
              </button>
            ) : sector ? (
              <button className="back" onClick={back}>
                <ArrowLeft size={18} />
                Volver al estadio
              </button>
            ) : (
              <div className="modes">
                <button
                  aria-pressed={!aerial}
                  onClick={() => {
                    setView({ ...view, aerial: false })
                    if (!aerial) engine.current?.reset()
                  }}
                >
                  <Box /> Vista 3D
                </button>
                <button
                  aria-pressed={aerial}
                  onClick={() => {
                    setView({ ...view, aerial: true })
                    if (aerial) engine.current?.reset()
                  }}
                >
                  <Map /> Vista aérea
                </button>
              </div>
            )}
            {navigating ? null : !sector ? (
              <button className="roof" aria-pressed={fullRoof} onClick={toggleRoof}>
                <Layers />
                {fullRoof ? 'Cortar cubierta' : 'Ver cubierta'}
              </button>
            ) : (
              <div className="viewTitle">
                <ScanEye size={18} />
                {inside
                  ? 'Vista desde tu asiento'
                  : view.focused
                    ? 'Ubicación de tu asiento'
                    : 'Elige un asiento'}
              </div>
            )}
          </div>
          {sectorIds.map((id) => (
            <button
              key={id}
              data-sector={id}
              className="pin"
              style={accent(id)}
              onMouseEnter={() => hover(id)}
              onMouseLeave={() => hover()}
              onClick={() => choose(id)}
            >
              <span>
                {sectors[id].short}
                <ChevronRight size={13} />
              </span>
              <i />
            </button>
          ))}
          {markerData.map(({ key, id, name }) => (
            <button
              className={'entrance-pin' + (entry === key ? ' current' : '')}
              data-entrance={key}
              key={key}
              title={name}
              aria-label={'Seleccionar ' + name.toLowerCase()}
              aria-pressed={entry === key}
              onClick={() => setEntry(key)}
            >
              <MapPin size={16} />
              {id}
              <span>{name}</span>
            </button>
          ))}
          <div className="toolbox">
            <div>
              <button aria-label="Acercar" onClick={() => engine.current?.zoom(1.24)}>
                <Plus />
              </button>
              <button aria-label="Alejar" onClick={() => engine.current?.zoom(1 / 1.24)}>
                <Minus />
              </button>
            </div>
            <button
              aria-label="Restablecer vista"
              title="Restablecer vista"
              onClick={() => engine.current?.reset()}
            >
              <RotateCcw size={18} />
            </button>
          </div>
          <div className="compass" hidden={!!sector && !navigating}>
            <div className="needle">
              <b>N</b>
              <svg width="14" height="32" viewBox="0 0 14 32">
                <path fill="#f59d66" d="M7 0L14 17L7 14L0 17Z" />
                <path fill="#9d806d" d="M7 32L14 17L7 14L0 17Z" />
              </svg>
            </div>
          </div>
          <span hidden className="tooltip" />
          {inventory && !sector && !navigating && (
            <div className="hint">
              <Mouse size={16} />
              Arrastra para girar <i /> Desplaza para acercar
            </div>
          )}
          {!ready && (
            <div className="loading">
              {failed ? (
                <>
                  <p>El visor necesita WebGL 2. Comprueba la aceleración gráfica.</p>
                  <button className="primary" onClick={() => location.reload()}>
                    Reintentar
                  </button>
                </>
              ) : (
                <>
                  <LoaderCircle />
                  Preparando estadio…
                </>
              )}
            </div>
          )}
          {seat && !sector && !navigating && (
            <button className="resume" onClick={() => locate(seat, true)}>
              <Expand size={16} />
              Ver mi asiento
            </button>
          )}
        </div>
        <div className="workspace-side">
          {panel && inventory && (
            <Sidebar kind={panel} close={() => setPanel(undefined)}>
              {panel === 'finder' ? (
                <SeatFinder
                  inventory={inventory}
                  seat={seat}
                  previous={inside ? compared.previous : undefined}
                  compare={(point) => locate(point, true)}
                  choose={choose}
                  locate={locate}
                  perspective={() => {
                    if (seat) locate(seat, true)
                  }}
                  overview={back}
                  light={() => openTool('light')}
                  route={() => openTool('route', true)}
                  review={inside ? () => setModal('review') : undefined}
                />
              ) : panel === 'light' ? (
                <LightPanel
                  settings={lighting}
                  update={setLighting}
                  sun={sun}
                  power={power}
                  seat={seat}
                  exposure={currentExposure}
                />
              ) : (
                <RoutePanel
                  seat={seat}
                  entry={entry}
                  setEntry={setEntry}
                  onRoute={showRoute}
                  onFollow={followRoute}
                  autoStart={autoRoute}
                />
              )}
            </Sidebar>
          )}
          {navigating || panel === 'finder' ? null : sector && inventory ? (
            <Selection
              inventory={inventory}
              view={view}
              update={setView}
              select={select}
              previous={compared.previous}
              compare={(point) => locate(point, true)}
              review={() => {
                if (seat?.available) setModal('review')
              }}
            />
          ) : (
            <Sectors choose={choose} hover={hover} seat={seat} />
          )}
        </div>
      </div>
      {modal && (
        <Modal
          seat={seat}
          kind={modal}
          close={() => setModal(undefined)}
          confirm={async () => {
            try {
              await demo.confirm(seat!.id)
              setModal('done')
            } catch {
              setErr('No se pudo confirmar la selección.')
              setModal(undefined)
            }
          }}
          finish={() => {
            setModal(undefined)
            back()
          }}
        />
      )}
      {err && (
        <button className="error" onClick={() => setErr('')}>
          {err}
        </button>
      )}
    </section>
  )
}
