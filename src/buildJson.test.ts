import { describe, expect, it } from 'vitest'
import {
  parseBuildJson,
  serializeBuildJson,
  type BuildJsonDocument,
} from './buildJson.ts'
import { emptyBuild, type BuildCatalog, type BuildSelection } from './share/buildUrl.ts'

const catalog: BuildCatalog = {
  cpu: ['cpu-7600', 'cpu-5800x'],
  motherboard: ['board-b650', 'board-b550'],
  memory: ['mem-ddr5-6000', 'mem-ddr4-3200'],
  gpu: ['gpu-4060', 'gpu-4070'],
  cooler: ['cooler-l12s', 'cooler-pa120'],
  case: ['case-north', 'case-h510'],
  psu: ['psu-550', 'psu-650'],
  storage: ['drive-sn770', 'drive-870evo'],
}

const starterSelection: BuildSelection = {
  cpu: 'cpu-7600',
  motherboard: 'board-b650',
  memory: 'mem-ddr5-6000',
  gpu: 'gpu-4060',
  cooler: 'cooler-l12s',
  case: 'case-north',
  psu: 'psu-550',
  storage: 'drive-sn770',
}

const budgetSelection: BuildSelection = {
  cpu: 'cpu-5800x',
  motherboard: 'board-b550',
  memory: 'mem-ddr4-3200',
  gpu: 'gpu-4060',
  cooler: 'cooler-pa120',
  case: 'case-h510',
  psu: 'psu-550',
  storage: 'drive-sn770',
}

function documentJson(
  selection: BuildSelection,
  budgetUsd: number | null = null,
  extra: Record<string, unknown> = {},
): string {
  const document: BuildJsonDocument & Record<string, unknown> = {
    version: 1,
    selection,
    budgetUsd,
    ...extra,
  }
  return JSON.stringify(document)
}

describe('serializeBuildJson', () => {
  it('pretty-prints the selection, optional budget, and schema version', () => {
    const json = serializeBuildJson(starterSelection, 1500)

    expect(json).toBe(
      `${JSON.stringify(
        {
          version: 1,
          selection: starterSelection,
          budgetUsd: 1500,
        },
        null,
        2,
      )}\n`,
    )
    expect(json.startsWith('{\n  "version": 1,')).toBe(true)
  })

  it('stores a missing budget as null and keeps empty slots', () => {
    const empty = emptyBuild()
    const json = serializeBuildJson(empty, null)
    const parsed = JSON.parse(json) as BuildJsonDocument

    expect(parsed).toEqual({
      version: 1,
      selection: empty,
      budgetUsd: null,
    })
  })

  it('drops an invalid budget instead of writing it', () => {
    expect(JSON.parse(serializeBuildJson(starterSelection, -20))).toEqual({
      version: 1,
      selection: starterSelection,
      budgetUsd: null,
    })
  })

  it('trims selected part ids', () => {
    const json = serializeBuildJson(
      { ...starterSelection, cpu: '  cpu-7600  ' },
      0,
    )

    expect(JSON.parse(json)).toEqual({
      version: 1,
      selection: starterSelection,
      budgetUsd: 0,
    })
  })
})

describe('parseBuildJson', () => {
  it('round-trips a serialized build and budget', () => {
    const json = serializeBuildJson(budgetSelection, 1000)

    expect(parseBuildJson(json, catalog)).toEqual({
      ok: true,
      selection: budgetSelection,
      budgetUsd: 1000,
    })
  })

  it('accepts a missing or null budget', () => {
    expect(
      parseBuildJson(
        JSON.stringify({ version: 1, selection: starterSelection }),
        catalog,
      ),
    ).toEqual({
      ok: true,
      selection: starterSelection,
      budgetUsd: null,
    })
    expect(parseBuildJson(documentJson(starterSelection, null), catalog)).toEqual(
      {
        ok: true,
        selection: starterSelection,
        budgetUsd: null,
      },
    )
  })

  it('treats omitted slots as empty and keeps a zero budget', () => {
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: { cpu: 'cpu-7600' },
          budgetUsd: 0,
        }),
        catalog,
      ),
    ).toEqual({
      ok: true,
      selection: { ...emptyBuild(), cpu: 'cpu-7600' },
      budgetUsd: 0,
    })
  })

  it('ignores extra fields on a valid export', () => {
    expect(
      parseBuildJson(
        documentJson(starterSelection, 1500, { name: 'Office PC' }),
        catalog,
      ),
    ).toEqual({
      ok: true,
      selection: starterSelection,
      budgetUsd: 1500,
    })
  })

  it('rejects invalid JSON without throwing', () => {
    expect(parseBuildJson('{', catalog)).toEqual({
      ok: false,
      error: 'This file is not valid JSON.',
    })
    expect(parseBuildJson('not json', catalog)).toEqual({
      ok: false,
      error: 'This file is not valid JSON.',
    })
    expect(parseBuildJson('', catalog)).toEqual({
      ok: false,
      error: 'This file is not valid JSON.',
    })
    expect(parseBuildJson(null, catalog)).toEqual({
      ok: false,
      error: 'This file is not valid JSON.',
    })
  })

  it('rejects unexpected shapes', () => {
    expect(parseBuildJson('[]', catalog)).toEqual({
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    })
    expect(parseBuildJson('"cpu-7600"', catalog)).toEqual({
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    })
    expect(parseBuildJson(JSON.stringify({ selection: starterSelection }), catalog)).toEqual({
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    })
    expect(
      parseBuildJson(JSON.stringify({ version: 1, selection: ['cpu-7600'] }), catalog),
    ).toEqual({
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    })
  })

  it('rejects an unsupported schema version', () => {
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 2,
          selection: starterSelection,
          budgetUsd: null,
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'This JSON file uses an unsupported version.',
    })
  })

  it('reports unknown part ids clearly', () => {
    expect(
      parseBuildJson(
        documentJson({ ...starterSelection, cpu: 'cpu-missing' }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'Unknown part ID: cpu-missing.',
    })
    expect(
      parseBuildJson(
        documentJson({
          ...starterSelection,
          cpu: 'cpu-missing',
          gpu: 'gpu-nope',
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'Unknown part IDs: cpu-missing, gpu-nope.',
    })
    expect(
      parseBuildJson(
        documentJson({ ...starterSelection, cpu: 'gpu-4060' }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'Unknown part ID: gpu-4060.',
    })
  })

  it('reports a part id that is not a string', () => {
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: { ...starterSelection, cpu: 7600 },
          budgetUsd: null,
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'Invalid part ID for CPU.',
    })
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: { ...starterSelection, cpu: 7600, gpu: false },
          budgetUsd: null,
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'Invalid part IDs for CPU, Graphics card.',
    })
  })

  it('accepts a whole-dollar budget and rejects an invalid one', () => {
    expect(
      parseBuildJson(documentJson(starterSelection, 1500), catalog),
    ).toEqual({
      ok: true,
      selection: starterSelection,
      budgetUsd: 1500,
    })
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: starterSelection,
          budgetUsd: '1500',
        }),
        catalog,
      ),
    ).toEqual({
      ok: true,
      selection: starterSelection,
      budgetUsd: 1500,
    })
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: starterSelection,
          budgetUsd: 12.5,
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'The budget must be a whole-dollar amount.',
    })
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: starterSelection,
          budgetUsd: -1,
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'The budget must be a whole-dollar amount.',
    })
    expect(
      parseBuildJson(
        JSON.stringify({
          version: 1,
          selection: starterSelection,
          budgetUsd: 'nope',
        }),
        catalog,
      ),
    ).toEqual({
      ok: false,
      error: 'The budget must be a whole-dollar amount.',
    })
  })
})
