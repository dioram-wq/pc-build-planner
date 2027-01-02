import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  deleteSavedBuild,
  duplicateSavedBuild,
  listSavedBuilds,
  loadSavedBuild,
  renameSavedBuild,
  saveBuild,
  savedBuildsStorageKey,
  suggestedDuplicateName,
} from './savedBuilds.ts'
import { emptyBuild, type BuildSelection } from './share/buildUrl.ts'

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
  ...starterSelection,
  cpu: 'cpu-5800x',
  motherboard: 'board-b550',
  memory: 'mem-ddr4-3200',
}

function storedFile(): unknown {
  const raw = localStorage.getItem(savedBuildsStorageKey)
  return raw == null ? null : JSON.parse(raw)
}

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('savedBuilds', () => {
  it('lists nothing when storage is empty', () => {
    expect(listSavedBuilds()).toEqual([])
    expect(loadSavedBuild('Office')).toBeNull()
  })

  it('saves the current selection and optional budget under a trimmed name', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_700_000_000_000)

    const result = saveBuild('  Office PC  ', starterSelection, 1500)

    expect(result).toEqual({
      ok: true,
      build: {
        name: 'Office PC',
        selection: starterSelection,
        budgetUsd: 1500,
        savedAt: 1_700_000_000_000,
      },
      builds: [
        {
          name: 'Office PC',
          selection: starterSelection,
          budgetUsd: 1500,
          savedAt: 1_700_000_000_000,
        },
      ],
    })
    expect(loadSavedBuild('Office PC')).toEqual({
      name: 'Office PC',
      selection: starterSelection,
      budgetUsd: 1500,
      savedAt: 1_700_000_000_000,
    })
    expect(storedFile()).toEqual({
      version: 1,
      builds: [
        {
          name: 'Office PC',
          selection: starterSelection,
          budgetUsd: 1500,
          savedAt: 1_700_000_000_000,
        },
      ],
    })
  })

  it('stores a blank budget as null and copies the selection', () => {
    const selection = { ...starterSelection }
    const result = saveBuild('No budget', selection, null)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.build.budgetUsd).toBeNull()

    selection.cpu = 'cpu-5800x'
    expect(loadSavedBuild('No budget')?.selection.cpu).toBe('cpu-7600')
  })

  it('lists saved builds newest first', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('First', starterSelection, null)
    vi.setSystemTime(2_000)
    saveBuild('Second', budgetSelection, 1000)
    vi.setSystemTime(3_000)
    saveBuild('Third', starterSelection, 2000)

    expect(listSavedBuilds().map((build) => build.name)).toEqual([
      'Third',
      'Second',
      'First',
    ])
  })

  it('overwrites a duplicate name and moves that build to the front', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('Office PC', starterSelection, 1500)
    vi.setSystemTime(2_000)
    saveBuild('Travel', budgetSelection, 1000)
    vi.setSystemTime(3_000)
    const result = saveBuild('Office PC', budgetSelection, 900)

    expect(result.ok).toBe(true)
    expect(listSavedBuilds().map((build) => build.name)).toEqual([
      'Office PC',
      'Travel',
    ])
    expect(loadSavedBuild('Office PC')).toEqual({
      name: 'Office PC',
      selection: budgetSelection,
      budgetUsd: 900,
      savedAt: 3_000,
    })
    expect(listSavedBuilds()).toHaveLength(2)
  })

  it('rejects a blank name and an empty build', () => {
    expect(saveBuild('   ', starterSelection, null)).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(saveBuild('', starterSelection, 1000)).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(saveBuild('Empty', emptyBuild(), null)).toEqual({
      ok: false,
      reason: 'empty-build',
    })
    expect(listSavedBuilds()).toEqual([])
    expect(localStorage.getItem(savedBuildsStorageKey)).toBeNull()
  })

  it('loads a saved build by name and ignores a missing one', () => {
    saveBuild('Office PC', starterSelection, 1500)

    expect(loadSavedBuild('  Office PC  ')).toMatchObject({
      name: 'Office PC',
      selection: starterSelection,
      budgetUsd: 1500,
    })
    expect(loadSavedBuild('Missing')).toBeNull()
    expect(loadSavedBuild('')).toBeNull()
  })

  it('renames a saved build and keeps its parts, budget, and place in the list', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('Keep', starterSelection, null)
    vi.setSystemTime(2_000)
    saveBuild('Office PC', budgetSelection, 1000)
    vi.setSystemTime(3_000)
    saveBuild('Later', starterSelection, 1500)

    const result = renameSavedBuild('  Office PC  ', '  Desk PC  ')

    expect(result).toEqual({
      ok: true,
      build: {
        name: 'Desk PC',
        selection: budgetSelection,
        budgetUsd: 1000,
        savedAt: 2_000,
      },
      builds: [
        {
          name: 'Later',
          selection: starterSelection,
          budgetUsd: 1500,
          savedAt: 3_000,
        },
        {
          name: 'Desk PC',
          selection: budgetSelection,
          budgetUsd: 1000,
          savedAt: 2_000,
        },
        {
          name: 'Keep',
          selection: starterSelection,
          budgetUsd: null,
          savedAt: 1_000,
        },
      ],
    })
    expect(loadSavedBuild('Office PC')).toBeNull()
    expect(loadSavedBuild('Desk PC')).toEqual({
      name: 'Desk PC',
      selection: budgetSelection,
      budgetUsd: 1000,
      savedAt: 2_000,
    })
    expect(listSavedBuilds().map((build) => build.name)).toEqual([
      'Later',
      'Desk PC',
      'Keep',
    ])
  })

  it('keeps a saved build unchanged when the new name matches after trimming', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('Office PC', starterSelection, 1500)

    expect(renameSavedBuild('Office PC', '  Office PC  ')).toEqual({
      ok: true,
      build: {
        name: 'Office PC',
        selection: starterSelection,
        budgetUsd: 1500,
        savedAt: 1_000,
      },
      builds: [
        {
          name: 'Office PC',
          selection: starterSelection,
          budgetUsd: 1500,
          savedAt: 1_000,
        },
      ],
    })
  })

  it('suggests a copy name from the saved build', () => {
    expect(suggestedDuplicateName('  Office PC  ')).toBe('Office PC copy')
    expect(suggestedDuplicateName('')).toBe('')
    expect(suggestedDuplicateName(null)).toBe('')
  })

  it('duplicates a saved build under a new name and leaves the original in place', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('Keep', starterSelection, null)
    vi.setSystemTime(2_000)
    saveBuild('Office PC', budgetSelection, 1000)
    vi.setSystemTime(3_000)

    const result = duplicateSavedBuild('  Office PC  ', '  Office PC copy  ')

    expect(result).toEqual({
      ok: true,
      build: {
        name: 'Office PC copy',
        selection: budgetSelection,
        budgetUsd: 1000,
        savedAt: 3_000,
      },
      builds: [
        {
          name: 'Office PC copy',
          selection: budgetSelection,
          budgetUsd: 1000,
          savedAt: 3_000,
        },
        {
          name: 'Office PC',
          selection: budgetSelection,
          budgetUsd: 1000,
          savedAt: 2_000,
        },
        {
          name: 'Keep',
          selection: starterSelection,
          budgetUsd: null,
          savedAt: 1_000,
        },
      ],
    })
    expect(loadSavedBuild('Office PC')).toEqual({
      name: 'Office PC',
      selection: budgetSelection,
      budgetUsd: 1000,
      savedAt: 2_000,
    })
    expect(loadSavedBuild('Office PC copy')).toEqual({
      name: 'Office PC copy',
      selection: budgetSelection,
      budgetUsd: 1000,
      savedAt: 3_000,
    })
    expect(listSavedBuilds().map((build) => build.name)).toEqual([
      'Office PC copy',
      'Office PC',
      'Keep',
    ])
  })

  it('rejects a blank duplicate, a missing build, and a name already in use', () => {
    saveBuild('Office PC', starterSelection, 1500)
    saveBuild('Travel', budgetSelection, 1000)

    expect(duplicateSavedBuild('Office PC', '   ')).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(duplicateSavedBuild('Office PC', '')).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(duplicateSavedBuild('Missing', 'Office PC copy')).toEqual({
      ok: false,
      reason: 'missing',
    })
    expect(duplicateSavedBuild('Office PC', 'Travel')).toEqual({
      ok: false,
      reason: 'duplicate-name',
    })
    expect(duplicateSavedBuild('Office PC', 'Office PC')).toEqual({
      ok: false,
      reason: 'duplicate-name',
    })
    expect(loadSavedBuild('Office PC')?.selection).toEqual(starterSelection)
    expect(loadSavedBuild('Travel')?.selection).toEqual(budgetSelection)
    expect(listSavedBuilds()).toHaveLength(2)
  })

  it('rejects a blank rename, a missing build, and a name already in use', () => {
    saveBuild('Office PC', starterSelection, 1500)
    saveBuild('Travel', budgetSelection, 1000)

    expect(renameSavedBuild('Office PC', '   ')).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(renameSavedBuild('Office PC', '')).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(renameSavedBuild('Missing', 'Desk PC')).toEqual({
      ok: false,
      reason: 'missing',
    })
    expect(renameSavedBuild('Office PC', 'Travel')).toEqual({
      ok: false,
      reason: 'duplicate-name',
    })
    expect(loadSavedBuild('Office PC')?.selection).toEqual(starterSelection)
    expect(loadSavedBuild('Travel')?.selection).toEqual(budgetSelection)
    expect(listSavedBuilds()).toHaveLength(2)
  })

  it('deletes a saved build and leaves the others in place', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    saveBuild('Keep', starterSelection, null)
    vi.setSystemTime(2_000)
    saveBuild('Drop', budgetSelection, 1000)

    expect(deleteSavedBuild('Drop').map((build) => build.name)).toEqual(['Keep'])
    expect(loadSavedBuild('Drop')).toBeNull()
    expect(loadSavedBuild('Keep')?.selection).toEqual(starterSelection)
    expect(deleteSavedBuild('Missing').map((build) => build.name)).toEqual([
      'Keep',
    ])
  })

  it('recovers from malformed storage and keeps the valid builds', () => {
    localStorage.setItem(savedBuildsStorageKey, '{not json')
    expect(listSavedBuilds()).toEqual([])

    localStorage.setItem(savedBuildsStorageKey, '"nope"')
    expect(listSavedBuilds()).toEqual([])

    localStorage.setItem(
      savedBuildsStorageKey,
      JSON.stringify({
        version: 1,
        builds: [
          { name: 'Broken' },
          {
            name: '  Valid  ',
            selection: starterSelection,
            budgetUsd: 1200,
            savedAt: 50,
          },
          {
            name: 'Empty parts',
            selection: emptyBuild(),
            budgetUsd: null,
            savedAt: 40,
          },
          {
            name: 'Bad budget',
            selection: starterSelection,
            budgetUsd: 12.5,
            savedAt: 30,
          },
          {
            name: 'Older',
            selection: budgetSelection,
            budgetUsd: null,
            savedAt: 10,
          },
        ],
      }),
    )

    expect(listSavedBuilds()).toEqual([
      {
        name: 'Valid',
        selection: starterSelection,
        budgetUsd: 1200,
        savedAt: 50,
      },
      {
        name: 'Older',
        selection: budgetSelection,
        budgetUsd: null,
        savedAt: 10,
      },
    ])
  })

  it('reads a bare array from storage and drops duplicate names', () => {
    localStorage.setItem(
      savedBuildsStorageKey,
      JSON.stringify([
        {
          name: 'Office PC',
          selection: starterSelection,
          budgetUsd: null,
          savedAt: 1,
        },
        {
          name: 'Office PC',
          selection: budgetSelection,
          budgetUsd: 800,
          savedAt: 5,
        },
      ]),
    )

    expect(listSavedBuilds()).toEqual([
      {
        name: 'Office PC',
        selection: budgetSelection,
        budgetUsd: 800,
        savedAt: 5,
      },
    ])
  })

  it('returns an empty list and refuses to save when localStorage is unavailable', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('denied')
      },
    })

    try {
      expect(listSavedBuilds()).toEqual([])
      expect(loadSavedBuild('Office PC')).toBeNull()
      expect(saveBuild('Office PC', starterSelection, null)).toEqual({
        ok: false,
        reason: 'unavailable',
      })
      expect(renameSavedBuild('Office PC', 'Desk PC')).toEqual({
        ok: false,
        reason: 'missing',
      })
      expect(duplicateSavedBuild('Office PC', 'Office PC copy')).toEqual({
        ok: false,
        reason: 'missing',
      })
      expect(deleteSavedBuild('Office PC')).toEqual([])
    } finally {
      if (original) {
        Object.defineProperty(window, 'localStorage', original)
      }
    }
  })

  it('refuses to save when writing to localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    expect(saveBuild('Office PC', starterSelection, null)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
  })

  it('refuses to rename when writing to localStorage throws', () => {
    saveBuild('Office PC', starterSelection, 1500)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    expect(renameSavedBuild('Office PC', 'Desk PC')).toEqual({
      ok: false,
      reason: 'unavailable',
    })
  })

  it('refuses to duplicate when writing to localStorage throws', () => {
    saveBuild('Office PC', starterSelection, 1500)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    expect(duplicateSavedBuild('Office PC', 'Office PC copy')).toEqual({
      ok: false,
      reason: 'unavailable',
    })
  })
})
