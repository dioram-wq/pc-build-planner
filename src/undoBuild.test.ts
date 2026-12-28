import { describe, expect, it } from 'vitest'
import { emptyBuild, type BuildSelection } from './share/buildUrl.ts'
import {
  copySelection,
  maxUndoSteps,
  rememberPartChange,
  rememberUndoneChange,
  redoLastPartChange,
  selectionsEqual,
  undoLastPartChange,
} from './undoBuild.ts'

const starter: BuildSelection = {
  cpu: 'cpu-7600',
  motherboard: 'board-b650',
  memory: 'mem-ddr5-6000',
  gpu: 'gpu-4060',
  cooler: 'cooler-l12s',
  case: 'case-north',
  psu: 'psu-550',
  storage: 'drive-sn770',
}

describe('selectionsEqual', () => {
  it('treats two copies of the same parts as equal', () => {
    expect(selectionsEqual(starter, copySelection(starter))).toBe(true)
    expect(selectionsEqual(starter, emptyBuild())).toBe(false)
  })
})

describe('rememberPartChange', () => {
  it('keeps the previous selection when a part actually changes', () => {
    const next = { ...starter, cpu: 'cpu-5800x' }

    expect(rememberPartChange([], starter, next)).toEqual([starter])
  })

  it('leaves the trail alone when the same parts are chosen again', () => {
    const history = rememberPartChange([], starter, {
      ...starter,
      gpu: 'gpu-4090',
    })

    expect(rememberPartChange(history, starter, copySelection(starter))).toEqual(
      history,
    )
  })

  it('drops the oldest step once the trail is full', () => {
    let history: BuildSelection[] = []
    let current = starter

    for (let step = 0; step < maxUndoSteps + 2; step += 1) {
      const next = { ...current, cpu: step % 2 === 0 ? 'cpu-5800x' : 'cpu-7600' }
      history = rememberPartChange(history, current, next)
      current = next
    }

    expect(history).toHaveLength(maxUndoSteps)
    expect(history[0]?.cpu).toBe('cpu-7600')
  })
})

describe('undoLastPartChange', () => {
  it('returns nothing when there is no earlier selection', () => {
    expect(undoLastPartChange([])).toBeNull()
  })

  it('restores the last remembered selection and shortens the trail', () => {
    const afterCpu = { ...starter, cpu: 'cpu-5800x' }
    const afterGpu = { ...afterCpu, gpu: 'gpu-4090' }
    const history = rememberPartChange(
      rememberPartChange([], starter, afterCpu),
      afterCpu,
      afterGpu,
    )

    expect(undoLastPartChange(history)).toEqual({
      selection: afterCpu,
      history: [starter],
    })
    expect(undoLastPartChange([starter])).toEqual({
      selection: starter,
      history: [],
    })
  })
})

describe('rememberUndoneChange', () => {
  it('keeps the selection that undo just left', () => {
    const afterCpu = { ...starter, cpu: 'cpu-5800x' }

    expect(rememberUndoneChange([], afterCpu)).toEqual([afterCpu])
  })

  it('drops the oldest undone step once the trail is full', () => {
    let redo: BuildSelection[] = []
    let current = starter

    for (let step = 0; step < maxUndoSteps + 2; step += 1) {
      current = { ...current, cpu: step % 2 === 0 ? 'cpu-5800x' : 'cpu-7600' }
      redo = rememberUndoneChange(redo, current)
    }

    expect(redo).toHaveLength(maxUndoSteps)
    expect(redo[0]?.cpu).toBe('cpu-5800x')
  })
})

describe('redoLastPartChange', () => {
  it('returns nothing when there is no undone selection', () => {
    expect(redoLastPartChange([])).toBeNull()
  })

  it('restores the last undone selection and shortens the trail', () => {
    const afterCpu = { ...starter, cpu: 'cpu-5800x' }
    const afterGpu = { ...afterCpu, gpu: 'gpu-4090' }
    const redo = rememberUndoneChange(
      rememberUndoneChange([], afterCpu),
      afterGpu,
    )

    expect(redoLastPartChange(redo)).toEqual({
      selection: afterGpu,
      redo: [afterCpu],
    })
    expect(redoLastPartChange([afterCpu])).toEqual({
      selection: afterCpu,
      redo: [],
    })
  })
})
