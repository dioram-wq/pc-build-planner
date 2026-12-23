import { describe, expect, it } from 'vitest'
import {
  compareBuilds,
  estimatedSystemWattage,
  formatPriceDelta,
  formatWattage,
  formatWattageDelta,
  resolveBuildParts,
  summarizeBuild,
} from './compareBuilds.ts'
import { starterBuilds } from './presets.ts'
import { formatUsd } from './price.ts'
import {
  emptyBuild,
  type BuildSelection,
} from './share/buildUrl.ts'

const defaultBuild: BuildSelection = {
  cpu: 'cpu-7600',
  motherboard: 'board-b650',
  memory: 'mem-ddr5-6000',
  gpu: 'gpu-4060',
  cooler: 'cooler-l12s',
  case: 'case-north',
  psu: 'psu-550',
  storage: 'drive-sn770',
}

const budget1080p = starterBuilds[0].selection

describe('compareBuilds', () => {
  it('reports no differences when both builds are identical', () => {
    const comparison = compareBuilds(defaultBuild, { ...defaultBuild })

    expect(comparison.rows).toHaveLength(8)
    expect(comparison.rows.every((row) => row.differs === false)).toBe(true)
    expect(comparison.rows.every((row) => row.priceDeltaUsd === 0)).toBe(true)
    expect(comparison.rows.map((row) => row.currentName)).toEqual(
      comparison.rows.map((row) => row.comparisonName),
    )
    expect(comparison.currentTotalUsd).toBe(1131)
    expect(comparison.comparisonTotalUsd).toBe(1131)
    expect(comparison.priceDifferenceUsd).toBe(0)
    expect(comparison.currentWattage).toBe(280)
    expect(comparison.comparisonWattage).toBe(280)
    expect(comparison.wattageDifference).toBe(0)
    expect(comparison.currentStatus).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })
    expect(comparison.comparisonStatus).toEqual(comparison.currentStatus)
    expect(formatPriceDelta(comparison.priceDifferenceUsd)).toBe('$0')
    expect(formatWattageDelta(comparison.wattageDifference)).toBe('0W')
  })

  it('shows per-slot, price, and wattage deltas for two different builds', () => {
    const comparison = compareBuilds(defaultBuild, budget1080p)
    const bySlot = Object.fromEntries(
      comparison.rows.map((row) => [row.slot, row]),
    )

    expect(bySlot.cpu).toMatchObject({
      currentName: 'AMD Ryzen 5 7600',
      comparisonName: 'AMD Ryzen 7 5800X',
      differs: true,
      priceDeltaUsd: 189 - 199,
    })
    expect(bySlot.gpu).toMatchObject({
      currentName: 'NVIDIA GeForce RTX 4060',
      comparisonName: 'NVIDIA GeForce RTX 4060',
      differs: false,
      priceDeltaUsd: 0,
    })
    expect(bySlot.storage).toMatchObject({
      differs: false,
      priceDeltaUsd: 0,
    })
    expect(comparison.currentTotalUsd).toBe(1131)
    expect(comparison.comparisonTotalUsd).toBe(961)
    expect(comparison.priceDifferenceUsd).toBe(961 - 1131)
    expect(formatPriceDelta(comparison.priceDifferenceUsd)).toBe('-$170')
    expect(comparison.currentWattage).toBe(280)
    expect(comparison.comparisonWattage).toBe(320)
    expect(comparison.wattageDifference).toBe(40)
    expect(formatWattage(comparison.currentWattage)).toBe('280W')
    expect(formatWattageDelta(comparison.wattageDifference)).toBe('+40W')
    expect(comparison.currentStatus.text).toBe('All checks pass')
    expect(comparison.comparisonStatus.text).toBe('All checks pass')
  })

  it('marks empty slots as None and prices a missing part as $0', () => {
    const partial: BuildSelection = {
      ...defaultBuild,
      gpu: '',
      cooler: '',
      storage: '',
    }
    const comparison = compareBuilds(partial, defaultBuild)
    const bySlot = Object.fromEntries(
      comparison.rows.map((row) => [row.slot, row]),
    )

    expect(bySlot.gpu).toMatchObject({
      currentName: 'None',
      comparisonName: 'NVIDIA GeForce RTX 4060',
      currentPriceUsd: null,
      comparisonPriceUsd: 299,
      differs: true,
      priceDeltaUsd: 299,
    })
    expect(bySlot.cooler).toMatchObject({
      currentName: 'None',
      differs: true,
      priceDeltaUsd: 70,
    })
    expect(bySlot.storage).toMatchObject({
      currentName: 'None',
      differs: true,
      priceDeltaUsd: 70,
    })
    expect(bySlot.cpu.differs).toBe(false)
    expect(comparison.currentTotalUsd).toBe(1131 - 299 - 70 - 70)
    expect(comparison.comparisonTotalUsd).toBe(1131)
    expect(comparison.priceDifferenceUsd).toBe(299 + 70 + 70)
    expect(formatPriceDelta(comparison.priceDifferenceUsd)).toBe('+$439')
    expect(comparison.currentWattage).toBe(165)
    expect(comparison.comparisonWattage).toBe(280)
    expect(comparison.wattageDifference).toBe(115)
  })

  it('treats unknown part ids as empty slots', () => {
    const unknown: BuildSelection = {
      ...emptyBuild(),
      cpu: 'cpu-missing',
      motherboard: 'board-missing',
    }
    const comparison = compareBuilds(unknown, emptyBuild())

    expect(comparison.rows.every((row) => row.currentName === 'None')).toBe(
      true,
    )
    expect(comparison.rows.every((row) => row.comparisonName === 'None')).toBe(
      true,
    )
    expect(comparison.rows.every((row) => row.differs === false)).toBe(true)
    expect(comparison.currentTotalUsd).toBe(0)
    expect(comparison.comparisonTotalUsd).toBe(0)
    expect(comparison.priceDifferenceUsd).toBe(0)
  })

  it('leaves wattage blank when a build has no processor', () => {
    const comparison = compareBuilds(emptyBuild(), defaultBuild)

    expect(comparison.rows.every((row) => row.currentName === 'None')).toBe(
      true,
    )
    expect(comparison.rows.every((row) => row.differs)).toBe(true)
    expect(comparison.currentTotalUsd).toBe(0)
    expect(comparison.comparisonTotalUsd).toBe(1131)
    expect(comparison.priceDifferenceUsd).toBe(1131)
    expect(comparison.currentWattage).toBeNull()
    expect(comparison.comparisonWattage).toBe(280)
    expect(comparison.wattageDifference).toBeNull()
    expect(formatWattage(comparison.currentWattage)).toBe('—')
    expect(formatWattageDelta(comparison.wattageDifference)).toBe('—')
    expect(comparison.currentStatus).toEqual({
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    })
    expect(comparison.comparisonStatus.text).toBe('All checks pass')
  })

  it('reuses the existing compatibility summary for each build', () => {
    const mismatched: BuildSelection = {
      ...defaultBuild,
      motherboard: 'board-b550',
    }

    expect(summarizeBuild(defaultBuild).text).toBe('All checks pass')
    expect(summarizeBuild(mismatched).text).toBe('2 compatibility issues')
    expect(summarizeBuild(emptyBuild()).text).toBe(
      'Pick a CPU and motherboard to start',
    )

    const comparison = compareBuilds(defaultBuild, mismatched)
    expect(comparison.currentStatus.text).toBe('All checks pass')
    expect(comparison.comparisonStatus.text).toBe('2 compatibility issues')
    expect(comparison.comparisonStatus.level).toBe('issue')
  })

  it('estimates wattage from the processor, graphics card, and platform allowance', () => {
    expect(estimatedSystemWattage(resolveBuildParts(defaultBuild))).toBe(280)
    expect(
      estimatedSystemWattage(
        resolveBuildParts({ ...defaultBuild, gpu: '' }),
      ),
    ).toBe(165)
    expect(estimatedSystemWattage(resolveBuildParts(emptyBuild()))).toBeNull()
  })
})

describe('formatPriceDelta', () => {
  it('signs a higher, lower, or unchanged price', () => {
    expect(formatPriceDelta(120)).toBe(`+${formatUsd(120)}`)
    expect(formatPriceDelta(-85)).toBe(formatUsd(-85))
    expect(formatPriceDelta(0)).toBe('$0')
  })
})
