import {
  buildSlots,
  type BuildSelection,
} from './share/buildUrl.ts'

// Keep a short trail of previous part selections. Twenty steps is enough
// to walk back a few picker changes without holding the whole session.
export const maxUndoSteps = 20

export function copySelection(selection: BuildSelection): BuildSelection {
  return {
    cpu: selection.cpu,
    motherboard: selection.motherboard,
    memory: selection.memory,
    gpu: selection.gpu,
    cooler: selection.cooler,
    case: selection.case,
    psu: selection.psu,
    storage: selection.storage,
  }
}

export function selectionsEqual(
  left: BuildSelection,
  right: BuildSelection,
): boolean {
  return buildSlots.every((slot) => left[slot] === right[slot])
}

// Record the selection that was on screen before a part change. Choosing
// the same parts again leaves the trail as it was.
export function rememberPartChange(
  history: readonly BuildSelection[],
  previous: BuildSelection,
  next: BuildSelection,
): BuildSelection[] {
  const copied = history.map(copySelection)
  if (selectionsEqual(previous, next)) return copied

  const nextHistory = [...copied, copySelection(previous)]
  if (nextHistory.length <= maxUndoSteps) return nextHistory
  return nextHistory.slice(nextHistory.length - maxUndoSteps)
}

export function undoLastPartChange(
  history: readonly BuildSelection[],
): { selection: BuildSelection; history: BuildSelection[] } | null {
  if (history.length === 0) return null

  return {
    selection: copySelection(history[history.length - 1]),
    history: history.slice(0, -1).map(copySelection),
  }
}
