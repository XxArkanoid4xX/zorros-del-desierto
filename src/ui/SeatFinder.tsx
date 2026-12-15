import { useId, useMemo, useState, type FormEvent } from 'react'
import { sectorIds, sectors, money, type Inventory, type Seat, type Sector } from '../data/inventory'
import { searchInventory } from '../data/seatSearch'
import { LocateFixed, Route, ScanEye, Sun } from './icons'
import { SeatPlan } from './SeatPlan'
import { SeatComparison } from './SeatComparison'

type Props = {
  inventory: Inventory
  seat?: Seat
  previous?: Seat
  compare: (seat: Seat) => void
  choose: (sector: Sector) => void
  locate: (seat: Seat) => void
  perspective: () => void
  overview: () => void
  light: () => void
  route: () => void
  review?: () => void
}

export function SeatFinder({
  inventory,
  seat,
  previous,
  compare,
  choose,
  locate,
  perspective,
  overview,
  light,
  route,
  review,
}: Props) {
  const rowsId = useId(),
    numbersId = useId(),
    codesId = useId()
  const search = useMemo(() => searchInventory(inventory), [inventory])
  const [sector, setSector] = useState<Sector | ''>(seat?.sector ?? '')
  const [row, setRow] = useState(seat ? String(seat.row) : '')
  const [number, setNumber] = useState(seat ? String(seat.number) : '')
  const [code, setCode] = useState('')
  const [block, setBlock] = useState(seat?.block ?? 1)
  const [error, setError] = useState('')
  const rows = sector ? inventory[sector] : []
  const places = rows[Number(row) - 1] ?? []

  function chooseSector(next: Sector | '') {
    setSector(next)
    setRow('')
    setNumber('')
    setCode('')
    setBlock(1)
    setError('')
    if (next) choose(next)
  }

  function sync(found: Seat) {
    setSector(found.sector)
    setRow(String(found.row))
    setNumber(String(found.number))
    setBlock(found.block)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = code.trim() ? search.findCode(code) : search.find(sector, row, number)
    if (!found) {
      setError('No encontramos esa localidad. Revisa el código o selecciona sector, fila y asiento.')
      return
    }
    setError('')
    sync(found)
    locate(found)
  }

  return (
    <>
      <h2>Encuentra tu asiento</h2>
      <p className="panel-note">Elige una tribuna o busca un código. La numeración y los precios son referenciales.</p>
      <SeatPlan selected={sector} choose={chooseSector} />
      <form className="finder-form" onSubmit={submit} onChange={() => setError('')}>
        <label className="field-control">
          Sector
          <select
            aria-label="Sector"
            value={sector}
            onChange={(e) => chooseSector(e.target.value as Sector | '')}
          >
            <option value="">Selecciona una tribuna</option>
            {sectorIds.map((id) => (
              <option key={id} value={id}>
                {sectors[id].name}
              </option>
            ))}
          </select>
        </label>
        <div className="time-fields">
          <label>
            Fila
            <input
              list={rowsId}
              inputMode="numeric"
              value={row}
              onChange={(e) => {
                setRow(e.target.value)
                setNumber('')
                setCode('')
              }}
            />
            <datalist id={rowsId}>
              {rows.map((_, i) => (
                <option key={i} value={i + 1} />
              ))}
            </datalist>
          </label>
          <label>
            Asiento
            <input
              list={numbersId}
              inputMode="numeric"
              value={number}
              onChange={(e) => {
                setNumber(e.target.value)
                setCode('')
              }}
            />
            <datalist id={numbersId}>
              {places.map((place) => (
                <option key={place.id} value={place.number} />
              ))}
            </datalist>
          </label>
        </div>
        <label className="field-control">
          O ingresa el código de la localidad
          <input
            list={codesId}
            placeholder="P-15-105"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <datalist id={codesId}>
            {search.suggestCode(code).map((place) => (
              <option key={place.id} value={place.id} />
            ))}
          </datalist>
        </label>
        <button className="primary finder-submit" type="submit">
          <LocateFixed size={17} /> Localizar asiento
        </button>
        {error && (
          <p className="finder-error" role="alert">
            {error}
          </p>
        )}
      </form>
      {sector && places.length > 0 && (
        <div className="calama-seat-row">
          <label className="field-control">Bloque de la fila {row}
            <select value={block} onChange={(event) => setBlock(Number(event.target.value))}>
              {Array.from({ length: sectors[sector].blocks }, (_, i) => <option key={i} value={i + 1}>Bloque {i + 1}</option>)}
            </select>
          </label>
          <div className="calama-seat-numbers" role="group" aria-label="Localidades del bloque">
            {places.filter((point) => point.block === block).map((point) => (
              <button key={point.id} type="button" aria-pressed={seat?.id === point.id}
                aria-label={`Ubicar asiento ${point.number}${point.available ? '' : ', no disponible'}`}
                data-available={point.available}
                onClick={() => {
                  sync(point)
                  setCode('')
                  setError('')
                  locate(point)
                }}>
                {point.number}
              </button>
            ))}
          </div>
        </div>
      )}
      {seat && (
        <div className="finder-result">
          <div className="finder-summary" aria-live="polite">
            <strong>{sectors[seat.sector].name}</strong>
            <span>
              Fila {seat.row} · Asiento {seat.number} · {seat.id}
            </span>
            <span>
              {seat.available ? 'Disponible' : 'No disponible'} · {money(seat.price)} referencial
            </span>
          </div>
          <SeatComparison current={seat} previous={previous} compare={(point) => {
            sync(point)
            setCode('')
            compare(point)
          }} />
          <div className="finder-actions">
            <button onClick={perspective}>
              <ScanEye size={17} /> Ver desde mi asiento
            </button>
            <button onClick={route}>
              <Route size={17} /> Cómo llegar a mi asiento
            </button>
            <button onClick={light}>
              <Sun size={17} /> Consultar exposición solar
            </button>
            <button onClick={overview}>
              <LocateFixed size={17} /> Vista general del asiento
            </button>
            {seat.available && review && (
              <button className="primary" onClick={review}>
                Continuar con la selección
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}
