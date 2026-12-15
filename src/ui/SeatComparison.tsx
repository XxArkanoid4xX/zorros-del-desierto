import { sectors, type Seat } from '../data/inventory'
import { eye } from '../model/layout'

const height = (seat: Seat) => eye(seat)[1].toLocaleString('es-CL', { maximumFractionDigits: 1 })

export function SeatComparison({
  current,
  previous,
  compare,
}: {
  current: Seat
  previous?: Seat
  compare: (seat: Seat) => void
}) {
  if (!previous || previous.id === current.id) return null
  return (
    <section className="calama-compare" aria-label="Comparar perspectivas">
      <h3>Comparar perspectivas</h3>
      <div>
        {[current, previous].map((seat) => (
          <button
            key={seat.id}
            type="button"
            aria-label={'Ver perspectiva ' + seat.id}
            aria-pressed={seat.id === current.id}
            onClick={() => {
              if (seat.id !== current.id) compare(seat)
            }}
          >
            <strong>{sectors[seat.sector].short} · {seat.id}</strong>
            <span>Altura estimada {height(seat)} m</span>
          </button>
        ))}
      </div>
    </section>
  )
}
