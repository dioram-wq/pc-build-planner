import { describe, expect, it } from 'vitest'
import { missingPartPrompt, resetBuild } from './resetBuild.ts'
import { emptyBuild, isEmptyBuild } from './share/buildUrl.ts'

describe('resetBuild', () => {
  it('clears every part and the budget', () => {
    const cleared = resetBuild()

    expect(cleared.selection).toEqual(emptyBuild())
    expect(isEmptyBuild(cleared.selection)).toBe(true)
    expect(cleared.budgetInput).toBe('')
    expect(resetBuild()).toEqual({
      selection: {
        cpu: '',
        motherboard: '',
        memory: '',
        gpu: '',
        cooler: '',
        case: '',
        psu: '',
        storage: '',
      },
      budgetInput: '',
    })
  })
})

describe('missingPartPrompt', () => {
  it('says nothing when every part for the check is selected', () => {
    expect(
      missingPartPrompt(
        [
          { name: 'CPU', selected: true },
          { name: 'motherboard', selected: true },
        ],
        'the socket',
      ),
    ).toBeNull()
  })

  it('names the one part the check still needs', () => {
    expect(
      missingPartPrompt([{ name: 'CPU', selected: false }], 'the cooler socket'),
    ).toEqual({
      heading: 'No CPU selected.',
      detail: 'Select a CPU to check the cooler socket.',
    })
  })

  it('names two missing parts in the order they were given', () => {
    expect(
      missingPartPrompt(
        [
          { name: 'CPU', selected: false },
          { name: 'motherboard', selected: true },
          { name: 'memory kit', selected: false },
        ],
        'the memory speed',
      ),
    ).toEqual({
      heading: 'No CPU or memory kit selected.',
      detail: 'Select a CPU and a memory kit to check the memory speed.',
    })
  })

  it('names three missing parts as one sentence', () => {
    expect(
      missingPartPrompt(
        [
          { name: 'CPU', selected: false },
          { name: 'motherboard', selected: false },
          { name: 'memory kit', selected: false },
        ],
        'the memory speed',
      ),
    ).toEqual({
      heading: 'No CPU, motherboard, or memory kit selected.',
      detail:
        'Select a CPU and a motherboard and a memory kit to check the memory speed.',
    })
  })
})
