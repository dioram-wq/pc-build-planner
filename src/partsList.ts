import {
  buildPriceBreakdown,
  compareBudget,
  countUnpricedParts,
  formatBudgetComparison,
  formatUsd,
  totalPriceUsd,
  type PriceBreakdownSlot,
} from './price.ts'

const unpriced = '—'

export type MarkdownBuildOptions = {
  budgetUsd?: number | null
  estimatedWattage?: number | null
}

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

function escapeMarkdownCell(value: string): string {
  return value.replaceAll('|', '\\|')
}

function listedBudgetUsd(budgetUsd: number | null | undefined): number | null {
  if (typeof budgetUsd !== 'number' || !Number.isSafeInteger(budgetUsd)) {
    return null
  }
  if (budgetUsd < 0) return null
  return budgetUsd
}

function listedWattage(watts: number | null | undefined): number | null {
  if (typeof watts !== 'number' || !Number.isFinite(watts) || watts < 0) {
    return null
  }
  return watts
}

function markdownSummaryLines(
  slots: readonly PriceBreakdownSlot[],
  status: string,
  options: MarkdownBuildOptions,
): string[] {
  const parts = slots.map((slot) => slot.part ?? null)
  const total = totalPriceUsd(parts)
  const lines = [`Total: ${formatUsd(total)}`]
  const budgetUsd = listedBudgetUsd(options.budgetUsd)
  if (budgetUsd != null) {
    lines.push(
      formatBudgetComparison(
        compareBudget(total, budgetUsd, countUnpricedParts(parts)),
      ),
    )
  }
  const estimatedWattage = listedWattage(options.estimatedWattage)
  if (estimatedWattage != null) {
    lines.push(`Estimated wattage: ${estimatedWattage}W`)
  }
  lines.push(status)
  return lines
}

export function formatBuildAsMarkdown(
  slots: readonly PriceBreakdownSlot[],
  status: string,
  options: MarkdownBuildOptions = {},
): string {
  const breakdown = buildPriceBreakdown(slots)
  const summary = markdownSummaryLines(slots, status, options)
  if (breakdown.length === 0) {
    return ['No parts selected.', '', ...summary].join('\n')
  }

  const rows = breakdown.map((line) => {
    const price = line.priceUsd == null ? unpriced : formatUsd(line.priceUsd)
    return `| ${escapeMarkdownCell(line.category)} | ${escapeMarkdownCell(line.name)} | ${price} |`
  })

  return [
    '| Type | Item | Price |',
    '| --- | --- | --- |',
    ...rows,
    '',
    ...summary,
  ].join('\n')
}
