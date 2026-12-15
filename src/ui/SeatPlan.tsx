import { sectorIds, sectors, type Sector } from '../data/inventory'

export function SeatPlan({ selected, choose }: { selected: Sector | ''; choose: (sector: Sector) => void }) {
  return (
    <div className="calama-plan" role="group" aria-label="Plano de tribunas">
      <svg className="calama-field" viewBox="0 0 62 94" aria-hidden="true">
        <rect x="1" y="1" width="60" height="92" rx="2" />
        <path d="M1 47H61 M15 1V16H47V1 M15 93V78H47V93 M23 1V7H39V1 M23 93V87H39V93" />
        <circle cx="31" cy="47" r="9" />
      </svg>
      {sectorIds.map((id) => (
        <button
          key={id}
          type="button"
          className={'plan-stand ' + id}
          aria-label={sectors[id].name + ' en el plano'}
          aria-pressed={selected === id}
          onClick={() => choose(id)}
        >
          {sectors[id].short}
        </button>
      ))}
    </div>
  )
}
