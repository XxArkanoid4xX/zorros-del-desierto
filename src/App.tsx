import { useCallback, useEffect, useRef, useState } from 'react'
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
import type { Engine } from './view/engine'

export default function App() {
  const stage = useRef<HTMLDivElement>(null),
    engine = useRef<Engine | null>(null)
  const [inventory, setInventory] = useState<Inventory>()
  const [view, setView] = useState<View>(initial)
  const [failed, setFailed] = useState(false)
  const [full, setFull] = useState(false)
  const [modal, setModal] = useState<'help' | 'review' | 'done'>()
  const [err, setErr] = useState('')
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
        }
      }),
    [],
  )
  const select = useCallback((seat: Seat) => {
    if (seat.available)
      setView((v) => ({
        ...v,
        sector: seat.sector,
        row: seat.row,
        block: seat.block,
        inside: true,
        seat,
      }))
  }, [])
  const back = useCallback(() => setView((v) => ({ ...v, sector: undefined, inside: false })), [])
  useEffect(() => {
    let alive = true
    Promise.all([import('./view/engine'), demo.load()])
      .then(([m, inv]) => {
        if (!alive) return
        engine.current = m.createEngine(stage.current!, inv, { choose, select })
        setInventory(inv)
      })
      .catch((error) => {
        console.error(error)
        setFailed(true)
      })
    const fs = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      alive = false
      engine.current?.destroy()
      document.removeEventListener('fullscreenchange', fs)
    }
  }, [choose, select])
  useEffect(() => {
    if (inventory) engine.current?.update(view)
  }, [view, inventory])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modal) back()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [modal, back])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else setFull(!full)
    } catch {
      setFull(!full)
    }
  }
  const { sector, seat, inside, aerial, fullRoof } = view
  const hover = (s?: Sector) => engine.current?.highlight(s)
  const toggleRoof = () => setView({ ...view, fullRoof: !fullRoof })
  return (
    <main
      className={
        (inside ? 'inside ' : sector ? 'focus ' : '') +
        (full && !document.fullscreenElement ? 'immersive' : '')
      }
    >
      <header>
        <h1>
          <img src="/marca.svg" alt="" />
          ZORROS DEL DESIERTO <b>3D</b>
        </h1>
        <div className="venue">
          <strong>Estadio Municipal</strong>
          <span>
            <MapPin size={13} /> Calama, Chile
          </span>
        </div>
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
      <div className="stage" ref={stage}>
        <canvas aria-label="Estadio interactivo en 3D" tabIndex={0} />
        <div className="controls">
          {sector ? (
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
          {!sector ? (
            <button className="roof" aria-pressed={fullRoof} onClick={toggleRoof}>
              <Layers />
              {fullRoof ? 'Cortar cubierta' : 'Ver cubierta'}
            </button>
          ) : (
            <div className="viewTitle">
              <ScanEye size={18} />
              {inside ? 'Vista desde tu asiento' : 'Elige un asiento'}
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
        <div className="compass" hidden={!!sector}>
          <div className="needle">
            <b>N</b>
            <svg width="14" height="32" viewBox="0 0 14 32">
              <path fill="#f59d66" d="M7 0L14 17L7 14L0 17Z" />
              <path fill="#9d806d" d="M7 32L14 17L7 14L0 17Z" />
            </svg>
          </div>
        </div>
        <span hidden className="tooltip" />
        {inventory && !sector && (
          <div className="hint">
            <Mouse size={16} />
            Arrastra para girar <i /> Desplaza para acercar
          </div>
        )}
        {!inventory && (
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
        {seat && !sector && (
          <button className="resume" onClick={() => select(seat)}>
            <Expand size={16} />
            Ver mi asiento
          </button>
        )}
      </div>
      {sector && inventory ? (
        <Selection
          inventory={inventory}
          view={view}
          update={setView}
          select={select}
          review={() => setModal('review')}
        />
      ) : (
        <Sectors choose={choose} hover={hover} seat={seat} />
      )}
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
    </main>
  )
}
