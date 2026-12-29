export type UndoRedoAction = 'undo' | 'redo'

export type UndoRedoKeyEvent = {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  target?: unknown
}

export const undoShortcutTitle =
  'Undo last part change (Ctrl+Z or Command+Z)'
export const redoShortcutTitle =
  'Redo last part change (Ctrl+Shift+Z, Command+Shift+Z, or Ctrl+Y)'
export const undoAriaKeyshortcuts = 'Control+Z Meta+Z'
export const redoAriaKeyshortcuts =
  'Control+Shift+Z Meta+Shift+Z Control+Y'

function isTextEntryTarget(target: unknown): boolean {
  if (target == null || typeof target !== 'object') return false

  const element = target as {
    tagName?: unknown
    isContentEditable?: unknown
  }
  if (element.isContentEditable === true) return true
  if (typeof element.tagName !== 'string') return false

  const tag = element.tagName.toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA'
}

// Map a key press to undo or redo. Ctrl and Command both count. A text
// field keeps the key so typing a build name or a budget is not hijacked.
export function undoRedoActionFromKey(
  event: UndoRedoKeyEvent,
): UndoRedoAction | null {
  if (event.altKey) return null
  if (!event.ctrlKey && !event.metaKey) return null
  if (isTextEntryTarget(event.target)) return null

  const key = event.key
  const isZ = key === 'z' || key === 'Z'
  const isY = key === 'y' || key === 'Y'

  if (isZ && !event.shiftKey) return 'undo'
  if ((isZ && event.shiftKey) || (isY && !event.shiftKey)) return 'redo'
  return null
}
