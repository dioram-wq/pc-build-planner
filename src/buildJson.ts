import { parseBudgetUsd } from './price.ts'
import {
  buildSlots,
  emptyBuild,
  type BuildCatalog,
  type BuildSelection,
  type BuildSlot,
} from './share/buildUrl.ts'

export const buildJsonVersion = 1 as const

export type BuildJsonDocument = {
  version: typeof buildJsonVersion
  selection: BuildSelection
  budgetUsd: number | null
}

export type ParseBuildJsonResult =
  | {
      ok: true
      selection: BuildSelection
      budgetUsd: number | null
    }
  | {
      ok: false
      error: string
    }

const slotLabels: Record<BuildSlot, string> = {
  cpu: 'CPU',
  motherboard: 'Motherboard',
  memory: 'Memory',
  gpu: 'Graphics card',
  cooler: 'CPU cooler',
  case: 'Case',
  psu: 'Power supply',
  storage: 'Storage',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function copySelection(selection: BuildSelection): BuildSelection {
  const copy = emptyBuild()
  for (const slot of buildSlots) {
    const id = selection[slot]
    copy[slot] = typeof id === 'string' ? id.trim() : ''
  }
  return copy
}

function serializedBudget(budgetUsd: number | null): number | null {
  if (budgetUsd == null) return null
  const parsed = parseBudgetUsd(budgetUsd)
  return parsed.state === 'set' ? parsed.budgetUsd : null
}

function jsonText(text: string): string {
  return text.replace(/^\uFEFF/, '')
}

function unknownPartIdMessage(ids: readonly string[]): string {
  if (ids.length === 1) return `Unknown part ID: ${ids[0]}.`
  return `Unknown part IDs: ${ids.join(', ')}.`
}

function invalidPartIdMessage(slots: readonly string[]): string {
  if (slots.length === 1) return `Invalid part ID for ${slots[0]}.`
  return `Invalid part IDs for ${slots.join(', ')}.`
}

// Pretty-printed so a downloaded file stays readable. Empty slots stay in
// the selection, and a missing budget is stored as null.
export function serializeBuildJson(
  selection: BuildSelection,
  budgetUsd: number | null = null,
): string {
  const document: BuildJsonDocument = {
    version: buildJsonVersion,
    selection: copySelection(selection),
    budgetUsd: serializedBudget(budgetUsd),
  }
  return `${JSON.stringify(document, null, 2)}\n`
}

export function parseBuildJson(
  text: unknown,
  catalog: BuildCatalog,
): ParseBuildJsonResult {
  if (typeof text !== 'string') {
    return { ok: false, error: 'This file is not valid JSON.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText(text))
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' }
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    }
  }

  if (parsed.version !== buildJsonVersion) {
    if (parsed.version == null) {
      return {
        ok: false,
        error: 'This JSON file is not a PC Build Planner export.',
      }
    }
    return {
      ok: false,
      error: 'This JSON file uses an unsupported version.',
    }
  }

  if (!isRecord(parsed.selection)) {
    return {
      ok: false,
      error: 'This JSON file is not a PC Build Planner export.',
    }
  }

  const selection = emptyBuild()
  const unknownIds: string[] = []
  const invalidSlots: string[] = []

  for (const slot of buildSlots) {
    const raw = parsed.selection[slot]
    if (raw == null) continue
    if (typeof raw !== 'string') {
      invalidSlots.push(slotLabels[slot])
      continue
    }

    const id = raw.trim()
    if (!id) continue
    if (!catalog[slot].includes(id)) {
      unknownIds.push(id)
      continue
    }
    selection[slot] = id
  }

  if (invalidSlots.length > 0) {
    return { ok: false, error: invalidPartIdMessage(invalidSlots) }
  }

  if (unknownIds.length > 0) {
    return { ok: false, error: unknownPartIdMessage(unknownIds) }
  }

  if (!('budgetUsd' in parsed) || parsed.budgetUsd == null) {
    return { ok: true, selection, budgetUsd: null }
  }

  const budget = parseBudgetUsd(parsed.budgetUsd)
  if (budget.state === 'empty') {
    return { ok: true, selection, budgetUsd: null }
  }
  if (budget.state === 'invalid') {
    return {
      ok: false,
      error: 'The budget must be a whole-dollar amount.',
    }
  }

  return { ok: true, selection, budgetUsd: budget.budgetUsd }
}
