import { parseBudgetUsd } from './price.ts'
import {
  buildSlots,
  emptyBuild,
  isEmptyBuild,
  type BuildSelection,
} from './share/buildUrl.ts'

export const savedBuildsStorageKey = 'pc-build-planner.saved-builds'

export type SavedBuild = {
  name: string
  selection: BuildSelection
  budgetUsd: number | null
  savedAt: number
}

export type SaveBuildFailure = 'empty-name' | 'empty-build' | 'unavailable'

export type SaveBuildResult =
  | { ok: true; build: SavedBuild; builds: SavedBuild[] }
  | { ok: false; reason: SaveBuildFailure }

export type RenameBuildFailure =
  | 'empty-name'
  | 'missing'
  | 'duplicate-name'
  | 'unavailable'

export type RenameBuildResult =
  | { ok: true; build: SavedBuild; builds: SavedBuild[] }
  | { ok: false; reason: RenameBuildFailure }

export type DuplicateBuildFailure = RenameBuildFailure

export type DuplicateBuildResult =
  | { ok: true; build: SavedBuild; builds: SavedBuild[] }
  | { ok: false; reason: DuplicateBuildFailure }

type SavedBuildsFile = {
  version: 1
  builds: SavedBuild[]
}

function localStore(): Storage | null {
  try {
    const store = globalThis.localStorage
    if (!store) return null
    return store
  } catch {
    return null
  }
}

export function normalizeSavedBuildName(name: unknown): string {
  if (typeof name !== 'string') return ''
  return name.trim()
}

export function suggestedDuplicateName(name: unknown): string {
  const trimmed = normalizeSavedBuildName(name)
  if (!trimmed) return ''
  return `${trimmed} copy`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function copySelection(selection: BuildSelection): BuildSelection {
  const copy = emptyBuild()
  for (const slot of buildSlots) {
    const id = selection[slot]
    copy[slot] = typeof id === 'string' ? id : ''
  }
  return copy
}

function parseSelection(value: unknown): BuildSelection | null {
  if (!isRecord(value)) return null

  const selection = emptyBuild()
  for (const slot of buildSlots) {
    const id = value[slot]
    if (typeof id !== 'string') return null
    selection[slot] = id
  }
  return selection
}

function parseBudget(value: unknown): number | null | undefined {
  if (value == null) return null
  const parsed = parseBudgetUsd(value)
  if (parsed.state === 'set') return parsed.budgetUsd
  return undefined
}

function parseSavedAt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0
  }
  return value
}

function parseSavedBuild(value: unknown): SavedBuild | null {
  if (!isRecord(value)) return null

  const name = normalizeSavedBuildName(value.name)
  if (!name) return null

  const selection = parseSelection(value.selection)
  if (!selection || isEmptyBuild(selection)) return null

  const budgetUsd = parseBudget(value.budgetUsd)
  if (budgetUsd === undefined) return null

  return {
    name,
    selection,
    budgetUsd,
    savedAt: parseSavedAt(value.savedAt),
  }
}

function newestFirst(builds: readonly SavedBuild[]): SavedBuild[] {
  return [...builds].sort((left, right) => {
    if (right.savedAt !== left.savedAt) return right.savedAt - left.savedAt
    return left.name.localeCompare(right.name)
  })
}

function uniqueByName(builds: readonly SavedBuild[]): SavedBuild[] {
  const seen = new Set<string>()
  const unique: SavedBuild[] = []
  for (const build of builds) {
    if (seen.has(build.name)) continue
    seen.add(build.name)
    unique.push(build)
  }
  return unique
}

function parseStoredBuilds(raw: string | null): SavedBuild[] {
  if (raw == null || raw.trim() === '') return []

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }

  const list = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed.builds)
      ? parsed.builds
      : null
  if (!list) return []

  const builds: SavedBuild[] = []
  for (const item of list) {
    const build = parseSavedBuild(item)
    if (build) builds.push(build)
  }
  return uniqueByName(newestFirst(builds))
}

function readStoredBuilds(): SavedBuild[] {
  const store = localStore()
  if (!store) return []

  try {
    return parseStoredBuilds(store.getItem(savedBuildsStorageKey))
  } catch {
    return []
  }
}

function writeStoredBuilds(builds: readonly SavedBuild[]): boolean {
  const store = localStore()
  if (!store) return false

  const file: SavedBuildsFile = {
    version: 1,
    builds: newestFirst(builds),
  }

  try {
    store.setItem(savedBuildsStorageKey, JSON.stringify(file))
    return true
  } catch {
    return false
  }
}

export function listSavedBuilds(): SavedBuild[] {
  return readStoredBuilds()
}

export function loadSavedBuild(name: unknown): SavedBuild | null {
  const trimmed = normalizeSavedBuildName(name)
  if (!trimmed) return null
  return readStoredBuilds().find((build) => build.name === trimmed) ?? null
}

export function saveBuild(
  name: unknown,
  selection: BuildSelection,
  budgetUsd: number | null,
): SaveBuildResult {
  const trimmed = normalizeSavedBuildName(name)
  if (!trimmed) return { ok: false, reason: 'empty-name' }
  if (isEmptyBuild(copySelection(selection))) {
    return { ok: false, reason: 'empty-build' }
  }

  const parsedBudget = parseBudget(budgetUsd)
  const build: SavedBuild = {
    name: trimmed,
    selection: copySelection(selection),
    budgetUsd: parsedBudget === undefined ? null : parsedBudget,
    savedAt: Date.now(),
  }
  const builds = newestFirst([
    build,
    ...readStoredBuilds().filter((item) => item.name !== trimmed),
  ])

  if (!writeStoredBuilds(builds)) {
    return { ok: false, reason: 'unavailable' }
  }

  return { ok: true, build, builds }
}

export function deleteSavedBuild(name: unknown): SavedBuild[] {
  const trimmed = normalizeSavedBuildName(name)
  const builds = readStoredBuilds().filter((build) => build.name !== trimmed)
  writeStoredBuilds(builds)
  return builds
}

export function renameSavedBuild(
  currentName: unknown,
  nextName: unknown,
): RenameBuildResult {
  const from = normalizeSavedBuildName(currentName)
  const to = normalizeSavedBuildName(nextName)
  if (!to) return { ok: false, reason: 'empty-name' }

  const builds = readStoredBuilds()
  const current = builds.find((build) => build.name === from)
  if (!current) return { ok: false, reason: 'missing' }

  if (from === to) {
    return { ok: true, build: current, builds }
  }

  if (builds.some((build) => build.name === to)) {
    return { ok: false, reason: 'duplicate-name' }
  }

  const renamed: SavedBuild = {
    name: to,
    selection: copySelection(current.selection),
    budgetUsd: current.budgetUsd,
    savedAt: current.savedAt,
  }
  const next = newestFirst(
    builds.map((build) => (build.name === from ? renamed : build)),
  )

  if (!writeStoredBuilds(next)) {
    return { ok: false, reason: 'unavailable' }
  }

  return { ok: true, build: renamed, builds: next }
}

export function duplicateSavedBuild(
  sourceName: unknown,
  nextName: unknown,
): DuplicateBuildResult {
  const from = normalizeSavedBuildName(sourceName)
  const to = normalizeSavedBuildName(nextName)
  if (!to) return { ok: false, reason: 'empty-name' }

  const builds = readStoredBuilds()
  const current = builds.find((build) => build.name === from)
  if (!current) return { ok: false, reason: 'missing' }

  if (builds.some((build) => build.name === to)) {
    return { ok: false, reason: 'duplicate-name' }
  }

  const copy: SavedBuild = {
    name: to,
    selection: copySelection(current.selection),
    budgetUsd: current.budgetUsd,
    savedAt: Date.now(),
  }
  const next = newestFirst([copy, ...builds])

  if (!writeStoredBuilds(next)) {
    return { ok: false, reason: 'unavailable' }
  }

  return { ok: true, build: copy, builds: next }
}
