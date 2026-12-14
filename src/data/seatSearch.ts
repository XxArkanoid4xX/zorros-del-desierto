import { sectorIds, sectors, type Inventory, type Sector } from './inventory.ts'

export function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function searchInventory(inventory: Inventory) {
  const byId = new Map(
    sectorIds.flatMap((sector) => inventory[sector].flat().map((seat) => [seat.id, seat] as const)),
  )
  const aliases = sectorIds.flatMap((sector) =>
    [sector, sectors[sector].name, sectors[sector].code, sectors[sector].history].map(
      (alias) => [normalize(alias), sector] as const,
    ),
  )

  function find(sector: Sector | '', row: string, number: string) {
    if (!sector || !/^\d+$/.test(row.trim()) || !/^\d+$/.test(number.trim())) return
    return byId.get(`${sectors[sector].code}-${Number(row)}-${Number(number)}`)
  }

  function findCode(value: string) {
    const match = normalize(value).match(/^([a-z ]+?)[\s-]*(?:fila\s*)?(\d+)[\s-]+(?:asiento\s*)?(\d+)$/)
    if (!match) return
    const sector = aliases.find(([alias]) => alias === match[1].trim())?.[1]
    return find(sector ?? '', match[2], match[3])
  }

  function suggestCode(value: string) {
    const query = normalize(value).replace(/[\s-]+/g, '-')
    if (query.length < 2) return []
    const exact = findCode(value)
    if (exact) return [exact]
    const suggestions = []
    for (const [id, seat] of byId) {
      if (!id.toLowerCase().startsWith(query)) continue
      suggestions.push(seat)
      if (suggestions.length === 7) break
    }
    return suggestions
  }

  return { find, findCode, suggestCode }
}
