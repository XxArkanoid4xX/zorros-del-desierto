import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  Mouse,
  Move,
  Rotate3D,
  X,
  Armchair,
} from './icons'
import { useEffect, useRef, type CSSProperties } from 'react'
import { money, sectors, sectorIds, type Inventory, type Sector, type Seat } from '../data/inventory'
import type { View } from '../view/camera'
import { SeatComparison } from './SeatComparison'
export const accent = (id: Sector) =>
  ({
    '--sector': { pacifico: '#fc9b64', andes: '#e6b77f', norte: '#e4cf9b', sur: '#d98777' }[id],
  }) as CSSProperties
function Diagram({ id }: { id: Sector }) {
  const parts = {
    pacifico: 'M15 6H41',
    andes: 'M15 34H41',
    norte: 'M47 11V29',
    sur: 'M9 11V29',
  }
  return (
    <svg width="53" height="39" viewBox="0 0 56 40" fill="none" aria-hidden>
      <rect x="16" y="12.8" width="24" height="14.4" rx="1.5" fill="#3b3029" stroke="#8d705b" />
      <path d="M28 13V27" stroke="#a5866d" />
      <circle cx="28" cy="20" r="2.5" stroke="#a5866d" />
      {sectorIds.map((s) => (
        <path key={s} d={parts[s]} stroke={id === s ? 'var(--sector)' : '#624d40'} strokeWidth="5.5" />
      ))}
    </svg>
  )
}
export function Sectors({
  choose,
  hover,
  seat,
}: {
  choose: (id: Sector) => void
  hover: (id?: Sector) => void
  seat?: Seat
}) {
  return (
    <footer className="overview dock">
      <div className="instruction">
        <span>Selecciona una tribuna</span>
        <small>12.102 localidades simuladas</small>
      </div>
      <div className="cards">
        {sectorIds.map((id) => {
          const s = sectors[id],
            saved = seat?.sector === id
          return (
            <button
              className={'sectorCard' + (saved ? ' saved' : '')}
              style={accent(id)}
              key={id}
              onClick={() => choose(id)}
              onMouseEnter={() => hover(id)}
              onMouseLeave={() => hover()}
            >
              <Diagram id={id} />
              <span>
                <strong>{s.name}</strong>
                <small>{saved ? 'Fila ' + seat.row + ' · Asiento ' + seat.number : s.history}</small>
              </span>
              {saved ? <Check size={18} /> : <ChevronRight size={18} />}
            </button>
          )
        })}
      </div>
    </footer>
  )
}
type Panels = {
  view: View
  inventory: Inventory
  update: (v: View) => void
  select: (s: Seat) => void
  previous?: Seat
  compare: (s: Seat) => void
  review: () => void
}
export function Selection({ view: v, inventory, update, select, previous, compare, review }: Panels) {
  const id = v.sector!,
    s = sectors[id],
    chosen = v.seat
  const seats = (inventory[id][v.row - 1] ?? []).filter((x) => x.block === v.block)
  const changeSeat = () => update({ ...v, inside: false })
  if (v.inside && chosen)
    return (
      <footer className="dock details">
        <div className="seatInfo">
          <div>
            <small>
              {s.name} · {chosen.category}
            </small>
            <strong>
              Fila {chosen.row} · Asiento {chosen.number}
            </strong>
          </div>
          <span className="status">
            {chosen.available && <Check size={15} />}{' '}
            {chosen.available ? 'Seleccionado' : 'No disponible'}
          </span>
          <div className="price">
            <small>Precio referencial</small>
            <strong>{money(chosen.price)}</strong>
          </div>
        </div>
        <SeatComparison current={chosen} previous={previous} compare={compare} />
        <div className="buttons">
          <button
            onClick={changeSeat}
            onPointerUp={(event) => {
              // After a canvas drag, Chromium can suppress the click for this touch.
              if (event.pointerType !== 'touch' || !event.isPrimary) return
              const target = document.elementFromPoint(event.clientX, event.clientY)
              if (event.currentTarget.contains(target)) changeSeat()
            }}
          >
            <ArrowLeft size={17} /> Cambiar asiento
          </button>
          <button className="primary" disabled={!chosen.available} onClick={review}>
            Continuar <ArrowRight size={18} />
          </button>
        </div>
      </footer>
    )
  function dropdown(label: string, count: number, field: 'row' | 'block') {
    return (
      <label className="drop">
        {label} {v[field]} <ChevronDown size={15} />
        <select
          aria-label={label}
          value={v[field]}
          onChange={(e) => update({ ...v, focused: false, [field]: +e.target.value })}
        >
          {Array.from({ length: count }, (_, i) => (
            <option value={i + 1} key={i}>
              {label} {i + 1}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <footer className="dock picker">
      <div className="pickhead">
        <strong>{s.name}</strong>
        {dropdown('Bloque', s.blocks, 'block')}
        {dropdown('Fila', s.rows, 'row')}
        <span className="blockPrice">
          {seats[0] ? seats[0].category + ' · ' + money(seats[0].price) : 'Sin localidades'}
        </span>
      </div>
      <div className="numbers" aria-label="Asientos de la fila">
        {seats.map((a) => (
          <button
            key={a.id}
            className={a.id === chosen?.id ? 'selected' : ''}
            disabled={!a.available}
            aria-label={'Asiento ' + a.number + (a.available ? '' : ' no disponible')}
            onClick={() => select(a)}
          >
            {a.number}
          </button>
        ))}
      </div>
      <div className="legend">
        <span>Disponible</span>
        <span>Seleccionado</span>
        <span>No disponible</span>
      </div>
    </footer>
  )
}
export function Modal({
  kind,
  seat,
  close,
  confirm,
  finish,
}: {
  kind: 'help' | 'review' | 'done'
  seat?: Seat
  close: () => void
  confirm: () => void
  finish: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-labelledby="title"
    >
      <div className="modal">
        <button className="close" aria-label="Cerrar" onClick={close}>
          <X />
        </button>
        {kind === 'help' ? (
          <>
            <h2 id="title">Cómo explorar el estadio</h2>
            <p>
              <Rotate3D />
              Arrastra con el mouse o un dedo para girar y cambiar la inclinación.
            </p>
            <p>
              <Mouse />
              Usa la rueda, dos dedos o los botones de zoom para acercarte.
            </p>
            <p>
              <Armchair />
              Elige una tribuna, un bloque y una fila. Toca una butaca naranja o su número para ver la
              cancha.
            </p>
            <p>
              <Move />
              Desde tu asiento, arrastra para mirar alrededor. Con el visor enfocado también puedes usar
              las flechas y + / −.
            </p>
            <small>
              Maqueta aproximada. La numeración, los precios en pesos chilenos y la disponibilidad son de
              demostración.
            </small>
          </>
        ) : (
          seat && (
            <>
              {kind === 'done' ? <Check size={36} /> : <Eye size={32} />}
              <h2 id="title">{kind === 'done' ? 'Selección confirmada' : 'Confirma tu localidad'}</h2>
              <strong>
                {sectors[seat.sector].name} · {seat.category}
              </strong>
              <p>
                Bloque {seat.block} · Fila {seat.row} · Asiento {seat.number}
              </p>
              <div className="total">
                Precio referencial <strong>{money(seat.price)} CLP</strong>
              </div>
              <small>Simulación sin cobro ni reserva real. Código de localidad {seat.id}.</small>
              <button className="primary" onClick={kind === 'done' ? finish : confirm}>
                {kind === 'done' ? 'Volver al estadio' : 'Confirmar selección'}
                <ArrowRight size={17} />
              </button>
            </>
          )
        )}
      </div>
    </dialog>
  )
}
