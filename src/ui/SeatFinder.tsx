import { useId, useMemo, useState, type FormEvent } from 'react'
import { sectorIds, sectors, money, type Inventory, type Seat, type Sector } from '../data/inventory'
import { searchInventory } from '../data/seatSearch'
import { LocateFixed, Route, ScanEye, Sun } from './icons'

type Props = {
  inventory: Inventory
  seat?: Seat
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
  const [error, setError] = useState('')
  const rows = sector ? inventory[sector] : []
  const places = rows[Number(row) - 1] ?? []

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = code.trim() ? search.findCode(code) : search.find(sector, row, number)
    if (!found) {
      setError('No encontramos esa localidad. Revisa el código o selecciona sector, fila y asiento.')
      return
    }
    setError('')
    setSector(found.sector)
    setRow(String(found.row))
    setNumber(String(found.number))
    locate(found)
  }

  return (
    <>
      <h2>Encuentra tu asiento</h2>
      <p className="panel-note">
        Consulta la numeración de la maqueta. El inventario y los precios son simulados.
      </p>
      <form className="finder-form" onSubmit={submit} onChange={() => setError('')}>
        <label className="field-control">
          Sector
          <select
            aria-label="Sector"
            value={sector}
            onChange={(e) => {
              setSector(e.target.value as Sector | '')
              setRow('')
              setNumber('')
              setCode('')
            }}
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
