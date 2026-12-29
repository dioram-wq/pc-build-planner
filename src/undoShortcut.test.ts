import { describe, expect, it } from 'vitest'
import {
  redoAriaKeyshortcuts,
  redoShortcutTitle,
  undoAriaKeyshortcuts,
  undoRedoActionFromKey,
  undoShortcutTitle,
} from './undoShortcut.ts'

describe('undoRedoActionFromKey', () => {
  it('maps Ctrl+Z and Command+Z to undo', () => {
    expect(undoRedoActionFromKey({ key: 'z', ctrlKey: true })).toBe('undo')
    expect(undoRedoActionFromKey({ key: 'Z', metaKey: true })).toBe('undo')
  })

  it('maps Ctrl+Shift+Z, Command+Shift+Z, and Ctrl+Y to redo', () => {
    expect(
      undoRedoActionFromKey({ key: 'z', ctrlKey: true, shiftKey: true }),
    ).toBe('redo')
    expect(
      undoRedoActionFromKey({ key: 'Z', metaKey: true, shiftKey: true }),
    ).toBe('redo')
    expect(undoRedoActionFromKey({ key: 'y', ctrlKey: true })).toBe('redo')
    expect(undoRedoActionFromKey({ key: 'Y', metaKey: true })).toBe('redo')
  })

  it('ignores keys that are not an undo or redo shortcut', () => {
    expect(undoRedoActionFromKey({ key: 'z' })).toBeNull()
    expect(
      undoRedoActionFromKey({ key: 'y', ctrlKey: true, shiftKey: true }),
    ).toBeNull()
    expect(
      undoRedoActionFromKey({ key: 'z', ctrlKey: true, altKey: true }),
    ).toBeNull()
    expect(undoRedoActionFromKey({ key: 's', ctrlKey: true })).toBeNull()
  })

  it('ignores the shortcut while a text field is focused', () => {
    expect(
      undoRedoActionFromKey({
        key: 'z',
        ctrlKey: true,
        target: { tagName: 'INPUT' },
      }),
    ).toBeNull()
    expect(
      undoRedoActionFromKey({
        key: 'z',
        ctrlKey: true,
        shiftKey: true,
        target: { tagName: 'TEXTAREA' },
      }),
    ).toBeNull()
    expect(
      undoRedoActionFromKey({
        key: 'y',
        ctrlKey: true,
        target: { tagName: 'input' },
      }),
    ).toBeNull()
    expect(
      undoRedoActionFromKey({
        key: 'z',
        metaKey: true,
        target: { isContentEditable: true },
      }),
    ).toBeNull()
  })

  it('still maps the shortcut when focus is not in a text field', () => {
    expect(
      undoRedoActionFromKey({
        key: 'z',
        ctrlKey: true,
        target: { tagName: 'BUTTON' },
      }),
    ).toBe('undo')
    expect(
      undoRedoActionFromKey({
        key: 'z',
        ctrlKey: true,
        shiftKey: true,
        target: { tagName: 'SELECT' },
      }),
    ).toBe('redo')
    expect(
      undoRedoActionFromKey({
        key: 'z',
        ctrlKey: true,
        target: null,
      }),
    ).toBe('undo')
  })
})

describe('undo and redo shortcut labels', () => {
  it('names the keys shown on the buttons', () => {
    expect(undoShortcutTitle).toContain('Ctrl+Z')
    expect(undoShortcutTitle).toContain('Command+Z')
    expect(redoShortcutTitle).toContain('Ctrl+Shift+Z')
    expect(redoShortcutTitle).toContain('Command+Shift+Z')
    expect(redoShortcutTitle).toContain('Ctrl+Y')
    expect(undoAriaKeyshortcuts).toBe('Control+Z Meta+Z')
    expect(redoAriaKeyshortcuts).toBe(
      'Control+Shift+Z Meta+Shift+Z Control+Y',
    )
  })
})
