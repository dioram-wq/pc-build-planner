export type PricedPart = {
  priceUsd: number
}

export type PriceBreakdownSlot = {
  category: string
  part?: {
    name: string
    priceUsd?: number | null
  } | null
}

export type PriceBreakdownLine = {
  category: string
  name: string
  priceUsd: number | null
}

export function applyPrices<T extends { id: string }>(
  parts: readonly T[],
  prices: Readonly<Record<string, number>>,
): Array<T & PricedPart> {
  return parts.map((part) => ({
    ...part,
    priceUsd: prices[part.id] ?? 0,
  }))
}

function finitePrice(priceUsd: number | null | undefined): number | null {
  if (typeof priceUsd !== 'number' || !Number.isFinite(priceUsd)) return null
  return priceUsd
}

export function buildPriceBreakdown(
  slots: readonly PriceBreakdownSlot[],
): PriceBreakdownLine[] {
  const lines: PriceBreakdownLine[] = []
  for (const slot of slots) {
    if (!slot.part) continue
    lines.push({
      category: slot.category,
      name: slot.part.name,
      priceUsd: finitePrice(slot.part.priceUsd),
    })
  }
  return lines
}

export function totalPriceUsd(
  parts: readonly ({ priceUsd?: number | null } | null | undefined)[],
): number {
  // Sum the same lines the breakdown renders, so a missing price cannot
  // land in one place and not the other.
  return buildPriceBreakdown(
    parts.map((part, index) => ({
      category: String(index),
      part:
        part == null
          ? null
          : {
              name: '',
              priceUsd: part.priceUsd,
            },
    })),
  ).reduce((total, line) => total + (line.priceUsd ?? 0), 0)
}

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function formatUsd(priceUsd: number): string {
  return usd.format(priceUsd)
}

export type BudgetInput =
  | { state: 'empty' }
  | { state: 'invalid' }
  | { state: 'set'; budgetUsd: number }

// A blank field means no target. Zero is a real budget of $0.
// Anything else has to be a non-negative whole-dollar amount.
export function parseBudgetUsd(input: unknown): BudgetInput {
  if (input == null) return { state: 'empty' }

  if (typeof input === 'number') {
    if (!Number.isSafeInteger(input) || input < 0) return { state: 'invalid' }
    return { state: 'set', budgetUsd: input }
  }

  if (typeof input !== 'string') return { state: 'invalid' }

  const trimmed = input.trim()
  if (trimmed === '') return { state: 'empty' }

  const normalized = trimmed.replace(/[$,]/g, '')
  if (!/^\d+$/.test(normalized)) return { state: 'invalid' }

  const budgetUsd = Number(normalized)
  if (!Number.isSafeInteger(budgetUsd)) return { state: 'invalid' }
  return { state: 'set', budgetUsd }
}

export type BudgetComparison = {
  state: 'under' | 'exact' | 'over'
  budgetUsd: number
  spentUsd: number
  remainingUsd: number
  overUsd: number
  unpricedCount: number
}

function spentDollars(spentUsd: number): number {
  if (typeof spentUsd !== 'number' || !Number.isFinite(spentUsd) || spentUsd < 0) {
    return 0
  }
  return spentUsd
}

function unpricedParts(count: number): number {
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) return 0
  return count
}

export function countUnpricedParts(
  parts: readonly ({ priceUsd?: number | null } | null | undefined)[],
): number {
  return buildPriceBreakdown(
    parts.map((part, index) => ({
      category: String(index),
      part:
        part == null
          ? null
          : {
              name: '',
              priceUsd: part.priceUsd,
            },
    })),
  ).filter((line) => line.priceUsd == null).length
}

export function compareBudget(
  spentUsd: number,
  budgetUsd: number,
  unpricedCount = 0,
): BudgetComparison {
  if (!Number.isSafeInteger(budgetUsd) || budgetUsd < 0) {
    throw new RangeError(
      'budgetUsd must be a non-negative whole number of dollars',
    )
  }

  const spent = spentDollars(spentUsd)
  const difference = budgetUsd - spent
  const shared = {
    budgetUsd,
    spentUsd: spent,
    unpricedCount: unpricedParts(unpricedCount),
  }

  if (difference > 0) {
    return {
      state: 'under',
      ...shared,
      remainingUsd: difference,
      overUsd: 0,
    }
  }

  if (difference === 0) {
    return {
      state: 'exact',
      ...shared,
      remainingUsd: 0,
      overUsd: 0,
    }
  }

  return {
    state: 'over',
    ...shared,
    remainingUsd: 0,
    overUsd: spent - budgetUsd,
  }
}

function unpricedNote(count: number): string {
  if (count === 1) return '. 1 unpriced part is left out'
  if (count > 1) return `. ${count} unpriced parts are left out`
  return ''
}

export function formatBudgetComparison(comparison: BudgetComparison): string {
  const used = `${formatUsd(comparison.spentUsd)} of ${formatUsd(comparison.budgetUsd)}`
  let message: string
  if (comparison.state === 'under') {
    message = `${used} · ${formatUsd(comparison.remainingUsd)} left`
  } else if (comparison.state === 'exact') {
    message = `${used} · on budget`
  } else {
    message = `${used} · ${formatUsd(comparison.overUsd)} over budget`
  }
  return `${message}${unpricedNote(comparison.unpricedCount)}`
}
