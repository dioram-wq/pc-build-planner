import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App, { PriceBreakdown } from './App.tsx'
import {
  cases,
  coolers,
  cpus,
  gpus,
  memory,
  motherboards,
  psus,
  storage,
} from './parts.ts'
import { starterBuilds } from './presets.ts'
import {
  compareBudget,
  formatBudgetComparison,
  formatUsd,
  totalPriceUsd,
} from './price.ts'
import { buildSlots, type BuildSlot } from './share/buildUrl.ts'

describe('App', () => {
  it('starts on a compatible AM5 build whose supply covers the draw', () => {
    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr5-6000',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty(
      'value',
      'cooler-l12s',
    )
    expect(screen.getByLabelText('Case')).toHaveProperty('value', 'case-north')
    expect(screen.getByLabelText('Power supply')).toHaveProperty(
      'value',
      'psu-550',
    )
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-sn770',
    )
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use DDR5.')).toBeTruthy()
    expect(
      screen.getByText(
        'Compatible. Corsair Vengeance 32GB DDR5-6000 (2 modules, 32GB) fits ASUS TUF Gaming B650-PLUS (4 DIMM slots, 192GB).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Estimated draw is 280W. Corsair CX550 (550W) meets the 350W recommendation.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 4060 (240mm) fits Fractal Design North (355mm). Noctua NH-L12S (70mm) fits the 170mm cooler limit.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (M.2 NVMe) fits ASUS TUF Gaming B650-PLUS (3 M.2 slots).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Compatible. ASUS TUF Gaming B650-PLUS (ATX) fits Fractal Design North (ATX, Micro-ATX, Mini-ITX).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 provides display output.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('warns when the memory kit is faster than the processor supports', () => {
    render(<App />)

    expect(screen.getByText('Faster than supported.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair Vengeance 32GB DDR5-6000 (6000 MT/s) is faster than AMD Ryzen 5 7600 supports (5200 MT/s). ASUS TUF Gaming B650-PLUS supports 7600 MT/s. It will run at 5200 MT/s.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText('Faster than supported.').closest('.status')?.className,
    ).toContain('warn')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 32GB DDR5-6000 · DDR5 · 6000 MT/s · 2 modules · 32GB · 35mm · $109',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'G.Skill Flare X5 32GB DDR5-5600 · DDR5 · 5600 MT/s · 2 modules · 32GB · 33mm · $99',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-265k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z890' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-5600' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(
      screen.getByText(
        'Compatible. G.Skill Flare X5 32GB DDR5-5600 (5600 MT/s) fits ASUS ROG Strix Z890-F (9066 MT/s) and Intel Core Ultra 7 265K (6400 MT/s).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Faster than supported.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })

    expect(
      screen.getByText(
        'Compatible. G.Skill Ripjaws V 32GB DDR4-3200 (3200 MT/s) fits MSI MAG B550 Tomahawk (5100 MT/s) and AMD Ryzen 7 5800X (3200 MT/s).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts a cooler that supports the processor socket', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. Noctua NH-L12S supports AMD Ryzen 5 7600 (AM5).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L9a · AM4, AM5 · 37mm · 65W · $45',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a cooler that does not support the processor socket', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l9a' },
    })

    expect(screen.getByText('Cooler does not fit.')).toBeTruthy()
    expect(
      screen.getByText(
        'Noctua NH-L9a (AM4, AM5) does not support Intel Core i5-14600K (LGA1700).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use LGA1700.')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 2 compatibility issues',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L9a · AM4, AM5 · 37mm · 65W · $45 — incompatible: socket LGA1700, below 125W',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600K · LGA1700 · Raptor Lake Refresh · integrated graphics · 5600 MT/s · $229 — incompatible: cooler supports AM4, AM5, cooler rated 65W',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70 — incompatible: below 125W',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(screen.getByText('No CPU cooler selected.')).toBeTruthy()
    expect(
      screen.getByText('Select a CPU cooler to check the sockets it supports.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600K · LGA1700 · Raptor Lake Refresh · integrated graphics · 5600 MT/s · $229',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags an ATX motherboard that a Mini-ITX case cannot take', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-nr200' },
    })

    expect(screen.getByText('Board does not fit.')).toBeTruthy()
    expect(
      screen.getByText(
        'ASUS TUF Gaming B650-PLUS (ATX) does not fit Cooler Master NR200P (Mini-ITX).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 3 compatibility issues',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Cooler Master NR200P · Mini-ITX · SFX, SFX-L PSU · 135mm PSU · 120mm, 140mm, 240mm, 280mm radiator · 330mm GPU · 155mm cooler · 2 2.5" bays · 1 3.5" bay · 3 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $110 — incompatible: ATX motherboard, ATX power supply, 140mm power supply',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179 — incompatible: case supports Mini-ITX',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('Select a case to check the motherboard form factor.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')
  })

  it('reports a socket mismatch when the motherboard changes', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })

    expect(
      screen.getByText(
        'AMD Ryzen 5 7600 (AM5) does not fit MSI MAG B550 Tomahawk (AM4).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 2 compatibility issues',
      }),
    ).toBeTruthy()
  })

  it('reports a memory type mismatch when the kit changes', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3600' },
    })

    expect(
      screen.getByText(
        'Corsair Vengeance LPX 32GB DDR4-3600 (DDR4) does not fit ASUS TUF Gaming B650-PLUS (DDR5).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: 1 compatibility issue' }),
    ).toBeTruthy()
  })

  it('flags a kit with more modules than the motherboard has slots', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b650m' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-64' },
    })

    expect(screen.getByText('Too many modules.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair Vengeance 64GB DDR5-5600 (4 modules) does not fit ASRock B650M-HDV/M.2 (2 DIMM slots).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use DDR5.')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 64GB DDR5-5600 · DDR5 · 5600 MT/s · 4 modules · 64GB · 35mm · $169 — incompatible: 2 DIMM slots',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'ASRock B650M-HDV/M.2 · AM5 · B650 · DDR5 · Micro-ATX · PCIe 4.0 x16 · 2 DIMM slots · 96GB · 7200 MT/s · 1 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 2 USB 3.2 Gen 1 headers · 3 fan headers · 8-pin · $99 — incompatible: 4 modules',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 32GB DDR5-6000 · DDR5 · 6000 MT/s · 2 modules · 32GB · 35mm · $109',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b650' },
    })

    expect(
      screen.getByText(
        'Compatible. Corsair Vengeance 64GB DDR5-5600 (4 modules, 64GB) fits ASUS TUF Gaming B650-PLUS (4 DIMM slots, 192GB).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 64GB DDR5-5600 · DDR5 · 5600 MT/s · 4 modules · 64GB · 35mm · $169',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a kit over the motherboard memory maximum', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b650m' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-128' },
    })

    expect(screen.getByText('Over the memory limit.')).toBeTruthy()
    expect(
      screen.getByText(
        'Kingston Fury Beast 128GB DDR5-5600 (128GB) is more than ASRock B650M-HDV/M.2 supports (96GB).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use DDR5.')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Kingston Fury Beast 128GB DDR5-5600 · DDR5 · 5600 MT/s · 2 modules · 128GB · 35mm · $429 — incompatible: 96GB memory limit',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'ASRock B650M-HDV/M.2 · AM5 · B650 · DDR5 · Micro-ATX · PCIe 4.0 x16 · 2 DIMM slots · 96GB · 7200 MT/s · 1 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 2 USB 3.2 Gen 1 headers · 3 fan headers · 8-pin · $99 — incompatible: 128GB memory',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b650' },
    })

    expect(
      screen.getByText(
        'Compatible. Kingston Fury Beast 128GB DDR5-5600 (2 modules, 128GB) fits ASUS TUF Gaming B650-PLUS (4 DIMM slots, 192GB).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts DDR4 memory on the B550 motherboard', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })

    expect(screen.getByText('Compatible. Both parts use DDR4.')).toBeTruthy()
    expect(
      screen.getByText(
        'AMD Ryzen 5 7600 (AM5) does not fit MSI MAG B550 Tomahawk (AM4).',
      ),
    ).toBeTruthy()
  })

  it('marks the supply tight when a higher-draw card leaves too little headroom', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })

    expect(screen.getByText('Tight.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair RM650x (650W) covers the 615W estimate but is below the 769W recommendation.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('marks the supply insufficient when it is below the estimated draw', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    expect(screen.getByText('Insufficient.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair CX550 (550W) is below the 615W estimated draw.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use DDR5.')).toBeTruthy()
  })

  it('accepts a graphics card whose 8-pin connector the supply provides', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 (1x 8-pin) fits Corsair CX550 (2x 8-pin).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a graphics card the power supply cannot plug in', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    expect(screen.getByText('Not enough power connectors.')).toBeTruthy()
    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 4090 (3x 8-pin or 1x 12VHPWR) does not fit Corsair CX550 (2x 8-pin).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 2 compatibility issues',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599 — incompatible: supply has 2x 8-pin',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65 — incompatible: below 615W, GPU needs 3x 8-pin or 1x 12VHPWR',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4090 (3x 8-pin or 1x 12VHPWR) fits Corsair RM650x (4x 8-pin).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Tight.')).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(screen.getByText('No graphics card selected.')).toBeTruthy()
    expect(
      screen.getByText('Select a graphics card to check its power connectors.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts an ATX supply in a case that lists ATX', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. Corsair CX550 (ATX) fits Fractal Design North (ATX).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags an SFX supply that an ATX case cannot take', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-sf750' },
    })

    expect(screen.getByText('Power supply does not fit.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair SF750 (SFX) does not fit Fractal Design North (ATX).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair SF750 · 750W · SFX · 100mm · 4x 8-pin · 2x 4+4-pin EPS · $169 — incompatible: case supports ATX PSU',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140 — incompatible: SFX power supply',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-nr200' },
    })

    expect(
      screen.getByText(
        'Compatible. Corsair SF750 (SFX) fits Cooler Master NR200P (SFX, SFX-L).',
      ),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the power supply.')).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the power supply form factor.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair SF750 · 750W · SFX · 100mm · 4x 8-pin · 2x 4+4-pin EPS · $169',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for a power supply before checking its form factor', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(screen.getByText('No power supply size selected.')).toBeTruthy()
    expect(
      screen.getByText('Select a power supply to check its form factor.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for a supply before checking graphics card power connectors', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('No power supply for the graphics card.'),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Select a power supply to check the graphics card power connectors.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for a power supply when none is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(screen.getByText('No power supply selected.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a power supply to compare against the 280W estimated draw.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText('Select a power supply to see the estimated load.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Select a power supply to see the estimated load.')
        .className,
    ).toContain('missing')
    expect(
      screen.getByText(
        'Recommended minimum: 350W (280W estimated draw plus 25% headroom).',
      ).className,
    ).toContain('hint')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('shows the estimated load as a percentage of the selected supply', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Estimated draw is 280W. Corsair CX550 (550W) meets the 350W recommendation.',
      ),
    ).toBeTruthy()
    const load = screen.getByText('Estimated load: 51% of 550 W.')
    expect(load.className).toContain('ok')
    expect(
      screen.getByText(
        'Recommended minimum: 350W (280W estimated draw plus 25% headroom).',
      ).className,
    ).toContain('hint')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-1000' },
    })

    expect(
      screen.getByText(
        'Estimated draw is 615W. be quiet! Straight Power 12 (1000W) meets the 769W recommendation.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Estimated load: 62% of 1000 W.').className).toContain(
      'ok',
    )
    expect(
      screen.getByText(
        'Recommended minimum: 769W (615W estimated draw plus 25% headroom).',
      ).className,
    ).toContain('hint')
    expect(
      screen.getByRole('option', {
        name: 'be quiet! Straight Power 12 · 1000W · ATX · 160mm · 4x 8-pin, 1x 12VHPWR · 2x 4+4-pin EPS · $180',
      }).className,
    ).not.toContain('incompatible')
  })

  it('warns above 80% load without changing the wattage check', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-750' },
    })

    expect(screen.getByText('Tight.').parentElement?.className).toContain('tight')
    expect(
      screen.getByText(
        'Seasonic Focus GX-750 (750W) covers the 615W estimate but is below the 769W recommendation.',
      ),
    ).toBeTruthy()
    const warning = screen.getByText(
      'Estimated load: 82% of 750 W. That is above 80%, so more headroom is recommended.',
    )
    expect(warning.className).toContain('warn')
    expect(warning.className).not.toContain('bad')
    expect(
      screen.getByText(
        'Recommended minimum: 769W (615W estimated draw plus 25% headroom).',
      ).className,
    ).toContain('hint')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Seasonic Focus GX-750 · 750W · ATX · 140mm · 4x 8-pin · 2x 4+4-pin EPS · $120',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-550' },
    })

    expect(screen.getByText('Insufficient.')).toBeTruthy()
    expect(
      screen.getByText(
        'Corsair CX550 (550W) is below the 615W estimated draw.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Estimated load: 112% of 550 W. That is above 80%, so more headroom is recommended.',
      ).className,
    ).toContain('warn')
    expect(
      screen.getByRole('status', {
        name: 'Build status: 2 compatibility issues',
      }),
    ).toBeTruthy()
  })

  it('shows the recommended minimum wattage next to the PSU load', () => {
    render(<App />)

    const hint = screen.getByText(
      'Recommended minimum: 350W (280W estimated draw plus 25% headroom).',
    )
    expect(hint.className).toContain('hint')
    expect(screen.getByText('Estimated load: 51% of 550 W.')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    expect(
      screen.getByText(
        'Recommended minimum: 207W (165W estimated draw plus 25% headroom).',
      ),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU'), { target: { value: '' } })
    expect(screen.queryByText(/Recommended minimum:/)).toBeNull()
    expect(
      screen.getByText('Select a CPU to check the power supply.'),
    ).toBeTruthy()
  })

  it('recalculates the load when the graphics card is cleared', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(
      screen.getByText(
        'Estimated draw is 165W. Corsair CX550 (550W) meets the 207W recommendation.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Estimated load: 30% of 550 W.').className).toContain(
      'ok',
    )
    expect(
      screen.getByText(
        'Recommended minimum: 207W (165W estimated draw plus 25% headroom).',
      ).className,
    ).toContain('hint')
  })

  it('drops graphics card power when the build uses integrated graphics', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(
      screen.getByText(
        'Estimated draw is 165W. Corsair CX550 (550W) meets the 207W recommendation.',
      ),
    ).toBeTruthy()
  })

  it('marks the graphics card too long when it exceeds the case', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l9a' },
    })

    expect(screen.getByText('Too long.')).toBeTruthy()
    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 4090 (304mm) is longer than SilverStone SUGO SG13 allows (270mm).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Too tall.')).toBeNull()
  })

  it('marks the cooler too tall when it exceeds the case', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-nr200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(screen.getByText('Too tall.')).toBeTruthy()
    expect(
      screen.getByText(
        'Noctua NH-D15 (165mm) is taller than Cooler Master NR200P allows (155mm).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Too long.')).toBeNull()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
  })

  it('reports both clearance problems when the card and cooler miss the case', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(screen.getByText('Does not fit.')).toBeTruthy()
    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 4090 (304mm) is longer than SilverStone SUGO SG13 allows (270mm).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Noctua NH-D15 (165mm) is taller than SilverStone SUGO SG13 allows (61mm).',
      ),
    ).toBeTruthy()
  })

  it('skips the cooler check when no cooler is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 4060 (240mm) fits Fractal Design North (355mm).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText(/cooler limit/)).toBeNull()
  })

  it('skips the graphics card check when the build uses integrated graphics', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('Noctua NH-L12S (70mm) fits the 170mm cooler limit.'),
    ).toBeTruthy()
    expect(
      screen.queryByText(
        'NVIDIA GeForce RTX 4060 (240mm) fits Fractal Design North (355mm).',
      ),
    ).toBeNull()
  })

  it('asks for a case when none is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getAllByText('No case selected.').length).toBe(2)
    expect(
      screen.getByText(
        'Select a case to check graphics card length and cooler height.',
      ),
    ).toBeTruthy()
  })

  it('asks for a card or cooler when the case has nothing to compare', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(screen.getByText('Nothing selected to check.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a graphics card or a CPU cooler to check clearance in Fractal Design North.',
      ),
    ).toBeTruthy()
  })

  it('shows a running total of the selected sample prices', () => {
    render(<App />)

    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 5 7600 · AM5 · Zen 4 · integrated graphics · 5200 MT/s · $199',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Total $1,131')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    expect(screen.getByText('Total $2,431')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(screen.getByText('Total $557')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    expect(screen.getByText('Total $487')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
  })

  it('lists each selected part under the running total', () => {
    render(<App />)

    const list = screen.getByRole('list', { name: 'Price breakdown' })
    expect(within(list).getAllByRole('listitem').length).toBe(8)
    expect(within(list).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(list).getByText('$199')).toBeTruthy()
    expect(within(list).getByText('NVIDIA GeForce RTX 4060')).toBeTruthy()
    expect(within(list).getByText('$299')).toBeTruthy()
    expect(screen.getByText('Total $1,131')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    const partial = screen.getByRole('list', { name: 'Price breakdown' })
    expect(within(partial).getAllByRole('listitem').length).toBe(3)
    expect(within(partial).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(partial).getByText('ASUS TUF Gaming B650-PLUS')).toBeTruthy()
    expect(
      within(partial).getByText('Corsair Vengeance 32GB DDR5-6000'),
    ).toBeTruthy()
    expect(within(partial).queryByText('NVIDIA GeForce RTX 4060')).toBeNull()
    expect(within(partial).queryByText('Noctua NH-L12S')).toBeNull()
    expect(within(partial).queryByText('Fractal Design North')).toBeNull()
    expect(within(partial).queryByText('Corsair CX550')).toBeNull()
    expect(within(partial).queryByText('WD Black SN770 1TB')).toBeNull()
    expect(screen.getByText('Total $487')).toBeTruthy()
  })

  it('accepts a SATA drive when the motherboard has SATA ports', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-870evo' },
    })

    expect(
      screen.getByText(
        'Compatible. Samsung 870 EVO 1TB (SATA) fits ASUS TUF Gaming B650-PLUS (4 SATA ports).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Compatible. Samsung 870 EVO 1TB (SATA) uses 1 of 4 SATA ports on ASUS TUF Gaming B650-PLUS.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Total $1,151')).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('says an NVMe drive does not use a SATA port', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (M.2) does not use a SATA port. ASUS TUF Gaming B650-PLUS keeps 4 SATA ports.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('warns when an M.2 drive disables SATA ports and still passes', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-2600' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b450' },
    })

    const heading = screen.getByText('SATA ports disabled.')
    expect(heading.closest('.status')?.className).toContain('warn')
    expect(
      screen.getByText(
        'The M.2 slot disables 2 of 6 SATA ports on MSI B450 Tomahawk MAX II, leaving 4 SATA ports.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'WD Black SN770 1TB · M.2 NVMe · PCIe 4.0 · $70',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Samsung 870 EVO 1TB · SATA · 2.5" · $90',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for a drive before counting SATA ports', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    expect(screen.getByText('No storage selected.')).toBeTruthy()
    expect(screen.getByText('No drive selected for the SATA ports.')).toBeTruthy()
    expect(screen.getByText('Select a drive to check SATA ports.')).toBeTruthy()
  })

  it('uses the selected motherboard slot count in the storage check', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })

    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (M.2 NVMe) fits MSI MAG B550 Tomahawk (2 M.2 slots).',
      ),
    ).toBeTruthy()
  })

  it('asks for storage when no drive is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    expect(screen.getByText('No storage selected.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a drive to check its interface against the motherboard.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
  })

  it('writes the selected parts into the query string', () => {
    render(<App />)

    expect(window.location.search).toContain('c=cpu-7600')
    expect(window.location.search).toContain('g=gpu-4060')
    expect(window.location.hash).toBe('')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-870evo' },
    })

    expect(window.location.search).not.toContain('g=')
    expect(window.location.search).toContain('d=drive-870evo')
    expect(window.location.search).toContain('c=cpu-7600')
  })

  it('restores a shared build from the query string', () => {
    window.history.replaceState(
      null,
      '',
      '/?c=cpu-5800x&b=board-b550&m=mem-ddr4-3200&g=gpu-7800xt&h=cooler-nhd15&e=case-lancool&p=psu-850&d=drive-870evo',
    )

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b550',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr4-3200',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-7800xt',
    )
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty(
      'value',
      'cooler-nhd15',
    )
    expect(screen.getByLabelText('Case')).toHaveProperty(
      'value',
      'case-lancool',
    )
    expect(screen.getByLabelText('Power supply')).toHaveProperty(
      'value',
      'psu-850',
    )
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-870evo',
    )
    expect(screen.getByText('Compatible. Both parts use AM4.')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use DDR4.')).toBeTruthy()
  })

  it('restores a shared build from the hash and canonicalizes it to the query', () => {
    window.history.replaceState(
      null,
      '',
      '/#c=cpu-265k&b=board-z890&m=mem-ddr5-5600',
    )

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-265k')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-z890',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr5-5600',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty('value', '')
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Case')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Power supply')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Storage')).toHaveProperty('value', '')
    expect(screen.getByText('Compatible. Both parts use LGA1851.')).toBeTruthy()
    expect(window.location.hash).toBe('')
    expect(window.location.search).toContain('c=cpu-265k')
    expect(window.location.search).toContain('b=board-z890')
    expect(window.location.search).not.toContain('g=')
  })

  it('ignores unknown part ids in a shared link', () => {
    window.history.replaceState(
      null,
      '',
      '/?c=cpu-nope&b=board-z790&g=not-a-gpu&d=drive-mx500&x=case-north',
    )

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-z790',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Case')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-mx500',
    )
  })

  it('keeps the starter build when the shared link is malformed', () => {
    window.history.replaceState(null, '', '/?%%%')

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByText('Total $1,131')).toBeTruthy()
  })

  it('round-trips a changed build through the address bar', () => {
    const view = render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-265k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z890' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    const search = window.location.search
    view.unmount()
    window.history.replaceState(null, '', `/${search}`)
    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-265k')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-z890',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty('value', '')
    expect(screen.getByText('Compatible. Both parts use LGA1851.')).toBeTruthy()
  })

  it('copies the current build link', async () => {
    const writeText = vi.fn<(href: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await screen.findByText('Link copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledOnce()
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('c=cpu-7600'),
      )
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('d=drive-sn770'),
      )
      expect(window.location.search).toContain('c=cpu-7600')
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('copies the selected parts as plain text', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy parts list' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledOnce()
      expect(writeText).toHaveBeenCalledWith(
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
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('leaves cleared parts out of the copied list', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Graphics card'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('CPU cooler'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Case'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Power supply'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Storage'), {
        target: { value: '' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Copy parts list' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        [
          'CPU: AMD Ryzen 5 7600 — $199',
          'Motherboard: ASUS TUF Gaming B650-PLUS — $179',
          'Memory: Corsair Vengeance 32GB DDR5-6000 — $109',
          'Total: $487',
          'All checks pass',
        ].join('\n'),
      )
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('says the parts list could not be copied when the clipboard is missing', () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy parts list' }))

      expect(screen.getByText('Could not copy the parts list')).toBeTruthy()
      expect(screen.queryByText('Copied')).toBeNull()
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('says the parts list could not be copied when the clipboard rejects', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.reject(new Error('denied')),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy parts list' }))

      expect(
        await screen.findByText('Could not copy the parts list'),
      ).toBeTruthy()
      expect(screen.queryByText('Copied')).toBeNull()
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('copies the selected parts as a Markdown table', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledOnce()
      expect(writeText).toHaveBeenCalledWith(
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
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('includes the budget comparison in the copied Markdown', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Budget'), {
        target: { value: '2000' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('$1,131 of $2,000 · $869 left'),
      )
      expect(writeText.mock.calls[0]?.[0]).toContain('Total: $1,131')
      expect(writeText.mock.calls[0]?.[0]).toContain('Estimated wattage: 280W')
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('leaves cleared parts out of the copied Markdown table', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Graphics card'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('CPU cooler'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Case'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Power supply'), {
        target: { value: '' },
      })
      fireEvent.change(screen.getByLabelText('Storage'), {
        target: { value: '' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        [
          '| Type | Item | Price |',
          '| --- | --- | --- |',
          '| CPU | AMD Ryzen 5 7600 | $199 |',
          '| Motherboard | ASUS TUF Gaming B650-PLUS | $179 |',
          '| Memory | Corsair Vengeance 32GB DDR5-6000 | $109 |',
          '',
          'Total: $487',
          'Estimated wattage: 165W',
          'All checks pass',
        ].join('\n'),
      )
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('says the Markdown parts list could not be copied when the clipboard is missing', () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(
        screen.getByText('Could not copy the Markdown parts list'),
      ).toBeTruthy()
      expect(screen.queryByText('Copied')).toBeNull()
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('says the Markdown parts list could not be copied when the clipboard rejects', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.reject(new Error('denied')),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(
        await screen.findByText('Could not copy the Markdown parts list'),
      ).toBeTruthy()
      expect(screen.queryByText('Copied')).toBeNull()
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('marks conflicting options in the lists and still lets them be selected', () => {
    render(<App />)

    const compatibleCpu = screen.getByRole('option', {
      name: 'AMD Ryzen 5 7600 · AM5 · Zen 4 · integrated graphics · 5200 MT/s · $199',
    })
    const am4Cpu = screen.getByRole('option', {
      name: 'AMD Ryzen 7 5800X · AM4 · Zen 3 · no integrated graphics · 3200 MT/s · $189 — incompatible: socket AM5, cooler rated 95W',
    })
    const ddr4 = screen.getByRole('option', {
      name: 'Corsair Vengeance LPX 32GB DDR4-3600 · DDR4 · 3600 MT/s · 2 modules · 32GB · 34mm · $69 — incompatible: memory DDR5',
    })
    const b550 = screen.getByRole('option', {
      name: 'MSI MAG B550 Tomahawk · AM4 · B550 · DDR4 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 128GB · 5100 MT/s · 2 M.2 · PCIe 4.0 · 6 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 6 fan headers · 8-pin · $149 — incompatible: socket AM5, memory DDR5',
    })

    expect(compatibleCpu.className).not.toContain('incompatible')
    expect(am4Cpu.className).toContain('incompatible')
    expect(am4Cpu).toHaveProperty('disabled', false)
    expect(ddr4).toHaveProperty('disabled', false)
    expect(b550).toHaveProperty('disabled', false)
    expect(screen.getByRole('option', { name: 'Integrated graphics' })).toHaveProperty(
      'disabled',
      false,
    )
    expect(screen.getByRole('option', { name: 'No storage' })).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'WD Black SN770 1TB · M.2 NVMe · PCIe 4.0 · $70',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(
      screen.getByText(
        'AMD Ryzen 7 5800X (AM4) does not fit ASUS TUF Gaming B650-PLUS (AM5).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179 — incompatible: socket AM4',
      }),
    ).toBeTruthy()
  })

  it('marks a card and cooler that miss the case, and clears those marks with no case', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })

    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599 — incompatible: 270mm GPU limit, 2 expansion slots',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70 — incompatible: 61mm cooler limit',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L9a · AM4, AM5 · 37mm · 65W · $45',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 160mm power supply, 70mm cooler',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4090',
    )
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty(
      'value',
      'cooler-nhd15',
    )
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 160mm power supply, 304mm GPU, 3 slots GPU, 165mm cooler',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-D15 · AM4, AM5, LGA1700, LGA1851 · 165mm · 32mm RAM · 250W · $110',
      }).className,
    ).not.toContain('incompatible')
  })

  it('marks a supply below the estimated draw and leaves a tight supply unmarked', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    const insufficient = screen.getByRole('option', {
      name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65 — incompatible: below 615W, GPU needs 3x 8-pin or 1x 12VHPWR',
    })
    const tight = screen.getByRole('option', {
      name: 'Corsair RM650x · 650W · ATX · 160mm · 4x 8-pin · 2x 4+4-pin EPS · $110',
    })

    expect(insufficient.className).toContain('incompatible')
    expect(insufficient).toHaveProperty('disabled', false)
    expect(tight.className).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-1000' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-550' },
    })

    expect(screen.getByLabelText('Power supply')).toHaveProperty(
      'value',
      'psu-550',
    )
    expect(screen.getByText('Insufficient.')).toBeTruthy()
  })

  it('skips the radiator check for an air cooler', () => {
    render(<App />)

    expect(screen.getByText('Air cooler.')).toBeTruthy()
    expect(
      screen.getByText(
        'Noctua NH-L12S has no radiator, so this check does not apply.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a 360mm cooler in a case that lists 360', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-lf360' },
    })

    expect(
      screen.getByText(
        'Compatible. Arctic Liquid Freezer III 360 (360mm) fits Fractal Design North (120mm, 140mm, 240mm, 280mm, 360mm).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Arctic Liquid Freezer III 360 · AM4, AM5, LGA1700, LGA1851 · 67mm · 360mm radiator · 350W · $109',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a 360mm cooler that the case cannot take', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-lf360' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-h510' },
    })

    expect(screen.getByText('Radiator does not fit.')).toBeTruthy()
    expect(
      screen.getByText(
        'Arctic Liquid Freezer III 360 (360mm) does not fit NZXT H510 (120mm, 140mm, 240mm, 280mm).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Arctic Liquid Freezer III 360 · AM4, AM5, LGA1700, LGA1851 · 67mm · 360mm radiator · 350W · $109 — incompatible: case supports 120mm, 140mm, 240mm, 280mm',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'NZXT H510 · ATX, Micro-ATX, Mini-ITX · ATX PSU · 200mm PSU · 120mm, 140mm, 240mm, 280mm radiator · 381mm GPU · 165mm cooler · 3 2.5" bays · 3 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $90 — incompatible: 360mm radiator',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-lf240' },
    })

    expect(
      screen.getByText(
        'Compatible. Arctic Liquid Freezer III 240 (240mm) fits NZXT H510 (120mm, 140mm, 240mm, 280mm).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('asks for a cooler and a case before checking radiator size', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-lf360' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the radiator.')).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the radiator size.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('No CPU cooler selected for the radiator.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Select a CPU cooler to check the radiator size.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Arctic Liquid Freezer III 360 · AM4, AM5, LGA1700, LGA1851 · 67mm · 360mm radiator · 350W · $109',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a cooler rated for the processor TDP', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. Noctua NH-L12S (95W) covers AMD Ryzen 5 7600 (65W).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l9a' },
    })

    expect(
      screen.getByText(
        'Compatible. Noctua NH-L9a (65W) covers AMD Ryzen 5 7600 (65W).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L9a · AM4, AM5 · 37mm · 65W · $45',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a cooler rated below the processor TDP', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })

    expect(screen.getByText('Cooler is below the CPU TDP.')).toBeTruthy()
    expect(
      screen.getByText(
        "Noctua NH-L12S (95W) is below Intel Core i5-14600K's 125W TDP.",
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use LGA1700.')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70 — incompatible: below 125W',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600K · LGA1700 · Raptor Lake Refresh · integrated graphics · 5600 MT/s · $229 — incompatible: cooler rated 95W',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-D15 · AM4, AM5, LGA1700, LGA1851 · 165mm · 32mm RAM · 250W · $110',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(
      screen.getByText(
        'Compatible. Noctua NH-D15 (250W) covers Intel Core i5-14600K (125W).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts integrated graphics when the processor has them', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(
      screen.getByText(
        'Compatible. AMD Ryzen 5 7600 has integrated graphics.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', { name: 'Integrated graphics' }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 5 7600 · AM5 · Zen 4 · integrated graphics · 5200 MT/s · $199',
      }).className,
    ).not.toContain('incompatible')
  })

  it('flags a processor with no integrated graphics when no graphics card is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600kf' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(screen.getByText('No display output.')).toBeTruthy()
    expect(
      screen.getByText(
        'Intel Core i5-14600KF has no integrated graphics, and no graphics card is selected.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use LGA1700.')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600KF · LGA1700 · Raptor Lake Refresh · no integrated graphics · 5600 MT/s · $209 — incompatible: no graphics card',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'Integrated graphics — incompatible: processor has no integrated graphics',
      }).className,
    ).toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 5 7600 · AM5 · Zen 4 · integrated graphics · 5200 MT/s · $199 — incompatible: socket LGA1700',
      }).className,
    ).not.toContain('no graphics card')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4060' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 provides display output.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600KF · LGA1700 · Raptor Lake Refresh · no integrated graphics · 5600 MT/s · $209',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Integrated graphics — incompatible: processor has no integrated graphics',
      }).className,
    ).toContain('incompatible')
  })

  it('flags a Ryzen processor without integrated graphics the same way', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3600' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(screen.getByText('No display output.')).toBeTruthy()
    expect(
      screen.getByText(
        'AMD Ryzen 7 5800X has no integrated graphics, and no graphics card is selected.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 1 compatibility issue',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-7800xt' },
    })

    expect(
      screen.getByText(
        'Compatible. AMD Radeon RX 7800 XT provides display output.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('skips the thermal check when no cooler is selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(screen.getByText('No aftermarket cooler.')).toBeTruthy()
    expect(
      screen.getByText(
        'No cooler is selected, so the thermal check does not apply.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Intel Core i5-14600K · LGA1700 · Raptor Lake Refresh · integrated graphics · 5600 MT/s · $229',
      }).className,
    ).not.toContain('incompatible')
  })

  it('no longer lists case clearance as a later check', () => {
    render(<App />)

    expect(screen.queryByRole('heading', { name: 'Still to check' })).toBeNull()
    expect(
      screen.queryByText('Cooler height and graphics card length'),
    ).toBeNull()
  })

  it('says an M.2 drive does not use a drive bay', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (M.2) does not use a 2.5" or 3.5" bay.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Seagate BarraCuda 2TB · SATA · 3.5" · $55',
      }).className,
    ).not.toContain('incompatible')
  })

  it('fits a 2.5" drive and a 3.5" drive in the bays the case lists', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-870evo' },
    })

    expect(
      screen.getByText(
        'Compatible. Samsung 870 EVO 1TB (2.5") fits Fractal Design North (4 2.5" bays).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Samsung 870 EVO 1TB · SATA · 2.5" · $90',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-barracuda' },
    })

    expect(
      screen.getByText(
        'Compatible. Seagate BarraCuda 2TB (3.5") fits Fractal Design North (2 3.5" bays).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-nr200' },
    })

    expect(
      screen.getByText(
        'Compatible. Seagate BarraCuda 2TB (3.5") fits Cooler Master NR200P (1 3.5" bay).',
      ),
    ).toBeTruthy()
  })

  it('asks for a case for a drive bay without counting a conflict', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-barracuda' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getAllByText('No case selected.')).toHaveLength(3)
    expect(screen.getByText('Select a case to check drive bays.')).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    expect(screen.getByText('No 2.5" or 3.5" drive selected.')).toBeTruthy()
    expect(
      screen.getByText(
        "Select a 2.5\" or 3.5\" drive to check the case's drive bays.",
      ),
    ).toBeTruthy()
  })

  it('shows what is left of an optional budget, or how far over it is', () => {
    render(<App />)

    const budget = screen.getByLabelText('Budget')
    expect(budget).toHaveProperty('value', '')
    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(window.location.search).not.toContain('budget=')

    fireEvent.change(budget, { target: { value: '2000' } })

    const under = screen.getByText('$1,131 of $2,000 · $869 left')
    expect(under.className).toContain('ok')
    expect(under.className).not.toContain('over')
    expect(window.location.search).toContain('budget=2000')
    expect(window.location.search).toContain('c=cpu-7600')

    fireEvent.change(budget, { target: { value: '1131' } })

    const exact = screen.getByText('$1,131 of $1,131 · on budget')
    expect(exact.className).not.toContain('over')
    expect(window.location.search).toContain('budget=1131')

    fireEvent.change(budget, { target: { value: '1000' } })

    const over = screen.getByText('$1,131 of $1,000 · $131 over budget')
    expect(over.className).toContain('over')
    expect(window.location.search).toContain('budget=1000')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(screen.getByText('$832 of $1,000 · $168 left')).toBeTruthy()
    expect(screen.queryByText(/over budget/)).toBeNull()
  })

  it('treats zero as a budget and ignores an empty or invalid one', () => {
    render(<App />)

    const budget = screen.getByLabelText('Budget')

    fireEvent.change(budget, { target: { value: '0' } })

    const zero = screen.getByText('$1,131 of $0 · $1,131 over budget')
    expect(zero.className).toContain('over')
    expect(window.location.search).toContain('budget=0')

    fireEvent.change(budget, { target: { value: '' } })

    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(screen.queryByText(/over budget/)).toBeNull()
    expect(window.location.search).not.toContain('budget=')

    fireEvent.change(budget, { target: { value: '   ' } })

    expect(
      screen.queryByText('Enter a whole-dollar budget, or leave it blank.'),
    ).toBeNull()
    expect(window.location.search).not.toContain('budget=')

    fireEvent.change(budget, { target: { value: 'abc' } })

    expect(
      screen.getByText('Enter a whole-dollar budget, or leave it blank.'),
    ).toBeTruthy()
    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(window.location.search).not.toContain('budget=')

    fireEvent.change(budget, { target: { value: '-20' } })
    fireEvent.change(budget, { target: { value: '12.5' } })

    expect(
      screen.getByText('Enter a whole-dollar budget, or leave it blank.'),
    ).toBeTruthy()
    expect(window.location.search).not.toContain('budget=')

    fireEvent.change(budget, { target: { value: '$1,500' } })

    expect(screen.getByText('$1,131 of $1,500 · $369 left')).toBeTruthy()
    expect(window.location.search).toContain('budget=1500')
  })

  it('restores a budget from the shared link', () => {
    window.history.replaceState(
      null,
      '',
      '/?c=cpu-7600&b=board-b650&m=mem-ddr5-6000&g=gpu-4060&h=cooler-l12s&e=case-north&p=psu-550&d=drive-sn770&budget=2000',
    )

    render(<App />)

    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
    expect(screen.getByText('$1,131 of $2,000 · $869 left')).toBeTruthy()
    expect(window.location.search).toContain('budget=2000')
    expect(window.location.search).toContain('c=cpu-7600')
  })

  it('drops an invalid budget from a shared link', () => {
    window.history.replaceState(
      null,
      '',
      '/?c=cpu-7600&b=board-b650&m=mem-ddr5-6000&budget=nope',
    )

    render(<App />)

    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(window.location.search).toContain('c=cpu-7600')
    expect(window.location.search).not.toContain('budget=')
  })

  it('copies a link that includes the budget', async () => {
    const writeText = vi.fn<(href: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Budget'), {
        target: { value: '2000' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await screen.findByText('Link copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('budget=2000'),
      )
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('c=cpu-7600'),
      )
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('asks before resetting and leaves the build alone until confirmed', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))

    expect(
      screen.getByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Reset build' }).getAttribute(
        'aria-expanded',
      ),
    ).toBe('true')
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
    expect(screen.getByText('Total $1,131')).toBeTruthy()
    expect(window.location.search).toContain('c=cpu-7600')
    expect(window.location.search).toContain('budget=2000')
    expect(window.location.search).not.toContain('empty=1')
  })

  it('cancels a reset and keeps the build', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(
      screen.queryByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Reset build' }).getAttribute(
        'aria-expanded',
      ),
    ).toBe('false')
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-sn770',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
    expect(window.location.search).toContain('budget=2000')
    expect(window.location.search).not.toContain('empty=1')
  })

  it('dismisses the reset confirmation with Escape', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), {
      key: 'Escape',
    })

    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByText('Total $1,131')).toBeTruthy()
  })

  it('drops the reset confirmation when the build changes', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4090',
    )
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByText('Total $2,431')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1500' },
    })

    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4090',
    )
  })

  it('clears every part and the budget after confirmation', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))

    expect(
      screen.queryByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeNull()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Memory')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty('value', '')
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Case')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Power supply')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Storage')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(screen.getByText('Total $0')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Price breakdown' })).toBeNull()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
    expect(screen.getAllByText('No CPU or motherboard selected.')).toHaveLength(2)
    expect(
      screen.getByText('Select a CPU and a motherboard to check the socket.'),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Select a CPU and a motherboard to check chipset support.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('option', { name: 'No CPU' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'No motherboard' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'No memory' })).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 5 7600 · AM5 · Zen 4 · integrated graphics · 5200 MT/s · $199',
      }).className,
    ).not.toContain('incompatible')
    expect(window.location.search).toBe('?empty=1')
    expect(window.location.hash).toBe('')
  })

  it('restores an empty build from the share link', () => {
    window.history.replaceState(null, '', '/?empty=1')

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Memory')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty('value', '')
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Case')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Power supply')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Storage')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
    expect(screen.getByText('Total $0')).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
    expect(window.location.search).toBe('?empty=1')
  })

  it('restores a cleared build that still has a budget', () => {
    window.history.replaceState(null, '', '/?budget=500&empty=1')

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '500')
    expect(screen.getByText('$0 of $500 · $500 left')).toBeTruthy()
    expect(window.location.search).toContain('empty=1')
    expect(window.location.search).toContain('budget=500')
    expect(window.location.search).not.toContain('c=')
  })

  it('canonicalizes an empty hash link to the query', () => {
    window.history.replaceState(null, '', '/#empty=1')

    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Storage')).toHaveProperty('value', '')
    expect(window.location.hash).toBe('')
    expect(window.location.search).toBe('?empty=1')
  })

  it('keeps a cleared CPU empty when the link is opened again', () => {
    const view = render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), { target: { value: '' } })

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr5-6000',
    )
    expect(screen.getAllByText('No CPU selected.').length).toBeGreaterThan(0)
    expect(
      screen.getByText('Select a CPU to check the socket.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
    expect(window.location.search).toContain('empty=1')
    expect(window.location.search).toContain('b=board-b650')
    expect(window.location.search).toContain('m=mem-ddr5-6000')
    expect(window.location.search).not.toContain('c=')

    const search = window.location.search
    view.unmount()
    window.history.replaceState(null, '', `/${search}`)
    render(<App />)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr5-6000',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(window.location.search).toContain('empty=1')
    expect(window.location.search).not.toContain('c=')
  })

  it('copies a link to the empty build', async () => {
    const writeText = vi.fn<(href: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Budget'), {
        target: { value: '2000' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
      fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await screen.findByText('Link copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledOnce()
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('empty=1'),
      )
      expect(writeText.mock.calls[0]?.[0]).not.toContain('c=')
      expect(writeText.mock.calls[0]?.[0]).not.toContain('budget=')
      expect(window.location.search).toBe('?empty=1')
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('copies an empty parts list after a reset', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
      fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Copy parts list' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        ['Total: $0', 'Pick a CPU and motherboard to start'].join('\n'),
      )
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('copies an empty Markdown parts list after a reset', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
      fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Copy as Markdown' }))

      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith(
        [
          'No parts selected.',
          '',
          'Total: $0',
          'Pick a CPU and motherboard to start',
        ].join('\n'),
      )
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('accepts a power supply that fits the case length', () => {
    render(<App />)

    const fit = screen.getByText(
      'Compatible. Corsair CX550 (140mm) fits Fractal Design North (255mm).',
    )
    expect(fit.className).toContain('ok')
    expect(screen.queryByText('Power supply is too long.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-750' },
    })

    expect(
      screen.getByText(
        'Compatible. Seasonic Focus GX-750 (140mm) fits Fractal Design North (255mm).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Power supply is too long.')).toBeNull()
  })

  it('flags a power supply that is longer than the case allows', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    const conflict = screen.getByText('Power supply is too long.')
    expect(conflict.closest('.status')?.className).toContain('bad')
    expect(
      screen.getByText(
        'Corsair RM650x (160mm) is longer than SilverStone SUGO SG13 allows (150mm).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair RM650x · 650W · ATX · 160mm · 4x 8-pin · 2x 4+4-pin EPS · $110 — incompatible: 150mm PSU limit',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 160mm power supply, 70mm cooler',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', {
        name: 'Build status: 3 compatibility issues',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-north' },
    })

    expect(
      screen.getByText(
        'Compatible. Corsair RM650x (160mm) fits Fractal Design North (255mm).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Power supply is too long.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Corsair RM650x · 650W · ATX · 160mm · 4x 8-pin · 2x 4+4-pin EPS · $110',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('asks for a case or a supply when the length cannot be checked yet', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the power supply length.')).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the power supply length.'),
    ).toBeTruthy()
    expect(screen.queryByText('Power supply is too long.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-north' },
    })
    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(screen.getByText('No power supply length selected.')).toBeTruthy()
    expect(
      screen.getByText('Select a power supply to check its length.'),
    ).toBeTruthy()
    expect(screen.queryByText('Power supply is too long.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('hides incompatible parts, keeps a conflicting selection, and restores the lists', () => {
    render(<App />)

    const toggle = screen.getByRole('checkbox', {
      name: 'Hide incompatible parts',
    })
    expect(toggle).toHaveProperty('checked', false)
    expect(screen.getByRole('option', { name: /DDR4-3600/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /Ryzen 7 5800X/ })).toBeTruthy()
    expect(optionCount('CPU')).toBe(cpus.length + 1)
    expect(optionCount('Storage')).toBe(storage.length + 1)

    fireEvent.click(toggle)

    expect(toggle).toHaveProperty('checked', true)
    expect(screen.queryByRole('option', { name: /DDR4-3600/ })).toBeNull()
    expect(screen.queryByRole('option', { name: /Ryzen 7 5800X/ })).toBeNull()
    expect(screen.queryByRole('option', { name: /RTX 4090/ })).toBeNull()
    expect(screen.queryByRole('option', { name: /Corsair SF750/ })).toBeNull()
    expect(screen.queryByRole('option', { name: /NR200P/ })).toBeNull()
    expect(screen.getByRole('option', { name: /Ryzen 5 7600/ })).toBeTruthy()
    expect(
      screen.getByRole('option', { name: /^Integrated graphics$/ }),
    ).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr5-6000',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByLabelText('Power supply')).toHaveProperty(
      'value',
      'psu-550',
    )
    expect(screen.getByLabelText('Case')).toHaveProperty('value', 'case-north')
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-sn770',
    )
    expect(optionCount('Storage')).toBe(storage.length + 1)

    fireEvent.click(toggle)

    expect(toggle).toHaveProperty('checked', false)
    expect(screen.getByRole('option', { name: /DDR4-3600/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /Ryzen 7 5800X/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /RTX 4090/ })).toBeTruthy()
    expect(optionCount('CPU')).toBe(cpus.length + 1)
    expect(optionCount('Motherboard')).toBe(motherboards.length + 1)
    expect(optionCount('Memory')).toBe(memory.length + 1)
    expect(optionCount('Graphics card')).toBe(gpus.length + 1)
    expect(optionCount('CPU cooler')).toBe(coolers.length + 1)
    expect(optionCount('Case')).toBe(cases.length + 1)
    expect(optionCount('Power supply')).toBe(psus.length + 1)
    expect(optionCount('Storage')).toBe(storage.length + 1)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.click(toggle)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByRole('option', { name: /Ryzen 7 5800X/ })).toBeTruthy()
    expect(screen.queryByRole('option', { name: /Core i5-14600K ·/ })).toBeNull()
    expect(screen.getByRole('option', { name: /Ryzen 5 7600/ })).toBeTruthy()
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(
      screen.getByRole('option', { name: /TUF Gaming B650-PLUS/ }),
    ).toBeTruthy()
    expect(screen.queryByRole('option', { name: /B550 Tomahawk/ })).toBeNull()
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty(
      'value',
      'cooler-l12s',
    )
    expect(screen.getByRole('option', { name: /NH-L12S/ })).toBeTruthy()
    expect(screen.queryByRole('option', { name: /NH-L9a/ })).toBeNull()
    expect(
      screen.queryByRole('option', { name: /^Integrated graphics/ }),
    ).toBeNull()
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.queryByRole('option', { name: /DDR4-3600/ })).toBeNull()

    fireEvent.click(toggle)

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByRole('option', { name: /Core i5-14600K ·/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /NH-L9a/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /DDR4-3600/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /B550 Tomahawk/ })).toBeTruthy()
    expect(
      screen.getByRole('option', { name: /^Integrated graphics/ }),
    ).toBeTruthy()
    expect(optionCount('CPU')).toBe(cpus.length + 1)
    expect(optionCount('Graphics card')).toBe(gpus.length + 1)
  })

  it('lists each part dropdown from lowest price to highest', () => {
    render(<App />)

    expect(listedPartIds('CPU')).toEqual(idsByPrice(cpus))
    expect(listedPartIds('Motherboard')).toEqual(idsByPrice(motherboards))
    expect(listedPartIds('Memory')).toEqual(idsByPrice(memory))
    expect(listedPartIds('Graphics card')).toEqual(idsByPrice(gpus))
    expect(listedPartIds('CPU cooler')).toEqual(idsByPrice(coolers))
    expect(listedPartIds('Case')).toEqual(idsByPrice(cases))
    expect(listedPartIds('Power supply')).toEqual(idsByPrice(psus))
    expect(listedPartIds('Storage')).toEqual(idsByPrice(storage))
    expect(
      within(screen.getByLabelText('CPU')).getAllByRole('option')[0],
    ).toHaveProperty('value', '')
    expect(
      within(screen.getByLabelText('Graphics card')).getAllByRole('option')[0],
    ).toHaveProperty('value', '')
  })

  it('keeps the remaining options in price order when incompatible parts are hidden', () => {
    render(<App />)

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Hide incompatible parts' }),
    )

    const visibleDrives = listedPartIds('Storage')
    expect(visibleDrives.length).toBeGreaterThan(1)
    expect(visibleDrives).toEqual(
      idsByPrice(storage.filter((part) => visibleDrives.includes(part.id))),
    )
    expect(visibleDrives[0]).toBe('drive-barracuda')
  })

  it('saves the current build under a name and lists its parts and total', () => {
    render(<App />)

    expect(screen.getByText('No saved builds yet.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1500' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  Office PC  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))

    expect(screen.getByText('Saved Office PC')).toBeTruthy()
    expect(screen.getByLabelText('Name')).toHaveProperty('value', '')
    const saved = screen.getByRole('list', { name: 'Saved builds' })
    expect(within(saved).getByText('Office PC')).toBeTruthy()
    expect(within(saved).getByText('8 parts · $1,131')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Load Office PC' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Delete Office PC' }),
    ).toBeTruthy()
  })

  it('lists saved builds newest first', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'First' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Second' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))

    const items = within(
      screen.getByRole('list', { name: 'Saved builds' }),
    ).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Second'),
      expect.stringContaining('First'),
    ])
    expect(within(items[0]).getByText('8 parts · $2,431')).toBeTruthy()
    expect(within(items[1]).getByText('8 parts · $1,131')).toBeTruthy()
  })

  it('loads a saved build into the lists, the budget, and the share link', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Budget 1080p/ }))
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Travel' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(window.location.search).toBe('?empty=1')

    fireEvent.click(screen.getByRole('button', { name: 'Load Travel' }))

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b550',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr4-3200',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1000')
    expect(screen.getByText('Total $961')).toBeTruthy()
    expect(window.location.search).toContain('c=cpu-5800x')
    expect(window.location.search).toContain('b=board-b550')
    expect(window.location.search).toContain('budget=1000')
    expect(window.location.search).not.toContain('empty=1')
    expect(
      screen.getByRole('button', { name: /Budget 1080p/ }).getAttribute(
        'aria-pressed',
      ),
    ).toBe('true')
  })

  it('renames a saved build and leaves the planner as it is', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1500' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))

    expect(screen.getByLabelText('New name')).toHaveProperty(
      'value',
      'Office PC',
    )
    fireEvent.change(screen.getByLabelText('New name'), {
      target: { value: '  Desk PC  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))

    expect(screen.getByText('Renamed Office PC to Desk PC')).toBeTruthy()
    const saved = screen.getByRole('list', { name: 'Saved builds' })
    expect(within(saved).getByText('Desk PC')).toBeTruthy()
    expect(within(saved).queryByText('Office PC')).toBeNull()
    expect(within(saved).getByText('8 parts · $1,131')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Load Desk PC' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Rename Desk PC' })).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')

    fireEvent.click(screen.getByRole('button', { name: 'Load Desk PC' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')
  })

  it('asks for a new name and refuses a name another saved build already uses', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Travel' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))

    fireEvent.change(screen.getByLabelText('New name'), {
      target: { value: '   ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))
    expect(screen.getByText('Enter a name to rename this build.')).toBeTruthy()
    expect(screen.getByLabelText('New name')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('New name'), {
      target: { value: 'Travel' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))
    expect(
      screen.getByText('A saved build already uses that name.'),
    ).toBeTruthy()
    const saved = screen.getByRole('list', { name: 'Saved builds' })
    expect(within(saved).getByText('Office PC')).toBeTruthy()
    expect(within(saved).getByText('Travel')).toBeTruthy()
  })

  it('cancels a rename and keeps the saved build name', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))
    fireEvent.change(screen.getByLabelText('New name'), {
      target: { value: 'Desk PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel rename' }))

    expect(screen.queryByLabelText('New name')).toBeNull()
    expect(screen.getByRole('button', { name: 'Load Office PC' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Load Desk PC' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))
    fireEvent.keyDown(screen.getByLabelText('New name'), { key: 'Escape' })
    expect(screen.queryByLabelText('New name')).toBeNull()
    expect(screen.getByRole('button', { name: 'Rename Office PC' })).toBeTruthy()
  })

  it('keeps a comparison open when the compared saved build is renamed', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Compare with...'), {
      target: { value: 'saved:Office PC' },
    })
    expect(
      screen.getByRole('table', {
        name: 'Current build compared with Office PC',
      }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))
    fireEvent.change(screen.getByLabelText('New name'), {
      target: { value: 'Desk PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Rename Office PC' }))

    expect(screen.getByLabelText('Compare with...')).toHaveProperty(
      'value',
      'saved:Desk PC',
    )
    expect(
      screen.getByRole('table', {
        name: 'Current build compared with Desk PC',
      }),
    ).toBeTruthy()
    expect(
      within(screen.getByLabelText('Compare with...')).getByRole('option', {
        name: 'Desk PC',
      }),
    ).toBeTruthy()
  })

  it('duplicates a saved build and leaves the planner as it is', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1500' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))

    expect(screen.getByLabelText('Copy name')).toHaveProperty(
      'value',
      'Office PC copy',
    )
    fireEvent.change(screen.getByLabelText('Copy name'), {
      target: { value: '  Desk PC  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))

    expect(screen.getByText('Duplicated Office PC as Desk PC')).toBeTruthy()
    const saved = screen.getByRole('list', { name: 'Saved builds' })
    expect(within(saved).getByText('Office PC')).toBeTruthy()
    expect(within(saved).getByText('Desk PC')).toBeTruthy()
    expect(within(saved).getAllByText('8 parts · $1,131')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Load Office PC' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Load Desk PC' })).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')

    const items = within(saved).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Desk PC'),
      expect.stringContaining('Office PC'),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Load Desk PC' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')
  })

  it('asks for a copy name and refuses a name another saved build already uses', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Travel' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))

    fireEvent.change(screen.getByLabelText('Copy name'), {
      target: { value: '   ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))
    expect(
      screen.getByText('Enter a name to duplicate this build.'),
    ).toBeTruthy()
    expect(screen.getByLabelText('Copy name')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Copy name'), {
      target: { value: 'Travel' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))
    expect(
      screen.getByText('A saved build already uses that name.'),
    ).toBeTruthy()
    const saved = screen.getByRole('list', { name: 'Saved builds' })
    expect(within(saved).getByText('Office PC')).toBeTruthy()
    expect(within(saved).getByText('Travel')).toBeTruthy()
    expect(within(saved).queryByText('Office PC copy')).toBeNull()
  })

  it('cancels a duplicate and keeps the saved builds as they were', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))
    fireEvent.change(screen.getByLabelText('Copy name'), {
      target: { value: 'Desk PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel duplicate' }))

    expect(screen.queryByLabelText('Copy name')).toBeNull()
    expect(screen.getByRole('button', { name: 'Load Office PC' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Load Desk PC' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))
    fireEvent.keyDown(screen.getByLabelText('Copy name'), { key: 'Escape' })
    expect(screen.queryByLabelText('Copy name')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Duplicate Office PC' }),
    ).toBeTruthy()
  })

  it('keeps a comparison open on the original when a saved build is duplicated', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Compare with...'), {
      target: { value: 'saved:Office PC' },
    })
    expect(
      screen.getByRole('table', {
        name: 'Current build compared with Office PC',
      }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Office PC' }))

    expect(screen.getByLabelText('Compare with...')).toHaveProperty(
      'value',
      'saved:Office PC',
    )
    expect(
      screen.getByRole('table', {
        name: 'Current build compared with Office PC',
      }),
    ).toBeTruthy()
    expect(
      within(screen.getByLabelText('Compare with...')).getByRole('option', {
        name: 'Office PC copy',
      }),
    ).toBeTruthy()
  })

  it('deletes a saved build without changing the planner', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Delete Office PC' }))

    expect(screen.getByText('Deleted Office PC')).toBeTruthy()
    expect(screen.getByText('No saved builds yet.')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Saved builds' })).toBeNull()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
  })

  it('asks for a name and refuses to save an empty build', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    expect(screen.getByText('Enter a name to save this build.')).toBeTruthy()
    expect(screen.getByText('No saved builds yet.')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '   ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    expect(screen.getByText('Enter a name to save this build.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
    expect(screen.getByRole('button', { name: 'Save build' })).toHaveProperty(
      'disabled',
      true,
    )
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Empty' },
    })
    expect(screen.queryByText('Saved Empty')).toBeNull()
    expect(screen.getByText('No saved builds yet.')).toBeTruthy()
  })

  it('overwrites a saved build that already uses that name', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))

    const items = within(
      screen.getByRole('list', { name: 'Saved builds' }),
    ).getAllByRole('listitem')
    expect(items).toHaveLength(1)
    expect(within(items[0]).getByText('Office PC')).toBeTruthy()
    expect(within(items[0]).getByText('8 parts · $2,431')).toBeTruthy()
  })

  it('starts with no saved builds when storage is corrupt', () => {
    window.localStorage.setItem('pc-build-planner.saved-builds', '{not json')

    render(<App />)

    expect(screen.getByText('No saved builds yet.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Recovered' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    expect(screen.getByText('Saved Recovered')).toBeTruthy()
    expect(
      within(screen.getByRole('list', { name: 'Saved builds' })).getByText(
        'Recovered',
      ),
    ).toBeTruthy()
  })

  it('closes the reset confirmation when a saved build is loaded', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    fireEvent.click(screen.getByRole('button', { name: /Budget 1080p/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: 'Load Office PC' }))

    expect(
      screen.queryByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeNull()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
  })

  it('exports the current build as a pretty-printed JSON file', async () => {
    const created: Blob[] = []
    const createObjectURL = vi.fn((blob: Blob) => {
      created.push(blob)
      return 'blob:pc-build'
    })
    const revokeObjectURL = vi.fn()
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    try {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Budget'), {
        target: { value: '1500' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }))

      expect(screen.getByText('Exported JSON')).toBeTruthy()
      expect(click).toHaveBeenCalledOnce()
      expect(created).toHaveLength(1)
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          resolve(typeof reader.result === 'string' ? reader.result : '')
        }
        reader.onerror = () => {
          reject(reader.error ?? new Error('Could not read exported JSON'))
        }
        reader.readAsText(created[0])
      })
      expect(text.startsWith('{\n  "version": 1,')).toBe(true)
      expect(JSON.parse(text)).toEqual({
        version: 1,
        selection: {
          cpu: 'cpu-7600',
          motherboard: 'board-b650',
          memory: 'mem-ddr5-6000',
          gpu: 'gpu-4060',
          cooler: 'cooler-l12s',
          case: 'case-north',
          psu: 'psu-550',
          storage: 'drive-sn770',
        },
        budgetUsd: 1500,
      })
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:pc-build')
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      click.mockRestore()
    }
  })

  it('imports a valid JSON build, budget, and share link', async () => {
    render(<App />)

    const file = new File(
      [
        JSON.stringify({
          version: 1,
          selection: {
            cpu: 'cpu-5800x',
            motherboard: 'board-b550',
            memory: 'mem-ddr4-3200',
            gpu: 'gpu-4060',
            cooler: 'cooler-pa120',
            case: 'case-h510',
            psu: 'psu-550',
            storage: 'drive-sn770',
          },
          budgetUsd: 1000,
        }),
      ],
      'office.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [file] },
    })

    expect(await screen.findByText('Imported JSON')).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b550',
    )
    expect(screen.getByLabelText('Memory')).toHaveProperty(
      'value',
      'mem-ddr4-3200',
    )
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(screen.getByLabelText('CPU cooler')).toHaveProperty(
      'value',
      'cooler-pa120',
    )
    expect(screen.getByLabelText('Case')).toHaveProperty('value', 'case-h510')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1000')
    expect(screen.getByText('Total $961')).toBeTruthy()
    expect(window.location.search).toContain('c=cpu-5800x')
    expect(window.location.search).toContain('budget=1000')
  })

  it('leaves the build alone when imported JSON is invalid', async () => {
    render(<App />)

    const file = new File(['{'], 'broken.json', { type: 'application/json' })
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [file] },
    })

    expect(await screen.findByText('This file is not valid JSON.')).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
  })

  it('reports unknown part ids and keeps the current build', async () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1500' },
    })

    const file = new File(
      [
        JSON.stringify({
          version: 1,
          selection: {
            cpu: 'cpu-missing',
            motherboard: 'board-b650',
            memory: 'mem-ddr5-6000',
            gpu: 'gpu-4060',
            cooler: 'cooler-l12s',
            case: 'case-north',
            psu: 'psu-550',
            storage: 'drive-sn770',
          },
          budgetUsd: 900,
        }),
      ],
      'unknown.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [file] },
    })

    expect(
      await screen.findByText('Unknown part ID: cpu-missing.'),
    ).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')
  })

  it('imports a blank budget and rejects a budget that is not whole dollars', async () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })

    const cleared = new File(
      [
        JSON.stringify({
          version: 1,
          selection: {
            cpu: 'cpu-7600',
            motherboard: 'board-b650',
            memory: 'mem-ddr5-6000',
            gpu: 'gpu-4060',
            cooler: 'cooler-l12s',
            case: 'case-north',
            psu: 'psu-550',
            storage: 'drive-sn770',
          },
          budgetUsd: null,
        }),
      ],
      'no-budget.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [cleared] },
    })

    expect(await screen.findByText('Imported JSON')).toBeTruthy()
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
    expect(window.location.search).not.toContain('budget=')

    const invalid = new File(
      [
        JSON.stringify({
          version: 1,
          selection: {
            cpu: 'cpu-5800x',
            motherboard: 'board-b550',
            memory: 'mem-ddr4-3200',
            gpu: 'gpu-4060',
            cooler: 'cooler-pa120',
            case: 'case-h510',
            psu: 'psu-550',
            storage: 'drive-sn770',
          },
          budgetUsd: 12.5,
        }),
      ],
      'bad-budget.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [invalid] },
    })

    expect(
      await screen.findByText('The budget must be a whole-dollar amount.'),
    ).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
  })

  it('replaces the JSON status when the link is copied', async () => {
    const writeText = vi.fn<(href: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      render(<App />)
      const file = new File(
        [
          JSON.stringify({
            version: 1,
            selection: {
              cpu: 'cpu-5800x',
              motherboard: 'board-b550',
              memory: 'mem-ddr4-3200',
              gpu: 'gpu-4060',
              cooler: 'cooler-pa120',
              case: 'case-h510',
              psu: 'psu-550',
              storage: 'drive-sn770',
            },
            budgetUsd: 1000,
          }),
        ],
        'office.json',
        { type: 'application/json' },
      )
      fireEvent.change(screen.getByLabelText('JSON build file'), {
        target: { files: [file] },
      })

      expect(await screen.findByText('Imported JSON')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await screen.findByText('Link copied')).toBeTruthy()
      expect(screen.queryByText('Imported JSON')).toBeNull()
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })
})

describe('PriceBreakdown', () => {
  it('shows only the total when nothing is selected', () => {
    render(
      <PriceBreakdown
        slots={[
          { category: 'CPU', part: null },
          { category: 'Graphics card', part: null },
          { category: 'Storage' },
        ]}
      />,
    )

    expect(screen.getByText('Total $0')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Price breakdown' })).toBeNull()
  })

  it('lists the selected parts of a partial build', () => {
    render(
      <PriceBreakdown
        slots={[
          {
            category: 'CPU',
            part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 },
          },
          {
            category: 'Motherboard',
            part: { name: 'ASUS TUF Gaming B650-PLUS', priceUsd: 179 },
          },
          { category: 'Graphics card', part: null },
          {
            category: 'Storage',
            part: { name: 'WD Black SN770 1TB', priceUsd: 70 },
          },
        ]}
      />,
    )

    const list = screen.getByRole('list', { name: 'Price breakdown' })
    expect(within(list).getAllByRole('listitem').length).toBe(3)
    expect(within(list).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(list).getByText('$199')).toBeTruthy()
    expect(within(list).getByText('ASUS TUF Gaming B650-PLUS')).toBeTruthy()
    expect(within(list).getByText('$179')).toBeTruthy()
    expect(within(list).getByText('WD Black SN770 1TB')).toBeTruthy()
    expect(within(list).getByText('$70')).toBeTruthy()
    expect(screen.getByText('Total $448')).toBeTruthy()
  })

  it('lists every part in a full build', () => {
    render(
      <PriceBreakdown
        slots={[
          { category: 'CPU', part: cpus[0] },
          { category: 'Motherboard', part: motherboards[0] },
          { category: 'Memory', part: memory[0] },
          { category: 'Graphics card', part: gpus[0] },
          { category: 'CPU cooler', part: coolers[0] },
          { category: 'Case', part: cases[0] },
          { category: 'Power supply', part: psus[0] },
          { category: 'Storage', part: storage[0] },
        ]}
      />,
    )

    const list = screen.getByRole('list', { name: 'Price breakdown' })
    expect(within(list).getAllByRole('listitem').length).toBe(8)
    expect(within(list).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(list).getByText('ASUS TUF Gaming B650-PLUS')).toBeTruthy()
    expect(within(list).getByText('Corsair Vengeance 32GB DDR5-6000')).toBeTruthy()
    expect(within(list).getByText('NVIDIA GeForce RTX 4060')).toBeTruthy()
    expect(within(list).getByText('Noctua NH-L12S')).toBeTruthy()
    expect(within(list).getByText('Fractal Design North')).toBeTruthy()
    expect(within(list).getByText('Corsair CX550')).toBeTruthy()
    expect(within(list).getByText('WD Black SN770 1TB')).toBeTruthy()
    expect(screen.getByText('Total $1,131')).toBeTruthy()
  })

  it('shows an em dash for a part with no price and leaves it out of the total', () => {
    render(
      <PriceBreakdown
        slots={[
          {
            category: 'CPU',
            part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 },
          },
          { category: 'Graphics card', part: { name: 'Unlisted GPU' } },
        ]}
      />,
    )

    const list = screen.getByRole('list', { name: 'Price breakdown' })
    expect(within(list).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(list).getByText('$199')).toBeTruthy()
    expect(within(list).getByText('Unlisted GPU')).toBeTruthy()
    expect(within(list).getByText('—')).toBeTruthy()
    expect(within(list).queryByText('$0')).toBeNull()
    expect(screen.getByText('Total $199')).toBeTruthy()
  })

  it('shows what is left when the priced parts are under budget', () => {
    render(
      <PriceBreakdown
        slots={[
          {
            category: 'CPU',
            part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 },
          },
          { category: 'Graphics card', part: null },
        ]}
        budgetInput="500"
        onBudgetChange={() => {}}
      />,
    )

    const note = screen.getByText('$199 of $500 · $301 left')
    expect(note.className).toContain('ok')
    expect(note.className).not.toContain('over')
    expect(screen.queryByText(/unpriced/)).toBeNull()
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '500')
  })

  it('warns when the build is over budget and notes an unpriced part', () => {
    render(
      <PriceBreakdown
        slots={[
          {
            category: 'CPU',
            part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 },
          },
          { category: 'Graphics card', part: { name: 'Unlisted GPU' } },
        ]}
        budgetInput="100"
        onBudgetChange={() => {}}
      />,
    )

    const note = screen.getByText(
      '$199 of $100 · $99 over budget. 1 unpriced part is left out',
    )
    expect(note.className).toContain('over')
    expect(screen.getByText('Total $199')).toBeTruthy()
    expect(screen.getByText('—')).toBeTruthy()
  })

  it('asks for a whole-dollar budget when the input is invalid', () => {
    render(
      <PriceBreakdown
        slots={[{ category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } }]}
        budgetInput="12.5"
        onBudgetChange={() => {}}
      />,
    )

    const note = screen.getByText(
      'Enter a whole-dollar budget, or leave it blank.',
    )
    expect(note.className).toContain('warn')
    expect(screen.getByLabelText('Budget').getAttribute('aria-invalid')).toBe(
      'true',
    )
    expect(screen.queryByText(/ of \$/)).toBeNull()
  })

  it('leaves the budget line off when the field is blank', () => {
    render(
      <PriceBreakdown
        slots={[{ category: 'CPU', part: { name: 'AMD Ryzen 5 7600', priceUsd: 199 } }]}
        budgetInput=""
        onBudgetChange={() => {}}
      />,
    )

    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')
    expect(screen.queryByText(/ of \$/)).toBeNull()
    expect(
      screen.queryByText('Enter a whole-dollar budget, or leave it blank.'),
    ).toBeNull()
  })

  it('fits a graphics card that uses fewer expansion slots than the case has', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 (2 slots) fits Fractal Design North (7 expansion slots).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-7800xt' },
    })

    expect(
      screen.getByText(
        'Compatible. AMD Radeon RX 7800 XT (2.5 slots) fits Fractal Design North (7 expansion slots).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Radeon RX 7800 XT · 263W · 2x 8-pin · 267mm · 2.5 slots · PCIe 4.0 · $479',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('marks a graphics card that is wider than the case expansion slots', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-7800xt' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    expect(screen.getByText('Too wide.')).toBeTruthy()
    expect(screen.queryByText('Too long.')).toBeNull()
    expect(
      screen.getByText(
        'AMD Radeon RX 7800 XT (2.5 slots) is wider than SilverStone SUGO SG13 allows (2 expansion slots).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: 3 compatibility issues',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Radeon RX 7800 XT · 263W · 2x 8-pin · 267mm · 2.5 slots · PCIe 4.0 · $479 — incompatible: 2 expansion slots',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 2.5 slots GPU, 70mm cooler',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a graphics card that fills the expansion slots exactly', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 (2 slots) fits SilverStone SUGO SG13 (2 expansion slots).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Too wide.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-nr200' },
    })

    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4090 · 450W · 3x 8-pin or 1x 12VHPWR · 304mm · 3 slots · PCIe 4.0 · $1,599',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4090 (3 slots) fits Cooler Master NR200P (3 expansion slots).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Too wide.')).toBeNull()
    expect(screen.queryByText('Too long.')).toBeNull()
  })

  it('skips slot width when the card or the case is not selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    expect(screen.getByText('No graphics card for slot width.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a graphics card to check how many expansion slots it uses.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4060' },
    })
    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the graphics card slots.')).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the graphics card slot width.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('connects a front USB-C port when the motherboard has the header', () => {
    render(<App />)

    const connected = screen.getByText(
      "Compatible. Fractal Design North's front USB-C port connects to ASUS TUF Gaming B650-PLUS.",
    )
    expect(connected.className).toContain('ok')
    expect(screen.queryByText('Front USB-C will not work.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a case with no front USB-C port', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    const note = screen.getByText(
      'Compatible. SilverStone SUGO SG13 has no front USB-C port.',
    )
    expect(note.className).toContain('ok')
    expect(screen.queryByText('Front USB-C will not work.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 70mm cooler',
      }),
    ).toBeTruthy()
  })

  it('warns when the case front USB-C port has no motherboard header', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550m' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    const warning = screen.getByText('Front USB-C will not work.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'Fractal Design North has a front USB-C port, but Gigabyte B550M DS3H has no internal USB-C header. The port will not work.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Gigabyte B550M DS3H · AM4 · B550 · DDR4 · Micro-ATX · PCIe 4.0 x16 · 4 DIMM slots · 128GB · 4733 MT/s · 2 M.2 · PCIe 4.0 · 4 SATA · no USB-C header · 1 USB 3.2 Gen 1 header · 2 fan headers · 8-pin · $89',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    expect(
      screen.getByText(
        'Compatible. SilverStone SUGO SG13 has no front USB-C port.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Front USB-C will not work.')).toBeNull()
  })

  it('asks for the case or the motherboard when front USB-C data is missing', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('No case for the front USB-C port.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the front USB-C port.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-north' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('No motherboard for the front USB-C port.'),
    ).toBeTruthy()
    expect(
      screen.getByText('Select a motherboard to check the front USB-C header.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
  })

  it('connects front USB-A ports when the motherboard has the header', () => {
    render(<App />)

    const connected = screen.getByText(
      'Compatible. Fractal Design North (1 USB 3.2 Gen 1 header) connects to ASUS TUF Gaming B650-PLUS (1 USB 3.2 Gen 1 header).',
    )
    expect(connected.className).toContain('ok')
    expect(screen.queryByText('Not enough USB 3.2 Gen 1 headers.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('connects a front USB-A header to a motherboard that has one spare', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-265k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z890' },
    })

    const connected = screen.getByText(
      'Compatible. Fractal Design North (1 USB 3.2 Gen 1 header) connects to ASUS ROG Strix Z890-F (2 USB 3.2 Gen 1 headers).',
    )
    expect(connected.className).toContain('ok')
    expect(screen.queryByText('Not enough USB 3.2 Gen 1 headers.')).toBeNull()
    expect(
      screen.getByRole('option', { name: /^ASUS ROG Strix Z890-F/ }).textContent,
    ).toContain('2 USB 3.2 Gen 1 headers')
  })

  it('still checks front USB-A on a case with no front USB-C port', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    const note = screen.getByText(
      'Compatible. SilverStone SUGO SG13 (1 USB 3.2 Gen 1 header) connects to ASUS TUF Gaming B650-PLUS (1 USB 3.2 Gen 1 header).',
    )
    expect(note.className).toContain('ok')
    expect(screen.queryByText('Not enough USB 3.2 Gen 1 headers.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'SilverStone SUGO SG13 · Mini-ITX · ATX, SFX PSU · 150mm PSU · 120mm, 140mm radiator · 270mm GPU · 61mm cooler · 3 2.5" bays · 1 3.5" bay · 2 expansion slots · no front USB-C · 1 USB 3.2 Gen 1 header · no fans · $70 — incompatible: ATX motherboard, 70mm cooler',
      }),
    ).toBeTruthy()
  })

  it('asks for the case or the motherboard when front USB-A data is missing', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the front USB-A ports.')).toBeTruthy()
    expect(
      screen.getByText('Select a case to check the front USB-A ports.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-north' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: '' },
    })

    expect(
      screen.getByText('No motherboard for the front USB-A ports.'),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Select a motherboard to check the USB 3.2 Gen 1 headers.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
  })

  it('accepts an NVMe drive that is no newer than the motherboard M.2 slots', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (PCIe 4.0) fits ASUS TUF Gaming B650-PLUS (PCIe 5.0 M.2).',
      ).className,
    ).toContain('ok')
    expect(
      screen.getByRole('option', {
        name: 'WD Black SN770 1TB · M.2 NVMe · PCIe 4.0 · $70',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-t705' },
    })

    expect(
      screen.getByText(
        'Compatible. Crucial T705 1TB (PCIe 5.0) fits ASUS TUF Gaming B650-PLUS (PCIe 5.0 M.2).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Runs at a slower speed.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Crucial T705 1TB · M.2 NVMe · PCIe 5.0 · $169',
      }).className,
    ).not.toContain('incompatible')
  })

  it('warns when an NVMe drive is newer than the motherboard M.2 slots', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })
    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-t705' },
    })

    const warning = screen.getByText('Runs at a slower speed.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'Crucial T705 1TB (PCIe 5.0) is newer than the M.2 slots on Gigabyte Z790 Aorus Elite support (PCIe 4.0). It will run at PCIe 4.0.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Crucial T705 1TB · M.2 NVMe · PCIe 5.0 · $169',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Gigabyte Z790 Aorus Elite · LGA1700 · Z790 · DDR5 · ATX · PCIe 5.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 4 M.2 · PCIe 4.0 · 6 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+8-pin · $229',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-sn770' },
    })

    expect(
      screen.getByText(
        'Compatible. WD Black SN770 1TB (PCIe 4.0) fits Gigabyte Z790 Aorus Elite (PCIe 4.0 M.2).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Runs at a slower speed.')).toBeNull()
  })

  it('asks for the drive when PCIe generation cannot be checked yet', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: '' },
    })

    expect(screen.getByText('No drive selected.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a drive to check its PCIe generation against the motherboard.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('says a SATA drive does not use an M.2 PCIe lane', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-870evo' },
    })

    const note = screen.getByText(
      'Compatible. Samsung 870 EVO 1TB (SATA) does not use an M.2 PCIe lane.',
    )
    expect(note.className).toContain('ok')
    expect(screen.queryByText('Runs at a slower speed.')).toBeNull()
    expect(screen.queryByText('PCIe generation unknown.')).toBeNull()
  })

  it('fits the included case fans on the motherboard fan headers', () => {
    render(<App />)

    const fit = screen.getByText(
      'Compatible. Fractal Design North (2 fans) fits ASUS TUF Gaming B650-PLUS (4 fan headers).',
    )
    expect(fit.className).toContain('ok')
    expect(screen.queryByText('Needs a fan splitter.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Fractal Design North · ATX, Micro-ATX, Mini-ITX · ATX PSU · 255mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 355mm GPU · 170mm cooler · 4 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 2 fans · $140',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a case that includes no fans', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-sg13' },
    })

    const note = screen.getByText(
      'Compatible. SilverStone SUGO SG13 includes no fans, so no chassis fan header is needed.',
    )
    expect(note.className).toContain('ok')
    expect(screen.queryByText('Needs a fan splitter.')).toBeNull()
  })

  it('warns when the case includes more fans than the motherboard has headers', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550m' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(
      screen.getByText(
        'Compatible. Fractal Design North (2 fans) fits Gigabyte B550M DS3H (2 fan headers).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Needs a fan splitter.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-lancool' },
    })

    const warning = screen.getByText('Needs a fan splitter.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'Lian Li Lancool 216 (3 fans) needs more chassis fan headers than Gigabyte B550M DS3H provides (2 fan headers). A splitter or hub can power the extra fan.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Gigabyte B550M DS3H · AM4 · B550 · DDR4 · Micro-ATX · PCIe 4.0 x16 · 4 DIMM slots · 128GB · 4733 MT/s · 2 M.2 · PCIe 4.0 · 4 SATA · no USB-C header · 1 USB 3.2 Gen 1 header · 2 fan headers · 8-pin · $89',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Lian Li Lancool 216 · ATX, Micro-ATX, Mini-ITX · ATX PSU · 220mm PSU · 120mm, 140mm, 240mm, 280mm, 360mm radiator · 392mm GPU · 180mm cooler · 6 2.5" bays · 2 3.5" bays · 7 expansion slots · front USB-C · 1 USB 3.2 Gen 1 header · 3 fans · $100',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for the case or the motherboard when fan counts are not selected', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: '' },
    })

    expect(screen.getByText('No case for the included fans.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a case to check its included fans against the motherboard fan headers.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Case'), {
      target: { value: 'case-north' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: '' },
    })

    expect(screen.getByText('No motherboard for the case fans.')).toBeTruthy()
    expect(
      screen.getByText('Select a motherboard to check the chassis fan headers.'),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
  })

  it('accepts a graphics card that matches the primary x16 slot', () => {
    render(<App />)

    const fit = screen.getByText(
      'Compatible. NVIDIA GeForce RTX 4060 (PCIe 4.0) fits ASUS TUF Gaming B650-PLUS (PCIe 4.0 x16).',
    )
    expect(fit.className).toContain('ok')
    expect(screen.queryByText('Runs at a slower link.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 4060 · 115W · 1x 8-pin · 240mm · 2 slots · PCIe 4.0 · $299',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-265k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z890' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 (PCIe 4.0) fits ASUS ROG Strix Z890-F (PCIe 5.0 x16).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Runs at a slower link.')).toBeNull()
  })

  it('warns when a graphics card is newer than the primary x16 slot', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-5070' },
    })

    const warning = screen.getByText('Runs at a slower link.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'NVIDIA GeForce RTX 5070 (PCIe 5.0) is newer than the primary x16 slot on ASUS TUF Gaming B650-PLUS supports (PCIe 4.0). It will run at PCIe 4.0.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'NVIDIA GeForce RTX 5070 · 250W · 2x 8-pin or 1x 12VHPWR · 242mm · 2 slots · PCIe 5.0 · $549',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4060' },
    })

    expect(
      screen.getByText(
        'Compatible. NVIDIA GeForce RTX 4060 (PCIe 4.0) fits ASUS TUF Gaming B650-PLUS (PCIe 4.0 x16).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Runs at a slower link.')).toBeNull()
  })

  it('asks for the graphics card when its PCIe generation cannot be checked yet', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })

    const note = screen.getByText('No graphics card for the PCIe slot.')
    expect(note.closest('.status')?.className).toContain('missing')
    expect(note.closest('.status')?.className).not.toContain('warn')
    expect(
      screen.getByText(
        'Select a graphics card to check its PCIe generation against the motherboard.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Runs at a slower link.')).toBeNull()
    expect(screen.queryByText('Graphics card PCIe generation unknown.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts a memory kit that fits the air cooler RAM clearance', () => {
    render(<App />)

    const fit = screen.getByText(
      'Compatible. Corsair Vengeance 32GB DDR5-6000 (35mm) fits Noctua NH-L12S (35mm RAM clearance).',
    )
    expect(fit.className).toContain('ok')
    expect(screen.queryByText('Taller than the RAM clearance.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 32GB DDR5-6000 · DDR5 · 6000 MT/s · 2 modules · 32GB · 35mm · $109',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L12S · AM4, AM5, LGA1700, LGA1851 · 70mm · 35mm RAM · 95W · $70',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-5600' },
    })

    expect(
      screen.getByText(
        'Compatible. G.Skill Flare X5 32GB DDR5-5600 (33mm) fits Noctua NH-L12S (35mm RAM clearance).',
      ).className,
    ).toContain('ok')
    expect(screen.queryByText('Taller than the RAM clearance.')).toBeNull()
  })

  it('warns when a memory kit is taller than the air cooler RAM clearance', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    const warning = screen.getByText('Taller than the RAM clearance.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        "Corsair Vengeance 32GB DDR5-6000 (35mm) is taller than Noctua NH-D15's RAM clearance (32mm).",
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Corsair Vengeance 32GB DDR5-6000 · DDR5 · 6000 MT/s · 2 modules · 32GB · 35mm · $109',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-D15 · AM4, AM5, LGA1700, LGA1851 · 165mm · 32mm RAM · 250W · $110',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l12s' },
    })

    expect(
      screen.getByText(
        'Compatible. Corsair Vengeance 32GB DDR5-6000 (35mm) fits Noctua NH-L12S (35mm RAM clearance).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Taller than the RAM clearance.')).toBeNull()
  })

  it('skips RAM clearance when the height or the cooler is unknown', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l9a' },
    })

    const unknown = screen.getByText('RAM clearance unknown.')
    expect(unknown.closest('.status')?.className).toContain('missing')
    expect(unknown.closest('.status')?.className).not.toContain('warn')
    expect(
      screen.getByText('Noctua NH-L9a does not list RAM clearance.'),
    ).toBeTruthy()
    expect(screen.queryByText('Taller than the RAM clearance.')).toBeNull()
    expect(
      screen.getByRole('option', {
        name: 'Noctua NH-L9a · AM4, AM5 · 37mm · 65W · $45',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: '' },
    })

    expect(screen.getByText('No CPU cooler for RAM clearance.')).toBeTruthy()
    expect(
      screen.getByText('Select a CPU cooler to check RAM clearance.'),
    ).toBeTruthy()
    expect(screen.queryByText('RAM clearance unknown.')).toBeNull()

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-l12s' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: '' },
    })

    expect(screen.getByText('No memory kit for RAM clearance.')).toBeTruthy()
    expect(
      screen.getByText(
        'Select a memory kit to check its height against the cooler.',
      ),
    ).toBeTruthy()
  })

  it('skips RAM clearance for a liquid cooler', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-lf360' },
    })

    const note = screen.getByText('Liquid cooler.')
    expect(note.closest('.status')?.className).toContain('missing')
    expect(note.closest('.status')?.className).not.toContain('warn')
    expect(note.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'Arctic Liquid Freezer III 360 is a liquid cooler, so RAM clearance does not apply.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Taller than the RAM clearance.')).toBeNull()
    expect(screen.queryByText('RAM clearance unknown.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Arctic Liquid Freezer III 360 · AM4, AM5, LGA1700, LGA1851 · 67mm · 360mm radiator · 350W · $109',
      }).className,
    ).not.toContain('incompatible')
  })

  it('accepts a processor the motherboard chipset supports', () => {
    render(<App />)

    expect(
      screen.getByText(
        'Compatible. AMD Ryzen 5 7600 (Zen 4) is supported by ASUS TUF Gaming B650-PLUS (B650).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Chipset does not support this processor.')).toBeNull()
    expect(screen.queryByText('May need a BIOS update.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    expect(
      screen.getByText(
        'Compatible. AMD Ryzen 7 5800X (Zen 3) is supported by MSI MAG B550 Tomahawk (B550).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 7 5800X · AM4 · Zen 3 · no integrated graphics · 3200 MT/s · $189',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-2600' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b450' },
    })

    expect(
      screen.getByText(
        'Compatible. AMD Ryzen 5 2600 (Zen+) is supported by MSI B450 Tomahawk MAX II (B450).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('flags a processor the motherboard chipset does not support', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-2600' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })

    const heading = screen.getByText('Chipset does not support this processor.')
    expect(heading.closest('.status')?.className).toContain('bad')
    expect(
      screen.getByText(
        'AMD Ryzen 5 2600 (Zen+) is not supported by MSI MAG B550 Tomahawk (B550).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('May need a BIOS update.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: 1 compatibility issue' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 5 2600 · AM4 · Zen+ · no integrated graphics · 2933 MT/s · $79 — incompatible: B550 chipset',
      }),
    ).toHaveProperty('disabled', false)
    expect(
      screen.getByRole('option', {
        name: 'MSI MAG B550 Tomahawk · AM4 · B550 · DDR4 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 128GB · 5100 MT/s · 2 M.2 · PCIe 4.0 · 6 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 6 fan headers · 8-pin · $149 — incompatible: Zen+ processor',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'MSI B450 Tomahawk MAX II · AM4 · B450 · DDR4 · ATX · PCIe 3.0 x16 · 4 DIMM slots · 128GB · 4133 MT/s · 1 M.2 · PCIe 3.0 · 6 SATA, 2 off with M.2 · no USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8-pin · $109',
      }).className,
    ).not.toContain('incompatible')
  })

  it('warns when the processor may need a BIOS update', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b450' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })

    const warning = screen.getByText('May need a BIOS update.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'AMD Ryzen 7 5800X (Zen 3) may need a BIOS update on MSI B450 Tomahawk MAX II (B450).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Chipset does not support this processor.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 7 5800X · AM4 · Zen 3 · no integrated graphics · 3200 MT/s · $189',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'MSI B450 Tomahawk MAX II · AM4 · B450 · DDR4 · ATX · PCIe 3.0 x16 · 4 DIMM slots · 128GB · 4133 MT/s · 1 M.2 · PCIe 3.0 · 6 SATA, 2 off with M.2 · no USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8-pin · $109',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-14600k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z790' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-5600' },
    })

    expect(
      screen.getByText(
        'Intel Core i5-14600K (Raptor Lake Refresh) may need a BIOS update on Gigabyte Z790 Aorus Elite (Z790).',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'Gigabyte Z790 Aorus Elite · LGA1700 · Z790 · DDR5 · ATX · PCIe 5.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 4 M.2 · PCIe 4.0 · 6 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+8-pin · $229',
      }).className,
    ).not.toContain('incompatible')
  })

  it('asks for a processor and a motherboard before checking chipset support', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: '' },
    })

    expect(
      screen.getByText(
        'Select a CPU and a motherboard to check chipset support.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Chipset does not support this processor.')).toBeNull()
    expect(screen.queryByText('May need a BIOS update.')).toBeNull()
    expect(
      screen.getByRole('status', {
        name: 'Build status: Pick a CPU and motherboard to start',
      }),
    ).toBeTruthy()
  })

  it('skips chipset support when the processor and motherboard use different sockets', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-nhd15' },
    })
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })

    const note = screen.getByText('Different sockets.')
    expect(note.closest('.status')?.className).toContain('missing')
    expect(note.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'AMD Ryzen 7 5800X (AM4) and ASUS TUF Gaming B650-PLUS (AM5) use different sockets, so chipset support does not apply.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: 1 compatibility issue' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'AMD Ryzen 7 5800X · AM4 · Zen 3 · no integrated graphics · 3200 MT/s · $189 — incompatible: socket AM5',
      }),
    ).toBeTruthy()
  })

  it('warns when one EPS cable leaves an extra CPU power connector empty', () => {
    render(<App />)

    const warning = screen.getByText('CPU power connector left empty.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(warning.closest('.status')?.className).not.toContain('bad')
    expect(
      screen.getByText(
        'ASUS TUF Gaming B650-PLUS (8+4-pin) can run on the EPS cable from Corsair CX550 (1x 4+4-pin EPS). The extra 4-pin connector is not connected.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', {
        name: 'ASUS TUF Gaming B650-PLUS · AM5 · B650 · DDR5 · ATX · PCIe 4.0 x16 · 4 DIMM slots · 192GB · 7600 MT/s · 3 M.2 · PCIe 5.0 · 4 SATA · USB-C header · 1 USB 3.2 Gen 1 header · 4 fan headers · 8+4-pin · $179',
      }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', {
        name: 'Corsair CX550 · 550W · ATX · 140mm · 2x 8-pin · 1x 4+4-pin EPS · $65',
      }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-650' },
    })

    expect(
      screen.getByText(
        'Compatible. ASUS TUF Gaming B650-PLUS (8+4-pin) fits Corsair RM650x (2x 4+4-pin EPS).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('CPU power connector left empty.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('warns when one EPS cable leaves the second 8-pin empty', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-265k' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-z890' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-pa120' },
    })

    const warning = screen.getByText('CPU power connector left empty.')
    expect(warning.closest('.status')?.className).toContain('warn')
    expect(
      screen.getByText(
        'ASUS ROG Strix Z890-F (8+8-pin) can run on the EPS cable from Corsair CX550 (1x 4+4-pin EPS). The extra 8-pin connector is not connected.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('option', { name: /^ASUS ROG Strix Z890-F/ }).className,
    ).not.toContain('incompatible')
    expect(
      screen.getByRole('option', { name: /^Corsair CX550/ }).className,
    ).not.toContain('incompatible')

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: 'psu-850' },
    })

    expect(
      screen.getByText(
        'Compatible. ASUS ROG Strix Z890-F (8+8-pin) fits Corsair RM850x (2x 4+4-pin EPS).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('CPU power connector left empty.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('accepts one EPS cable on a board with a single 8-pin socket', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Motherboard'), {
      target: { value: 'board-b550' },
    })
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr4-3200' },
    })
    fireEvent.change(screen.getByLabelText('CPU cooler'), {
      target: { value: 'cooler-pa120' },
    })

    expect(
      screen.getByText(
        'Compatible. MSI MAG B550 Tomahawk (8-pin) fits Corsair CX550 (1x 4+4-pin EPS).',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('CPU power connector left empty.')).toBeNull()
    expect(screen.queryByText('Not enough CPU power connectors.')).toBeNull()
  })

  it('asks for a power supply before checking CPU power connectors', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Power supply'), {
      target: { value: '' },
    })

    expect(screen.getByText('No power supply for CPU power.')).toBeTruthy()
    expect(
      screen.getByText('Select a power supply to check CPU power connectors.'),
    ).toBeTruthy()
    expect(screen.queryByText('CPU power connector left empty.')).toBeNull()
    expect(screen.queryByText('Not enough CPU power connectors.')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()
  })

  it('loads a starter build into the lists, the total, and the share link', () => {
    const slotLabel: Record<BuildSlot, string> = {
      cpu: 'CPU',
      motherboard: 'Motherboard',
      memory: 'Memory',
      gpu: 'Graphics card',
      cooler: 'CPU cooler',
      case: 'Case',
      psu: 'Power supply',
      storage: 'Storage',
    }
    const catalog = {
      cpu: cpus,
      motherboard: motherboards,
      memory,
      gpu: gpus,
      cooler: coolers,
      case: cases,
      psu: psus,
      storage,
    }

    render(<App />)

    expect(screen.getByText('Faster than supported.')).toBeTruthy()
    for (const preset of starterBuilds) {
      expect(
        screen.getByRole('button', { name: new RegExp(preset.label) }).getAttribute(
          'aria-pressed',
        ),
      ).toBe('false')
    }

    for (const preset of starterBuilds) {
      fireEvent.click(
        screen.getByRole('button', { name: new RegExp(preset.label) }),
      )

      for (const slot of buildSlots) {
        expect(screen.getByLabelText(slotLabel[slot])).toHaveProperty(
          'value',
          preset.selection[slot],
        )
      }

      const parts = buildSlots.map(
        (slot) =>
          catalog[slot].find((part) => part.id === preset.selection[slot]) ??
          null,
      )
      const total = totalPriceUsd(parts)
      expect(screen.getByText(`Total ${formatUsd(total)}`)).toBeTruthy()
      expect(screen.getByLabelText('Budget')).toHaveProperty(
        'value',
        preset.budgetUsd == null ? '' : String(preset.budgetUsd),
      )
      if (preset.budgetUsd != null) {
        expect(
          screen.getByText(
            formatBudgetComparison(compareBudget(total, preset.budgetUsd, 0)),
          ),
        ).toBeTruthy()
      }
      expect(
        screen.getByRole('status', { name: 'Build status: All checks pass' }),
      ).toBeTruthy()
      expect(screen.queryByText('Faster than supported.')).toBeNull()
      expect(screen.queryByText('CPU power connector left empty.')).toBeNull()
      expect(
        screen.getByRole('button', { name: new RegExp(preset.label) }).getAttribute(
          'aria-pressed',
        ),
      ).toBe('true')

      const search = window.location.search
      expect(search).toContain(`c=${preset.selection.cpu}`)
      expect(search).toContain(`b=${preset.selection.motherboard}`)
      expect(search).toContain(`m=${preset.selection.memory}`)
      expect(search).toContain(`g=${preset.selection.gpu}`)
      expect(search).toContain(`h=${preset.selection.cooler}`)
      expect(search).toContain(`e=${preset.selection.case}`)
      expect(search).toContain(`p=${preset.selection.psu}`)
      expect(search).toContain(`d=${preset.selection.storage}`)
      expect(search).not.toContain('empty=1')
      if (preset.budgetUsd != null) {
        expect(search).toContain(`budget=${preset.budgetUsd}`)
      }
    }

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-7600' },
    })
    for (const preset of starterBuilds) {
      expect(
        screen.getByRole('button', { name: new RegExp(preset.label) }).getAttribute(
          'aria-pressed',
        ),
      ).toBe('false')
    }
  })

  it('closes the reset confirmation when a starter build is loaded', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    expect(
      screen.getByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Budget 1080p/ }))

    expect(
      screen.queryByText(
        'Reset this build? This clears every part and the budget.',
      ),
    ).toBeNull()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1000')
  })

  it('compares the current build with a starter or saved build and clears the comparison', () => {
    render(<App />)

    const compare = screen.getByLabelText('Compare with...')
    expect(compare).toHaveProperty('value', '')
    expect(
      screen.queryByRole('table', {
        name: /Current build compared with/,
      }),
    ).toBeNull()
    expect(
      within(compare).getByRole('option', { name: 'None' }),
    ).toBeTruthy()
    expect(
      within(compare).getByRole('option', { name: 'Budget 1080p' }),
    ).toBeTruthy()
    expect(
      within(compare).queryByRole('option', { name: 'Office PC' }),
    ).toBeNull()

    fireEvent.change(compare, { target: { value: 'starter:budget-1080p' } })

    const starterTable = screen.getByRole('table', {
      name: 'Current build compared with Budget 1080p',
    })
    expect(
      screen.getByRole('status', { name: 'Comparison with Budget 1080p' })
        .textContent,
    ).toBe('Budget 1080p: $961 · 320W · All checks pass')
    expect(
      within(starterTable).getByRole('rowheader', { name: 'CPU Differs' }),
    ).toBeTruthy()
    expect(within(starterTable).getByText('AMD Ryzen 5 7600')).toBeTruthy()
    expect(within(starterTable).getByText('AMD Ryzen 7 5800X')).toBeTruthy()
    expect(
      within(starterTable).getByRole('rowheader', { name: 'Graphics card' }),
    ).toBeTruthy()
    expect(
      within(starterTable).getByRole('rowheader', { name: 'Total' }).closest(
        'tr',
      )?.textContent,
    ).toContain('$1,131')
    expect(
      within(starterTable).getByRole('rowheader', { name: 'Total' }).closest(
        'tr',
      )?.textContent,
    ).toContain('$961')
    expect(
      within(starterTable).getByRole('rowheader', { name: 'Total' }).closest(
        'tr',
      )?.textContent,
    ).toContain('-$170')
    expect(
      within(starterTable)
        .getByRole('rowheader', { name: 'Estimated wattage' })
        .closest('tr')?.textContent,
    ).toContain('280W')
    expect(
      within(starterTable)
        .getByRole('rowheader', { name: 'Estimated wattage' })
        .closest('tr')?.textContent,
    ).toContain('320W')
    expect(
      within(starterTable)
        .getByRole('rowheader', { name: 'Estimated wattage' })
        .closest('tr')?.textContent,
    ).toContain('+40W')
    expect(
      within(starterTable)
        .getByRole('rowheader', { name: 'Compatibility' })
        .closest('tr')?.textContent,
    ).toContain('All checks pass')

    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: '' },
    })
    const updatedTable = screen.getByRole('table', {
      name: 'Current build compared with Budget 1080p',
    })
    expect(
      within(updatedTable).getByRole('rowheader', {
        name: 'Graphics card Differs',
      }),
    ).toBeTruthy()
    expect(
      within(updatedTable)
        .getByRole('rowheader', { name: 'Graphics card Differs' })
        .closest('tr')?.textContent,
    ).toContain('None')

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save build' }))
    expect(
      within(screen.getByLabelText('Compare with...')).getByRole('option', {
        name: 'Office PC',
      }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Compare with...'), {
      target: { value: 'saved:Office PC' },
    })
    const savedTable = screen.getByRole('table', {
      name: 'Current build compared with Office PC',
    })
    expect(
      within(savedTable).getByRole('rowheader', { name: 'CPU' }),
    ).toBeTruthy()
    expect(
      within(savedTable).queryByRole('rowheader', { name: 'CPU Differs' }),
    ).toBeNull()
    expect(
      within(savedTable).getByRole('rowheader', { name: 'Total' }).closest('tr')
        ?.textContent,
    ).toContain('$0')

    fireEvent.change(screen.getByLabelText('Compare with...'), {
      target: { value: '' },
    })
    expect(screen.getByLabelText('Compare with...')).toHaveProperty('value', '')
    expect(
      screen.queryByRole('table', {
        name: /Current build compared with/,
      }),
    ).toBeNull()

    fireEvent.change(screen.getByLabelText('Compare with...'), {
      target: { value: 'saved:Office PC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Delete Office PC' }))
    expect(screen.getByLabelText('Compare with...')).toHaveProperty('value', '')
    expect(
      screen.queryByRole('table', {
        name: /Current build compared with/,
      }),
    ).toBeNull()
  })

  it('filters compatibility checks to issues and warnings and restores the full list', () => {
    render(<App />)

    const all = screen.getByRole('button', { name: 'All (26)' })
    const attention = screen.getByRole('button', {
      name: 'Issues & warnings (2)',
    })
    expect(all).toHaveProperty('ariaPressed', 'true')
    expect(attention).toHaveProperty('ariaPressed', 'false')
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(screen.getByText('Faster than supported.')).toBeTruthy()
    expect(screen.getByText('CPU power connector left empty.')).toBeTruthy()
    expect(
      screen.queryByText(
        'No compatibility issues or warnings for the current build.',
      ),
    ).toBeNull()

    fireEvent.click(attention)

    expect(all).toHaveProperty('ariaPressed', 'false')
    expect(attention).toHaveProperty('ariaPressed', 'true')
    expect(screen.queryByText('Compatible. Both parts use AM5.')).toBeNull()
    expect(screen.queryByText('Compatible. Both parts use DDR5.')).toBeNull()
    expect(screen.getByText('Faster than supported.')).toBeTruthy()
    expect(screen.getByText('CPU power connector left empty.')).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.click(all)

    expect(all).toHaveProperty('ariaPressed', 'true')
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(screen.getByText('Faster than supported.')).toBeTruthy()
  })

  it('updates compatibility filter counts and shows issues beside warnings', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Issues & warnings (2)' }))
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })

    expect(
      screen.getByRole('button', { name: /Issues & warnings \([1-9]/ }),
    ).toBeTruthy()
    expect(screen.getByText('Incompatible.')).toBeTruthy()
    expect(screen.queryByText('Compatible. Both parts use AM5.')).toBeNull()
    expect(
      screen.getByRole('status', { name: /Build status: \d+ compatibility/ }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'All (26)' }))
    expect(screen.getByText('Incompatible.')).toBeTruthy()
    expect(
      screen.getByText(
        'AMD Ryzen 7 5800X (AM4) does not fit ASUS TUF Gaming B650-PLUS (AM5).',
      ),
    ).toBeTruthy()
  })

  it('shows an empty state when attention mode has no issues or warnings', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /High-End 4K/ }))
    fireEvent.change(screen.getByLabelText('Memory'), {
      target: { value: 'mem-ddr5-5600' },
    })

    expect(screen.getByRole('button', { name: 'All (26)' })).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Issues & warnings (0)' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Build status: All checks pass' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Issues & warnings (0)' }))

    expect(
      screen.getByText(
        'No compatibility issues or warnings for the current build.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Compatible. Both parts use LGA1851.')).toBeNull()
    expect(screen.queryByText('Faster than supported.')).toBeNull()
    expect(screen.queryByText('Liquid cooler.')).toBeNull()
    expect(screen.queryByText(/Recommended minimum:/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'All (26)' }))
    expect(
      screen.queryByText(
        'No compatibility issues or warnings for the current build.',
      ),
    ).toBeNull()
    expect(screen.getByText('Compatible. Both parts use LGA1851.')).toBeTruthy()
    expect(screen.getByText('Liquid cooler.')).toBeTruthy()
  })

  it('keeps undo disabled until a part actually changes', () => {
    render(<App />)

    const undo = screen.getByRole('button', { name: 'Undo last part change' })
    expect(undo).toHaveProperty('disabled', true)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-7600' },
    })
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })

    expect(undo).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
  })

  it('undoes the last part change and updates the share link', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(
      screen.getByRole('button', { name: 'Undo last part change' }),
    ).toHaveProperty('disabled', false)
    expect(window.location.search).toContain('c=cpu-5800x')

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
    expect(screen.getByText('Total $1,131')).toBeTruthy()
    expect(screen.getByText('Compatible. Both parts use AM5.')).toBeTruthy()
    expect(window.location.search).toContain('c=cpu-7600')
    expect(window.location.search).toContain('budget=2000')
    expect(
      screen.getByRole('button', { name: 'Undo last part change' }),
    ).toHaveProperty('disabled', true)
  })

  it('walks back through earlier part changes', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )
    expect(
      screen.getByRole('button', { name: 'Undo last part change' }),
    ).toHaveProperty('disabled', true)
  })

  it('undoes a starter build, a reset, and a JSON import without changing the budget', async () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Budget 1080p/ }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1000')

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Case')).toHaveProperty('value', 'case-north')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1000')

    fireEvent.click(screen.getByRole('button', { name: 'Reset build' }))
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', '')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-sn770',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '')

    const file = new File(
      [
        JSON.stringify({
          version: 1,
          selection: {
            cpu: 'cpu-5800x',
            motherboard: 'board-b550',
            memory: 'mem-ddr4-3200',
            gpu: 'gpu-4060',
            cooler: 'cooler-pa120',
            case: 'case-h510',
            psu: 'psu-550',
            storage: 'drive-sn770',
          },
          budgetUsd: 1500,
        }),
      ],
      'office.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByLabelText('JSON build file'), {
      target: { files: [file] },
    })

    expect(await screen.findByText('Imported JSON')).toBeTruthy()
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Motherboard')).toHaveProperty(
      'value',
      'board-b650',
    )
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1500')
  })

  it('undoes the last part change with Ctrl+Z and leaves the budget field alone', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1800' },
    })

    fireEvent.keyDown(screen.getByLabelText('Budget'), {
      key: 'z',
      ctrlKey: true,
    })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1800')

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1800')
    expect(
      screen.getByRole('button', { name: 'Undo last part change' }),
    ).toHaveProperty('disabled', true)
  })

  it('shows the undo and redo shortcuts on the buttons', () => {
    render(<App />)

    const undo = screen.getByRole('button', { name: 'Undo last part change' })
    const redo = screen.getByRole('button', { name: 'Redo last part change' })

    expect(undo).toHaveProperty(
      'title',
      'Undo last part change (Ctrl+Z or Command+Z)',
    )
    expect(undo.getAttribute('aria-keyshortcuts')).toBe('Control+Z Meta+Z')
    expect(redo).toHaveProperty(
      'title',
      'Redo last part change (Ctrl+Shift+Z, Command+Shift+Z, or Ctrl+Y)',
    )
    expect(redo.getAttribute('aria-keyshortcuts')).toBe(
      'Control+Shift+Z Meta+Shift+Z Control+Y',
    )
  })

  it('leaves the saved-build name field alone when Ctrl+Z is pressed', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Office PC' },
    })

    fireEvent.keyDown(screen.getByLabelText('Name'), {
      key: 'z',
      ctrlKey: true,
    })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'Office PC')
  })

  it('keeps redo disabled until a part change is undone', () => {
    render(<App />)

    const redo = screen.getByRole('button', { name: 'Redo last part change' })
    expect(redo).toHaveProperty('disabled', true)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    expect(redo).toHaveProperty('disabled', true)

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(redo).toHaveProperty('disabled', false)
  })

  it('redoes an undone part change and updates the share link', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '2000' },
    })
    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', false)

    fireEvent.click(screen.getByRole('button', { name: 'Redo last part change' }))

    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '2000')
    expect(window.location.search).toContain('c=cpu-5800x')
    expect(window.location.search).toContain('budget=2000')
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', true)
    expect(
      screen.getByRole('button', { name: 'Undo last part change' }),
    ).toHaveProperty('disabled', false)
  })

  it('walks forward through earlier undos and clears redo on a new change', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Graphics card'), {
      target: { value: 'gpu-4090' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Redo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4060',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Redo last part change' }))
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Graphics card')).toHaveProperty(
      'value',
      'gpu-4090',
    )
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', true)

    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))
    fireEvent.change(screen.getByLabelText('Storage'), {
      target: { value: 'drive-990pro' },
    })
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('Storage')).toHaveProperty(
      'value',
      'drive-990pro',
    )
  })

  it('redoes the last undone part change with Ctrl+Shift+Z and Ctrl+Y', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('CPU'), {
      target: { value: 'cpu-5800x' },
    })
    fireEvent.change(screen.getByLabelText('Budget'), {
      target: { value: '1800' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last part change' }))

    fireEvent.keyDown(screen.getByLabelText('Budget'), {
      key: 'z',
      ctrlKey: true,
      shiftKey: true,
    })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1800')

    fireEvent.keyDown(screen.getByLabelText('Name'), {
      key: 'y',
      ctrlKey: true,
    })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(screen.getByLabelText('Budget')).toHaveProperty('value', '1800')
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', true)

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-7600')

    fireEvent.keyDown(window, { key: 'y', ctrlKey: true })
    expect(screen.getByLabelText('CPU')).toHaveProperty('value', 'cpu-5800x')
    expect(
      screen.getByRole('button', { name: 'Redo last part change' }),
    ).toHaveProperty('disabled', true)
  })
})

function optionCount(label: string): number {
  return within(screen.getByLabelText(label)).getAllByRole('option').length
}

function listedPartIds(label: string): string[] {
  return within(screen.getByLabelText(label))
    .getAllByRole('option')
    .map((option) => (option as HTMLOptionElement).value)
    .filter((id) => id !== '')
}

function idsByPrice(
  parts: readonly { id: string; name: string; priceUsd: number }[],
): string[] {
  return [...parts]
    .sort(
      (left, right) =>
        left.priceUsd - right.priceUsd || left.name.localeCompare(right.name),
    )
    .map((part) => part.id)
}
