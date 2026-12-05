import { describe, expect, it } from 'vitest'
import {
  cases,
  coolers,
  cpus,
  gpus,
  memory,
  motherboards,
  psus,
  storage,
} from './parts.ts'
import { samplePricesUsd } from './data/prices.ts'
import {
  applyPrices,
  buildPriceBreakdown,
  compareBudget,
  countUnpricedParts,
  formatBudgetComparison,
  formatUsd,
  parseBudgetUsd,
  totalPriceUsd,
} from './price.ts'

const catalog = [
  ...cpus,
  ...motherboards,
  ...memory,
  ...gpus,
  ...coolers,
  ...cases,
  ...psus,
  ...storage,
]

describe('totalPriceUsd', () => {
  it('adds the prices of the parts it is given', () => {
    expect(
      totalPriceUsd([{ priceUsd: 200 }, { priceUsd: 50 }, { priceUsd: 0 }]),
    ).toBe(250)
  })

  it('ignores empty slots', () => {
    expect(
      totalPriceUsd([{ priceUsd: 200 }, null, undefined, { priceUsd: 15 }]),
    ).toBe(215)
  })

  it('returns zero when nothing is selected', () => {
    expect(totalPriceUsd([])).toBe(0)
    expect(totalPriceUsd([null, undefined])).toBe(0)
  })

  it('sums the parts selected by default in the planner', () => {
    const cpu = cpus.find((part) => part.id === 'cpu-7600')
    const motherboard = motherboards.find((part) => part.id === 'board-b650')
    const kit = memory.find((part) => part.id === 'mem-ddr5-6000')
    const gpu = gpus.find((part) => part.id === 'gpu-4060')
    const cooler = coolers.find((part) => part.id === 'cooler-l12s')
    const pcCase = cases.find((part) => part.id === 'case-north')
    const psu = psus.find((part) => part.id === 'psu-550')
    const drive = storage.find((part) => part.id === 'drive-sn770')
    if (
      !cpu ||
      !motherboard ||
      !kit ||
      !gpu ||
      !cooler ||
      !pcCase ||
      !psu ||
      !drive
    ) {
      throw new Error('expected the default planner parts in the catalog')
    }

    expect(
      totalPriceUsd([cpu, motherboard, kit, gpu, cooler, pcCase, psu, drive]),
    ).toBe(1131)
    expect(
      totalPriceUsd([cpu, motherboard, kit, null, null, null, null, drive]),
    ).toBe(557)
    expect(
      totalPriceUsd([cpu, motherboard, kit, null, null, null, null, null]),
    ).toBe(487)
  })
})

describe('applyPrices', () => {
  it('applies known prices by part id', () => {
    const priced = applyPrices(
      [
        { id: 'cpu-7600', name: 'AMD Ryzen 5 7600' },
        { id: 'gpu-4090', name: 'NVIDIA GeForce RTX 4090' },
      ],
      samplePricesUsd,
    )

    expect(priced).toEqual([
      { id: 'cpu-7600', name: 'AMD Ryzen 5 7600', priceUsd: 199 },
      { id: 'gpu-4090', name: 'NVIDIA GeForce RTX 4090', priceUsd: 1599 },
    ])
  })

  it('falls back to zero when a part has no price entry', () => {
    const priced = applyPrices(
      [
        { id: 'cpu-7600', name: 'AMD Ryzen 5 7600' },
        { id: 'cpu-unlisted', name: 'Unlisted CPU' },
      ],
      samplePricesUsd,
    )

    expect(priced[0].priceUsd).toBe(199)
    expect(priced[1]).toEqual({
      id: 'cpu-unlisted',
      name: 'Unlisted CPU',
      priceUsd: 0,
    })
    expect(totalPriceUsd(priced)).toBe(199)
  })

  it('leaves the total unchanged for an empty build', () => {
    expect(totalPriceUsd(applyPrices([], samplePricesUsd))).toBe(0)
  })
})

describe('buildPriceBreakdown', () => {
  const cpu = { name: 'AMD Ryzen 5 7600', priceUsd: 199 }
  const motherboard = { name: 'ASUS TUF Gaming B650-PLUS', priceUsd: 179 }
  const kit = { name: 'Corsair Vengeance 32GB DDR5-6000', priceUsd: 109 }
  const gpu = { name: 'NVIDIA GeForce RTX 4060', priceUsd: 299 }
  const cooler = { name: 'Noctua NH-L12S', priceUsd: 70 }
  const pcCase = { name: 'Fractal Design North', priceUsd: 140 }
  const psu = { name: 'Corsair CX550', priceUsd: 65 }
  const drive = { name: 'WD Black SN770 1TB', priceUsd: 70 }

  const fullBuild = [
    { category: 'CPU', part: cpu },
    { category: 'Motherboard', part: motherboard },
    { category: 'Memory', part: kit },
    { category: 'Graphics card', part: gpu },
    { category: 'CPU cooler', part: cooler },
    { category: 'Case', part: pcCase },
    { category: 'Power supply', part: psu },
    { category: 'Storage', part: drive },
  ]

  it('returns no lines for an empty build', () => {
    const empty = fullBuild.map((slot) => ({ ...slot, part: null }))

    expect(buildPriceBreakdown(empty)).toEqual([])
    expect(totalPriceUsd(empty.map((slot) => slot.part))).toBe(0)
  })

  it('skips unselected parts in a partial build', () => {
    const partial = [
      { category: 'CPU', part: cpu },
      { category: 'Motherboard', part: motherboard },
      { category: 'Memory', part: kit },
      { category: 'Graphics card', part: null },
      { category: 'CPU cooler', part: undefined },
      { category: 'Case', part: null },
      { category: 'Power supply', part: null },
      { category: 'Storage', part: drive },
    ]

    expect(buildPriceBreakdown(partial)).toEqual([
      { category: 'CPU', name: cpu.name, priceUsd: 199 },
      { category: 'Motherboard', name: motherboard.name, priceUsd: 179 },
      { category: 'Memory', name: kit.name, priceUsd: 109 },
      { category: 'Storage', name: drive.name, priceUsd: 70 },
    ])
    expect(totalPriceUsd(partial.map((slot) => slot.part))).toBe(557)
  })

  it('lists every selected part in a full build', () => {
    expect(buildPriceBreakdown(fullBuild)).toEqual([
      { category: 'CPU', name: cpu.name, priceUsd: 199 },
      { category: 'Motherboard', name: motherboard.name, priceUsd: 179 },
      { category: 'Memory', name: kit.name, priceUsd: 109 },
      { category: 'Graphics card', name: gpu.name, priceUsd: 299 },
      { category: 'CPU cooler', name: cooler.name, priceUsd: 70 },
      { category: 'Case', name: pcCase.name, priceUsd: 140 },
      { category: 'Power supply', name: psu.name, priceUsd: 65 },
      { category: 'Storage', name: drive.name, priceUsd: 70 },
    ])
    expect(totalPriceUsd(fullBuild.map((slot) => slot.part))).toBe(1131)
  })

  it('leaves a part with no price out of the total', () => {
    const slots = [
      { category: 'CPU', part: cpu },
      { category: 'Graphics card', part: { name: 'Unlisted GPU' } },
      { category: 'Case', part: { name: 'Bare case', priceUsd: null } },
    ]

    expect(buildPriceBreakdown(slots)).toEqual([
      { category: 'CPU', name: cpu.name, priceUsd: 199 },
      { category: 'Graphics card', name: 'Unlisted GPU', priceUsd: null },
      { category: 'Case', name: 'Bare case', priceUsd: null },
    ])
    expect(totalPriceUsd([{ priceUsd: 199 }, {}, { priceUsd: null }])).toBe(199)
    expect(
      buildPriceBreakdown(slots).reduce(
        (total, line) => total + (line.priceUsd ?? 0),
        0,
      ),
    ).toBe(totalPriceUsd(slots.map((slot) => slot.part)))
  })
})

describe('parseBudgetUsd', () => {
  it('reads a whole-dollar budget', () => {
    expect(parseBudgetUsd('1500')).toEqual({ state: 'set', budgetUsd: 1500 })
    expect(parseBudgetUsd(' 1500 ')).toEqual({ state: 'set', budgetUsd: 1500 })
    expect(parseBudgetUsd('$1,500')).toEqual({ state: 'set', budgetUsd: 1500 })
    expect(parseBudgetUsd(1500)).toEqual({ state: 'set', budgetUsd: 1500 })
    expect(parseBudgetUsd('0')).toEqual({ state: 'set', budgetUsd: 0 })
    expect(parseBudgetUsd(0)).toEqual({ state: 'set', budgetUsd: 0 })
  })

  it('treats a blank budget as unset', () => {
    expect(parseBudgetUsd('')).toEqual({ state: 'empty' })
    expect(parseBudgetUsd('   ')).toEqual({ state: 'empty' })
    expect(parseBudgetUsd(null)).toEqual({ state: 'empty' })
    expect(parseBudgetUsd(undefined)).toEqual({ state: 'empty' })
  })

  it('rejects a budget that is not a whole-dollar amount', () => {
    expect(parseBudgetUsd('abc')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd('-20')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd(-1)).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd('12.5')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd(12.5)).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd('1e3')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd('$')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd('1,500.50')).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd(Number.NaN)).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd(Number.POSITIVE_INFINITY)).toEqual({
      state: 'invalid',
    })
    expect(parseBudgetUsd({})).toEqual({ state: 'invalid' })
    expect(parseBudgetUsd(Number.MAX_SAFE_INTEGER + 1)).toEqual({
      state: 'invalid',
    })
  })
})

describe('compareBudget', () => {
  it('reports what is left when the build is under budget', () => {
    const comparison = compareBudget(800, 1500)

    expect(comparison).toEqual({
      state: 'under',
      budgetUsd: 1500,
      spentUsd: 800,
      remainingUsd: 700,
      overUsd: 0,
      unpricedCount: 0,
    })
    expect(formatBudgetComparison(comparison)).toBe('$800 of $1,500 · $700 left')
  })

  it('reports an exact match as on budget', () => {
    const comparison = compareBudget(1131, 1131)

    expect(comparison.state).toBe('exact')
    expect(comparison.remainingUsd).toBe(0)
    expect(comparison.overUsd).toBe(0)
    expect(formatBudgetComparison(comparison)).toBe(
      '$1,131 of $1,131 · on budget',
    )
  })

  it('reports how far over budget the build is', () => {
    const comparison = compareBudget(1131, 1000)

    expect(comparison).toEqual({
      state: 'over',
      budgetUsd: 1000,
      spentUsd: 1131,
      remainingUsd: 0,
      overUsd: 131,
      unpricedCount: 0,
    })
    expect(formatBudgetComparison(comparison)).toBe(
      '$1,131 of $1,000 · $131 over budget',
    )
  })

  it('treats zero as a budget of $0', () => {
    expect(formatBudgetComparison(compareBudget(1131, 0))).toBe(
      '$1,131 of $0 · $1,131 over budget',
    )
    expect(compareBudget(0, 0).state).toBe('exact')
    expect(formatBudgetComparison(compareBudget(0, 0))).toBe(
      '$0 of $0 · on budget',
    )
  })

  it('ignores a spend that is not a usable amount', () => {
    expect(compareBudget(Number.NaN, 100)).toMatchObject({
      state: 'under',
      spentUsd: 0,
      remainingUsd: 100,
    })
    expect(compareBudget(-5, 100).spentUsd).toBe(0)
    expect(compareBudget(Number.POSITIVE_INFINITY, 100).spentUsd).toBe(0)
  })

  it('leaves unpriced parts out of the spend and says so', () => {
    const parts = [{ priceUsd: 199 }, { priceUsd: null }, {}, { priceUsd: 0 }]

    expect(countUnpricedParts(parts)).toBe(2)
    expect(countUnpricedParts([{ priceUsd: 0 }, null, undefined])).toBe(0)
    expect(totalPriceUsd(parts)).toBe(199)

    expect(
      formatBudgetComparison(
        compareBudget(totalPriceUsd(parts), 500, countUnpricedParts(parts)),
      ),
    ).toBe('$199 of $500 · $301 left. 2 unpriced parts are left out')
    expect(formatBudgetComparison(compareBudget(199, 100, 1))).toBe(
      '$199 of $100 · $99 over budget. 1 unpriced part is left out',
    )
  })

  it('rejects a budget that is not a non-negative whole-dollar amount', () => {
    expect(() => compareBudget(10, -1)).toThrow(RangeError)
    expect(() => compareBudget(10, 1.5)).toThrow(RangeError)
    expect(() => compareBudget(10, Number.NaN)).toThrow(RangeError)
  })
})

describe('formatUsd', () => {
  it('formats whole dollar amounts', () => {
    expect(formatUsd(0)).toBe('$0')
    expect(formatUsd(40)).toBe('$40')
    expect(formatUsd(1061)).toBe('$1,061')
  })
})

describe('sample prices', () => {
  it('stores a positive whole-dollar price on every catalog part', () => {
    expect(catalog.length).toBeGreaterThan(0)
    for (const part of catalog) {
      expect(part.priceUsd).toBeGreaterThan(0)
      expect(Number.isInteger(part.priceUsd)).toBe(true)
    }
  })
})
