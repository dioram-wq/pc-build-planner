import { describe, expect, it } from 'vitest'
import {
  allowsEmptyRequiredParts,
  decodeBudgetUsd,
  decodeBuild,
  emptyBuild,
  encodeBuild,
  encodePlannerQuery,
  encodeSharedBuild,
  hasClearedRequiredPart,
  isEmptyBuild,
  type BuildCatalog,
  type BuildSelection,
} from './buildUrl.ts'

const catalog: BuildCatalog = {
  cpu: ['cpu-7600', 'cpu-14600k'],
  motherboard: ['board-b650', 'board-z790'],
  memory: ['mem-ddr5-6000', 'mem-ddr4-3600'],
  gpu: ['gpu-4060', 'gpu-4070'],
  cooler: ['cooler-l12s'],
  case: ['case-north'],
  psu: ['psu-550'],
  storage: ['drive-sn770', 'drive-870evo'],
}

const fullBuild: BuildSelection = {
  cpu: 'cpu-7600',
  motherboard: 'board-b650',
  memory: 'mem-ddr5-6000',
  gpu: 'gpu-4060',
  cooler: 'cooler-l12s',
  case: 'case-north',
  psu: 'psu-550',
  storage: 'drive-sn770',
}

const encodedFull =
  'c=cpu-7600&b=board-b650&m=mem-ddr5-6000&g=gpu-4060&h=cooler-l12s&e=case-north&p=psu-550&d=drive-sn770'

describe('encodeBuild and decodeBuild', () => {
  it('round-trips a full build through a query or hash string', () => {
    expect(encodeBuild(fullBuild)).toBe(encodedFull)
    expect(decodeBuild(encodedFull, catalog)).toEqual(fullBuild)
    expect(decodeBuild(`?${encodedFull}`, catalog)).toEqual(fullBuild)
    expect(decodeBuild(`#${encodedFull}`, catalog)).toEqual(fullBuild)
    expect(
      decodeBuild(`https://planner.example/build?${encodedFull}`, catalog),
    ).toEqual(fullBuild)
    expect(
      decodeBuild(`https://planner.example/build#${encodedFull}`, catalog),
    ).toEqual(fullBuild)
  })

  it('round-trips an empty build', () => {
    const empty = emptyBuild()

    expect(isEmptyBuild(empty)).toBe(true)
    expect(encodeBuild(empty)).toBe('')
    expect(decodeBuild('', catalog)).toEqual(empty)
    expect(decodeBuild('?', catalog)).toEqual(empty)
    expect(decodeBuild('#', catalog)).toEqual(empty)
    expect(decodeBuild('   ', catalog)).toEqual(empty)
  })

  it('omits empty slots and keeps the rest', () => {
    const selection: BuildSelection = {
      ...emptyBuild(),
      cpu: 'cpu-14600k',
      motherboard: 'board-z790',
      memory: 'mem-ddr5-6000',
    }

    const encoded = encodeBuild(selection)

    expect(encoded).toBe('c=cpu-14600k&b=board-z790&m=mem-ddr5-6000')
    expect(decodeBuild(encoded, catalog)).toEqual(selection)
    expect(isEmptyBuild(selection)).toBe(false)
  })

  it('ignores unknown ids, unknown keys, and ids in the wrong slot', () => {
    const encoded = encodeBuild({
      ...fullBuild,
      gpu: 'gpu-nope',
      case: '',
    })

    expect(encoded).toContain('g=gpu-nope')
    expect(encoded).not.toContain('e=')

    const decoded = decodeBuild(
      'c=cpu-missing&c=cpu-14600k&b=gpu-4060&g=gpu-4070&x=case-north&cooler=cooler-l12s',
      catalog,
    )

    expect(decoded.cpu).toBe('cpu-14600k')
    expect(decoded.motherboard).toBe('')
    expect(decoded.gpu).toBe('gpu-4070')
    expect(decoded.case).toBe('')
    expect(decoded.cooler).toBe('')
    expect(decodeBuild(encoded, catalog).gpu).toBe('')
    expect(decodeBuild(encoded, catalog).cpu).toBe('cpu-7600')
    expect(decodeBuild('c=%20cpu-7600', catalog).cpu).toBe('cpu-7600')
  })

  it('ignores malformed input', () => {
    const empty = emptyBuild()

    expect(decodeBuild(undefined, catalog)).toEqual(empty)
    expect(decodeBuild(null, catalog)).toEqual(empty)
    expect(decodeBuild(12, catalog)).toEqual(empty)
    expect(decodeBuild({ c: 'cpu-7600' }, catalog)).toEqual(empty)
    expect(decodeBuild('%%%', catalog)).toEqual(empty)
    expect(decodeBuild('=&&&', catalog)).toEqual(empty)
    expect(decodeBuild('http://[', catalog)).toEqual(empty)
    expect(decodeBuild('c=%E0%A4%A', catalog)).toEqual(empty)
  })

  it('keeps valid ids when the rest of the string is junk', () => {
    expect(decodeBuild('c=cpu-7600&%%%&b=', catalog).cpu).toBe('cpu-7600')
    expect(decodeBuild('  ?c=cpu-7600&b=board-b650#ignored', catalog)).toEqual({
      ...emptyBuild(),
      cpu: 'cpu-7600',
      motherboard: 'board-b650',
    })
  })

  it('round-trips an optional budget without changing the part query', () => {
    expect(encodeSharedBuild(fullBuild, 1500)).toBe(`${encodedFull}&budget=1500`)
    expect(decodeBudgetUsd(`${encodedFull}&budget=1500`)).toBe(1500)
    expect(decodeBudgetUsd(`?${encodedFull}&budget=1500`)).toBe(1500)
    expect(
      decodeBudgetUsd(
        `https://planner.example/build?${encodedFull}&budget=1500`,
      ),
    ).toBe(1500)
    expect(decodeBudgetUsd(`#${encodedFull}&budget=900`)).toBe(900)
    expect(decodeBuild(`${encodedFull}&budget=1500`, catalog)).toEqual(fullBuild)
  })

  it('omits a blank budget', () => {
    expect(encodeSharedBuild(fullBuild, null)).toBe(encodedFull)
    expect(encodeSharedBuild(emptyBuild(), null)).toBe('')
    expect(decodeBudgetUsd(encodedFull)).toBeNull()
    expect(decodeBudgetUsd('')).toBeNull()
    expect(decodeBudgetUsd('budget=')).toBeNull()
  })

  it('keeps a budget of zero', () => {
    expect(encodeSharedBuild(emptyBuild(), 0)).toBe('budget=0')
    expect(decodeBudgetUsd('budget=0')).toBe(0)
    expect(decodeBudgetUsd('c=cpu-7600&budget=0')).toBe(0)
  })

  it('ignores an invalid budget and still reads the parts', () => {
    expect(decodeBudgetUsd('c=cpu-7600&budget=abc')).toBeNull()
    expect(decodeBudgetUsd('budget=-5')).toBeNull()
    expect(decodeBudgetUsd('budget=12.5')).toBeNull()
    expect(decodeBudgetUsd('budget=nope&budget=2000')).toBe(2000)
    expect(decodeBuild('c=cpu-7600&budget=1500', catalog).cpu).toBe('cpu-7600')
    expect(encodeSharedBuild(fullBuild, -5)).toBe(encodedFull)
    expect(encodeSharedBuild(fullBuild, 12.5)).toBe(encodedFull)
  })

  it('skips ids that are not safe tokens', () => {
    expect(
      encodeBuild({
        ...emptyBuild(),
        cpu: ' cpu-7600 ',
        gpu: 'gpu 4060',
        cooler: 'cooler=<x>',
        storage: '',
      }),
    ).toBe('c=cpu-7600')
  })
})

describe('encodePlannerQuery', () => {
  it('leaves a complete build unmarked', () => {
    expect(hasClearedRequiredPart(fullBuild)).toBe(false)
    expect(encodePlannerQuery(fullBuild, null)).toBe(encodedFull)
    expect(encodePlannerQuery(fullBuild, 1500)).toBe(`${encodedFull}&budget=1500`)
    expect(allowsEmptyRequiredParts(encodedFull)).toBe(false)
    expect(allowsEmptyRequiredParts(`?${encodedFull}&budget=1500`)).toBe(false)
  })

  it('marks a cleared build so it does not reload as the starter', () => {
    const cleared = emptyBuild()

    expect(hasClearedRequiredPart(cleared)).toBe(true)
    expect(encodePlannerQuery(cleared, null)).toBe('empty=1')
    expect(encodePlannerQuery(cleared, 0)).toBe('budget=0&empty=1')
    expect(encodePlannerQuery(cleared, 1500)).toBe('budget=1500&empty=1')
    expect(allowsEmptyRequiredParts('empty=1')).toBe(true)
    expect(allowsEmptyRequiredParts('?empty=1')).toBe(true)
    expect(allowsEmptyRequiredParts('#empty=1')).toBe(true)
    expect(
      allowsEmptyRequiredParts('https://planner.example/build?budget=500&empty=1'),
    ).toBe(true)
    expect(allowsEmptyRequiredParts('')).toBe(false)
    expect(allowsEmptyRequiredParts('?')).toBe(false)
    expect(allowsEmptyRequiredParts('empty=0')).toBe(false)
    expect(allowsEmptyRequiredParts('empty=')).toBe(false)
    expect(allowsEmptyRequiredParts(null)).toBe(false)
  })

  it('marks a build when a required part was cleared and keeps the rest', () => {
    const selection: BuildSelection = {
      ...fullBuild,
      cpu: '',
    }

    expect(hasClearedRequiredPart(selection)).toBe(true)
    expect(encodePlannerQuery(selection, null)).toBe(
      'b=board-b650&m=mem-ddr5-6000&g=gpu-4060&h=cooler-l12s&e=case-north&p=psu-550&d=drive-sn770&empty=1',
    )
    expect(encodePlannerQuery(selection, null)).not.toContain('c=')
    expect(
      allowsEmptyRequiredParts(
        'b=board-b650&m=mem-ddr5-6000&empty=1&empty=0',
      ),
    ).toBe(true)
  })
})
