import {
  buildPriceBreakdown,
  formatUsd,
  totalPriceUsd,
  type PriceBreakdownSlot,
} from './price.ts'

const unpriced = '—'

export function formatBuildAsText(
  slots: readonly PriceBreakdownSlot[],
  status: string,
): string {
  const lines = buildPriceBreakdown(slots).map((line) => {
    const price = line.priceUsd == null ? unpriced : formatUsd(line.priceUsd)
    return `${line.category}: ${line.name} — ${price}`
  })
  const total = totalPriceUsd(slots.map((slot) => slot.part ?? null))
  lines.push(`Total: ${formatUsd(total)}`)
  lines.push(status)
  return lines.join('\n')
}
