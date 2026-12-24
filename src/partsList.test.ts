import { describe, expect, it } from 'vitest'
import { formatBuildAsMarkdown, formatBuildAsText } from './partsList.ts'
import type { PriceBreakdownSlot } from './price.ts'

const fullBuild: readonly PriceBreakdownSlot[] = [
  { category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } },
  {
    category: 'Motherboard',
    part: { name: 'ASUS TUF Gaming B650-PLUS', priceUsd: 179 },
  },
  {
    category: 'Memory',
    part: { name: 'Corsair Vengeance 32GB DDR5-6000', priceUsd: 109 },
  },
  {
    category: 'Graphics card',
    part: { name: 'NVIDIA GeForce RTX 4060', priceUsd: 299 },
  },
  { category: 'CPU cooler', part: { name: 'Noctua NH-L12S', priceUsd: 70 } },
  { category: 'Case', part: { name: 'Fractal Design North', priceUsd: 140 } },
  {
    category: 'Power supply',
    part: { name: 'Corsair CX550', priceUsd: 65 },
  },
  {
    category: 'Storage',
    part: { name: 'WD Black SN770 1TB', priceUsd: 70 },
  },
]

describe('formatBuildAsText', () => {
  it('lists every selected part, the total, and the status', () => {
    expect(formatBuildAsText(fullBuild, 'All checks pass')).toBe(
      [
        'CPU: AMD Ryzen 5 7600 — $199',
        'Motherboard: ASUS TUF Gaming B650-PLUS — $179',
        'Memory: Corsair Vengeance 32GB DDR5-6000 — $109',
        'Graphics card: NVIDIA GeForce RTX 4060 — $299',
        'CPU cooler: Noctua NH-L12S — $70',
        'Case: Fractal Design North — $140',
        'Power supply: Corsair CX550 — $65',
        'Storage: WD Black SN770 1TB — $70',
        'Total: $1,131',
        'All checks pass',
      ].join('\n'),
    )
  })

  it('leaves parts that are not selected out of the list and the total', () => {
    const text = formatBuildAsText(
      [
        { category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } },
        {
          category: 'Motherboard',
          part: { name: 'ASUS TUF Gaming B650-PLUS', priceUsd: 179 },
        },
        {
          category: 'Memory',
          part: { name: 'Corsair Vengeance 32GB DDR5-6000', priceUsd: 109 },
        },
        { category: 'Graphics card', part: null },
        { category: 'CPU cooler', part: null },
        { category: 'Case' },
        { category: 'Power supply', part: undefined },
        {
          category: 'Storage',
          part: { name: 'WD Black SN770 1TB', priceUsd: 70 },
        },
      ],
      '2 compatibility issues',
    )

    expect(text).toBe(
      [
        'CPU: AMD Ryzen 5 7600 — $199',
        'Motherboard: ASUS TUF Gaming B650-PLUS — $179',
        'Memory: Corsair Vengeance 32GB DDR5-6000 — $109',
        'Storage: WD Black SN770 1TB — $70',
        'Total: $557',
        '2 compatibility issues',
      ].join('\n'),
    )
    expect(text).not.toContain('Graphics card')
    expect(text).not.toContain('CPU cooler')
    expect(text).not.toContain('Case:')
    expect(text).not.toContain('Power supply')
  })

  it('shows a dash for an unpriced part and leaves it out of the total', () => {
    const text = formatBuildAsText(
      [
        { category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } },
        {
          category: 'Graphics card',
          part: { name: 'Unlisted GPU', priceUsd: null },
        },
        { category: 'Case', part: { name: 'Bare case' } },
      ],
      '1 compatibility issue',
    )

    expect(text).toBe(
      [
        'CPU: AMD Ryzen 5 7600 — $199',
        'Graphics card: Unlisted GPU — —',
        'Case: Bare case — —',
        'Total: $199',
        '1 compatibility issue',
      ].join('\n'),
    )
    expect(text).not.toContain('$0')
  })

  it('shows the total and the status when the build is empty', () => {
    expect(
      formatBuildAsText(
        [
          { category: 'CPU', part: null },
          { category: 'Motherboard', part: null },
          { category: 'Memory', part: null },
          { category: 'Graphics card', part: null },
          { category: 'CPU cooler', part: null },
          { category: 'Case', part: null },
          { category: 'Power supply', part: null },
          { category: 'Storage', part: null },
        ],
        'Pick a CPU and motherboard to start',
      ),
    ).toBe('Total: $0\nPick a CPU and motherboard to start')
  })
})

const emptyBuild: readonly PriceBreakdownSlot[] = [
  { category: 'CPU', part: null },
  { category: 'Motherboard', part: null },
  { category: 'Memory', part: null },
  { category: 'Graphics card', part: null },
  { category: 'CPU cooler', part: null },
  { category: 'Case', part: null },
  { category: 'Power supply', part: null },
  { category: 'Storage', part: null },
]

describe('formatBuildAsMarkdown', () => {
  it('lists every selected part in a table, then the total, wattage, and status', () => {
    expect(
      formatBuildAsMarkdown(fullBuild, 'All checks pass', {
        estimatedWattage: 280,
      }),
    ).toBe(
      [
        '| Type | Item | Price |',
        '| --- | --- | --- |',
        '| CPU | AMD Ryzen 5 7600 | $199 |',
        '| Motherboard | ASUS TUF Gaming B650-PLUS | $179 |',
        '| Memory | Corsair Vengeance 32GB DDR5-6000 | $109 |',
        '| Graphics card | NVIDIA GeForce RTX 4060 | $299 |',
        '| CPU cooler | Noctua NH-L12S | $70 |',
        '| Case | Fractal Design North | $140 |',
        '| Power supply | Corsair CX550 | $65 |',
        '| Storage | WD Black SN770 1TB | $70 |',
        '',
        'Total: $1,131',
        'Estimated wattage: 280W',
        'All checks pass',
      ].join('\n'),
    )
  })

  it('includes the budget comparison when a budget is set', () => {
    const markdown = formatBuildAsMarkdown(fullBuild, 'All checks pass', {
      budgetUsd: 1500,
      estimatedWattage: 280,
    })

    expect(markdown).toBe(
      [
        '| Type | Item | Price |',
        '| --- | --- | --- |',
        '| CPU | AMD Ryzen 5 7600 | $199 |',
        '| Motherboard | ASUS TUF Gaming B650-PLUS | $179 |',
        '| Memory | Corsair Vengeance 32GB DDR5-6000 | $109 |',
        '| Graphics card | NVIDIA GeForce RTX 4060 | $299 |',
        '| CPU cooler | Noctua NH-L12S | $70 |',
        '| Case | Fractal Design North | $140 |',
        '| Power supply | Corsair CX550 | $65 |',
        '| Storage | WD Black SN770 1TB | $70 |',
        '',
        'Total: $1,131',
        '$1,131 of $1,500 · $369 left',
        'Estimated wattage: 280W',
        'All checks pass',
      ].join('\n'),
    )
  })

  it('shows an over-budget comparison and leaves the budget out when it is unset', () => {
    const over = formatBuildAsMarkdown(fullBuild, 'All checks pass', {
      budgetUsd: 1000,
    })
    expect(over).toContain('$1,131 of $1,000 · $131 over budget')
    expect(over).not.toContain('Estimated wattage')

    const unset = formatBuildAsMarkdown(fullBuild, 'All checks pass')
    expect(unset).toContain('Total: $1,131')
    expect(unset).not.toContain(' of $')
    expect(unset).not.toContain('left')
    expect(unset).not.toContain('over budget')
  })

  it('leaves parts that are not selected out of the table and the total', () => {
    const markdown = formatBuildAsMarkdown(
      [
        { category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } },
        {
          category: 'Motherboard',
          part: { name: 'ASUS TUF Gaming B650-PLUS', priceUsd: 179 },
        },
        {
          category: 'Memory',
          part: { name: 'Corsair Vengeance 32GB DDR5-6000', priceUsd: 109 },
        },
        { category: 'Graphics card', part: null },
        { category: 'CPU cooler', part: null },
        { category: 'Case' },
        { category: 'Power supply', part: undefined },
        {
          category: 'Storage',
          part: { name: 'WD Black SN770 1TB', priceUsd: 70 },
        },
      ],
      '2 compatibility issues',
      { estimatedWattage: 165 },
    )

    expect(markdown).toBe(
      [
        '| Type | Item | Price |',
        '| --- | --- | --- |',
        '| CPU | AMD Ryzen 5 7600 | $199 |',
        '| Motherboard | ASUS TUF Gaming B650-PLUS | $179 |',
        '| Memory | Corsair Vengeance 32GB DDR5-6000 | $109 |',
        '| Storage | WD Black SN770 1TB | $70 |',
        '',
        'Total: $557',
        'Estimated wattage: 165W',
        '2 compatibility issues',
      ].join('\n'),
    )
    expect(markdown).not.toContain('Graphics card')
    expect(markdown).not.toContain('CPU cooler')
    expect(markdown).not.toContain('| Case |')
    expect(markdown).not.toContain('Power supply')
  })

  it('shows a dash for an unpriced part and notes it in the budget comparison', () => {
    const markdown = formatBuildAsMarkdown(
      [
        { category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } },
        {
          category: 'Graphics card',
          part: { name: 'Unlisted GPU', priceUsd: null },
        },
        { category: 'Case', part: { name: 'Bare case' } },
      ],
      '1 compatibility issue',
      { budgetUsd: 500, estimatedWattage: 165 },
    )

    expect(markdown).toBe(
      [
        '| Type | Item | Price |',
        '| --- | --- | --- |',
        '| CPU | AMD Ryzen 5 7600 | $199 |',
        '| Graphics card | Unlisted GPU | — |',
        '| Case | Bare case | — |',
        '',
        'Total: $199',
        '$199 of $500 · $301 left. 2 unpriced parts are left out',
        'Estimated wattage: 165W',
        '1 compatibility issue',
      ].join('\n'),
    )
    expect(markdown).not.toContain('$0')
  })

  it('escapes pipe characters in part names and categories', () => {
    const markdown = formatBuildAsMarkdown(
      [
        {
          category: 'CPU | APU',
          part: { name: 'Ryzen | 7600', priceUsd: 199 },
        },
      ],
      'All checks pass',
    )

    expect(markdown).toContain('| CPU \\| APU | Ryzen \\| 7600 | $199 |')
    expect(markdown).not.toContain('| CPU | APU |')
  })

  it('shows a concise empty-build note, the total, and the status', () => {
    expect(
      formatBuildAsMarkdown(emptyBuild, 'Pick a CPU and motherboard to start'),
    ).toBe(
      [
        'No parts selected.',
        '',
        'Total: $0',
        'Pick a CPU and motherboard to start',
      ].join('\n'),
    )
  })

  it('keeps a set budget on an empty build and omits wattage when it is not available', () => {
    expect(
      formatBuildAsMarkdown(emptyBuild, 'Pick a CPU and motherboard to start', {
        budgetUsd: 800,
        estimatedWattage: null,
      }),
    ).toBe(
      [
        'No parts selected.',
        '',
        'Total: $0',
        '$0 of $800 · $800 left',
        'Pick a CPU and motherboard to start',
      ].join('\n'),
    )
  })
})
