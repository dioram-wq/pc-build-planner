import { describe, expect, it } from 'vitest'
import {
  checkCaseClearance,
  checkChipsetSupport,
  checkCoolerSocket,
  checkCoolerTdp,
  checkCpuPowerConnectors,
  checkCpuSocket,
  formatCpuPowerSockets,
  formatEpsCables,
  checkDisplayOutput,
  checkDriveBays,
  checkFanHeaders,
  checkFrontUsbA,
  checkFrontUsbC,
  checkGpuPcie,
  checkRamClearance,
  checkGpuPowerConnectors,
  checkGpuSlotWidth,
  checkMemoryCapacity,
  checkMemorySpeed,
  checkMemoryType,
  checkMotherboardFormFactor,
  checkNvmePcie,
  checkPowerSupply,
  checkPsuFormFactor,
  checkPsuLength,
  PSU_HIGH_LOAD_PERCENT,
  psuLoadIndicator,
  psuRecommendationHint,
  recommendedPsuWatts,
  checkRadiatorSize,
  checkSataPorts,
  checkStorageInterface,
  type Case,
  type Cpu,
  type CpuCooler,
  type BoardFormFactor,
  type CpuSocket,
  type Gpu,
  type Memory,
  type MemoryType,
  type Motherboard,
  type Psu,
  type StorageDrive,
  type StorageInterface,
} from './compatibility.ts'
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

function cpu(
  socket: CpuSocket,
  name = 'Sample CPU',
  tdpWatts = 65,
  integratedGraphics = true,
): Cpu {
  return { id: `cpu-${socket}`, name, socket, tdpWatts, integratedGraphics }
}

function board(
  socket: CpuSocket,
  name = 'Sample motherboard',
  memoryType: MemoryType = 'DDR5',
  m2Slots = 2,
  sataPorts = 4,
  formFactor: BoardFormFactor = 'ATX',
  dimmSlots = 4,
  maxMemoryGb = 192,
  frontUsbCHeader = true,
  fanHeaders = 4,
  usb32Gen1Headers = 1,
): Motherboard {
  return {
    id: `board-${socket}`,
    name,
    socket,
    memoryType,
    m2Slots,
    sataPorts,
    formFactor,
    dimmSlots,
    maxMemoryGb,
    frontUsbCHeader,
    usb32Gen1Headers,
    fanHeaders,
  }
}

function kit(
  memoryType: MemoryType,
  name = 'Sample memory',
  modules = 2,
  capacityGb = 32,
): Memory {
  return { id: `mem-${memoryType}`, name, memoryType, modules, capacityGb }
}

function card(
  boardPowerWatts: number,
  name = 'Sample GPU',
  lengthMm = 240,
  powerConnectors: Gpu['powerConnectors'] = [{ eightPin: 1, twelveVhpwr: 0 }],
  slotWidth = 2,
): Gpu {
  return {
    id: `gpu-${boardPowerWatts}`,
    name,
    boardPowerWatts,
    lengthMm,
    slotWidth,
    powerConnectors,
  }
}

function tower(
  heightMm: number,
  name = 'Sample cooler',
  sockets: readonly CpuSocket[] = ['AM4', 'AM5', 'LGA1700', 'LGA1851'],
): CpuCooler {
  return { id: `cooler-${heightMm}`, name, heightMm, sockets, cooling: 'air' }
}

function liquid(
  radiatorMm: 120 | 140 | 240 | 280 | 360 | 420,
  name = `${radiatorMm}mm liquid cooler`,
  heightMm = 67,
): CpuCooler {
  return {
    id: `cooler-liquid-${radiatorMm}`,
    name,
    heightMm,
    sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'],
    cooling: 'liquid',
    radiatorMm,
  }
}

function chassis(
  maxGpuLengthMm: number,
  maxCoolerHeightMm: number,
  name = 'Sample case',
  supportedFormFactors: readonly BoardFormFactor[] = [
    'ATX',
    'Micro-ATX',
    'Mini-ITX',
  ],
  supportedPsuFormFactors: Case['supportedPsuFormFactors'] = ['ATX'],
  supportedRadiatorsMm: Case['supportedRadiatorsMm'] = [120, 240, 360],
  bays25 = 4,
  bays35 = 2,
  expansionSlots = 7,
  frontUsbC = true,
  includedFans = 2,
  frontUsbAHeaders = 1,
): Case {
  return {
    id: `case-${maxGpuLengthMm}-${maxCoolerHeightMm}`,
    name,
    maxGpuLengthMm,
    maxCoolerHeightMm,
    supportedFormFactors,
    supportedPsuFormFactors,
    supportedRadiatorsMm,
    bays25,
    bays35,
    expansionSlots,
    frontUsbC,
    frontUsbAHeaders,
    includedFans,
  }
}

function supply(
  wattage: number,
  name = 'Sample PSU',
  powerConnectors: Psu['powerConnectors'] = { eightPin: 4, twelveVhpwr: 1 },
  formFactor: Psu['formFactor'] = 'ATX',
): Psu {
  return { id: `psu-${wattage}`, name, wattage, powerConnectors, formFactor }
}

function drive(
  storageInterface: StorageInterface,
  name = 'Sample drive',
): StorageDrive {
  return {
    id: 'drive-sample',
    name,
    interface: storageInterface,
    formFactor: storageInterface === 'M.2 NVMe' ? 'M.2' : '2.5"',
  }
}

describe('checkCpuSocket', () => {
  it('accepts a CPU that uses the motherboard socket', () => {
    const result = checkCpuSocket(
      cpu('AM5', 'AMD Ryzen 5 7600'),
      board('AM5', 'ASUS TUF Gaming B650-PLUS'),
    )

    expect(result).toEqual({ compatible: true, issues: [] })
  })

  it('rejects a socket mismatch and names both sockets', () => {
    const result = checkCpuSocket(
      cpu('AM5', 'AMD Ryzen 5 7600'),
      board('AM4', 'MSI MAG B550 Tomahawk'),
    )

    expect(result).toEqual({
      compatible: false,
      issues: [
        {
          code: 'socket-mismatch',
          message:
            'AMD Ryzen 5 7600 (AM5) does not fit MSI MAG B550 Tomahawk (AM4).',
        },
      ],
    })
  })

  it('treats each supported socket as its own match', () => {
    const sockets = ['AM4', 'AM5', 'LGA1700', 'LGA1851'] as const

    for (const socket of sockets) {
      expect(checkCpuSocket(cpu(socket), board(socket)).compatible).toBe(true)
      expect(
        checkCpuSocket(cpu(socket), board(socket === 'AM5' ? 'AM4' : 'AM5'))
          .compatible,
      ).toBe(false)
    }
  })
})

describe('checkCoolerSocket', () => {
  const l12s = () =>
    tower(70, 'Noctua NH-L12S', ['AM4', 'AM5', 'LGA1700', 'LGA1851'])
  const l9a = () => tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])
  const ryzen = () => cpu('AM5', 'AMD Ryzen 5 7600')
  const intel = () => cpu('LGA1700', 'Intel Core i5-14600K', 125)

  it('accepts a cooler that lists the processor socket', () => {
    expect(checkCoolerSocket(l12s(), ryzen())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a cooler that lists only that socket', () => {
    expect(checkCoolerSocket(tower(37, 'AM5 only', ['AM5']), ryzen())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('treats each supported socket as its own match', () => {
    const sockets = ['AM4', 'AM5', 'LGA1700', 'LGA1851'] as const

    for (const socket of sockets) {
      expect(
        checkCoolerSocket(tower(120, 'One socket', [socket]), cpu(socket))
          .status,
      ).toBe('ok')
      expect(
        checkCoolerSocket(
          tower(120, 'Other socket', [socket === 'AM5' ? 'AM4' : 'AM5']),
          cpu(socket),
        ).status,
      ).toBe('unsupported')
    }
  })

  it('rejects a cooler that leaves the processor socket off its list', () => {
    expect(checkCoolerSocket(l9a(), intel())).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'cooler-socket-unsupported',
          message:
            'Noctua NH-L9a (AM4, AM5) does not support Intel Core i5-14600K (LGA1700).',
        },
      ],
    })
  })

  it('names every listed socket when the cooler misses', () => {
    expect(
      checkCoolerSocket(
        tower(160, 'Intel tower', ['LGA1700', 'LGA1851']),
        ryzen(),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'cooler-socket-unsupported',
          message:
            'Intel tower (LGA1700, LGA1851) does not support AMD Ryzen 5 7600 (AM5).',
        },
      ],
    })
  })

  it('asks for a cooler when none is selected', () => {
    expect(checkCoolerSocket(null, ryzen())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Select a CPU cooler to check the sockets it supports.',
        },
      ],
    })
  })

  it('asks for a processor when none is selected', () => {
    expect(checkCoolerSocket(l12s(), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Select a processor to check the cooler sockets.',
        },
      ],
    })
  })

  it('asks for a cooler when neither part is selected', () => {
    expect(checkCoolerSocket(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Select a CPU cooler to check the sockets it supports.',
        },
      ],
    })
  })

  it('reports a cooler that does not list the sockets it supports', () => {
    expect(checkCoolerSocket({ name: 'Unlisted cooler' }, ryzen())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Unlisted cooler does not list the sockets it supports.',
        },
      ],
    })

    expect(
      checkCoolerSocket({ name: 'Unlisted cooler', sockets: null }, ryzen())
        .status,
    ).toBe('missing')
    expect(
      checkCoolerSocket({ name: 'Unlisted cooler', sockets: [] }, ryzen())
        .issues[0]?.message,
    ).toBe('Unlisted cooler does not list the sockets it supports.')
  })

  it('reports a processor that does not list a socket', () => {
    expect(checkCoolerSocket(l12s(), { name: 'Mystery CPU' })).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Mystery CPU does not list a socket.',
        },
      ],
    })

    expect(
      checkCoolerSocket(l12s(), { name: 'Mystery CPU', socket: null }).status,
    ).toBe('missing')
  })

  it('reports both parts when neither lists a socket', () => {
    expect(
      checkCoolerSocket({ name: 'Unlisted cooler' }, { name: 'Mystery CPU' }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message:
            'Unlisted cooler does not list the sockets it supports, and Mystery CPU does not list a socket.',
        },
      ],
    })
  })

  it('treats an unrecognized socket as missing data', () => {
    expect(
      checkCoolerSocket(l12s(), {
        name: 'Odd CPU',
        socket: 'TR4' as 'AM5',
      }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Odd CPU does not list a socket.',
        },
      ],
    })

    expect(
      checkCoolerSocket(
        { name: 'Odd cooler', sockets: ['TR4' as 'AM5'] },
        ryzen(),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Odd cooler does not list the sockets it supports.',
        },
      ],
    })
  })

  it('keeps a known socket and ignores one the catalog does not know', () => {
    expect(
      checkCoolerSocket(
        { name: 'Mixed cooler', sockets: ['AM5', 'TR4' as 'AM4'] },
        ryzen(),
      ),
    ).toEqual({ status: 'ok', issues: [] })

    const missed = checkCoolerSocket(
      { name: 'Mixed cooler', sockets: ['AM4', 'TR4' as 'AM5'] },
      intel(),
    )
    expect(missed.status).toBe('unsupported')
    expect(missed.issues[0]?.message).toBe(
      'Mixed cooler (AM4) does not support Intel Core i5-14600K (LGA1700).',
    )
  })
})

describe('checkCoolerTdp', () => {
  const ryzen = () => cpu('AM5', 'AMD Ryzen 5 7600', 65)
  const hot = () => cpu('LGA1700', 'Intel Core i5-14600K', 125)
  const cooler = (ratedTdpWatts: number, name = 'Sample cooler') => ({
    name,
    ratedTdpWatts,
  })

  it('accepts a cooler rated above the processor TDP', () => {
    expect(checkCoolerTdp(cooler(95, 'Noctua NH-L12S'), ryzen())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a cooler rated exactly at the processor TDP', () => {
    expect(checkCoolerTdp(cooler(65, 'Noctua NH-L9a'), ryzen())).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkCoolerTdp(cooler(125, 'Exact cooler'), hot())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('rejects a cooler rated below the processor TDP', () => {
    expect(checkCoolerTdp(cooler(95, 'Noctua NH-L12S'), hot())).toEqual({
      status: 'insufficient',
      issues: [
        {
          code: 'cooler-tdp-insufficient',
          message:
            "Noctua NH-L12S (95W) is below Intel Core i5-14600K's 125W TDP.",
        },
      ],
    })
  })

  it('rejects a cooler one watt below the processor TDP', () => {
    const missed = checkCoolerTdp(cooler(124, 'Short cooler'), hot())

    expect(missed.status).toBe('insufficient')
    expect(missed.issues[0]?.message).toBe(
      "Short cooler (124W) is below Intel Core i5-14600K's 125W TDP.",
    )
  })

  it('skips the check when no cooler is selected', () => {
    expect(checkCoolerTdp(null, hot())).toEqual({
      status: 'skipped',
      issues: [],
    })
    expect(checkCoolerTdp(null, null)).toEqual({
      status: 'skipped',
      issues: [],
    })
  })

  it('asks for a processor when a cooler is selected without one', () => {
    expect(checkCoolerTdp(cooler(95, 'Noctua NH-L12S'), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-tdp-missing',
          message: 'Select a processor to check the cooler thermal capacity.',
        },
      ],
    })
  })

  it('reports a cooler that does not list a rated TDP', () => {
    expect(checkCoolerTdp({ name: 'Unlisted cooler' }, ryzen())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-tdp-missing',
          message: 'Unlisted cooler does not list a rated TDP.',
        },
      ],
    })
    expect(
      checkCoolerTdp(
        { name: 'Unlisted cooler', ratedTdpWatts: null },
        ryzen(),
      ).issues[0]?.message,
    ).toBe('Unlisted cooler does not list a rated TDP.')
  })

  it('reports a processor that does not list a TDP', () => {
    expect(
      checkCoolerTdp(cooler(95, 'Noctua NH-L12S'), { name: 'Mystery CPU' }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-tdp-missing',
          message: 'Mystery CPU does not list a TDP.',
        },
      ],
    })
    expect(
      checkCoolerTdp(cooler(95), { name: 'Mystery CPU', tdpWatts: null })
        .status,
    ).toBe('missing')
  })

  it('reports both parts when neither lists a TDP', () => {
    expect(
      checkCoolerTdp({ name: 'Unlisted cooler' }, { name: 'Mystery CPU' }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cooler-tdp-missing',
          message:
            'Unlisted cooler does not list a rated TDP, and Mystery CPU does not list a TDP.',
        },
      ],
    })
  })

  it('treats zero, negative, and non-finite ratings as missing', () => {
    for (const ratedTdpWatts of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        checkCoolerTdp({ name: 'Odd cooler', ratedTdpWatts }, ryzen()).status,
      ).toBe('missing')
    }

    for (const tdpWatts of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        checkCoolerTdp(cooler(95), { name: 'Odd CPU', tdpWatts }).status,
      ).toBe('missing')
    }
  })
})

describe('checkDisplayOutput', () => {
  const withGraphics = (name = 'AMD Ryzen 5 7600') => ({
    name,
    integratedGraphics: true as const,
  })
  const withoutGraphics = (name = 'Intel Core i5-14600KF') => ({
    name,
    integratedGraphics: false as const,
  })
  const gpu = { name: 'NVIDIA GeForce RTX 4060' }

  it('flags a processor with no integrated graphics when no graphics card is selected', () => {
    expect(checkDisplayOutput(withoutGraphics(), null)).toEqual({
      status: 'no-output',
      issues: [
        {
          code: 'no-display-output',
          message:
            'Intel Core i5-14600KF has no integrated graphics, and no graphics card is selected.',
        },
      ],
    })
    expect(
      checkDisplayOutput(
        { name: 'AMD Ryzen 7 5800X', integratedGraphics: false },
        null,
      ).status,
    ).toBe('no-output')
  })

  it('accepts a processor with integrated graphics and no graphics card', () => {
    expect(checkDisplayOutput(withGraphics(), null)).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a graphics card whether or not the processor has integrated graphics', () => {
    expect(checkDisplayOutput(withoutGraphics(), gpu)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkDisplayOutput(withGraphics(), gpu)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkDisplayOutput(null, gpu)).toEqual({ status: 'ok', issues: [] })
    expect(checkDisplayOutput({ name: 'Mystery CPU' }, gpu)).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('asks for a processor when neither part is selected', () => {
    expect(checkDisplayOutput(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'display-output-unknown',
          message: 'Select a processor to check display output.',
        },
      ],
    })
  })

  it('reports a processor that does not list integrated graphics', () => {
    expect(checkDisplayOutput({ name: 'Mystery CPU' }, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'display-output-unknown',
          message:
            'Mystery CPU does not list whether it has integrated graphics.',
        },
      ],
    })
    expect(
      checkDisplayOutput(
        { name: 'Mystery CPU', integratedGraphics: null },
        null,
      ).status,
    ).toBe('missing')
  })
})

describe('checkMemoryType', () => {
  it('accepts memory that uses the motherboard type', () => {
    const result = checkMemoryType(
      kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000'),
      board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5'),
    )

    expect(result).toEqual({ compatible: true, issues: [] })
  })

  it('rejects a memory type mismatch and names both types', () => {
    const result = checkMemoryType(
      kit('DDR4', 'Corsair Vengeance LPX 32GB DDR4-3600'),
      board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5'),
    )

    expect(result).toEqual({
      compatible: false,
      issues: [
        {
          code: 'memory-mismatch',
          message:
            'Corsair Vengeance LPX 32GB DDR4-3600 (DDR4) does not fit ASUS TUF Gaming B650-PLUS (DDR5).',
        },
      ],
    })
  })

  it('treats each supported memory type as its own match', () => {
    const types = ['DDR4', 'DDR5'] as const

    for (const memoryType of types) {
      expect(
        checkMemoryType(
          kit(memoryType),
          board('AM5', 'Sample motherboard', memoryType),
        ).compatible,
      ).toBe(true)
      expect(
        checkMemoryType(
          kit(memoryType),
          board(
            'AM5',
            'Sample motherboard',
            memoryType === 'DDR5' ? 'DDR4' : 'DDR5',
          ),
        ).compatible,
      ).toBe(false)
    }
  })
})

describe('checkMemoryCapacity', () => {
  const vengeance = () =>
    kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000', 2, 32)
  const b650 = () =>
    board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4, 'ATX', 4, 192)
  const compact = () =>
    board('AM5', 'ASRock B650M-HDV/M.2', 'DDR5', 1, 4, 'Micro-ATX', 2, 96)

  it('accepts a kit that fits the slots and the maximum', () => {
    expect(checkMemoryCapacity(vengeance(), b650())).toEqual({
      status: 'ok',
      moduleCount: 'ok',
      capacity: 'ok',
      issues: [],
    })
  })

  it('accepts a kit that matches the slot count and the maximum exactly', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Exact kit', 2, 64),
        board('AM5', 'Exact board', 'DDR5', 2, 4, 'ATX', 2, 64),
      ),
    ).toEqual({
      status: 'ok',
      moduleCount: 'ok',
      capacity: 'ok',
      issues: [],
    })
  })

  it('accepts a single module in a single slot', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Single stick', 1, 16),
        board('AM5', 'One slot', 'DDR5', 1, 2, 'Mini-ITX', 1, 32),
      ),
    ).toEqual({
      status: 'ok',
      moduleCount: 'ok',
      capacity: 'ok',
      issues: [],
    })
  })

  it('marks a kit with too many modules and names both counts', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Corsair Vengeance 64GB DDR5-5600', 4, 64),
        compact(),
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'too-many',
      capacity: 'ok',
      issues: [
        {
          code: 'memory-too-many-modules',
          message:
            'Corsair Vengeance 64GB DDR5-5600 (4 modules) does not fit ASRock B650M-HDV/M.2 (2 DIMM slots).',
        },
      ],
    })
  })

  it('treats one module over the slot count as a miss', () => {
    const result = checkMemoryCapacity(
      kit('DDR5', 'Sample memory', 3, 48),
      board('AM5', 'Sample motherboard', 'DDR5', 2, 4, 'ATX', 2, 128),
    )

    expect(result.moduleCount).toBe('too-many')
    expect(result.capacity).toBe('ok')
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'memory-too-many-modules',
    ])
  })

  it('names a single module and a single slot in the singular', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Two sticks', 2, 32),
        board('AM5', 'Solo slot', 'DDR5', 1, 2, 'Mini-ITX', 1, 64),
      ).issues,
    ).toEqual([
      {
        code: 'memory-too-many-modules',
        message:
          'Two sticks (2 modules) does not fit Solo slot (1 DIMM slot).',
      },
    ])
  })

  it('marks a kit over the maximum and names both sizes', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Kingston Fury Beast 128GB DDR5-5600', 2, 128),
        compact(),
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'ok',
      capacity: 'over',
      issues: [
        {
          code: 'memory-over-capacity',
          message:
            'Kingston Fury Beast 128GB DDR5-5600 (128GB) is more than ASRock B650M-HDV/M.2 supports (96GB).',
        },
      ],
    })
  })

  it('treats one gigabyte over the maximum as a miss', () => {
    const result = checkMemoryCapacity(
      kit('DDR5', 'Sample memory', 2, 97),
      compact(),
    )

    expect(result.capacity).toBe('over')
    expect(result.moduleCount).toBe('ok')
    expect(result.status).toBe('unsupported')
  })

  it('reports both problems when the kit misses the slots and the maximum', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Large kit', 4, 128),
        compact(),
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'too-many',
      capacity: 'over',
      issues: [
        {
          code: 'memory-too-many-modules',
          message:
            'Large kit (4 modules) does not fit ASRock B650M-HDV/M.2 (2 DIMM slots).',
        },
        {
          code: 'memory-over-capacity',
          message:
            'Large kit (128GB) is more than ASRock B650M-HDV/M.2 supports (96GB).',
        },
      ],
    })
  })

  it('rejects any populated kit when the board lists no DIMM slots', () => {
    expect(
      checkMemoryCapacity(
        kit('DDR5', 'Sample memory', 1, 16),
        board('AM5', 'Soldered board', 'DDR5', 1, 2, 'Mini-ITX', 0, 32),
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'too-many',
      capacity: 'ok',
      issues: [
        {
          code: 'memory-too-many-modules',
          message:
            'Sample memory (1 module) does not fit Soldered board (0 DIMM slots).',
        },
      ],
    })
  })

  it('reports a kit that does not list a module count', () => {
    expect(
      checkMemoryCapacity(
        { name: 'Unlisted kit', capacityGb: 32 },
        compact(),
      ),
    ).toEqual({
      status: 'missing',
      moduleCount: 'skipped',
      capacity: 'ok',
      issues: [
        {
          code: 'memory-modules-missing',
          message: 'Unlisted kit does not list a module count.',
        },
      ],
    })
  })

  it('reports a board that does not list DIMM slots', () => {
    expect(
      checkMemoryCapacity(vengeance(), {
        name: 'Mystery board',
        maxMemoryGb: 128,
      }),
    ).toEqual({
      status: 'missing',
      moduleCount: 'skipped',
      capacity: 'ok',
      issues: [
        {
          code: 'memory-modules-missing',
          message: 'Mystery board does not list DIMM slots.',
        },
      ],
    })
  })

  it('reports a kit that does not list a capacity', () => {
    expect(
      checkMemoryCapacity({ name: 'Unlisted kit', modules: 2 }, b650()),
    ).toEqual({
      status: 'missing',
      moduleCount: 'ok',
      capacity: 'skipped',
      issues: [
        {
          code: 'memory-capacity-missing',
          message: 'Unlisted kit does not list a capacity.',
        },
      ],
    })
  })

  it('reports a board that does not list a maximum memory size', () => {
    expect(
      checkMemoryCapacity(vengeance(), {
        name: 'Mystery board',
        dimmSlots: 4,
      }),
    ).toEqual({
      status: 'missing',
      moduleCount: 'ok',
      capacity: 'skipped',
      issues: [
        {
          code: 'memory-capacity-missing',
          message: 'Mystery board does not list a maximum memory size.',
        },
      ],
    })
  })

  it('reports both parts when neither lists modules or capacity', () => {
    expect(
      checkMemoryCapacity(
        { name: 'Unlisted kit' },
        { name: 'Mystery board' },
      ),
    ).toEqual({
      status: 'missing',
      moduleCount: 'skipped',
      capacity: 'skipped',
      issues: [
        {
          code: 'memory-modules-missing',
          message:
            'Unlisted kit does not list a module count, and Mystery board does not list DIMM slots.',
        },
        {
          code: 'memory-capacity-missing',
          message:
            'Unlisted kit does not list a capacity, and Mystery board does not list a maximum memory size.',
        },
      ],
    })
  })

  it('keeps a real miss when the other figure is missing', () => {
    expect(
      checkMemoryCapacity(
        { name: 'Four stick kit', modules: 4 },
        { name: 'Compact board', dimmSlots: 2 },
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'too-many',
      capacity: 'skipped',
      issues: [
        {
          code: 'memory-too-many-modules',
          message:
            'Four stick kit (4 modules) does not fit Compact board (2 DIMM slots).',
        },
        {
          code: 'memory-capacity-missing',
          message:
            'Four stick kit does not list a capacity, and Compact board does not list a maximum memory size.',
        },
      ],
    })

    expect(
      checkMemoryCapacity(
        { name: 'Huge kit', capacityGb: 128 },
        { name: 'Compact board', maxMemoryGb: 96 },
      ),
    ).toEqual({
      status: 'unsupported',
      moduleCount: 'skipped',
      capacity: 'over',
      issues: [
        {
          code: 'memory-modules-missing',
          message:
            'Huge kit does not list a module count, and Compact board does not list DIMM slots.',
        },
        {
          code: 'memory-over-capacity',
          message:
            'Huge kit (128GB) is more than Compact board supports (96GB).',
        },
      ],
    })
  })

  it('treats an unusable module count or slot count as missing data', () => {
    for (const modules of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkMemoryCapacity(
        { name: 'Odd kit', modules, capacityGb: 32 },
        b650(),
      )
      expect(result.moduleCount).toBe('skipped')
      expect(result.status).toBe('missing')
    }

    for (const dimmSlots of [-1, 1.5, Number.NaN]) {
      const result = checkMemoryCapacity(vengeance(), {
        name: 'Odd board',
        dimmSlots,
        maxMemoryGb: 192,
      })
      expect(result.moduleCount).toBe('skipped')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list DIMM slots.',
      )
    }
  })

  it('treats an unusable capacity or maximum as missing data', () => {
    for (const capacityGb of [0, -4, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkMemoryCapacity(
        { name: 'Odd kit', modules: 2, capacityGb },
        b650(),
      )
      expect(result.capacity).toBe('skipped')
      expect(result.issues.map((issue) => issue.code)).toEqual([
        'memory-capacity-missing',
      ])
    }

    for (const maxMemoryGb of [0, -1, Number.NaN]) {
      const result = checkMemoryCapacity(vengeance(), {
        name: 'Odd board',
        dimmSlots: 4,
        maxMemoryGb,
      })
      expect(result.capacity).toBe('skipped')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list a maximum memory size.',
      )
    }
  })
})

describe('checkMemorySpeed', () => {
  const vengeance = () => ({
    ...kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000', 2, 32),
    speedMt: 6000,
  })
  const b650 = () => ({
    ...board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4, 'ATX', 4, 192),
    maxMemorySpeedMt: 7600,
  })
  const ryzen = () => ({
    ...cpu('AM5', 'AMD Ryzen 5 7600', 65),
    maxMemorySpeedMt: 5200,
  })

  it('accepts a kit slower than the motherboard and the processor', () => {
    expect(
      checkMemorySpeed(
        { ...kit('DDR5', 'G.Skill Flare X5 32GB DDR5-5600'), speedMt: 5600 },
        { ...board('LGA1851', 'ASUS ROG Strix Z890-F'), maxMemorySpeedMt: 9066 },
        {
          ...cpu('LGA1851', 'Intel Core Ultra 7 265K'),
          maxMemorySpeedMt: 6400,
        },
      ),
    ).toEqual({ status: 'ok', supportedMt: 6400, issues: [] })
  })

  it('accepts a kit that matches the lower limit exactly', () => {
    expect(
      checkMemorySpeed(
        { ...kit('DDR4', 'G.Skill Ripjaws V 32GB DDR4-3200'), speedMt: 3200 },
        {
          ...board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4'),
          maxMemorySpeedMt: 5100,
        },
        {
          ...cpu('AM4', 'AMD Ryzen 7 5800X', 105, false),
          maxMemorySpeedMt: 3200,
        },
      ),
    ).toEqual({ status: 'ok', supportedMt: 3200, issues: [] })
  })

  it('accepts a kit slower than the motherboard when the processor lists no speed', () => {
    expect(
      checkMemorySpeed(
        { name: 'Slow kit', speedMt: 5200 },
        { name: 'Fast board', maxMemorySpeedMt: 6400 },
        { name: 'Unlisted CPU' },
      ),
    ).toEqual({ status: 'ok', supportedMt: 6400, issues: [] })
  })

  it('accepts a kit that matches the motherboard when no processor is selected', () => {
    expect(
      checkMemorySpeed(
        { name: 'Exact kit', speedMt: 6000 },
        { name: 'Exact board', maxMemorySpeedMt: 6000 },
        null,
      ),
    ).toEqual({ status: 'ok', supportedMt: 6000, issues: [] })
  })

  it('warns when the kit is faster than the processor and the board allows it', () => {
    expect(checkMemorySpeed(vengeance(), b650(), ryzen())).toEqual({
      status: 'faster',
      supportedMt: 5200,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message:
            'Corsair Vengeance 32GB DDR5-6000 (6000 MT/s) is faster than AMD Ryzen 5 7600 supports (5200 MT/s). ASUS TUF Gaming B650-PLUS supports 7600 MT/s. It will run at 5200 MT/s.',
        },
      ],
    })
  })

  it('warns when the kit is faster than the motherboard and the processor allows it', () => {
    expect(
      checkMemorySpeed(
        { name: 'Fast kit', speedMt: 6400 },
        { name: 'Modest board', maxMemorySpeedMt: 5600 },
        { name: 'Fast CPU', maxMemorySpeedMt: 7200 },
      ),
    ).toEqual({
      status: 'faster',
      supportedMt: 5600,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message:
            'Fast kit (6400 MT/s) is faster than Modest board supports (5600 MT/s). Fast CPU supports 7200 MT/s. It will run at 5600 MT/s.',
        },
      ],
    })
  })

  it('warns when the kit is faster than a limit both parts share', () => {
    expect(
      checkMemorySpeed(
        { name: 'Fast kit', speedMt: 6000 },
        { name: 'Matched board', maxMemorySpeedMt: 5200 },
        { name: 'Matched CPU', maxMemorySpeedMt: 5200 },
      ),
    ).toEqual({
      status: 'faster',
      supportedMt: 5200,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message:
            'Fast kit (6000 MT/s) is faster than Matched board and Matched CPU support (5200 MT/s). It will run at 5200 MT/s.',
        },
      ],
    })
  })

  it('warns against the motherboard alone when the processor lists no speed', () => {
    const expected = {
      status: 'faster',
      supportedMt: 5600,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message:
            'Fast kit (6400 MT/s) is faster than Modest board supports (5600 MT/s). It will run at 5600 MT/s.',
        },
      ],
    }

    expect(
      checkMemorySpeed(
        { name: 'Fast kit', speedMt: 6400 },
        { name: 'Modest board', maxMemorySpeedMt: 5600 },
        null,
      ),
    ).toEqual(expected)
    expect(
      checkMemorySpeed(
        { name: 'Fast kit', speedMt: 6400 },
        { name: 'Modest board', maxMemorySpeedMt: 5600 },
        { name: 'Unlisted CPU' },
      ),
    ).toEqual(expected)
  })

  it('warns against the processor alone when the motherboard lists no speed', () => {
    expect(
      checkMemorySpeed(
        { name: 'Fast kit', speedMt: 6000 },
        { name: 'Mystery board' },
        { name: 'AMD Ryzen 5 7600', maxMemorySpeedMt: 5200 },
      ),
    ).toEqual({
      status: 'faster',
      supportedMt: 5200,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message:
            'Fast kit (6000 MT/s) is faster than AMD Ryzen 5 7600 supports (5200 MT/s). It will run at 5200 MT/s.',
        },
      ],
    })
  })

  it('treats one transfer over the supported speed as faster', () => {
    const result = checkMemorySpeed(
      { name: 'Fast kit', speedMt: 5201 },
      { name: 'Board', maxMemorySpeedMt: 7600 },
      { name: 'CPU', maxMemorySpeedMt: 5200 },
    )

    expect(result.status).toBe('faster')
    expect(result.supportedMt).toBe(5200)
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'memory-faster-than-supported',
    ])
  })

  it('reports a kit that does not list a rated speed', () => {
    expect(
      checkMemorySpeed(
        { name: 'Unlisted kit' },
        { name: 'ASUS TUF Gaming B650-PLUS', maxMemorySpeedMt: 7600 },
        { name: 'AMD Ryzen 5 7600', maxMemorySpeedMt: 5200 },
      ),
    ).toEqual({
      status: 'missing',
      supportedMt: null,
      issues: [
        {
          code: 'memory-speed-missing',
          message: 'Unlisted kit does not list a rated speed.',
        },
      ],
    })
  })

  it('reports a board that does not list a maximum when the processor does not either', () => {
    expect(
      checkMemorySpeed(
        { name: 'Corsair Vengeance 32GB DDR5-6000', speedMt: 6000 },
        { name: 'Mystery board' },
        { name: 'Unlisted CPU' },
      ),
    ).toEqual({
      status: 'missing',
      supportedMt: null,
      issues: [
        {
          code: 'memory-speed-missing',
          message: 'Mystery board does not list a maximum memory speed.',
        },
      ],
    })

    expect(
      checkMemorySpeed(
        { name: 'Corsair Vengeance 32GB DDR5-6000', speedMt: 6000 },
        { name: 'Mystery board' },
        null,
      ).issues[0]?.message,
    ).toBe('Mystery board does not list a maximum memory speed.')
  })

  it('reports both parts when neither the kit nor the platform lists a speed', () => {
    expect(
      checkMemorySpeed({ name: 'Unlisted kit' }, { name: 'Mystery board' }, null),
    ).toEqual({
      status: 'missing',
      supportedMt: null,
      issues: [
        {
          code: 'memory-speed-missing',
          message:
            'Unlisted kit does not list a rated speed, and Mystery board does not list a maximum memory speed.',
        },
      ],
    })
  })

  it('treats an unusable speed as missing data', () => {
    for (const speedMt of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkMemorySpeed(
        { name: 'Odd kit', speedMt },
        { name: 'Board', maxMemorySpeedMt: 5200 },
        null,
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd kit does not list a rated speed.',
      )
    }

    for (const maxMemorySpeedMt of [0, -5200, 5200.5, Number.NaN]) {
      const result = checkMemorySpeed(
        { name: 'Kit', speedMt: 6000 },
        { name: 'Odd board', maxMemorySpeedMt },
        { name: 'Odd CPU', maxMemorySpeedMt },
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list a maximum memory speed.',
      )
    }
  })
})

describe('checkPowerSupply', () => {
  const ryzen = () => cpu('AM5', 'AMD Ryzen 5 7600', 65)
  const rtx4060 = () => card(115, 'NVIDIA GeForce RTX 4060')

  it('adds CPU TDP, GPU board power, and a 100W platform allowance', () => {
    expect(
      checkPowerSupply(ryzen(), rtx4060(), supply(650)).estimatedDrawWatts,
    ).toBe(280)
    expect(
      checkPowerSupply(ryzen(), rtx4060(), supply(650)).recommendedWatts,
    ).toBe(350)

    expect(
      checkPowerSupply(
        cpu('LGA1700', 'Intel Core i5-14600K', 125),
        rtx4060(),
        supply(650),
      ).estimatedDrawWatts,
    ).toBe(340)

    const integrated = checkPowerSupply(ryzen(), null, supply(550))
    expect(integrated.estimatedDrawWatts).toBe(165)
    expect(integrated.recommendedWatts).toBe(207)
  })

  it('accepts a supply that meets the recommended headroom', () => {
    const result = checkPowerSupply(
      ryzen(),
      rtx4060(),
      supply(650, 'Corsair RM650x'),
    )

    expect(result).toEqual({
      status: 'ok',
      estimatedDrawWatts: 280,
      recommendedWatts: 350,
      issues: [],
    })
  })

  it('accepts a supply rated exactly at the recommended wattage', () => {
    const result = checkPowerSupply(ryzen(), rtx4060(), supply(350))

    expect(result.status).toBe('ok')
    expect(result.issues).toEqual([])
  })

  it('marks a supply tight when it covers the draw but misses the headroom', () => {
    const result = checkPowerSupply(
      ryzen(),
      card(450, 'NVIDIA GeForce RTX 4090'),
      supply(650, 'Corsair RM650x'),
    )

    expect(result).toEqual({
      status: 'tight',
      estimatedDrawWatts: 615,
      recommendedWatts: 769,
      issues: [
        {
          code: 'psu-tight',
          message:
            'Corsair RM650x (650W) covers the 615W estimate but is below the 769W recommendation.',
        },
      ],
    })
  })

  it('marks a supply tight when its rating equals the estimated draw', () => {
    const result = checkPowerSupply(ryzen(), rtx4060(), supply(280))

    expect(result.status).toBe('tight')
    expect(result.recommendedWatts).toBe(350)
    expect(result.issues.map((issue) => issue.code)).toEqual(['psu-tight'])
  })

  it('marks a supply insufficient when it is below the estimated draw', () => {
    const result = checkPowerSupply(
      ryzen(),
      card(450, 'NVIDIA GeForce RTX 4090'),
      supply(550, 'Corsair CX550'),
    )

    expect(result).toEqual({
      status: 'insufficient',
      estimatedDrawWatts: 615,
      recommendedWatts: 769,
      issues: [
        {
          code: 'psu-insufficient',
          message: 'Corsair CX550 (550W) is below the 615W estimated draw.',
        },
      ],
    })
  })

  it('marks a 0W rating insufficient', () => {
    const result = checkPowerSupply(ryzen(), null, supply(0, 'Unrated supply'))

    expect(result.status).toBe('insufficient')
    expect(result.issues).toEqual([
      {
        code: 'psu-insufficient',
        message: 'Unrated supply (0W) is below the 165W estimated draw.',
      },
    ])
  })

  it('reports a missing supply and still estimates the draw', () => {
    const result = checkPowerSupply(ryzen(), rtx4060(), null)

    expect(result).toEqual({
      status: 'missing',
      estimatedDrawWatts: 280,
      recommendedWatts: 350,
      issues: [
        {
          code: 'psu-missing',
          message:
            'Select a power supply to compare against the 280W estimated draw.',
        },
      ],
    })
  })
})

describe('psuLoadIndicator', () => {
  it('shows a comfortable load as a percentage of the supply', () => {
    expect(PSU_HIGH_LOAD_PERCENT).toBe(80)
    expect(psuLoadIndicator(465, 750)).toEqual({
      status: 'ok',
      loadPercent: 62,
      message: 'Estimated load: 62% of 750 W.',
    })
    expect(psuLoadIndicator(280, 550)).toEqual({
      status: 'ok',
      loadPercent: 51,
      message: 'Estimated load: 51% of 550 W.',
    })
    expect(psuLoadIndicator(0, 550)).toEqual({
      status: 'ok',
      loadPercent: 0,
      message: 'Estimated load: 0% of 550 W.',
    })
  })

  it('warns when the rounded load is above 80%', () => {
    expect(psuLoadIndicator(615, 750)).toEqual({
      status: 'high',
      loadPercent: 82,
      message:
        'Estimated load: 82% of 750 W. That is above 80%, so more headroom is recommended.',
    })
    expect(psuLoadIndicator(615, 550)).toEqual({
      status: 'high',
      loadPercent: 112,
      message:
        'Estimated load: 112% of 550 W. That is above 80%, so more headroom is recommended.',
    })
  })

  it('treats 80% as enough headroom and warns once rounding reaches 81%', () => {
    expect(psuLoadIndicator(400, 500)).toEqual({
      status: 'ok',
      loadPercent: 80,
      message: 'Estimated load: 80% of 500 W.',
    })
    expect(psuLoadIndicator(402, 500)).toEqual({
      status: 'ok',
      loadPercent: 80,
      message: 'Estimated load: 80% of 500 W.',
    })
    expect(psuLoadIndicator(161, 200)).toEqual({
      status: 'high',
      loadPercent: 81,
      message:
        'Estimated load: 81% of 200 W. That is above 80%, so more headroom is recommended.',
    })
  })

  it('leaves the wattage check alone when the rounded load is still 80%', () => {
    const power = checkPowerSupply(
      cpu('AM5', 'AMD Ryzen 5 7600', 65),
      card(115, 'NVIDIA GeForce RTX 4060'),
      supply(349),
    )

    expect(power).toMatchObject({
      status: 'tight',
      estimatedDrawWatts: 280,
      recommendedWatts: 350,
    })
    expect(psuLoadIndicator(power.estimatedDrawWatts, 349)).toEqual({
      status: 'ok',
      loadPercent: 80,
      message: 'Estimated load: 80% of 349 W.',
    })
  })

  it('asks for a supply or a draw when either is missing', () => {
    expect(psuLoadIndicator(null, null)).toEqual({
      status: 'missing',
      loadPercent: null,
      message:
        'Select a power supply and a system draw to see the estimated load.',
    })
    expect(psuLoadIndicator(undefined, undefined)).toEqual({
      status: 'missing',
      loadPercent: null,
      message:
        'Select a power supply and a system draw to see the estimated load.',
    })
    expect(psuLoadIndicator(280, null)).toEqual({
      status: 'missing',
      loadPercent: null,
      message: 'Select a power supply to see the estimated load.',
    })
    expect(psuLoadIndicator(null, 550)).toEqual({
      status: 'missing',
      loadPercent: null,
      message:
        'The estimated system draw is unavailable, so the load cannot be shown.',
    })
  })

  it('treats unusable draw and wattage figures as missing data', () => {
    const unavailableDraw = {
      status: 'missing',
      loadPercent: null,
      message:
        'The estimated system draw is unavailable, so the load cannot be shown.',
    }
    const unavailableWattage = {
      status: 'missing',
      loadPercent: null,
      message:
        'The power supply wattage is unavailable, so the load cannot be shown.',
    }
    const bothUnavailable = {
      status: 'missing',
      loadPercent: null,
      message:
        'The estimated system draw and the power supply wattage are unavailable.',
    }

    for (const draw of [Number.NaN, Number.POSITIVE_INFINITY, -1, -0.1]) {
      expect(psuLoadIndicator(draw, 550)).toEqual(unavailableDraw)
    }

    for (const watts of [0, -550, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(psuLoadIndicator(280, watts)).toEqual(unavailableWattage)
    }

    expect(psuLoadIndicator(Number.NaN, 0)).toEqual(bothUnavailable)
    expect(psuLoadIndicator(null, Number.NaN)).toEqual(bothUnavailable)
  })
})

describe('psuRecommendationHint', () => {
  it('rounds the estimated draw plus 25% headroom up to a whole watt', () => {
    expect(recommendedPsuWatts(280)).toBe(350)
    expect(recommendedPsuWatts(165)).toBe(207)
    expect(recommendedPsuWatts(615)).toBe(769)
    expect(recommendedPsuWatts(0)).toBe(0)
  })

  it('shows the recommended minimum beside the estimated draw', () => {
    expect(psuRecommendationHint(280)).toEqual({
      status: 'ok',
      recommendedWatts: 350,
      message:
        'Recommended minimum: 350W (280W estimated draw plus 25% headroom).',
    })
    expect(psuRecommendationHint(165)).toEqual({
      status: 'ok',
      recommendedWatts: 207,
      message:
        'Recommended minimum: 207W (165W estimated draw plus 25% headroom).',
    })
    expect(psuRecommendationHint(615)).toEqual({
      status: 'ok',
      recommendedWatts: 769,
      message:
        'Recommended minimum: 769W (615W estimated draw plus 25% headroom).',
    })
  })

  it('matches the recommendation used by the wattage check', () => {
    const power = checkPowerSupply(
      cpu('AM5', 'AMD Ryzen 5 7600', 65),
      card(115, 'NVIDIA GeForce RTX 4060'),
      null,
    )

    expect(psuRecommendationHint(power.estimatedDrawWatts)).toEqual({
      status: 'ok',
      recommendedWatts: power.recommendedWatts,
      message: `Recommended minimum: ${power.recommendedWatts}W (${power.estimatedDrawWatts}W estimated draw plus 25% headroom).`,
    })
  })

  it('leaves the recommended minimum out when the draw is unavailable', () => {
    const unavailable = {
      status: 'missing',
      recommendedWatts: null,
      message:
        'The estimated system draw is unavailable, so a recommended minimum cannot be shown.',
    }

    expect(psuRecommendationHint(null)).toEqual(unavailable)
    expect(psuRecommendationHint(undefined)).toEqual(unavailable)
    for (const draw of [Number.NaN, Number.POSITIVE_INFINITY, -1, -0.1]) {
      expect(psuRecommendationHint(draw)).toEqual(unavailable)
    }
  })
})

describe('checkGpuPowerConnectors', () => {
  const eightPin = (count: number, name = 'Sample GPU') =>
    card(200, name, 240, [{ eightPin: count, twelveVhpwr: 0 }])
  const twelve = (name = '12VHPWR card') =>
    card(200, name, 244, [{ eightPin: 0, twelveVhpwr: 1 }])
  const either = (name = 'NVIDIA GeForce RTX 4090') =>
    card(450, name, 304, [
      { eightPin: 3, twelveVhpwr: 0 },
      { eightPin: 0, twelveVhpwr: 1 },
    ])
  const plugs = (
    eightPinCount: number,
    twelveVhpwr: number,
    name = 'Sample PSU',
  ) => supply(650, name, { eightPin: eightPinCount, twelveVhpwr })

  it('accepts a card when the supply has more 8-pin connectors', () => {
    expect(checkGpuPowerConnectors(eightPin(1), plugs(2, 0))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a card when the 8-pin count matches exactly', () => {
    expect(
      checkGpuPowerConnectors(
        eightPin(2, 'AMD Radeon RX 7800 XT'),
        plugs(2, 0, 'Corsair CX550'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a 12VHPWR card when the supply provides that connector', () => {
    expect(
      checkGpuPowerConnectors(twelve(), plugs(0, 1, '12VHPWR supply')),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts extra connectors the card does not ask for', () => {
    expect(checkGpuPowerConnectors(eightPin(1), plugs(4, 1))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts either 8-pin connectors or one 12VHPWR connector', () => {
    expect(checkGpuPowerConnectors(either(), plugs(3, 0))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuPowerConnectors(either(), plugs(4, 0))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(
      checkGpuPowerConnectors(either(), plugs(0, 1, '12VHPWR only')),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a set that requires both connector types', () => {
    const dual = card(300, 'Dual plug', 280, [
      { eightPin: 2, twelveVhpwr: 1 },
    ])

    expect(checkGpuPowerConnectors(dual, plugs(2, 1, 'Both'))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuPowerConnectors(dual, plugs(4, 2, 'Extra'))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a card that needs no graphics power connectors', () => {
    const slot = card(75, 'Slot powered', 170, [
      { eightPin: 0, twelveVhpwr: 0 },
    ])

    expect(checkGpuPowerConnectors(slot, plugs(0, 0, 'Bare'))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuPowerConnectors(slot, plugs(2, 0))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('rejects a supply that is one 8-pin short and names both counts', () => {
    expect(
      checkGpuPowerConnectors(
        eightPin(2, 'AMD Radeon RX 7800 XT'),
        plugs(1, 0, 'Small supply'),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'gpu-connectors-insufficient',
          message:
            'AMD Radeon RX 7800 XT (2x 8-pin) does not fit Small supply (1x 8-pin).',
        },
      ],
    })
  })

  it('rejects a 12VHPWR card when the supply provides none', () => {
    expect(
      checkGpuPowerConnectors(
        twelve('NVIDIA GeForce RTX 4070'),
        plugs(2, 0, 'Corsair CX550'),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'gpu-connectors-insufficient',
          message:
            'NVIDIA GeForce RTX 4070 (1x 12VHPWR) does not fit Corsair CX550 (2x 8-pin).',
        },
      ],
    })
  })

  it('rejects a card when every accepted set is short', () => {
    expect(
      checkGpuPowerConnectors(either(), plugs(2, 0, 'Corsair CX550')),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'gpu-connectors-insufficient',
          message:
            'NVIDIA GeForce RTX 4090 (3x 8-pin or 1x 12VHPWR) does not fit Corsair CX550 (2x 8-pin).',
        },
      ],
    })
  })

  it('does not treat 12VHPWR as a substitute for an 8-pin card', () => {
    expect(
      checkGpuPowerConnectors(
        eightPin(1, 'NVIDIA GeForce RTX 4060'),
        plugs(0, 1, 'Gen5 only'),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'gpu-connectors-insufficient',
          message:
            'NVIDIA GeForce RTX 4060 (1x 8-pin) does not fit Gen5 only (1x 12VHPWR).',
        },
      ],
    })
  })

  it('rejects a supply that misses one type in a set that needs both', () => {
    const dual = card(300, 'Dual plug', 280, [
      { eightPin: 2, twelveVhpwr: 1 },
    ])

    expect(
      checkGpuPowerConnectors(dual, plugs(2, 0, 'Short one')),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'gpu-connectors-insufficient',
          message:
            'Dual plug (2x 8-pin and 1x 12VHPWR) does not fit Short one (2x 8-pin).',
        },
      ],
    })
  })

  it('asks for a graphics card when none is selected', () => {
    expect(checkGpuPowerConnectors(null, plugs(2, 0))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message: 'Select a graphics card to check its power connectors.',
        },
      ],
    })
  })

  it('asks for a power supply when none is selected', () => {
    expect(checkGpuPowerConnectors(eightPin(1), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message:
            'Select a power supply to check the graphics card power connectors.',
        },
      ],
    })
  })

  it('asks for a graphics card when neither part is selected', () => {
    expect(checkGpuPowerConnectors(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message: 'Select a graphics card to check its power connectors.',
        },
      ],
    })
  })

  it('reports a card that does not list power connectors', () => {
    expect(
      checkGpuPowerConnectors(
        { name: 'Unlisted GPU' },
        { name: 'Sample PSU', powerConnectors: { eightPin: 2, twelveVhpwr: 0 } },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message: 'Unlisted GPU does not list power connectors.',
        },
      ],
    })

    expect(
      checkGpuPowerConnectors(
        { name: 'Unlisted GPU', powerConnectors: null },
        plugs(2, 0),
      ).status,
    ).toBe('missing')
    expect(
      checkGpuPowerConnectors(
        { name: 'Unlisted GPU', powerConnectors: [] },
        plugs(2, 0),
      ).issues[0]?.message,
    ).toBe('Unlisted GPU does not list power connectors.')
  })

  it('reports a supply that does not list the connectors it provides', () => {
    expect(
      checkGpuPowerConnectors(eightPin(1, 'NVIDIA GeForce RTX 4060'), {
        name: 'Mystery PSU',
      }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message: 'Mystery PSU does not list the power connectors it provides.',
        },
      ],
    })

    expect(
      checkGpuPowerConnectors(eightPin(1), {
        name: 'Mystery PSU',
        powerConnectors: null,
      }).status,
    ).toBe('missing')
  })

  it('reports both parts when neither lists power connectors', () => {
    expect(
      checkGpuPowerConnectors(
        { name: 'Unlisted GPU' },
        { name: 'Mystery PSU' },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-connectors-missing',
          message:
            'Unlisted GPU does not list power connectors, and Mystery PSU does not list the power connectors it provides.',
        },
      ],
    })
  })

  it('treats an unusable connector count as missing data', () => {
    const supplyListed = {
      name: 'Sample PSU',
      powerConnectors: { eightPin: 2, twelveVhpwr: 0 },
    }

    expect(
      checkGpuPowerConnectors(
        {
          name: 'Bad count',
          powerConnectors: [{ eightPin: -1, twelveVhpwr: 0 }],
        },
        supplyListed,
      ).status,
    ).toBe('missing')
    expect(
      checkGpuPowerConnectors(
        {
          name: 'Fractional',
          powerConnectors: [{ eightPin: 1.5, twelveVhpwr: 0 }],
        },
        supplyListed,
      ).status,
    ).toBe('missing')
    expect(
      checkGpuPowerConnectors(
        {
          name: 'Half listed',
          powerConnectors: [{ eightPin: 1 }],
        },
        supplyListed,
      ).issues[0]?.message,
    ).toBe('Half listed does not list power connectors.')
    expect(
      checkGpuPowerConnectors(eightPin(1), {
        name: 'Half supply',
        powerConnectors: { eightPin: 2 },
      }).issues[0]?.message,
    ).toBe('Half supply does not list the power connectors it provides.')
  })

  it('ignores an incomplete alternative and still uses a complete one', () => {
    const cardWithGap = {
      name: 'Mixed card',
      powerConnectors: [
        { eightPin: 4, twelveVhpwr: null },
        { eightPin: 1, twelveVhpwr: 0 },
      ],
    }

    expect(checkGpuPowerConnectors(cardWithGap, plugs(1, 0))).toEqual({
      status: 'ok',
      issues: [],
    })

    const missed = checkGpuPowerConnectors(
      {
        name: 'Mixed card',
        powerConnectors: [
          { eightPin: 4 },
          { eightPin: 2, twelveVhpwr: 0 },
        ],
      },
      plugs(1, 0, 'Small supply'),
    )
    expect(missed.status).toBe('unsupported')
    expect(missed.issues[0]?.message).toBe(
      'Mixed card (2x 8-pin) does not fit Small supply (1x 8-pin).',
    )
  })
})

describe('checkCaseClearance', () => {
  const north = () => chassis(355, 170, 'Fractal Design North')

  it('accepts a graphics card and cooler that fit inside the case', () => {
    const result = checkCaseClearance(
      north(),
      card(115, 'NVIDIA GeForce RTX 4060', 240),
      tower(70, 'Noctua NH-L12S'),
    )

    expect(result).toEqual({
      gpuLength: 'ok',
      coolerHeight: 'ok',
      issues: [],
    })
  })

  it('accepts a card and cooler that match the case limits exactly', () => {
    const result = checkCaseClearance(
      north(),
      card(115, 'Sample GPU', 355),
      tower(170),
    )

    expect(result).toEqual({
      gpuLength: 'ok',
      coolerHeight: 'ok',
      issues: [],
    })
  })

  it('marks a graphics card too long and names both lengths', () => {
    const result = checkCaseClearance(
      chassis(330, 155, 'Cooler Master NR200P'),
      card(450, 'NVIDIA GeForce RTX 4090', 336),
      tower(70, 'Noctua NH-L12S'),
    )

    expect(result).toEqual({
      gpuLength: 'too-long',
      coolerHeight: 'ok',
      issues: [
        {
          code: 'gpu-too-long',
          message:
            'NVIDIA GeForce RTX 4090 (336mm) is longer than Cooler Master NR200P allows (330mm).',
        },
      ],
    })
  })

  it('marks a cooler too tall and names both heights', () => {
    const result = checkCaseClearance(
      chassis(330, 155, 'Cooler Master NR200P'),
      card(115, 'NVIDIA GeForce RTX 4060', 240),
      tower(165, 'Noctua NH-D15'),
    )

    expect(result).toEqual({
      gpuLength: 'ok',
      coolerHeight: 'too-tall',
      issues: [
        {
          code: 'cooler-too-tall',
          message:
            'Noctua NH-D15 (165mm) is taller than Cooler Master NR200P allows (155mm).',
        },
      ],
    })
  })

  it('reports both problems when the card is too long and the cooler is too tall', () => {
    const result = checkCaseClearance(
      chassis(270, 61, 'SilverStone SUGO SG13'),
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      tower(165, 'Noctua NH-D15'),
    )

    expect(result).toEqual({
      gpuLength: 'too-long',
      coolerHeight: 'too-tall',
      issues: [
        {
          code: 'gpu-too-long',
          message:
            'NVIDIA GeForce RTX 4090 (304mm) is longer than SilverStone SUGO SG13 allows (270mm).',
        },
        {
          code: 'cooler-too-tall',
          message:
            'Noctua NH-D15 (165mm) is taller than SilverStone SUGO SG13 allows (61mm).',
        },
      ],
    })
  })

  it('treats one millimetre over either limit as a miss', () => {
    const result = checkCaseClearance(
      chassis(330, 155),
      card(200, 'Sample GPU', 331),
      tower(156),
    )

    expect(result.gpuLength).toBe('too-long')
    expect(result.coolerHeight).toBe('too-tall')
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'gpu-too-long',
      'cooler-too-tall',
    ])
  })

  it('skips the graphics card check when no card is selected', () => {
    const result = checkCaseClearance(
      north(),
      null,
      tower(70, 'Noctua NH-L12S'),
    )

    expect(result).toEqual({
      gpuLength: 'skipped',
      coolerHeight: 'ok',
      issues: [],
    })
  })

  it('skips the graphics card check and still flags a cooler that is too tall', () => {
    const result = checkCaseClearance(
      chassis(330, 155, 'Cooler Master NR200P'),
      null,
      tower(165, 'Noctua NH-D15'),
    )

    expect(result.gpuLength).toBe('skipped')
    expect(result.coolerHeight).toBe('too-tall')
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'cooler-too-tall',
    ])
  })

  it('skips the cooler check when no cooler is selected', () => {
    const result = checkCaseClearance(
      chassis(270, 61, 'SilverStone SUGO SG13'),
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      null,
    )

    expect(result).toEqual({
      gpuLength: 'too-long',
      coolerHeight: 'skipped',
      issues: [
        {
          code: 'gpu-too-long',
          message:
            'NVIDIA GeForce RTX 4090 (304mm) is longer than SilverStone SUGO SG13 allows (270mm).',
        },
      ],
    })
  })

  it('skips both checks when no case is selected', () => {
    const result = checkCaseClearance(
      null,
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      tower(165, 'Noctua NH-D15'),
    )

    expect(result).toEqual({
      gpuLength: 'skipped',
      coolerHeight: 'skipped',
      issues: [
        {
          code: 'case-missing',
          message:
            'Select a case to check graphics card length and cooler height.',
        },
      ],
    })
  })

  it('skips both checks when the case has no card or cooler to compare', () => {
    expect(checkCaseClearance(north(), null, null)).toEqual({
      gpuLength: 'skipped',
      coolerHeight: 'skipped',
      issues: [],
    })
  })
})

describe('checkStorageInterface', () => {
  it('accepts an M.2 NVMe drive when the motherboard has an M.2 slot', () => {
    const result = checkStorageInterface(
      drive('M.2 NVMe', 'WD Black SN770 1TB'),
      board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4),
    )

    expect(result).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a SATA drive when the motherboard has a SATA port', () => {
    const result = checkStorageInterface(
      drive('SATA', 'Samsung 870 EVO 1TB'),
      board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6),
    )

    expect(result).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a drive when the motherboard has exactly one matching slot', () => {
    expect(
      checkStorageInterface(
        drive('M.2 NVMe'),
        board('AM5', 'Sample motherboard', 'DDR5', 1, 0),
      ).status,
    ).toBe('ok')
    expect(
      checkStorageInterface(
        drive('SATA'),
        board('AM5', 'Sample motherboard', 'DDR5', 0, 1),
      ).status,
    ).toBe('ok')
  })

  it('rejects an M.2 NVMe drive when the motherboard has no M.2 slots', () => {
    const result = checkStorageInterface(
      drive('M.2 NVMe', 'WD Black SN770 1TB'),
      board('AM5', 'Sample motherboard', 'DDR5', 0, 6),
    )

    expect(result).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'storage-unsupported',
          message:
            'WD Black SN770 1TB (M.2 NVMe) does not fit Sample motherboard (0 M.2 slots).',
        },
      ],
    })
  })

  it('rejects a SATA drive when the motherboard has no SATA ports', () => {
    const result = checkStorageInterface(
      drive('SATA', 'Samsung 870 EVO 1TB'),
      board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 0),
    )

    expect(result).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'storage-unsupported',
          message:
            'Samsung 870 EVO 1TB (SATA) does not fit ASUS TUF Gaming B650-PLUS (0 SATA ports).',
        },
      ],
    })
  })

  it('reports a missing drive when none is selected', () => {
    const result = checkStorageInterface(
      null,
      board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4),
    )

    expect(result).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'storage-missing',
          message:
            'Select a drive to check its interface against the motherboard.',
        },
      ],
    })
  })
})

describe('checkMotherboardFormFactor', () => {
  const b650 = () =>
    board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4, 'ATX')
  const north = () =>
    chassis(355, 170, 'Fractal Design North', [
      'ATX',
      'Micro-ATX',
      'Mini-ITX',
    ])
  const miniCase = () =>
    chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX'])

  it('accepts a board whose size the case lists', () => {
    expect(checkMotherboardFormFactor(b650(), north())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a board when the case lists only that size', () => {
    const mini = board(
      'AM5',
      'ASUS ROG Strix B650E-I',
      'DDR5',
      2,
      4,
      'Mini-ITX',
    )

    expect(checkMotherboardFormFactor(mini, miniCase())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts every listed size, including ones smaller than the largest', () => {
    const sizes = ['ATX', 'Micro-ATX', 'Mini-ITX'] as const
    const pcCase = chassis(355, 170, 'Full tower', sizes)

    for (const formFactor of sizes) {
      expect(
        checkMotherboardFormFactor(
          board('AM5', 'Sample motherboard', 'DDR5', 2, 4, formFactor),
          pcCase,
        ).status,
      ).toBe('ok')
    }
  })

  it('rejects a larger board the case does not list and names both sizes', () => {
    expect(checkMotherboardFormFactor(b650(), miniCase())).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'form-factor-unsupported',
          message:
            'ASUS TUF Gaming B650-PLUS (ATX) does not fit Cooler Master NR200P (Mini-ITX).',
        },
      ],
    })
  })

  it('rejects a smaller board when that size is not on the case list', () => {
    expect(
      checkMotherboardFormFactor(
        board('AM5', 'Mini board', 'DDR5', 1, 2, 'Mini-ITX'),
        chassis(300, 160, 'ATX only', ['ATX']),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'form-factor-unsupported',
          message: 'Mini board (Mini-ITX) does not fit ATX only (ATX).',
        },
      ],
    })
  })

  it('rejects Micro-ATX when the case lists the sizes on either side of it', () => {
    expect(
      checkMotherboardFormFactor(
        board('AM5', 'M-ATX board', 'DDR5', 2, 4, 'Micro-ATX'),
        chassis(300, 160, 'Skipped middle', ['ATX', 'Mini-ITX']),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'form-factor-unsupported',
          message:
            'M-ATX board (Micro-ATX) does not fit Skipped middle (ATX, Mini-ITX).',
        },
      ],
    })
  })

  it('asks for a case when none is selected', () => {
    expect(checkMotherboardFormFactor(b650(), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message: 'Select a case to check the motherboard form factor.',
        },
      ],
    })
  })

  it('reports a motherboard that does not list a form factor', () => {
    expect(
      checkMotherboardFormFactor({ name: 'Unlisted board' }, north()),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message: 'Unlisted board does not list a form factor.',
        },
      ],
    })

    expect(
      checkMotherboardFormFactor(
        { name: 'Unlisted board', formFactor: null },
        north(),
      ).status,
    ).toBe('missing')
  })

  it('reports a case that does not list the sizes it supports', () => {
    expect(
      checkMotherboardFormFactor(b650(), chassis(355, 170, 'Mystery case', [])),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message:
            'Mystery case does not list the motherboard sizes it supports.',
        },
      ],
    })

    expect(
      checkMotherboardFormFactor(b650(), { name: 'Mystery case' }).issues[0]
        ?.message,
    ).toBe('Mystery case does not list the motherboard sizes it supports.')
  })

  it('reports both parts when neither lists a size', () => {
    expect(
      checkMotherboardFormFactor(
        { name: 'Unlisted board' },
        { name: 'Mystery case', supportedFormFactors: [] },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message:
            'Unlisted board does not list a form factor, and Mystery case does not list the motherboard sizes it supports.',
        },
      ],
    })
  })

  it('treats an unrecognized size as missing data', () => {
    expect(
      checkMotherboardFormFactor(
        { name: 'Odd board', formFactor: 'E-ATX' as 'ATX' },
        north(),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message: 'Odd board does not list a form factor.',
        },
      ],
    })

    expect(
      checkMotherboardFormFactor(b650(), {
        name: 'Odd case',
        supportedFormFactors: ['E-ATX' as 'ATX'],
      }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message:
            'Odd case does not list the motherboard sizes it supports.',
        },
      ],
    })
  })
})

describe('checkPsuFormFactor', () => {
  const atx = (name = 'Corsair CX550') =>
    supply(550, name, { eightPin: 2, twelveVhpwr: 0 }, 'ATX')
  const sfx = (name = 'Corsair SF750') =>
    supply(750, name, { eightPin: 4, twelveVhpwr: 0 }, 'SFX')
  const sfxl = (name = 'SFX-L supply') =>
    supply(700, name, { eightPin: 2, twelveVhpwr: 0 }, 'SFX-L')
  const north = () =>
    chassis(
      355,
      170,
      'Fractal Design North',
      ['ATX', 'Micro-ATX', 'Mini-ITX'],
      ['ATX'],
    )
  const nr200 = () =>
    chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX'], ['SFX', 'SFX-L'])
  const sg13 = () =>
    chassis(270, 61, 'SilverStone SUGO SG13', ['Mini-ITX'], ['ATX', 'SFX'])

  it('accepts a supply whose size the case lists', () => {
    expect(checkPsuFormFactor(atx(), north())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a supply when the case lists only that size', () => {
    expect(
      checkPsuFormFactor(
        sfx(),
        chassis(330, 155, 'SFX only', ['Mini-ITX'], ['SFX']),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts every listed size', () => {
    const sizes = ['ATX', 'SFX', 'SFX-L'] as const
    const pcCase = chassis(355, 170, 'Any supply', ['ATX'], sizes)

    for (const formFactor of sizes) {
      expect(
        checkPsuFormFactor(
          supply(650, 'Sample PSU', { eightPin: 2, twelveVhpwr: 0 }, formFactor),
          pcCase,
        ).status,
      ).toBe('ok')
    }
  })

  it('accepts ATX and SFX when the case lists both', () => {
    expect(checkPsuFormFactor(atx(), sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkPsuFormFactor(sfx(), sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('rejects an ATX supply the case does not list and names both sizes', () => {
    expect(checkPsuFormFactor(atx(), nr200())).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'psu-form-factor-unsupported',
          message:
            'Corsair CX550 (ATX) does not fit Cooler Master NR200P (SFX, SFX-L).',
        },
      ],
    })
  })

  it('does not treat SFX-L as a fit for a case that lists only SFX', () => {
    expect(
      checkPsuFormFactor(
        sfxl(),
        chassis(200, 70, 'SFX only', ['Mini-ITX'], ['SFX']),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'psu-form-factor-unsupported',
          message: 'SFX-L supply (SFX-L) does not fit SFX only (SFX).',
        },
      ],
    })
  })

  it('does not treat SFX as a fit for a case that lists only SFX-L', () => {
    expect(
      checkPsuFormFactor(
        sfx(),
        chassis(200, 70, 'SFX-L only', ['Mini-ITX'], ['SFX-L']),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'psu-form-factor-unsupported',
          message: 'Corsair SF750 (SFX) does not fit SFX-L only (SFX-L).',
        },
      ],
    })
  })

  it('rejects an SFX supply when the case lists only ATX', () => {
    expect(checkPsuFormFactor(sfx(), north())).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'psu-form-factor-unsupported',
          message: 'Corsair SF750 (SFX) does not fit Fractal Design North (ATX).',
        },
      ],
    })
  })

  it('asks for a power supply when none is selected', () => {
    expect(checkPsuFormFactor(null, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Select a power supply to check its form factor.',
        },
      ],
    })
  })

  it('asks for a case when none is selected', () => {
    expect(checkPsuFormFactor(atx(), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Select a case to check the power supply form factor.',
        },
      ],
    })
  })

  it('asks for a power supply when neither part is selected', () => {
    expect(checkPsuFormFactor(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Select a power supply to check its form factor.',
        },
      ],
    })
  })

  it('reports a supply that does not list a form factor', () => {
    expect(checkPsuFormFactor({ name: 'Unlisted supply' }, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Unlisted supply does not list a form factor.',
        },
      ],
    })

    expect(
      checkPsuFormFactor(
        { name: 'Unlisted supply', formFactor: null },
        north(),
      ).status,
    ).toBe('missing')
  })

  it('reports a case that does not list the power supply sizes it supports', () => {
    expect(
      checkPsuFormFactor(atx(), chassis(355, 170, 'Mystery case', ['ATX'], [])),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message:
            'Mystery case does not list the power supply sizes it supports.',
        },
      ],
    })

    expect(
      checkPsuFormFactor(atx(), { name: 'Mystery case' }).issues[0]?.message,
    ).toBe('Mystery case does not list the power supply sizes it supports.')
  })

  it('reports both parts when neither lists a size', () => {
    expect(
      checkPsuFormFactor(
        { name: 'Unlisted supply' },
        { name: 'Mystery case', supportedPsuFormFactors: [] },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message:
            'Unlisted supply does not list a form factor, and Mystery case does not list the power supply sizes it supports.',
        },
      ],
    })
  })

  it('treats an unrecognized size as missing data', () => {
    expect(
      checkPsuFormFactor(
        { name: 'Odd supply', formFactor: 'TFX' as 'ATX' },
        north(),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Odd supply does not list a form factor.',
        },
      ],
    })

    expect(
      checkPsuFormFactor(atx(), {
        name: 'Odd case',
        supportedPsuFormFactors: ['TFX' as 'ATX'],
      }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-form-factor-missing',
          message: 'Odd case does not list the power supply sizes it supports.',
        },
      ],
    })
  })

  it('ignores an unrecognized size and still uses a listed one', () => {
    expect(
      checkPsuFormFactor(atx(), {
        name: 'Mixed case',
        supportedPsuFormFactors: ['TFX' as 'ATX', 'ATX'],
      }),
    ).toEqual({ status: 'ok', issues: [] })

    const missed = checkPsuFormFactor(sfx(), {
      name: 'Mixed case',
      supportedPsuFormFactors: ['TFX' as 'ATX', 'ATX'],
    })
    expect(missed.status).toBe('unsupported')
    expect(missed.issues[0]?.message).toBe(
      'Corsair SF750 (SFX) does not fit Mixed case (ATX).',
    )
  })
})

describe('checkRadiatorSize', () => {
  const north = () =>
    chassis(
      355,
      170,
      'Fractal Design North',
      ['ATX', 'Micro-ATX', 'Mini-ITX'],
      ['ATX'],
      [120, 140, 240, 280, 360],
    )
  const h510 = () =>
    chassis(
      381,
      165,
      'NZXT H510',
      ['ATX', 'Micro-ATX', 'Mini-ITX'],
      ['ATX'],
      [120, 140, 240, 280],
    )

  it('accepts a 360mm cooler when the case lists 360', () => {
    expect(
      checkRadiatorSize(liquid(360, 'Arctic Liquid Freezer III 360'), north()),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a cooler when the case lists only that size', () => {
    expect(
      checkRadiatorSize(
        liquid(360, 'Arctic Liquid Freezer III 360'),
        chassis(355, 170, '360 only', ['ATX'], ['ATX'], [360]),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts every listed size', () => {
    const sizes = [120, 140, 240, 280, 360, 420] as const
    const pcCase = chassis(400, 170, 'Any radiator', ['ATX'], ['ATX'], sizes)

    for (const radiatorMm of sizes) {
      expect(checkRadiatorSize(liquid(radiatorMm), pcCase).status).toBe('ok')
    }
  })

  it('accepts 240mm and 360mm when the case lists both', () => {
    const pcCase = chassis(355, 170, 'Mid tower', ['ATX'], ['ATX'], [240, 360])

    expect(checkRadiatorSize(liquid(240), pcCase)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkRadiatorSize(liquid(360), pcCase)).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('rejects a 360mm cooler the case does not list and names both sizes', () => {
    expect(
      checkRadiatorSize(liquid(360, 'Arctic Liquid Freezer III 360'), h510()),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'radiator-unsupported',
          message:
            'Arctic Liquid Freezer III 360 (360mm) does not fit NZXT H510 (120mm, 140mm, 240mm, 280mm).',
        },
      ],
    })
  })

  it('does not treat a smaller radiator as a fit for a larger size', () => {
    expect(
      checkRadiatorSize(
        liquid(240, 'Arctic Liquid Freezer III 240'),
        chassis(355, 170, '360 only', ['ATX'], ['ATX'], [360]),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'radiator-unsupported',
          message:
            'Arctic Liquid Freezer III 240 (240mm) does not fit 360 only (360mm).',
        },
      ],
    })
  })

  it('does not treat 280mm as a fit for 240mm and 360mm', () => {
    expect(
      checkRadiatorSize(
        liquid(280, '280mm liquid cooler'),
        chassis(355, 170, '120mm fans', ['ATX'], ['ATX'], [240, 360]),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'radiator-unsupported',
          message:
            '280mm liquid cooler (280mm) does not fit 120mm fans (240mm, 360mm).',
        },
      ],
    })
  })

  it('skips an air cooler', () => {
    expect(
      checkRadiatorSize(tower(165, 'Noctua NH-D15'), h510()),
    ).toEqual({ status: 'skipped', issues: [] })
    expect(checkRadiatorSize(tower(165, 'Noctua NH-D15'), null)).toEqual({
      status: 'skipped',
      issues: [],
    })
    expect(
      checkRadiatorSize(tower(70, 'Noctua NH-L12S'), {
        name: 'Mystery case',
        supportedRadiatorsMm: [],
      }),
    ).toEqual({ status: 'skipped', issues: [] })
  })

  it('skips an air cooler even when a radiator size is also present', () => {
    expect(
      checkRadiatorSize(
        { name: 'Noctua NH-D15', cooling: 'air', radiatorMm: 360 },
        h510(),
      ),
    ).toEqual({ status: 'skipped', issues: [] })
  })

  it('asks for a CPU cooler when none is selected', () => {
    expect(checkRadiatorSize(null, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Select a CPU cooler to check the radiator size.',
        },
      ],
    })
  })

  it('asks for a case when a liquid cooler is selected and no case is', () => {
    expect(checkRadiatorSize(liquid(360, 'Arctic Liquid Freezer III 360'), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Select a case to check the radiator size.',
        },
      ],
    })
  })

  it('asks for a CPU cooler when neither part is selected', () => {
    expect(checkRadiatorSize(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Select a CPU cooler to check the radiator size.',
        },
      ],
    })
  })

  it('reports a liquid cooler that does not list a radiator size', () => {
    expect(
      checkRadiatorSize(
        { name: 'Unlisted liquid cooler', cooling: 'liquid' },
        north(),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Unlisted liquid cooler does not list a radiator size.',
        },
      ],
    })

    expect(
      checkRadiatorSize(
        { name: 'Unlisted liquid cooler', cooling: 'liquid', radiatorMm: null },
        north(),
      ).status,
    ).toBe('missing')
  })

  it('reports a cooler that does not say it is air or list a radiator size', () => {
    expect(checkRadiatorSize({ name: 'Mystery cooler' }, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Mystery cooler does not list a radiator size.',
        },
      ],
    })
  })

  it('reports a case that does not list the radiator sizes it supports', () => {
    expect(
      checkRadiatorSize(
        liquid(360, 'Arctic Liquid Freezer III 360'),
        chassis(355, 170, 'Mystery case', ['ATX'], ['ATX'], []),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message:
            'Mystery case does not list the radiator sizes it supports.',
        },
      ],
    })

    expect(
      checkRadiatorSize(liquid(360), { name: 'Mystery case' }).issues[0]
        ?.message,
    ).toBe('Mystery case does not list the radiator sizes it supports.')
  })

  it('reports both parts when neither lists a radiator size', () => {
    expect(
      checkRadiatorSize(
        { name: 'Mystery cooler' },
        { name: 'Mystery case', supportedRadiatorsMm: [] },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message:
            'Mystery cooler does not list a radiator size, and Mystery case does not list the radiator sizes it supports.',
        },
      ],
    })
  })

  it('treats an unrecognized size as missing data', () => {
    expect(
      checkRadiatorSize(
        { name: 'Odd cooler', cooling: 'liquid', radiatorMm: 300 },
        north(),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Odd cooler does not list a radiator size.',
        },
      ],
    })

    expect(
      checkRadiatorSize(liquid(360, 'Arctic Liquid Freezer III 360'), {
        name: 'Odd case',
        supportedRadiatorsMm: [300],
      }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'radiator-missing',
          message: 'Odd case does not list the radiator sizes it supports.',
        },
      ],
    })
  })

  it('ignores an unrecognized size and still uses a listed one', () => {
    expect(
      checkRadiatorSize(liquid(360, 'Arctic Liquid Freezer III 360'), {
        name: 'Mixed case',
        supportedRadiatorsMm: [300, 360],
      }),
    ).toEqual({ status: 'ok', issues: [] })

    const missed = checkRadiatorSize(liquid(240, 'Arctic Liquid Freezer III 240'), {
      name: 'Mixed case',
      supportedRadiatorsMm: [300, 360],
    })
    expect(missed.status).toBe('unsupported')
    expect(missed.issues[0]?.message).toBe(
      'Arctic Liquid Freezer III 240 (240mm) does not fit Mixed case (360mm).',
    )
  })
})

describe('sample catalog', () => {
  it('offers a motherboard for every CPU socket', () => {
    for (const part of cpus) {
      expect(motherboards.some((board) => board.socket === part.socket)).toBe(
        true,
      )
    }
  })

  it('includes DDR4 and DDR5 memory and a motherboard for each', () => {
    const types = ['DDR4', 'DDR5'] as const

    for (const memoryType of types) {
      expect(memory.some((part) => part.memoryType === memoryType)).toBe(true)
      expect(
        motherboards.some((part) => part.memoryType === memoryType),
      ).toBe(true)
    }
  })

  it('records a TDP on every CPU and wattage on every GPU and supply', () => {
    for (const part of cpus) {
      expect(part.tdpWatts).toBeGreaterThan(0)
    }
    expect(gpus.length).toBeGreaterThan(0)
    for (const part of gpus) {
      expect(part.boardPowerWatts).toBeGreaterThan(0)
    }
    expect(psus.length).toBeGreaterThan(0)
    for (const part of psus) {
      expect(part.wattage).toBeGreaterThan(0)
    }
  })

  it('includes a supply that is ok, tight, and insufficient for a high draw', () => {
    const part = cpus.find((item) => item.id === 'cpu-7600')
    const highDraw = gpus.find((item) => item.id === 'gpu-4090')
    if (!part || !highDraw) {
      throw new Error('expected the Ryzen 5 7600 and RTX 4090 in the catalog')
    }

    const statuses = new Set(
      psus.map((item) => checkPowerSupply(part, highDraw, item).status),
    )

    expect(statuses.has('ok')).toBe(true)
    expect(statuses.has('tight')).toBe(true)
    expect(statuses.has('insufficient')).toBe(true)
  })

  it('records a length on every graphics card and limits on every case and cooler', () => {
    for (const part of gpus) {
      expect(part.lengthMm).toBeGreaterThan(0)
    }
    expect(coolers.length).toBeGreaterThan(0)
    for (const part of coolers) {
      expect(part.heightMm).toBeGreaterThan(0)
    }
    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(part.maxGpuLengthMm).toBeGreaterThan(0)
      expect(part.maxCoolerHeightMm).toBeGreaterThan(0)
    }
  })

  it('includes a case that fits, one the card is too long for, and one the cooler is too tall for', () => {
    const cardPart = gpus.find((item) => item.id === 'gpu-4090')
    const cooler = coolers.find((item) => item.id === 'cooler-nhd15')
    if (!cardPart || !cooler) {
      throw new Error('expected the RTX 4090 and NH-D15 in the catalog')
    }

    const results = cases.map((item) =>
      checkCaseClearance(item, cardPart, cooler),
    )

    expect(
      results.some(
        (result) => result.gpuLength === 'ok' && result.coolerHeight === 'ok',
      ),
    ).toBe(true)
    expect(results.some((result) => result.gpuLength === 'too-long')).toBe(true)
    expect(
      results.some(
        (result) =>
          result.coolerHeight === 'too-tall' && result.gpuLength === 'ok',
      ),
    ).toBe(true)
  })

  it('records an interface on every drive and slot counts on every motherboard', () => {
    const interfaces = ['M.2 NVMe', 'SATA'] as const

    expect(storage.length).toBeGreaterThan(0)
    for (const part of storage) {
      expect(interfaces).toContain(part.interface)
    }
    for (const storageInterface of interfaces) {
      expect(storage.some((part) => part.interface === storageInterface)).toBe(
        true,
      )
    }

    for (const part of motherboards) {
      expect(Number.isInteger(part.m2Slots)).toBe(true)
      expect(Number.isInteger(part.sataPorts)).toBe(true)
      expect(part.m2Slots).toBeGreaterThan(0)
      expect(part.sataPorts).toBeGreaterThan(0)
    }
  })

  it('records a form factor on every motherboard and supported sizes on every case', () => {
    const sizes = ['ATX', 'Micro-ATX', 'Mini-ITX'] as const

    expect(motherboards.length).toBeGreaterThan(0)
    for (const part of motherboards) {
      expect(sizes).toContain(part.formFactor)
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(part.supportedFormFactors.length).toBeGreaterThan(0)
      for (const size of part.supportedFormFactors) {
        expect(sizes).toContain(size)
      }
    }
  })

  it('includes a case that fits each sample board and a case that does not', () => {
    for (const part of motherboards) {
      const results = cases.map((pcCase) =>
        checkMotherboardFormFactor(part, pcCase),
      )

      expect(results.some((result) => result.status === 'ok')).toBe(true)
      expect(results.some((result) => result.status === 'unsupported')).toBe(
        true,
      )
    }
  })

  it('records module counts and capacity on every kit, and slots and a maximum on every board', () => {
    expect(memory.length).toBeGreaterThan(0)
    for (const part of memory) {
      expect(Number.isInteger(part.modules)).toBe(true)
      expect(part.modules).toBeGreaterThan(0)
      expect(part.capacityGb).toBeGreaterThan(0)
    }

    for (const part of motherboards) {
      expect(Number.isInteger(part.dimmSlots)).toBe(true)
      expect(part.dimmSlots).toBeGreaterThan(0)
      expect(part.maxMemoryGb).toBeGreaterThan(0)
    }
  })

  it('includes a kit that fits, one with too many modules, and one over the maximum', () => {
    const compact = motherboards.find((part) => part.id === 'board-b650m')
    const full = motherboards.find((part) => part.id === 'board-b650')
    const pair = memory.find((part) => part.id === 'mem-ddr5-6000')
    const four = memory.find((part) => part.id === 'mem-ddr5-64')
    const large = memory.find((part) => part.id === 'mem-ddr5-128')
    if (!compact || !full || !pair || !four || !large) {
      throw new Error('expected the memory capacity sample parts')
    }

    expect(checkMemoryCapacity(pair, compact)).toEqual({
      status: 'ok',
      moduleCount: 'ok',
      capacity: 'ok',
      issues: [],
    })
    expect(checkMemoryCapacity(four, full).status).toBe('ok')
    expect(checkMemoryCapacity(large, full).status).toBe('ok')

    const tooMany = checkMemoryCapacity(four, compact)
    expect(tooMany.status).toBe('unsupported')
    expect(tooMany.moduleCount).toBe('too-many')
    expect(tooMany.capacity).toBe('ok')

    const over = checkMemoryCapacity(large, compact)
    expect(over.status).toBe('unsupported')
    expect(over.moduleCount).toBe('ok')
    expect(over.capacity).toBe('over')
  })

  it('records the sockets every cooler supports', () => {
    const sockets = ['AM4', 'AM5', 'LGA1700', 'LGA1851'] as const

    expect(coolers.length).toBeGreaterThan(0)
    for (const part of coolers) {
      expect(part.sockets.length).toBeGreaterThan(0)
      for (const socket of part.sockets) {
        expect(sockets).toContain(socket)
      }
    }
  })

  it('includes a cooler that fits each sample CPU and one an Intel CPU does not', () => {
    for (const part of cpus) {
      expect(
        coolers.some((cooler) => checkCoolerSocket(cooler, part).status === 'ok'),
      ).toBe(true)
    }

    const intel = cpus.find((part) => part.id === 'cpu-14600k')
    const ryzen = cpus.find((part) => part.id === 'cpu-7600')
    const amdCooler = coolers.find((part) => part.id === 'cooler-l9a')
    const lowProfile = coolers.find((part) => part.id === 'cooler-l12s')
    if (!intel || !ryzen || !amdCooler || !lowProfile) {
      throw new Error('expected the sample CPUs and coolers')
    }

    expect(checkCoolerSocket(lowProfile, ryzen)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkCoolerSocket(amdCooler, ryzen).status).toBe('ok')

    const mismatch = checkCoolerSocket(amdCooler, intel)
    expect(mismatch.status).toBe('unsupported')
    expect(mismatch.issues.map((issue) => issue.code)).toEqual([
      'cooler-socket-unsupported',
    ])
  })

  it('records a rated TDP on every cooler', () => {
    expect(coolers.length).toBeGreaterThan(0)
    for (const part of coolers) {
      expect(part.ratedTdpWatts).toBeGreaterThan(0)
    }
  })

  it('includes a cooler that covers each sample CPU and low-profile coolers that do not', () => {
    for (const part of cpus) {
      expect(
        coolers.some((cooler) => checkCoolerTdp(cooler, part).status === 'ok'),
      ).toBe(true)
    }

    const ryzen = cpus.find((part) => part.id === 'cpu-7600')
    const zen3 = cpus.find((part) => part.id === 'cpu-5800x')
    const intel = cpus.find((part) => part.id === 'cpu-14600k')
    const low = coolers.find((part) => part.id === 'cooler-l9a')
    const compact = coolers.find((part) => part.id === 'cooler-l12s')
    const towerCooler = coolers.find((part) => part.id === 'cooler-nhd15')
    if (!ryzen || !zen3 || !intel || !low || !compact || !towerCooler) {
      throw new Error('expected the sample CPUs and coolers')
    }

    expect(checkCoolerTdp(low, ryzen)).toEqual({ status: 'ok', issues: [] })
    expect(checkCoolerTdp(compact, ryzen).status).toBe('ok')
    expect(checkCoolerTdp(towerCooler, intel).status).toBe('ok')
    expect(checkCoolerTdp(towerCooler, zen3).status).toBe('ok')

    const shortLow = checkCoolerTdp(low, intel)
    expect(shortLow.status).toBe('insufficient')
    expect(shortLow.issues.map((issue) => issue.code)).toEqual([
      'cooler-tdp-insufficient',
    ])
    expect(checkCoolerTdp(low, zen3).status).toBe('insufficient')
    expect(checkCoolerTdp(compact, zen3).status).toBe('insufficient')
    expect(checkCoolerTdp(compact, intel).status).toBe('insufficient')
  })

  it('pairs every sample drive with a motherboard that supports it', () => {
    for (const part of storage) {
      expect(
        motherboards.some(
          (item) => checkStorageInterface(part, item).status === 'ok',
        ),
      ).toBe(true)
    }
  })

  it('records power connectors on every graphics card and supply', () => {
    expect(gpus.length).toBeGreaterThan(0)
    for (const part of gpus) {
      expect(part.powerConnectors.length).toBeGreaterThan(0)
      for (const set of part.powerConnectors) {
        expect(Number.isInteger(set.eightPin)).toBe(true)
        expect(set.eightPin).toBeGreaterThanOrEqual(0)
        expect(Number.isInteger(set.twelveVhpwr)).toBe(true)
        expect(set.twelveVhpwr).toBeGreaterThanOrEqual(0)
      }
    }

    expect(psus.length).toBeGreaterThan(0)
    for (const part of psus) {
      expect(Number.isInteger(part.powerConnectors.eightPin)).toBe(true)
      expect(part.powerConnectors.eightPin).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(part.powerConnectors.twelveVhpwr)).toBe(true)
      expect(part.powerConnectors.twelveVhpwr).toBeGreaterThanOrEqual(0)
    }
  })

  it('includes a supply that fits each sample card and one the RTX 4090 does not', () => {
    for (const part of gpus) {
      expect(
        psus.some((item) => checkGpuPowerConnectors(part, item).status === 'ok'),
      ).toBe(true)
    }

    const card4060 = gpus.find((part) => part.id === 'gpu-4060')
    const card4070 = gpus.find((part) => part.id === 'gpu-4070')
    const xt = gpus.find((part) => part.id === 'gpu-7800xt')
    const card4090 = gpus.find((part) => part.id === 'gpu-4090')
    const cx550 = psus.find((part) => part.id === 'psu-550')
    const rm650 = psus.find((part) => part.id === 'psu-650')
    const straight = psus.find((part) => part.id === 'psu-1000')
    if (!card4060 || !card4070 || !xt || !card4090 || !cx550 || !rm650 || !straight) {
      throw new Error('expected the sample graphics cards and supplies')
    }

    expect(checkGpuPowerConnectors(card4060, cx550)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuPowerConnectors(xt, cx550)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuPowerConnectors(card4070, cx550).status).toBe('ok')
    expect(checkGpuPowerConnectors(card4070, straight).status).toBe('ok')
    expect(checkGpuPowerConnectors(card4090, rm650).status).toBe('ok')
    expect(checkGpuPowerConnectors(card4090, straight).status).toBe('ok')

    const mismatch = checkGpuPowerConnectors(card4090, cx550)
    expect(mismatch.status).toBe('unsupported')
    expect(mismatch.issues.map((issue) => issue.code)).toEqual([
      'gpu-connectors-insufficient',
    ])
  })

  it('records a form factor on every supply and supported power supply sizes on every case', () => {
    const sizes = ['ATX', 'SFX', 'SFX-L'] as const

    expect(psus.length).toBeGreaterThan(0)
    for (const part of psus) {
      expect(sizes).toContain(part.formFactor)
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(part.supportedPsuFormFactors.length).toBeGreaterThan(0)
      for (const size of part.supportedPsuFormFactors) {
        expect(sizes).toContain(size)
      }
    }
  })

  it('includes a case that fits each sample supply and a case that does not', () => {
    for (const part of psus) {
      const results = cases.map((pcCase) => checkPsuFormFactor(part, pcCase))

      expect(results.some((result) => result.status === 'ok')).toBe(true)
      expect(results.some((result) => result.status === 'unsupported')).toBe(
        true,
      )
    }
  })

  it('fits ATX supplies in the North and the SF750 in the NR200P', () => {
    const cx550 = psus.find((part) => part.id === 'psu-550')
    const sf750 = psus.find((part) => part.id === 'psu-sf750')
    const pcNorth = cases.find((part) => part.id === 'case-north')
    const pcNr200 = cases.find((part) => part.id === 'case-nr200')
    const pcSg13 = cases.find((part) => part.id === 'case-sg13')
    if (!cx550 || !sf750 || !pcNorth || !pcNr200 || !pcSg13) {
      throw new Error('expected the sample supplies and cases')
    }

    expect(checkPsuFormFactor(cx550, pcNorth)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkPsuFormFactor(cx550, pcSg13).status).toBe('ok')
    expect(checkPsuFormFactor(sf750, pcNr200).status).toBe('ok')
    expect(checkPsuFormFactor(sf750, pcSg13).status).toBe('ok')

    const atxInSff = checkPsuFormFactor(cx550, pcNr200)
    expect(atxInSff.status).toBe('unsupported')
    expect(atxInSff.issues.map((issue) => issue.code)).toEqual([
      'psu-form-factor-unsupported',
    ])

    const sfxInAtx = checkPsuFormFactor(sf750, pcNorth)
    expect(sfxInAtx.status).toBe('unsupported')
    expect(sfxInAtx.issues.map((issue) => issue.code)).toEqual([
      'psu-form-factor-unsupported',
    ])
  })

  it('records air or liquid on every cooler and radiator sizes on every case', () => {
    const sizes = [120, 140, 240, 280, 360, 420] as const

    expect(coolers.some((part) => part.cooling === 'air')).toBe(true)
    expect(coolers.some((part) => part.cooling === 'liquid')).toBe(true)
    for (const part of coolers) {
      if (part.cooling === 'air') {
        expect('radiatorMm' in part).toBe(false)
      } else {
        expect(sizes).toContain(part.radiatorMm)
      }
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(part.supportedRadiatorsMm.length).toBeGreaterThan(0)
      for (const size of part.supportedRadiatorsMm) {
        expect(sizes).toContain(size)
      }
    }
  })

  it('fits a 360mm cooler in the North and rejects it in the H510', () => {
    const aio = coolers.find((part) => part.id === 'cooler-lf360')
    const compact = coolers.find((part) => part.id === 'cooler-lf240')
    const small = coolers.find((part) => part.id === 'cooler-ml120')
    const air = coolers.find((part) => part.id === 'cooler-nhd15')
    const pcNorth = cases.find((part) => part.id === 'case-north')
    const lancool = cases.find((part) => part.id === 'case-lancool')
    const h510 = cases.find((part) => part.id === 'case-h510')
    const nr200 = cases.find((part) => part.id === 'case-nr200')
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (
      !aio ||
      !compact ||
      !small ||
      !air ||
      !pcNorth ||
      !lancool ||
      !h510 ||
      !nr200 ||
      !sg13
    ) {
      throw new Error('expected the sample coolers and cases')
    }

    expect(checkRadiatorSize(aio, pcNorth)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkRadiatorSize(aio, lancool).status).toBe('ok')
    expect(checkRadiatorSize(compact, h510).status).toBe('ok')
    expect(checkRadiatorSize(compact, nr200).status).toBe('ok')
    expect(checkRadiatorSize(small, sg13).status).toBe('ok')

    const tooBig = checkRadiatorSize(aio, h510)
    expect(tooBig.status).toBe('unsupported')
    expect(tooBig.issues.map((issue) => issue.code)).toEqual([
      'radiator-unsupported',
    ])
    expect(checkRadiatorSize(aio, nr200).status).toBe('unsupported')
    expect(checkRadiatorSize(aio, sg13).status).toBe('unsupported')
    expect(checkRadiatorSize(compact, sg13).status).toBe('unsupported')

    for (const pcCase of cases) {
      expect(checkRadiatorSize(air, pcCase)).toEqual({
        status: 'skipped',
        issues: [],
      })
    }
  })

  it('records integrated graphics on every processor', () => {
    expect(cpus.length).toBeGreaterThan(0)
    for (const part of cpus) {
      expect(typeof part.integratedGraphics).toBe('boolean')
    }
  })

  it('flags sample processors that need a graphics card and accepts the ones with integrated graphics', () => {
    const ryzen = cpus.find((part) => part.id === 'cpu-7600')
    const zen3 = cpus.find((part) => part.id === 'cpu-5800x')
    const intel = cpus.find((part) => part.id === 'cpu-14600k')
    const intelF = cpus.find((part) => part.id === 'cpu-14600kf')
    const ultra = cpus.find((part) => part.id === 'cpu-265k')
    const gpu = gpus.find((part) => part.id === 'gpu-4060')
    if (!ryzen || !zen3 || !intel || !intelF || !ultra || !gpu) {
      throw new Error('expected the sample processors and a graphics card')
    }

    expect(ryzen.integratedGraphics).toBe(true)
    expect(intel.integratedGraphics).toBe(true)
    expect(ultra.integratedGraphics).toBe(true)
    expect(zen3.integratedGraphics).toBe(false)
    expect(intelF.integratedGraphics).toBe(false)

    expect(checkDisplayOutput(ryzen, null)).toEqual({ status: 'ok', issues: [] })
    expect(checkDisplayOutput(intel, null).status).toBe('ok')
    expect(checkDisplayOutput(ultra, null).status).toBe('ok')

    const zen3Bare = checkDisplayOutput(zen3, null)
    expect(zen3Bare.status).toBe('no-output')
    expect(zen3Bare.issues.map((issue) => issue.code)).toEqual([
      'no-display-output',
    ])
    expect(checkDisplayOutput(intelF, null).status).toBe('no-output')

    expect(checkDisplayOutput(zen3, gpu)).toEqual({ status: 'ok', issues: [] })
    expect(checkDisplayOutput(intelF, gpu).status).toBe('ok')
    expect(checkDisplayOutput(ryzen, gpu).status).toBe('ok')
  })

  it('records a rated speed on every kit and a maximum on every board and processor', () => {
    for (const part of memory) {
      expect(Number.isInteger(part.speedMt)).toBe(true)
      expect(part.speedMt).toBeGreaterThan(0)
    }
    for (const part of motherboards) {
      expect(Number.isInteger(part.maxMemorySpeedMt)).toBe(true)
      expect(part.maxMemorySpeedMt).toBeGreaterThan(0)
    }
    for (const part of cpus) {
      expect(Number.isInteger(part.maxMemorySpeedMt)).toBe(true)
      expect(part.maxMemorySpeedMt).toBeGreaterThan(0)
    }
  })

  it('includes a kit faster than supported, one that matches, and one that is slower', () => {
    const kit6000 = memory.find((part) => part.id === 'mem-ddr5-6000')
    const kit5600 = memory.find((part) => part.id === 'mem-ddr5-5600')
    const kit3200 = memory.find((part) => part.id === 'mem-ddr4-3200')
    const ryzen = cpus.find((part) => part.id === 'cpu-7600')
    const zen3 = cpus.find((part) => part.id === 'cpu-5800x')
    const intel = cpus.find((part) => part.id === 'cpu-14600k')
    const ultra = cpus.find((part) => part.id === 'cpu-265k')
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const b550 = motherboards.find((part) => part.id === 'board-b550')
    const z790 = motherboards.find((part) => part.id === 'board-z790')
    const z890 = motherboards.find((part) => part.id === 'board-z890')
    if (
      !kit6000 ||
      !kit5600 ||
      !kit3200 ||
      !ryzen ||
      !zen3 ||
      !intel ||
      !ultra ||
      !b650 ||
      !b550 ||
      !z790 ||
      !z890
    ) {
      throw new Error('expected the memory speed sample parts')
    }

    const faster = checkMemorySpeed(kit6000, b650, ryzen)
    expect(faster.status).toBe('faster')
    expect(faster.supportedMt).toBe(5200)
    expect(faster.issues.map((issue) => issue.code)).toEqual([
      'memory-faster-than-supported',
    ])

    expect(checkMemorySpeed(kit5600, z790, intel)).toEqual({
      status: 'ok',
      supportedMt: 5600,
      issues: [],
    })
    expect(checkMemorySpeed(kit3200, b550, zen3)).toEqual({
      status: 'ok',
      supportedMt: 3200,
      issues: [],
    })

    const slower = checkMemorySpeed(kit5600, z890, ultra)
    expect(slower).toEqual({ status: 'ok', supportedMt: 6400, issues: [] })
  })
})

describe('checkDriveBays', () => {
  function ssd(name = 'Samsung 870 EVO 1TB') {
    return { name, formFactor: '2.5"' as const }
  }

  function hdd(name = 'Seagate BarraCuda 2TB') {
    return { name, formFactor: '3.5"' as const }
  }

  function nvme(name = 'WD Black SN770 1TB') {
    return { name, formFactor: 'M.2' as const }
  }

  function enclosure(
    bays25: number | null = 2,
    bays35: number | null = 2,
    name = 'Sample case',
  ) {
    return { name, bays25, bays35 }
  }

  it('accepts a 2.5" drive when the case has a 2.5" bay', () => {
    expect(
      checkDriveBays([ssd()], enclosure(4, 2, 'Fractal Design North')),
    ).toEqual({
      status: 'ok',
      bays25: 'ok',
      bays35: 'skipped',
      issues: [],
    })
  })

  it('accepts a 3.5" drive when the case has a 3.5" bay', () => {
    expect(
      checkDriveBays([hdd()], enclosure(2, 1, 'Cooler Master NR200P')),
    ).toEqual({
      status: 'ok',
      bays25: 'skipped',
      bays35: 'ok',
      issues: [],
    })
  })

  it('accepts an M.2 drive without a bay, including when no case is selected', () => {
    expect(checkDriveBays([nvme()], null)).toEqual({
      status: 'ok',
      bays25: 'skipped',
      bays35: 'skipped',
      issues: [],
    })
    expect(
      checkDriveBays(
        [nvme(), nvme('Samsung 990 Pro 2TB')],
        enclosure(0, 0, 'Empty cage'),
      ),
    ).toEqual({
      status: 'ok',
      bays25: 'skipped',
      bays35: 'skipped',
      issues: [],
    })
  })

  it('skips the check when no drive is selected', () => {
    expect(checkDriveBays([], enclosure())).toEqual({
      status: 'skipped',
      bays25: 'skipped',
      bays35: 'skipped',
      issues: [],
    })
    expect(checkDriveBays(null, null)).toEqual({
      status: 'skipped',
      bays25: 'skipped',
      bays35: 'skipped',
      issues: [],
    })
  })

  it('rejects more 2.5" drives than the case has bays', () => {
    expect(
      checkDriveBays(
        [
          ssd('Samsung 870 EVO 1TB'),
          ssd('Crucial MX500 1TB'),
          ssd('WD Blue 1TB'),
        ],
        enclosure(2, 1, 'Cooler Master NR200P'),
      ),
    ).toEqual({
      status: 'unsupported',
      bays25: 'too-many',
      bays35: 'skipped',
      issues: [
        {
          code: 'drive-bays-too-many-25',
          message:
            'Samsung 870 EVO 1TB, Crucial MX500 1TB, and WD Blue 1TB (3 2.5" drives) do not fit Cooler Master NR200P (2 2.5" bays).',
        },
      ],
    })
  })

  it('rejects more 3.5" drives than the case has bays', () => {
    expect(
      checkDriveBays(
        [hdd('Seagate BarraCuda 2TB'), hdd('WD Blue 2TB')],
        enclosure(2, 1, 'Cooler Master NR200P'),
      ),
    ).toEqual({
      status: 'unsupported',
      bays25: 'skipped',
      bays35: 'too-many',
      issues: [
        {
          code: 'drive-bays-too-many-35',
          message:
            'Seagate BarraCuda 2TB and WD Blue 2TB (2 3.5" drives) do not fit Cooler Master NR200P (1 3.5" bay).',
        },
      ],
    })
  })

  it('counts a 2.5" overflow and a 3.5" overflow as separate conflicts', () => {
    const result = checkDriveBays(
      [ssd(), ssd('Crucial MX500 1TB'), hdd(), hdd('WD Blue 2TB')],
      enclosure(1, 1, 'SilverStone SUGO SG13'),
    )

    expect(result.status).toBe('unsupported')
    expect(result.bays25).toBe('too-many')
    expect(result.bays35).toBe('too-many')
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'drive-bays-too-many-25',
      'drive-bays-too-many-35',
    ])
  })

  it('accepts a drive count that matches the bay count exactly', () => {
    expect(
      checkDriveBays(
        [ssd(), ssd('Crucial MX500 1TB')],
        enclosure(2, 0, 'Cooler Master NR200P'),
      ),
    ).toEqual({
      status: 'ok',
      bays25: 'ok',
      bays35: 'skipped',
      issues: [],
    })
    expect(
      checkDriveBays([hdd()], enclosure(0, 1, 'SilverStone SUGO SG13')),
    ).toEqual({
      status: 'ok',
      bays25: 'skipped',
      bays35: 'ok',
      issues: [],
    })
  })

  it('rejects one drive when the case lists zero bays of that size', () => {
    expect(checkDriveBays([hdd()], enclosure(2, 0, 'Slim case'))).toEqual({
      status: 'unsupported',
      bays25: 'skipped',
      bays35: 'too-many',
      issues: [
        {
          code: 'drive-bays-too-many-35',
          message:
            'Seagate BarraCuda 2TB (3.5") does not fit Slim case (0 3.5" bays).',
        },
      ],
    })
  })

  it('does not let a 2.5" drive use a 3.5" bay, or the reverse', () => {
    const onlyHddBays = checkDriveBays([ssd()], enclosure(0, 4, 'HDD cage'))
    expect(onlyHddBays.status).toBe('unsupported')
    expect(onlyHddBays.bays25).toBe('too-many')
    expect(onlyHddBays.bays35).toBe('skipped')

    const onlySsdBays = checkDriveBays([hdd()], enclosure(4, 0, 'SSD cage'))
    expect(onlySsdBays.status).toBe('unsupported')
    expect(onlySsdBays.bays25).toBe('skipped')
    expect(onlySsdBays.bays35).toBe('too-many')
  })

  it('asks for a case without calling the drives incompatible', () => {
    expect(checkDriveBays([ssd(), hdd()], null)).toEqual({
      status: 'missing',
      bays25: 'skipped',
      bays35: 'skipped',
      issues: [
        {
          code: 'drive-bays-case-missing',
          message: 'Select a case to check drive bays.',
        },
      ],
    })
  })

  it('skips a drive that does not list a form factor', () => {
    const result = checkDriveBays(
      [{ name: 'Bare drive' }, ssd()],
      enclosure(2, 2, 'Fractal Design North'),
    )

    expect(result.status).toBe('missing')
    expect(result.bays25).toBe('ok')
    expect(result.bays35).toBe('skipped')
    expect(result.issues).toEqual([
      {
        code: 'drive-bays-form-factor-missing',
        message: 'Bare drive does not list a 2.5" or 3.5" form factor.',
      },
    ])
  })

  it('skips a bay count the case does not list', () => {
    const result = checkDriveBays([ssd(), hdd()], {
      name: 'Mystery case',
      bays25: 2,
    })

    expect(result.status).toBe('missing')
    expect(result.bays25).toBe('ok')
    expect(result.bays35).toBe('skipped')
    expect(result.issues).toEqual([
      {
        code: 'drive-bays-missing-35',
        message: 'Mystery case does not list 3.5" drive bays.',
      },
    ])
  })

  it('does not treat a missing or unusable bay count as zero bays', () => {
    for (const bays25 of [null, undefined, -1, 1.5, Number.NaN]) {
      const result = checkDriveBays([ssd()], { name: 'Mystery case', bays25 })
      expect(result.status).toBe('missing')
      expect(result.bays25).toBe('skipped')
      expect(result.issues.map((issue) => issue.code)).toEqual([
        'drive-bays-missing-25',
      ])
    }
  })

  it('names every drive that is missing a form factor', () => {
    expect(
      checkDriveBays(
        [
          { name: 'Bare SSD' },
          { name: 'Bare HDD', formFactor: null },
        ],
        enclosure(),
      ).issues,
    ).toEqual([
      {
        code: 'drive-bays-form-factor-missing',
        message:
          'Bare SSD and Bare HDD do not list a 2.5" or 3.5" form factor.',
      },
    ])
  })

  it('keeps a real conflict when another drive does not list a form factor', () => {
    const result = checkDriveBays(
      [{ name: 'Bare drive' }, hdd(), hdd('WD Blue 2TB')],
      enclosure(4, 1, 'Cooler Master NR200P'),
    )

    expect(result.status).toBe('unsupported')
    expect(result.bays35).toBe('too-many')
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'drive-bays-form-factor-missing',
      'drive-bays-too-many-35',
    ])
  })
})

describe('sample drive bays', () => {
  it('records a form factor on every drive and bay counts on every case', () => {
    const sizes = ['M.2', '2.5"', '3.5"'] as const

    expect(storage.some((part) => part.formFactor === 'M.2')).toBe(true)
    expect(storage.some((part) => part.formFactor === '2.5"')).toBe(true)
    expect(storage.some((part) => part.formFactor === '3.5"')).toBe(true)
    for (const part of storage) {
      expect(sizes).toContain(part.formFactor)
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(Number.isInteger(part.bays25)).toBe(true)
      expect(part.bays25).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(part.bays35)).toBe(true)
      expect(part.bays35).toBeGreaterThanOrEqual(0)
    }
  })

  it('fits one drive of either size in every case, and the NR200P holds two 2.5" drives but not two 3.5" drives', () => {
    const ssdPart = storage.find((part) => part.id === 'drive-870evo')
    const hddPart = storage.find((part) => part.id === 'drive-barracuda')
    const nvmePart = storage.find((part) => part.id === 'drive-sn770')
    const nr200 = cases.find((part) => part.id === 'case-nr200')
    const north = cases.find((part) => part.id === 'case-north')
    if (!ssdPart || !hddPart || !nvmePart || !nr200 || !north) {
      throw new Error('expected the sample drives and cases')
    }

    for (const pcCase of cases) {
      expect(checkDriveBays([ssdPart], pcCase).status).toBe('ok')
      expect(checkDriveBays([hddPart], pcCase).status).toBe('ok')
      expect(checkDriveBays([nvmePart], pcCase).status).toBe('ok')
    }

    expect(checkDriveBays([hddPart], nr200)).toEqual({
      status: 'ok',
      bays25: 'skipped',
      bays35: 'ok',
      issues: [],
    })
    expect(
      checkDriveBays([hddPart, { ...hddPart, name: 'Second HDD' }], nr200)
        .status,
    ).toBe('unsupported')
    expect(checkDriveBays([ssdPart, { ...ssdPart, name: 'Second SSD' }], nr200).status).toBe(
      'ok',
    )

    const third = checkDriveBays(
      [
        ssdPart,
        { ...ssdPart, name: 'Second SSD' },
        { ...ssdPart, name: 'Third SSD' },
      ],
      nr200,
    )
    expect(third.bays25).toBe('too-many')
    expect(third.bays35).toBe('skipped')

    expect(
      checkDriveBays(
        [
          ssdPart,
          { ...ssdPart, name: 'Second SSD' },
          { ...ssdPart, name: 'Third SSD' },
          { ...ssdPart, name: 'Fourth SSD' },
        ],
        north,
      ).status,
    ).toBe('ok')
  })
})

describe('checkGpuSlotWidth', () => {
  function graphicsCard(slotWidth: number | null = 2, name = 'Sample GPU') {
    return { name, slotWidth }
  }

  function enclosure(
    expansionSlots: number | null = 7,
    name = 'Sample case',
  ) {
    return { name, expansionSlots }
  }

  it('accepts a card that occupies fewer slots than the case provides', () => {
    expect(
      checkGpuSlotWidth(
        graphicsCard(2, 'NVIDIA GeForce RTX 4060'),
        enclosure(7, 'Fractal Design North'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkGpuSlotWidth(
        graphicsCard(2.5, 'AMD Radeon RX 7800 XT'),
        enclosure(3, 'Cooler Master NR200P'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a card that matches the expansion slot count exactly', () => {
    expect(
      checkGpuSlotWidth(
        graphicsCard(2, 'NVIDIA GeForce RTX 4060'),
        enclosure(2, 'SilverStone SUGO SG13'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkGpuSlotWidth(
        graphicsCard(3, 'NVIDIA GeForce RTX 4090'),
        enclosure(3, 'Cooler Master NR200P'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('rejects a card wider than the case, including by half a slot', () => {
    expect(
      checkGpuSlotWidth(
        graphicsCard(2.5, 'AMD Radeon RX 7800 XT'),
        enclosure(2, 'SilverStone SUGO SG13'),
      ),
    ).toEqual({
      status: 'too-wide',
      issues: [
        {
          code: 'gpu-too-wide',
          message:
            'AMD Radeon RX 7800 XT (2.5 slots) is wider than SilverStone SUGO SG13 allows (2 expansion slots).',
        },
      ],
    })
    expect(
      checkGpuSlotWidth(
        graphicsCard(3, 'NVIDIA GeForce RTX 4090'),
        enclosure(2, 'SilverStone SUGO SG13'),
      ).status,
    ).toBe('too-wide')
    expect(
      checkGpuSlotWidth(
        graphicsCard(2, 'Dual slot'),
        enclosure(1, 'One slot case'),
      ),
    ).toEqual({
      status: 'too-wide',
      issues: [
        {
          code: 'gpu-too-wide',
          message:
            'Dual slot (2 slots) is wider than One slot case allows (1 expansion slot).',
        },
      ],
    })
  })

  it('treats zero expansion slots as a listed count', () => {
    expect(
      checkGpuSlotWidth(graphicsCard(2), enclosure(0, 'No slots')),
    ).toEqual({
      status: 'too-wide',
      issues: [
        {
          code: 'gpu-too-wide',
          message:
            'Sample GPU (2 slots) is wider than No slots allows (0 expansion slots).',
        },
      ],
    })
  })

  it('skips the check when no graphics card is selected', () => {
    expect(checkGpuSlotWidth(null, enclosure())).toEqual({
      status: 'skipped',
      issues: [],
    })
    expect(checkGpuSlotWidth(null, null)).toEqual({
      status: 'skipped',
      issues: [],
    })
  })

  it('asks for a case and does not call that a width conflict', () => {
    expect(
      checkGpuSlotWidth(graphicsCard(3, 'NVIDIA GeForce RTX 4090'), null),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-slot-width-case-missing',
          message: 'Select a case to check the graphics card slot width.',
        },
      ],
    })
  })

  it('leaves the comparison unchecked when the slot width or the slot count is missing', () => {
    expect(
      checkGpuSlotWidth(
        { name: 'Bare card', slotWidth: null },
        enclosure(7, 'Fractal Design North'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-slot-width-missing',
          message: 'Bare card does not list a slot width.',
        },
      ],
    })
    expect(
      checkGpuSlotWidth(
        graphicsCard(2.5, 'AMD Radeon RX 7800 XT'),
        { name: 'Mystery case', expansionSlots: null },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-slot-width-missing',
          message: 'Mystery case does not list expansion slots.',
        },
      ],
    })
    expect(
      checkGpuSlotWidth(
        { name: 'Bare card' },
        { name: 'Mystery case' },
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'gpu-slot-width-missing',
          message:
            'Bare card does not list a slot width, and Mystery case does not list expansion slots.',
        },
      ],
    })

    for (const slotWidth of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        checkGpuSlotWidth(
          { name: 'Bare card', slotWidth },
          enclosure(7, 'Fractal Design North'),
        ).status,
      ).toBe('missing')
    }

    for (const expansionSlots of [-1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkGpuSlotWidth(
        graphicsCard(2.5, 'AMD Radeon RX 7800 XT'),
        { name: 'Mystery case', expansionSlots },
      )
      expect(result.status).toBe('missing')
      expect(result.issues.map((issue) => issue.code)).toEqual([
        'gpu-slot-width-missing',
      ])
    }
  })
})

describe('sample graphics card slot widths', () => {
  it('records a slot width on every graphics card and expansion slots on every case', () => {
    expect(gpus.length).toBeGreaterThan(0)
    for (const part of gpus) {
      expect(part.slotWidth).toBeGreaterThan(0)
      expect(Number.isFinite(part.slotWidth)).toBe(true)
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(Number.isInteger(part.expansionSlots)).toBe(true)
      expect(part.expansionSlots).toBeGreaterThanOrEqual(0)
    }
  })

  it('fits the sample cards that are no wider than the case, including an exact fit', () => {
    const card4060 = gpus.find((part) => part.id === 'gpu-4060')
    const card4070 = gpus.find((part) => part.id === 'gpu-4070')
    const card7800 = gpus.find((part) => part.id === 'gpu-7800xt')
    const card4090 = gpus.find((part) => part.id === 'gpu-4090')
    const north = cases.find((part) => part.id === 'case-north')
    const lancool = cases.find((part) => part.id === 'case-lancool')
    const h510 = cases.find((part) => part.id === 'case-h510')
    const nr200 = cases.find((part) => part.id === 'case-nr200')
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (
      !card4060 ||
      !card4070 ||
      !card7800 ||
      !card4090 ||
      !north ||
      !lancool ||
      !h510 ||
      !nr200 ||
      !sg13
    ) {
      throw new Error('expected the sample graphics cards and cases')
    }

    expect(card4060.slotWidth).toBe(2)
    expect(card4070.slotWidth).toBe(2)
    expect(card7800.slotWidth).toBe(2.5)
    expect(card4090.slotWidth).toBe(3)
    expect(north.expansionSlots).toBe(7)
    expect(lancool.expansionSlots).toBe(7)
    expect(h510.expansionSlots).toBe(7)
    expect(nr200.expansionSlots).toBe(3)
    expect(sg13.expansionSlots).toBe(2)

    for (const pcCase of cases) {
      expect(checkGpuSlotWidth(card4060, pcCase).status).toBe('ok')
      expect(checkGpuSlotWidth(card4070, pcCase).status).toBe('ok')
    }

    expect(checkGpuSlotWidth(card4060, sg13)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuSlotWidth(card4090, nr200)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkGpuSlotWidth(card7800, nr200).status).toBe('ok')
    expect(checkGpuSlotWidth(card4090, north).status).toBe('ok')
    expect(checkGpuSlotWidth(card7800, sg13).status).toBe('too-wide')
    expect(checkGpuSlotWidth(card4090, sg13).status).toBe('too-wide')
    expect(checkGpuSlotWidth(card4090, lancool).status).toBe('ok')
    expect(checkGpuSlotWidth(card4090, h510).status).toBe('ok')
  })
})

describe('checkFrontUsbC', () => {
  const north = () => ({
    name: 'Fractal Design North',
    frontUsbC: true,
  })
  const sg13 = () => ({
    name: 'SilverStone SUGO SG13',
    frontUsbC: false,
  })
  const b650 = () => ({
    name: 'ASUS TUF Gaming B650-PLUS',
    frontUsbCHeader: true,
  })
  const ds3h = () => ({
    name: 'Gigabyte B550M DS3H',
    frontUsbCHeader: false,
  })

  it('accepts a front USB-C port when the motherboard has the header', () => {
    expect(checkFrontUsbC(b650(), north())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a case with no front USB-C port', () => {
    expect(checkFrontUsbC(b650(), sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkFrontUsbC(ds3h(), sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkFrontUsbC(null, sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkFrontUsbC({ name: 'Mystery board' }, sg13())).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('warns when the case has a front USB-C port and the motherboard has no header', () => {
    expect(checkFrontUsbC(ds3h(), north())).toEqual({
      status: 'unconnected',
      issues: [
        {
          code: 'front-usb-c-unconnected',
          message:
            'Fractal Design North has a front USB-C port, but Gigabyte B550M DS3H has no internal USB-C header. The port will not work.',
        },
      ],
    })
  })

  it('asks for a case when none is selected', () => {
    expect(checkFrontUsbC(b650(), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-c-missing',
          message: 'Select a case to check the front USB-C port.',
        },
      ],
    })
    expect(checkFrontUsbC(null, null).issues[0]?.message).toBe(
      'Select a case to check the front USB-C port.',
    )
  })

  it('asks for a motherboard when the case has a front USB-C port and none is selected', () => {
    expect(checkFrontUsbC(null, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-c-missing',
          message: 'Select a motherboard to check the front USB-C header.',
        },
      ],
    })
  })

  it('reports a case that does not list whether it has a front USB-C port', () => {
    expect(checkFrontUsbC(b650(), { name: 'Mystery case' })).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-c-missing',
          message:
            'Mystery case does not list whether it has a front USB-C port.',
        },
      ],
    })
    expect(
      checkFrontUsbC(b650(), { name: 'Mystery case', frontUsbC: null })
        .issues[0]?.message,
    ).toBe('Mystery case does not list whether it has a front USB-C port.')
    expect(
      checkFrontUsbC(null, { name: 'Mystery case' }).issues[0]?.message,
    ).toBe('Mystery case does not list whether it has a front USB-C port.')
  })

  it('reports a motherboard that does not list an internal USB-C header', () => {
    expect(checkFrontUsbC({ name: 'Mystery board' }, north())).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-c-missing',
          message: 'Mystery board does not list an internal USB-C header.',
        },
      ],
    })
    expect(
      checkFrontUsbC(
        { name: 'Mystery board', frontUsbCHeader: null },
        north(),
      ).issues[0]?.message,
    ).toBe('Mystery board does not list an internal USB-C header.')
  })

  it('reports both parts when neither lists front USB-C data', () => {
    expect(
      checkFrontUsbC({ name: 'Mystery board' }, { name: 'Mystery case' }),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-c-missing',
          message:
            'Mystery case does not list whether it has a front USB-C port, and Mystery board does not list an internal USB-C header.',
        },
      ],
    })
  })

  it('treats a non-boolean flag as missing data', () => {
    for (const frontUsbC of [0, 1, 'yes'] as unknown as boolean[]) {
      const result = checkFrontUsbC(b650(), {
        name: 'Odd case',
        frontUsbC,
      })
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd case does not list whether it has a front USB-C port.',
      )
    }

    for (const frontUsbCHeader of [0, 1, 'yes'] as unknown as boolean[]) {
      const result = checkFrontUsbC(
        { name: 'Odd board', frontUsbCHeader },
        north(),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list an internal USB-C header.',
      )
    }
  })
})

describe('sample front USB-C', () => {
  it('records a header on every motherboard and a front port on every case', () => {
    expect(motherboards.length).toBeGreaterThan(0)
    for (const part of motherboards) {
      expect(typeof part.frontUsbCHeader).toBe('boolean')
    }

    expect(cases.length).toBeGreaterThan(0)
    for (const part of cases) {
      expect(typeof part.frontUsbC).toBe('boolean')
    }
  })

  it('connects the sample cases that have a front port to a board with a header', () => {
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const north = cases.find((part) => part.id === 'case-north')
    const lancool = cases.find((part) => part.id === 'case-lancool')
    const h510 = cases.find((part) => part.id === 'case-h510')
    const nr200 = cases.find((part) => part.id === 'case-nr200')
    if (!b650 || !north || !lancool || !h510 || !nr200) {
      throw new Error('expected the sample USB-C cases and the B650-PLUS')
    }

    expect(b650.frontUsbCHeader).toBe(true)
    for (const pcCase of [north, lancool, h510, nr200]) {
      expect(pcCase.frontUsbC).toBe(true)
      expect(checkFrontUsbC(b650, pcCase)).toEqual({
        status: 'ok',
        issues: [],
      })
    }
  })

  it('accepts the SG13 because it has no front USB-C port', () => {
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (!sg13) throw new Error('expected the SG13 in the catalog')

    expect(sg13.frontUsbC).toBe(false)
    for (const part of motherboards) {
      expect(checkFrontUsbC(part, sg13)).toEqual({
        status: 'ok',
        issues: [],
      })
    }
  })

  it('warns when the B550M DS3H is paired with a case that has a front USB-C port', () => {
    const ds3h = motherboards.find((part) => part.id === 'board-b550m')
    const north = cases.find((part) => part.id === 'case-north')
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (!ds3h || !north || !sg13) {
      throw new Error('expected the B550M DS3H, the North, and the SG13')
    }

    expect(ds3h.frontUsbCHeader).toBe(false)
    expect(checkFrontUsbC(ds3h, north)).toEqual({
      status: 'unconnected',
      issues: [
        {
          code: 'front-usb-c-unconnected',
          message:
            'Fractal Design North has a front USB-C port, but Gigabyte B550M DS3H has no internal USB-C header. The port will not work.',
        },
      ],
    })
    expect(checkFrontUsbC(ds3h, sg13).status).toBe('ok')

    for (const part of cases) {
      const result = checkFrontUsbC(ds3h, part)
      if (part.frontUsbC) {
        expect(result.status).toBe('unconnected')
      } else {
        expect(result.status).toBe('ok')
      }
    }

    const withoutHeader = motherboards
      .filter((part) => part.frontUsbCHeader === false)
      .map((part) => part.id)
    expect(withoutHeader).toEqual(['board-b550m', 'board-b450'])

    for (const part of motherboards) {
      if (!part.frontUsbCHeader) continue
      expect(checkFrontUsbC(part, north).status).toBe('ok')
    }
  })
})

describe('checkFrontUsbA', () => {
  const north = (frontUsbAHeaders?: number | null) => ({
    name: 'Fractal Design North',
    frontUsbAHeaders,
  })
  const pcCase = (frontUsbAHeaders?: number | null, name = 'Sample case') => ({
    name,
    frontUsbAHeaders,
  })
  const board = (
    usb32Gen1Headers?: number | null,
    name = 'Sample motherboard',
  ) => ({
    name,
    usb32Gen1Headers,
  })

  it('connects front USB-A ports when the motherboard has the header', () => {
    expect(checkFrontUsbA(board(1, 'ASUS TUF Gaming B650-PLUS'), north(1))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts an exact header count and extra headers on the motherboard', () => {
    expect(checkFrontUsbA(board(1), north(1)).status).toBe('ok')
    expect(
      checkFrontUsbA(board(2, 'ASUS ROG Strix Z890-F'), north(1)),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a case that needs no USB 3.2 Gen 1 header without asking for a motherboard', () => {
    expect(checkFrontUsbA(null, pcCase(0, 'USB 2.0 case'))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(
      checkFrontUsbA(board(undefined, 'Mystery board'), pcCase(0, 'USB 2.0 case')),
    ).toEqual({ status: 'ok', issues: [] })
    expect(checkFrontUsbA(board(0, 'Bare board'), pcCase(0, 'USB 2.0 case'))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('warns when the case needs more headers than the motherboard provides', () => {
    expect(
      checkFrontUsbA(
        board(1, 'ASUS TUF Gaming B650-PLUS'),
        pcCase(2, 'Four-port case'),
      ),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'front-usb-a-short',
          message:
            'Four-port case (2 USB 3.2 Gen 1 headers) needs more USB 3.2 Gen 1 headers than ASUS TUF Gaming B650-PLUS provides (1 USB 3.2 Gen 1 header). One front USB-A header will not connect.',
        },
      ],
    })
  })

  it('warns when the motherboard has no internal USB 3.2 Gen 1 header', () => {
    expect(
      checkFrontUsbA(board(0, 'Bare board'), north(1)),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'front-usb-a-short',
          message:
            'Fractal Design North (1 USB 3.2 Gen 1 header) needs more USB 3.2 Gen 1 headers than Bare board provides (no USB 3.2 Gen 1 header). The front USB-A ports will not work.',
        },
      ],
    })
    expect(
      checkFrontUsbA(board(1, 'One-header board'), pcCase(3, 'Six-port case')),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'front-usb-a-short',
          message:
            'Six-port case (3 USB 3.2 Gen 1 headers) needs more USB 3.2 Gen 1 headers than One-header board provides (1 USB 3.2 Gen 1 header). The extra front USB-A headers will not connect.',
        },
      ],
    })
  })

  it('asks for a case when none is selected', () => {
    expect(checkFrontUsbA(board(1), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-a-missing',
          message: 'Select a case to check the front USB-A ports.',
        },
      ],
    })
    expect(checkFrontUsbA(null, null).issues[0]?.message).toBe(
      'Select a case to check the front USB-A ports.',
    )
  })

  it('asks for a motherboard when the case needs a header and none is selected', () => {
    expect(checkFrontUsbA(null, north(1))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-a-missing',
          message: 'Select a motherboard to check the USB 3.2 Gen 1 headers.',
        },
      ],
    })
  })

  it('reports a case that does not list how many headers its front USB-A ports need', () => {
    expect(checkFrontUsbA(board(1), pcCase(undefined, 'Mystery case'))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-a-missing',
          message:
            'Mystery case does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.',
        },
      ],
    })
    expect(
      checkFrontUsbA(board(1), pcCase(null, 'Mystery case')).issues[0]?.message,
    ).toBe(
      'Mystery case does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.',
    )
    expect(
      checkFrontUsbA(null, pcCase(undefined, 'Mystery case')).issues[0]?.message,
    ).toBe(
      'Mystery case does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.',
    )
  })

  it('reports a motherboard that does not list internal USB 3.2 Gen 1 headers', () => {
    expect(checkFrontUsbA(board(undefined, 'Mystery board'), north(1))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-a-missing',
          message:
            'Mystery board does not list internal USB 3.2 Gen 1 headers.',
        },
      ],
    })
    expect(
      checkFrontUsbA(board(null, 'Mystery board'), north(1)).issues[0]?.message,
    ).toBe('Mystery board does not list internal USB 3.2 Gen 1 headers.')
  })

  it('reports both parts when neither lists a USB 3.2 Gen 1 header count', () => {
    expect(
      checkFrontUsbA(
        board(undefined, 'Mystery board'),
        pcCase(undefined, 'Mystery case'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'front-usb-a-missing',
          message:
            'Mystery case does not list how many USB 3.2 Gen 1 headers its front USB-A ports need, and Mystery board does not list internal USB 3.2 Gen 1 headers.',
        },
      ],
    })
  })

  it('treats a count that is not a whole number of zero or more as missing data', () => {
    for (const frontUsbAHeaders of [
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '1',
    ] as unknown as number[]) {
      const result = checkFrontUsbA(board(1), pcCase(frontUsbAHeaders, 'Odd case'))
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.code).toBe('front-usb-a-missing')
      expect(result.issues[0]?.message).toBe(
        'Odd case does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.',
      )
    }

    for (const usb32Gen1Headers of [
      -1,
      2.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '2',
    ] as unknown as number[]) {
      const result = checkFrontUsbA(
        board(usb32Gen1Headers, 'Odd board'),
        north(1),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list internal USB 3.2 Gen 1 headers.',
      )
    }
  })
})

describe('sample front USB-A headers', () => {
  it('records a header requirement on every case and a header count on every board', () => {
    const headers: Record<string, number> = {
      'board-b650': 1,
      'board-b550': 1,
      'board-b550m': 1,
      'board-b450': 1,
      'board-z790': 1,
      'board-z890': 2,
      'board-b650m': 2,
    }
    const required: Record<string, number> = {
      'case-north': 1,
      'case-lancool': 1,
      'case-h510': 1,
      'case-nr200': 1,
      'case-sg13': 1,
    }

    expect(Object.keys(headers)).toEqual(motherboards.map((part) => part.id))
    for (const part of motherboards) {
      expect(part.usb32Gen1Headers).toBe(headers[part.id])
    }

    expect(Object.keys(required)).toEqual(cases.map((part) => part.id))
    for (const part of cases) {
      expect(part.frontUsbAHeaders).toBe(required[part.id])
    }
  })

  it('connects every sample case to every sample motherboard', () => {
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const z890 = motherboards.find((part) => part.id === 'board-z890')
    const hdv = motherboards.find((part) => part.id === 'board-b650m')
    const north = cases.find((part) => part.id === 'case-north')
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (!b650 || !z890 || !hdv || !north || !sg13) {
      throw new Error('expected the sample USB-A cases and motherboards')
    }

    expect(checkFrontUsbA(b650, north)).toEqual({ status: 'ok', issues: [] })
    expect(z890.usb32Gen1Headers).toBe(2)
    expect(hdv.usb32Gen1Headers).toBe(2)
    expect(sg13.frontUsbC).toBe(false)
    expect(sg13.frontUsbAHeaders).toBe(1)

    for (const board of motherboards) {
      for (const pcCase of cases) {
        expect(checkFrontUsbA(board, pcCase)).toEqual({
          status: 'ok',
          issues: [],
        })
      }
    }

    expect(
      checkFrontUsbA(b650, { name: 'Four-port case', frontUsbAHeaders: 2 }).status,
    ).toBe('short')
    expect(
      checkFrontUsbA(z890, { name: 'Four-port case', frontUsbAHeaders: 2 }).status,
    ).toBe('ok')
    expect(
      checkFrontUsbA(hdv, { name: 'Four-port case', frontUsbAHeaders: 2 }).status,
    ).toBe('ok')
  })
})

describe('checkNvmePcie', () => {
  const nvme = (pcieGen?: number | null, name = 'Sample NVMe') => ({
    name,
    interface: 'M.2 NVMe' as const,
    pcieGen,
  })
  const board = (m2PcieGen?: number | null, name = 'Sample motherboard') => ({
    name,
    m2PcieGen,
  })

  it('accepts an NVMe drive that matches the motherboard M.2 generation', () => {
    expect(checkNvmePcie(nvme(4, 'WD Black SN770 1TB'), board(4, 'Gigabyte Z790 Aorus Elite'))).toEqual({
      status: 'ok',
      linkGen: 4,
      issues: [],
    })
  })

  it('accepts an older NVMe drive and keeps the drive generation', () => {
    expect(
      checkNvmePcie(
        nvme(4, 'WD Black SN770 1TB'),
        board(5, 'ASUS TUF Gaming B650-PLUS'),
      ),
    ).toEqual({
      status: 'ok',
      linkGen: 4,
      issues: [],
    })
    expect(checkNvmePcie(nvme(3), board(5)).linkGen).toBe(3)
  })

  it('accepts a SATA drive without comparing PCIe generations', () => {
    expect(
      checkNvmePcie(
        { name: 'Samsung 870 EVO 1TB', interface: 'SATA', pcieGen: 5 },
        board(3),
      ),
    ).toEqual({ status: 'ok', linkGen: null, issues: [] })
    expect(
      checkNvmePcie(
        { name: 'Samsung 870 EVO 1TB', interface: 'SATA' },
        null,
      ),
    ).toEqual({ status: 'ok', linkGen: null, issues: [] })
  })

  it('warns when the NVMe drive is newer than the M.2 slots and names the slower speed', () => {
    expect(
      checkNvmePcie(
        nvme(5, 'Crucial T705 1TB'),
        board(4, 'Gigabyte Z790 Aorus Elite'),
      ),
    ).toEqual({
      status: 'newer',
      linkGen: 4,
      issues: [
        {
          code: 'nvme-pcie-newer',
          message:
            'Crucial T705 1TB (PCIe 5.0) is newer than the M.2 slots on Gigabyte Z790 Aorus Elite support (PCIe 4.0). It will run at PCIe 4.0.',
        },
      ],
    })
    expect(checkNvmePcie(nvme(4), board(3)).status).toBe('newer')
    expect(checkNvmePcie(nvme(4), board(3)).linkGen).toBe(3)
  })

  it('asks for a drive when none is selected', () => {
    expect(checkNvmePcie(null, board(5))).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'nvme-pcie-missing',
          message:
            'Select a drive to check its PCIe generation against the motherboard.',
        },
      ],
    })
  })

  it('asks for a motherboard when an NVMe drive lists a generation and none is selected', () => {
    expect(checkNvmePcie(nvme(5, 'Crucial T705 1TB'), null)).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'nvme-pcie-missing',
          message: 'Select a motherboard to check the M.2 PCIe generation.',
        },
      ],
    })
  })

  it('reports a drive that does not list a PCIe generation', () => {
    expect(checkNvmePcie(nvme(undefined, 'Bare NVMe'), board(4))).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'nvme-pcie-missing',
          message: 'Bare NVMe does not list a PCIe generation.',
        },
      ],
    })
    expect(checkNvmePcie(nvme(null, 'Bare NVMe'), board(4)).issues[0]?.message).toBe(
      'Bare NVMe does not list a PCIe generation.',
    )
    expect(checkNvmePcie(nvme(undefined, 'Bare NVMe'), null).issues[0]?.message).toBe(
      'Bare NVMe does not list a PCIe generation.',
    )
  })

  it('reports a motherboard that does not list an M.2 PCIe generation', () => {
    expect(
      checkNvmePcie(nvme(4, 'WD Black SN770 1TB'), board(undefined, 'Mystery board')),
    ).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'nvme-pcie-missing',
          message: 'Mystery board does not list an M.2 PCIe generation.',
        },
      ],
    })
    expect(
      checkNvmePcie(nvme(4), board(null, 'Mystery board')).issues[0]?.message,
    ).toBe('Mystery board does not list an M.2 PCIe generation.')
  })

  it('reports both parts when neither lists a PCIe generation', () => {
    expect(
      checkNvmePcie(nvme(undefined, 'Bare NVMe'), board(undefined, 'Mystery board')),
    ).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'nvme-pcie-missing',
          message:
            'Bare NVMe does not list a PCIe generation, and Mystery board does not list an M.2 PCIe generation.',
        },
      ],
    })
  })

  it('treats a generation other than 3, 4, or 5 as missing data', () => {
    for (const pcieGen of [0, 2, 6, 4.5, Number.NaN]) {
      const result = checkNvmePcie(nvme(pcieGen, 'Odd drive'), board(4))
      expect(result.status).toBe('missing')
      expect(result.linkGen).toBeNull()
      expect(result.issues[0]?.message).toBe(
        'Odd drive does not list a PCIe generation.',
      )
    }

    for (const m2PcieGen of [0, 2, 6, 4.5, Number.NaN]) {
      const result = checkNvmePcie(nvme(4, 'WD Black SN770 1TB'), board(m2PcieGen, 'Odd board'))
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list an M.2 PCIe generation.',
      )
    }
  })
})

describe('sample NVMe PCIe generation', () => {
  it('records a generation on every NVMe drive and every motherboard M.2 slot', () => {
    const generations = [3, 4, 5]

    const nvme = storage.filter((part) => part.interface === 'M.2 NVMe')
    expect(nvme.length).toBeGreaterThan(0)
    for (const part of nvme) {
      expect(generations).toContain(part.pcieGen)
    }

    for (const part of storage) {
      if (part.interface === 'SATA') expect('pcieGen' in part).toBe(false)
    }

    expect(motherboards.length).toBeGreaterThan(0)
    for (const part of motherboards) {
      expect(generations).toContain(part.m2PcieGen)
    }
  })

  it('runs the sample Gen4 drives at their own speed on PCIe 4.0 and 5.0 M.2 slots', () => {
    const sn770 = storage.find((part) => part.id === 'drive-sn770')
    const pro = storage.find((part) => part.id === 'drive-990pro')
    if (!sn770 || !pro) {
      throw new Error('expected the SN770 and the 990 Pro in the catalog')
    }

    expect(sn770.pcieGen).toBe(4)
    expect(pro.pcieGen).toBe(4)
    for (const part of motherboards) {
      if (part.m2PcieGen != null && part.m2PcieGen < 4) {
        expect(checkNvmePcie(sn770, part).status).toBe('newer')
        expect(checkNvmePcie(pro, part).status).toBe('newer')
        continue
      }
      expect(checkNvmePcie(sn770, part)).toEqual({
        status: 'ok',
        linkGen: 4,
        issues: [],
      })
      expect(checkNvmePcie(pro, part).status).toBe('ok')
    }
  })

  it('warns when the Crucial T705 is paired with a board whose M.2 slots are PCIe 4.0', () => {
    const t705 = storage.find((part) => part.id === 'drive-t705')
    const z790 = motherboards.find((part) => part.id === 'board-z790')
    const b550 = motherboards.find((part) => part.id === 'board-b550')
    const ds3h = motherboards.find((part) => part.id === 'board-b550m')
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const z890 = motherboards.find((part) => part.id === 'board-z890')
    const b650m = motherboards.find((part) => part.id === 'board-b650m')
    if (!t705 || !z790 || !b550 || !ds3h || !b650 || !z890 || !b650m) {
      throw new Error('expected the T705 and the sample motherboards')
    }

    expect(t705.pcieGen).toBe(5)
    expect(checkNvmePcie(t705, z790)).toEqual({
      status: 'newer',
      linkGen: 4,
      issues: [
        {
          code: 'nvme-pcie-newer',
          message:
            'Crucial T705 1TB (PCIe 5.0) is newer than the M.2 slots on Gigabyte Z790 Aorus Elite support (PCIe 4.0). It will run at PCIe 4.0.',
        },
      ],
    })
    expect(checkNvmePcie(t705, b550).status).toBe('newer')
    expect(checkNvmePcie(t705, ds3h).status).toBe('newer')
    expect(b550.m2PcieGen).toBe(4)
    expect(ds3h.m2PcieGen).toBe(4)
    expect(z790.m2PcieGen).toBe(4)

    for (const part of [b650, z890, b650m]) {
      expect(part.m2PcieGen).toBe(5)
      expect(checkNvmePcie(t705, part)).toEqual({
        status: 'ok',
        linkGen: 5,
        issues: [],
      })
    }
  })
})

describe('checkFanHeaders', () => {
  const pcCase = (includedFans?: number | null, name = 'Sample case') => ({
    name,
    includedFans,
  })
  const board = (fanHeaders?: number | null, name = 'Sample motherboard') => ({
    name,
    fanHeaders,
  })

  it('accepts included fans that fit the chassis headers', () => {
    expect(
      checkFanHeaders(
        board(4, 'ASUS TUF Gaming B650-PLUS'),
        pcCase(2, 'Fractal Design North'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts an exact header count', () => {
    expect(
      checkFanHeaders(
        board(2, 'Gigabyte B550M DS3H'),
        pcCase(2, 'Fractal Design North'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(checkFanHeaders(board(1), pcCase(1)).status).toBe('ok')
  })

  it('accepts a case that includes no fans without asking for a motherboard', () => {
    expect(checkFanHeaders(null, pcCase(0, 'SilverStone SUGO SG13'))).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(
      checkFanHeaders(
        board(undefined, 'Mystery board'),
        pcCase(0, 'SilverStone SUGO SG13'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('warns when the case includes more fans than the board has headers', () => {
    expect(
      checkFanHeaders(
        board(2, 'Gigabyte B550M DS3H'),
        pcCase(3, 'Lian Li Lancool 216'),
      ),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'fan-headers-short',
          message:
            'Lian Li Lancool 216 (3 fans) needs more chassis fan headers than Gigabyte B550M DS3H provides (2 fan headers). A splitter or hub can power the extra fan.',
        },
      ],
    })
  })

  it('names every extra fan when the board lists no chassis headers', () => {
    expect(checkFanHeaders(board(0, 'Bare board'), pcCase(2, 'Two-fan case'))).toEqual({
      status: 'short',
      issues: [
        {
          code: 'fan-headers-short',
          message:
            'Two-fan case (2 fans) needs more chassis fan headers than Bare board provides (no fan headers). A splitter or hub can power the extra fans.',
        },
      ],
    })
  })

  it('asks for a case when none is selected', () => {
    expect(checkFanHeaders(board(4), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'fan-headers-missing',
          message:
            'Select a case to check its included fans against the motherboard fan headers.',
        },
      ],
    })
    expect(checkFanHeaders(null, null).issues[0]?.message).toBe(
      'Select a case to check its included fans against the motherboard fan headers.',
    )
  })

  it('asks for a motherboard when the case includes fans and none is selected', () => {
    expect(checkFanHeaders(null, pcCase(2, 'Fractal Design North'))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'fan-headers-missing',
          message: 'Select a motherboard to check the chassis fan headers.',
        },
      ],
    })
  })

  it('reports a case that does not list included fans', () => {
    expect(checkFanHeaders(board(4), pcCase(undefined, 'Mystery case'))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'fan-headers-missing',
          message: 'Mystery case does not list how many fans it includes.',
        },
      ],
    })
    expect(
      checkFanHeaders(board(4), pcCase(null, 'Mystery case')).issues[0]?.message,
    ).toBe('Mystery case does not list how many fans it includes.')
    expect(
      checkFanHeaders(null, pcCase(undefined, 'Mystery case')).issues[0]?.message,
    ).toBe('Mystery case does not list how many fans it includes.')
  })

  it('reports a motherboard that does not list chassis fan headers', () => {
    expect(
      checkFanHeaders(
        board(undefined, 'Mystery board'),
        pcCase(2, 'Fractal Design North'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'fan-headers-missing',
          message: 'Mystery board does not list chassis fan headers.',
        },
      ],
    })
    expect(
      checkFanHeaders(board(null, 'Mystery board'), pcCase(2)).issues[0]?.message,
    ).toBe('Mystery board does not list chassis fan headers.')
  })

  it('reports both parts when neither lists a fan count', () => {
    expect(
      checkFanHeaders(
        board(undefined, 'Mystery board'),
        pcCase(undefined, 'Mystery case'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'fan-headers-missing',
          message:
            'Mystery case does not list how many fans it includes, and Mystery board does not list chassis fan headers.',
        },
      ],
    })
  })

  it('treats a count that is not a whole number of zero or more as missing data', () => {
    for (const includedFans of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkFanHeaders(board(4), pcCase(includedFans, 'Odd case'))
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.code).toBe('fan-headers-missing')
      expect(result.issues[0]?.message).toBe(
        'Odd case does not list how many fans it includes.',
      )
    }

    for (const fanHeaders of [-1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkFanHeaders(
        board(fanHeaders, 'Odd board'),
        pcCase(2, 'Fractal Design North'),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list chassis fan headers.',
      )
    }
  })
})

describe('sample case fans and motherboard fan headers', () => {
  it('records included fans on every case and chassis fan headers on every board', () => {
    const headers: Record<string, number> = {
      'board-b650': 4,
      'board-b550': 6,
      'board-b550m': 2,
      'board-b450': 4,
      'board-z790': 4,
      'board-z890': 5,
      'board-b650m': 3,
    }
    const fans: Record<string, number> = {
      'case-north': 2,
      'case-lancool': 3,
      'case-h510': 2,
      'case-nr200': 2,
      'case-sg13': 0,
    }

    expect(Object.keys(headers)).toEqual(motherboards.map((part) => part.id))
    for (const part of motherboards) {
      expect(part.fanHeaders).toBe(headers[part.id])
    }

    expect(Object.keys(fans)).toEqual(cases.map((part) => part.id))
    for (const part of cases) {
      expect(part.includedFans).toBe(fans[part.id])
    }
  })

  it('fits every sample case except the Lancool 216 on the B550M DS3H', () => {
    const lancool = cases.find((part) => part.id === 'case-lancool')
    const ds3h = motherboards.find((part) => part.id === 'board-b550m')
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    if (!lancool || !ds3h || !b650) {
      throw new Error('expected the Lancool 216, the DS3H, and the B650-PLUS')
    }

    const north = cases.find((part) => part.id === 'case-north')
    if (!north) throw new Error('expected the Fractal Design North')
    expect(checkFanHeaders(b650, north)).toEqual({ status: 'ok', issues: [] })

    for (const board of motherboards) {
      for (const pcCase of cases) {
        const result = checkFanHeaders(board, pcCase)
        if (board.id === 'board-b550m' && pcCase.id === 'case-lancool') {
          expect(result).toEqual({
            status: 'short',
            issues: [
              {
                code: 'fan-headers-short',
                message:
                  'Lian Li Lancool 216 (3 fans) needs more chassis fan headers than Gigabyte B550M DS3H provides (2 fan headers). A splitter or hub can power the extra fan.',
              },
            ],
          })
        } else {
          expect(result).toEqual({ status: 'ok', issues: [] })
        }
      }
    }

    expect(checkFanHeaders(ds3h, lancool).status).toBe('short')
  })
})

describe('checkGpuPcie', () => {
  const card = (pcieGen?: number | null, name = 'Sample graphics card') => ({
    name,
    pcieGen,
  })
  const board = (x16PcieGen?: number | null, name = 'Sample motherboard') => ({
    name,
    x16PcieGen,
  })

  it('accepts a graphics card that matches the primary x16 slot', () => {
    expect(
      checkGpuPcie(
        card(4, 'NVIDIA GeForce RTX 4060'),
        board(4, 'ASUS TUF Gaming B650-PLUS'),
      ),
    ).toEqual({
      status: 'ok',
      linkGen: 4,
      issues: [],
    })
  })

  it('accepts an older graphics card and keeps the card generation', () => {
    expect(
      checkGpuPcie(
        card(4, 'NVIDIA GeForce RTX 4060'),
        board(5, 'ASUS ROG Strix Z890-F'),
      ),
    ).toEqual({
      status: 'ok',
      linkGen: 4,
      issues: [],
    })
    expect(checkGpuPcie(card(3), board(5)).linkGen).toBe(3)
  })

  it('warns when the graphics card is newer than the primary x16 slot', () => {
    expect(
      checkGpuPcie(card(4, 'NVIDIA GeForce RTX 4060'), board(3, 'PCIe 3.0 board')),
    ).toEqual({
      status: 'newer',
      linkGen: 3,
      issues: [
        {
          code: 'gpu-pcie-newer',
          message:
            'NVIDIA GeForce RTX 4060 (PCIe 4.0) is newer than the primary x16 slot on PCIe 3.0 board supports (PCIe 3.0). It will run at PCIe 3.0.',
        },
      ],
    })
    expect(checkGpuPcie(card(5), board(4)).status).toBe('newer')
    expect(checkGpuPcie(card(5), board(4)).linkGen).toBe(4)
  })

  it('asks for a graphics card when none is selected', () => {
    expect(checkGpuPcie(null, board(4))).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'gpu-pcie-missing',
          message:
            'Select a graphics card to check its PCIe generation against the motherboard.',
        },
      ],
    })
  })

  it('asks for a motherboard when a graphics card lists a generation and none is selected', () => {
    expect(checkGpuPcie(card(4, 'NVIDIA GeForce RTX 4060'), null)).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'gpu-pcie-missing',
          message:
            'Select a motherboard to check the primary x16 PCIe generation.',
        },
      ],
    })
  })

  it('reports a graphics card that does not list a PCIe generation', () => {
    expect(checkGpuPcie(card(undefined, 'Bare card'), board(4))).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'gpu-pcie-missing',
          message: 'Bare card does not list a PCIe generation.',
        },
      ],
    })
    expect(
      checkGpuPcie(card(null, 'Bare card'), board(4)).issues[0]?.message,
    ).toBe('Bare card does not list a PCIe generation.')
    expect(
      checkGpuPcie(card(undefined, 'Bare card'), null).issues[0]?.message,
    ).toBe('Bare card does not list a PCIe generation.')
  })

  it('reports a motherboard that does not list a primary x16 PCIe generation', () => {
    expect(
      checkGpuPcie(
        card(4, 'NVIDIA GeForce RTX 4060'),
        board(undefined, 'Mystery board'),
      ),
    ).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'gpu-pcie-missing',
          message: 'Mystery board does not list a primary x16 PCIe generation.',
        },
      ],
    })
    expect(
      checkGpuPcie(card(4), board(null, 'Mystery board')).issues[0]?.message,
    ).toBe('Mystery board does not list a primary x16 PCIe generation.')
  })

  it('reports both parts when neither lists a PCIe generation', () => {
    expect(
      checkGpuPcie(
        card(undefined, 'Bare card'),
        board(undefined, 'Mystery board'),
      ),
    ).toEqual({
      status: 'missing',
      linkGen: null,
      issues: [
        {
          code: 'gpu-pcie-missing',
          message:
            'Bare card does not list a PCIe generation, and Mystery board does not list a primary x16 PCIe generation.',
        },
      ],
    })
  })

  it('treats a generation other than 3, 4, or 5 as missing data', () => {
    for (const pcieGen of [0, 2, 6, 4.5, Number.NaN]) {
      const result = checkGpuPcie(card(pcieGen, 'Odd card'), board(4))
      expect(result.status).toBe('missing')
      expect(result.linkGen).toBeNull()
      expect(result.issues[0]?.message).toBe(
        'Odd card does not list a PCIe generation.',
      )
    }

    for (const x16PcieGen of [0, 2, 6, 4.5, Number.NaN]) {
      const result = checkGpuPcie(
        card(4, 'NVIDIA GeForce RTX 4060'),
        board(x16PcieGen, 'Odd board'),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd board does not list a primary x16 PCIe generation.',
      )
    }
  })
})

describe('sample graphics card PCIe generation', () => {
  it('records a generation on every graphics card and every primary x16 slot', () => {
    const generations = [3, 4, 5]

    expect(gpus.length).toBeGreaterThan(0)
    for (const part of gpus) {
      expect(generations).toContain(part.pcieGen)
    }

    expect(motherboards.length).toBeGreaterThan(0)
    for (const part of motherboards) {
      expect(generations).toContain(part.x16PcieGen)
    }
  })

  it('runs the sample PCIe 4.0 cards at their own speed on PCIe 4.0 and 5.0 primary slots', () => {
    const gen4 = gpus.filter((part) => part.pcieGen === 4)
    expect(gen4.map((part) => part.id).sort()).toEqual([
      'gpu-4060',
      'gpu-4070',
      'gpu-4090',
      'gpu-7800xt',
    ])

    for (const card of gen4) {
      for (const board of motherboards) {
        if (board.x16PcieGen != null && board.x16PcieGen < 4) {
          expect(checkGpuPcie(card, board).status).toBe('newer')
          continue
        }
        expect(checkGpuPcie(card, board)).toEqual({
          status: 'ok',
          linkGen: 4,
          issues: [],
        })
      }
    }
  })

  it('warns when the RTX 5070 is paired with a PCIe 4.0 primary slot', () => {
    const card = gpus.find((part) => part.id === 'gpu-5070')
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const b550 = motherboards.find((part) => part.id === 'board-b550')
    const ds3h = motherboards.find((part) => part.id === 'board-b550m')
    const b650m = motherboards.find((part) => part.id === 'board-b650m')
    const z790 = motherboards.find((part) => part.id === 'board-z790')
    const z890 = motherboards.find((part) => part.id === 'board-z890')
    if (!card || !b650 || !b550 || !ds3h || !b650m || !z790 || !z890) {
      throw new Error('expected the RTX 5070 and the sample motherboards')
    }

    expect(card.pcieGen).toBe(5)
    expect(checkGpuPcie(card, b650)).toEqual({
      status: 'newer',
      linkGen: 4,
      issues: [
        {
          code: 'gpu-pcie-newer',
          message:
            'NVIDIA GeForce RTX 5070 (PCIe 5.0) is newer than the primary x16 slot on ASUS TUF Gaming B650-PLUS supports (PCIe 4.0). It will run at PCIe 4.0.',
        },
      ],
    })
    expect(checkGpuPcie(card, b550).status).toBe('newer')
    expect(checkGpuPcie(card, ds3h).status).toBe('newer')
    expect(checkGpuPcie(card, b650m).status).toBe('newer')
    expect(b650.x16PcieGen).toBe(4)
    expect(b550.x16PcieGen).toBe(4)
    expect(ds3h.x16PcieGen).toBe(4)
    expect(b650m.x16PcieGen).toBe(4)

    for (const part of [z790, z890]) {
      expect(part.x16PcieGen).toBe(5)
      expect(checkGpuPcie(card, part)).toEqual({
        status: 'ok',
        linkGen: 5,
        issues: [],
      })
    }
  })
})

describe('checkRamClearance', () => {
  const kit = (heightMm?: number | null, name = 'Sample memory') => ({
    name,
    heightMm,
  })
  const air = (
    ramClearanceMm?: number | null,
    name = 'Sample cooler',
  ) => ({
    name,
    cooling: 'air' as const,
    ramClearanceMm,
  })
  const aio = (
    name = 'Sample liquid cooler',
    ramClearanceMm?: number | null,
  ) => ({
    name,
    cooling: 'liquid' as const,
    ramClearanceMm,
  })

  it('accepts a kit that matches the RAM clearance exactly', () => {
    expect(
      checkRamClearance(
        kit(35, 'Corsair Vengeance 32GB DDR5-6000'),
        air(35, 'Noctua NH-L12S'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a kit that is shorter than the RAM clearance', () => {
    expect(
      checkRamClearance(
        kit(33, 'G.Skill Flare X5 32GB DDR5-5600'),
        air(35, 'Noctua NH-L12S'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(checkRamClearance(kit(34.9), air(35)).status).toBe('ok')
  })

  it('warns when the kit is taller than the RAM clearance', () => {
    expect(
      checkRamClearance(
        kit(35, 'Corsair Vengeance 32GB DDR5-6000'),
        air(32, 'Noctua NH-D15'),
      ),
    ).toEqual({
      status: 'too-tall',
      issues: [
        {
          code: 'ram-clearance-too-tall',
          message:
            "Corsair Vengeance 32GB DDR5-6000 (35mm) is taller than Noctua NH-D15's RAM clearance (32mm).",
        },
      ],
    })
    expect(checkRamClearance(kit(35.1), air(35)).status).toBe('too-tall')
  })

  it('skips a liquid cooler', () => {
    expect(
      checkRamClearance(
        kit(56, 'Tall kit'),
        aio('Arctic Liquid Freezer III 360'),
      ),
    ).toEqual({ status: 'skipped', issues: [] })
    expect(
      checkRamClearance(kit(56, 'Tall kit'), aio('Pump block', 32)),
    ).toEqual({ status: 'skipped', issues: [] })
    expect(checkRamClearance(null, aio('Arctic Liquid Freezer III 240'))).toEqual({
      status: 'skipped',
      issues: [],
    })
  })

  it('asks for a cooler when none is selected', () => {
    expect(checkRamClearance(kit(35), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'ram-clearance-missing',
          message: 'Select a CPU cooler to check RAM clearance.',
        },
      ],
    })
    expect(checkRamClearance(null, null).issues[0]?.message).toBe(
      'Select a CPU cooler to check RAM clearance.',
    )
  })

  it('asks for a memory kit when an air cooler is selected and none is', () => {
    expect(checkRamClearance(null, air(35, 'Noctua NH-L12S'))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'ram-clearance-missing',
          message: 'Select a memory kit to check its height against the cooler.',
        },
      ],
    })
  })

  it('reports a kit that does not list a module height', () => {
    expect(checkRamClearance(kit(undefined, 'Bare kit'), air(35))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'ram-clearance-missing',
          message: 'Bare kit does not list a module height.',
        },
      ],
    })
    expect(checkRamClearance(kit(null, 'Bare kit'), air(35)).issues[0]?.message).toBe(
      'Bare kit does not list a module height.',
    )
  })

  it('reports a cooler that does not list RAM clearance', () => {
    expect(
      checkRamClearance(
        kit(35, 'Corsair Vengeance 32GB DDR5-6000'),
        air(undefined, 'Noctua NH-L9a'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'ram-clearance-missing',
          message: 'Noctua NH-L9a does not list RAM clearance.',
        },
      ],
    })
    expect(
      checkRamClearance(kit(35), air(null, 'Noctua NH-L9a')).issues[0]?.message,
    ).toBe('Noctua NH-L9a does not list RAM clearance.')
  })

  it('reports both parts when neither lists a measurement', () => {
    expect(
      checkRamClearance(kit(undefined, 'Bare kit'), air(undefined, 'Mystery cooler')),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'ram-clearance-missing',
          message:
            'Bare kit does not list a module height, and Mystery cooler does not list RAM clearance.',
        },
      ],
    })
  })

  it('treats a non-positive height or clearance as missing data', () => {
    for (const heightMm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkRamClearance(kit(heightMm, 'Odd kit'), air(35))
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd kit does not list a module height.',
      )
    }

    for (const ramClearanceMm of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkRamClearance(
        kit(35, 'Corsair Vengeance 32GB DDR5-6000'),
        air(ramClearanceMm, 'Odd cooler'),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd cooler does not list RAM clearance.',
      )
    }
  })
})

describe('sample RAM clearance', () => {
  it('records a module height on every kit', () => {
    const heights: Record<string, number> = {
      'mem-ddr5-6000': 35,
      'mem-ddr5-5600': 33,
      'mem-ddr4-3600': 34,
      'mem-ddr4-3200': 42,
      'mem-ddr5-64': 35,
      'mem-ddr5-128': 35,
    }

    expect(Object.keys(heights).sort()).toEqual(memory.map((part) => part.id).sort())
    for (const part of memory) {
      expect(part.heightMm).toBe(heights[part.id])
    }
  })

  it('records RAM clearance on the air coolers that overhang the DIMMs', () => {
    const clearances: Record<string, number> = {
      'cooler-l12s': 35,
      'cooler-pa120': 45,
      'cooler-nhd15': 32,
    }

    for (const [id, clearance] of Object.entries(clearances)) {
      const part = coolers.find((item) => item.id === id)
      if (!part || !('ramClearanceMm' in part)) {
        throw new Error(`expected RAM clearance on ${id}`)
      }
      expect(part.ramClearanceMm).toBe(clearance)
      expect(part.cooling).toBe('air')
    }

    const lowProfile = coolers.find((part) => part.id === 'cooler-l9a')
    expect(lowProfile?.cooling).toBe('air')
    expect(lowProfile).not.toHaveProperty('ramClearanceMm')

    const liquid = coolers.filter((part) => part.cooling === 'liquid')
    expect(liquid.map((part) => part.id).sort()).toEqual([
      'cooler-lf240',
      'cooler-lf360',
      'cooler-ml120',
    ])
    for (const part of liquid) {
      expect(part).not.toHaveProperty('ramClearanceMm')
    }
  })

  it('fits the starter kit under the NH-L12S and warns on the NH-D15', () => {
    const vengeance = memory.find((part) => part.id === 'mem-ddr5-6000')
    const flare = memory.find((part) => part.id === 'mem-ddr5-5600')
    const lpx = memory.find((part) => part.id === 'mem-ddr4-3600')
    const ripjaws = memory.find((part) => part.id === 'mem-ddr4-3200')
    const l12s = coolers.find((part) => part.id === 'cooler-l12s')
    const nhd15 = coolers.find((part) => part.id === 'cooler-nhd15')
    const assassin = coolers.find((part) => part.id === 'cooler-pa120')
    const l9a = coolers.find((part) => part.id === 'cooler-l9a')
    const freezer = coolers.find((part) => part.id === 'cooler-lf360')
    if (
      !vengeance ||
      !flare ||
      !lpx ||
      !ripjaws ||
      !l12s ||
      !nhd15 ||
      !assassin ||
      !l9a ||
      !freezer
    ) {
      throw new Error('expected the sample memory and coolers')
    }

    expect(checkRamClearance(vengeance, l12s)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkRamClearance(flare, l12s).status).toBe('ok')
    expect(checkRamClearance(lpx, l12s).status).toBe('ok')
    expect(checkRamClearance(ripjaws, l12s)).toEqual({
      status: 'too-tall',
      issues: [
        {
          code: 'ram-clearance-too-tall',
          message:
            "G.Skill Ripjaws V 32GB DDR4-3200 (42mm) is taller than Noctua NH-L12S's RAM clearance (35mm).",
        },
      ],
    })

    for (const kit of memory) {
      expect(checkRamClearance(kit, nhd15).status).toBe('too-tall')
      expect(checkRamClearance(kit, assassin)).toEqual({
        status: 'ok',
        issues: [],
      })
      expect(checkRamClearance(kit, l9a).status).toBe('missing')
      expect(checkRamClearance(kit, freezer)).toEqual({
        status: 'skipped',
        issues: [],
      })
    }

    expect(checkRamClearance(vengeance, nhd15).issues[0]?.message).toBe(
      "Corsair Vengeance 32GB DDR5-6000 (35mm) is taller than Noctua NH-D15's RAM clearance (32mm).",
    )
    expect(checkRamClearance(vengeance, l9a).issues[0]?.message).toBe(
      'Noctua NH-L9a does not list RAM clearance.',
    )
  })
})

describe('checkPsuLength', () => {
  const unit = (lengthMm?: number | null, name = 'Sample PSU') => ({
    name,
    lengthMm,
  })

  const limit = (maxPsuLengthMm?: number | null, name = 'Sample case') => ({
    name,
    maxPsuLengthMm,
  })

  it('accepts a supply that is shorter than the case allows', () => {
    expect(checkPsuLength(unit(140), limit(255))).toEqual({
      status: 'ok',
      issues: [],
    })
  })

  it('accepts a supply that matches the case limit exactly', () => {
    expect(
      checkPsuLength(
        unit(150, 'Corsair CX550'),
        limit(150, 'SilverStone SUGO SG13'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a fractional length that is no longer than the limit', () => {
    expect(checkPsuLength(unit(149.5), limit(150)).status).toBe('ok')
    expect(checkPsuLength(unit(150), limit(150.5)).status).toBe('ok')
  })

  it('rejects a supply that is longer than the case allows', () => {
    expect(
      checkPsuLength(
        unit(160, 'Corsair RM650x'),
        limit(150, 'SilverStone SUGO SG13'),
      ),
    ).toEqual({
      status: 'too-long',
      issues: [
        {
          code: 'psu-too-long',
          message:
            'Corsair RM650x (160mm) is longer than SilverStone SUGO SG13 allows (150mm).',
        },
      ],
    })
    expect(checkPsuLength(unit(150.1), limit(150)).status).toBe('too-long')
  })

  it('asks for a power supply before it asks for a case', () => {
    expect(checkPsuLength(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-length-missing',
          message: 'Select a power supply to check its length.',
        },
      ],
    })
    expect(checkPsuLength(null, limit(150)).issues[0]?.message).toBe(
      'Select a power supply to check its length.',
    )
  })

  it('asks for a case when a supply is already selected', () => {
    expect(checkPsuLength(unit(140, 'Corsair CX550'), null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-length-missing',
          message: 'Select a case to check the power supply length.',
        },
      ],
    })
  })

  it('does not treat a missing length as zero', () => {
    expect(
      checkPsuLength(unit(undefined, 'Bare supply'), limit(150, 'Sample case')),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'psu-length-missing',
          message: 'Bare supply does not list a length.',
        },
      ],
    })
    expect(
      checkPsuLength(unit(null, 'Bare supply'), limit(150)).issues[0]?.message,
    ).toBe('Bare supply does not list a length.')
    expect(
      checkPsuLength(unit(140), limit(undefined, 'Mystery case')).issues[0]
        ?.message,
    ).toBe('Mystery case does not list a maximum power supply length.')
    expect(
      checkPsuLength(unit(null, 'Bare supply'), limit(null, 'Mystery case'))
        .issues[0]?.message,
    ).toBe(
      'Bare supply does not list a length, and Mystery case does not list a maximum power supply length.',
    )

    for (const lengthMm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkPsuLength(unit(lengthMm, 'Odd supply'), limit(150))
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd supply does not list a length.',
      )
    }

    for (const maxPsuLengthMm of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = checkPsuLength(
        unit(140, 'Corsair CX550'),
        limit(maxPsuLengthMm, 'Odd case'),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe(
        'Odd case does not list a maximum power supply length.',
      )
    }
  })
})

describe('sample power supply length', () => {
  it('records a length on every supply and a maximum on every case', () => {
    const lengths: Record<string, number> = {
      'psu-550': 140,
      'psu-650': 160,
      'psu-750': 140,
      'psu-850': 160,
      'psu-1000': 160,
      'psu-sf750': 100,
    }
    const limits: Record<string, number> = {
      'case-north': 255,
      'case-lancool': 220,
      'case-h510': 200,
      'case-nr200': 135,
      'case-sg13': 150,
    }

    expect(Object.keys(lengths).sort()).toEqual(psus.map((part) => part.id).sort())
    expect(Object.keys(limits).sort()).toEqual(cases.map((part) => part.id).sort())
    for (const part of psus) {
      expect(part.lengthMm).toBe(lengths[part.id])
    }
    for (const part of cases) {
      expect(part.maxPsuLengthMm).toBe(limits[part.id])
    }
  })

  it('fits the short ATX supplies in the SG13 and rejects the 160mm supplies', () => {
    const cx550 = psus.find((part) => part.id === 'psu-550')
    const focus = psus.find((part) => part.id === 'psu-750')
    const rm650 = psus.find((part) => part.id === 'psu-650')
    const rm850 = psus.find((part) => part.id === 'psu-850')
    const straight = psus.find((part) => part.id === 'psu-1000')
    const sf750 = psus.find((part) => part.id === 'psu-sf750')
    const north = cases.find((part) => part.id === 'case-north')
    const lancool = cases.find((part) => part.id === 'case-lancool')
    const h510 = cases.find((part) => part.id === 'case-h510')
    const nr200 = cases.find((part) => part.id === 'case-nr200')
    const sg13 = cases.find((part) => part.id === 'case-sg13')
    if (
      !cx550 ||
      !focus ||
      !rm650 ||
      !rm850 ||
      !straight ||
      !sf750 ||
      !north ||
      !lancool ||
      !h510 ||
      !nr200 ||
      !sg13
    ) {
      throw new Error('expected the sample supplies and cases')
    }

    for (const pcCase of [north, lancool, h510, sg13]) {
      expect(checkPsuLength(cx550, pcCase)).toEqual({
        status: 'ok',
        issues: [],
      })
      expect(checkPsuLength(focus, pcCase).status).toBe('ok')
    }

    for (const supply of [rm650, rm850, straight]) {
      expect(checkPsuLength(supply, north).status).toBe('ok')
      expect(checkPsuLength(supply, lancool).status).toBe('ok')
      expect(checkPsuLength(supply, h510).status).toBe('ok')
      expect(checkPsuLength(supply, sg13)).toEqual({
        status: 'too-long',
        issues: [
          {
            code: 'psu-too-long',
            message: `${supply.name} (160mm) is longer than SilverStone SUGO SG13 allows (150mm).`,
          },
        ],
      })
      expect(checkPsuLength(supply, nr200).status).toBe('too-long')
    }

    expect(checkPsuLength(cx550, nr200)).toEqual({
      status: 'too-long',
      issues: [
        {
          code: 'psu-too-long',
          message:
            'Corsair CX550 (140mm) is longer than Cooler Master NR200P allows (135mm).',
        },
      ],
    })
    expect(checkPsuLength(focus, nr200).status).toBe('too-long')
    expect(checkPsuLength(sf750, nr200)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkPsuLength(sf750, sg13).status).toBe('ok')
    expect(checkPsuLength(sf750, north).status).toBe('ok')
  })
})

describe('checkChipsetSupport', () => {
  const processor = (
    generation?: Cpu['generation'],
    name = 'Sample CPU',
    socket: Cpu['socket'] | null = 'AM5',
  ) => ({
    name,
    socket,
    generation,
  })

  const platform = (
    cpuGenerations?: Motherboard['cpuGenerations'],
    biosCpuGenerations?: Motherboard['biosCpuGenerations'],
    name = 'Sample motherboard',
    chipset: string | null = 'B650',
    socket: Motherboard['socket'] | null = 'AM5',
  ) => ({
    name,
    socket,
    chipset,
    cpuGenerations,
    biosCpuGenerations,
  })

  it('accepts a generation the chipset lists', () => {
    expect(
      checkChipsetSupport(
        processor('zen-4', 'AMD Ryzen 5 7600'),
        platform(['zen-4'], undefined, 'ASUS TUF Gaming B650-PLUS', 'B650'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('accepts a generation listed for native support even when it is also on the BIOS list', () => {
    expect(
      checkChipsetSupport(
        processor('zen-3', 'AMD Ryzen 7 5800X', 'AM4'),
        platform(
          ['zen-2', 'zen-3'],
          ['zen-3'],
          'MSI MAG B550 Tomahawk',
          'B550',
          'AM4',
        ),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('flags a generation the chipset does not list', () => {
    expect(
      checkChipsetSupport(
        processor('zen+', 'AMD Ryzen 5 2600', 'AM4'),
        platform(
          ['zen-2', 'zen-3'],
          undefined,
          'MSI MAG B550 Tomahawk',
          'B550',
          'AM4',
        ),
      ),
    ).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'chipset-unsupported',
          message:
            'AMD Ryzen 5 2600 (Zen+) is not supported by MSI MAG B550 Tomahawk (B550).',
        },
      ],
    })
  })

  it('warns when support depends on a BIOS update', () => {
    expect(
      checkChipsetSupport(
        processor('zen-3', 'AMD Ryzen 7 5800X', 'AM4'),
        platform(
          ['zen', 'zen+', 'zen-2'],
          ['zen-3'],
          'MSI B450 Tomahawk MAX II',
          'B450',
          'AM4',
        ),
      ),
    ).toEqual({
      status: 'bios',
      issues: [
        {
          code: 'chipset-bios',
          message:
            'AMD Ryzen 7 5800X (Zen 3) may need a BIOS update on MSI B450 Tomahawk MAX II (B450).',
        },
      ],
    })
    expect(
      checkChipsetSupport(
        processor('raptor-lake-refresh', 'Intel Core i5-14600K', 'LGA1700'),
        platform(
          ['alder-lake', 'raptor-lake'],
          ['raptor-lake-refresh'],
          'Gigabyte Z790 Aorus Elite',
          'Z790',
          'LGA1700',
        ),
      ).status,
    ).toBe('bios')
  })

  it('omits the chipset name when the board does not list one', () => {
    expect(
      checkChipsetSupport(
        processor('zen+', 'AMD Ryzen 5 2600', 'AM4'),
        platform(['zen-3'], undefined, 'Mystery board', null, 'AM4'),
      ).issues[0]?.message,
    ).toBe('AMD Ryzen 5 2600 (Zen+) is not supported by Mystery board.')
    expect(
      checkChipsetSupport(
        processor('zen-3', 'AMD Ryzen 7 5800X', 'AM4'),
        platform(['zen-2'], ['zen-3'], 'Mystery board', '   ', 'AM4'),
      ).issues[0]?.message,
    ).toBe('AMD Ryzen 7 5800X (Zen 3) may need a BIOS update on Mystery board.')
  })

  it('skips the check when the sockets differ', () => {
    expect(
      checkChipsetSupport(
        processor('zen+', 'AMD Ryzen 5 2600', 'AM4'),
        platform(['zen-4'], undefined, 'ASUS TUF Gaming B650-PLUS', 'B650', 'AM5'),
      ),
    ).toEqual({ status: 'skipped', issues: [] })
  })

  it('still compares generations when one socket is not listed', () => {
    expect(
      checkChipsetSupport(
        { name: 'AMD Ryzen 5 2600', generation: 'zen+' },
        platform(
          ['zen-2', 'zen-3'],
          undefined,
          'MSI MAG B550 Tomahawk',
          'B550',
          'AM4',
        ),
      ).status,
    ).toBe('unsupported')
  })

  it('asks for a processor or a motherboard when one is not selected', () => {
    expect(checkChipsetSupport(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'chipset-missing',
          message: 'Select a processor to check chipset support.',
        },
      ],
    })
    expect(
      checkChipsetSupport(null, platform(['zen-4'])).issues[0]?.message,
    ).toBe('Select a processor to check chipset support.')
    expect(
      checkChipsetSupport(processor('zen-4', 'AMD Ryzen 5 7600'), null),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'chipset-missing',
          message: 'Select a motherboard to check chipset support.',
        },
      ],
    })
  })

  it('reports the part that does not list chipset support', () => {
    expect(
      checkChipsetSupport(
        processor(undefined, 'Bare CPU'),
        platform(undefined, undefined, 'Mystery board'),
      ),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'chipset-missing',
          message:
            'Bare CPU does not list a generation, and Mystery board does not list the processor generations its chipset supports.',
        },
      ],
    })
    expect(
      checkChipsetSupport(
        processor(null, 'Bare CPU'),
        platform(['zen-4'], undefined, 'ASUS TUF Gaming B650-PLUS'),
      ).issues[0]?.message,
    ).toBe('Bare CPU does not list a generation.')
    expect(
      checkChipsetSupport(
        processor('zen-4', 'AMD Ryzen 5 7600'),
        platform([], [], 'ASUS TUF Gaming B650-PLUS'),
      ).issues[0]?.message,
    ).toBe(
      'ASUS TUF Gaming B650-PLUS does not list the processor generations its chipset supports.',
    )
  })

  it('treats an unknown generation as missing data', () => {
    for (const generation of ['coffee-lake', '', 12] as unknown as Cpu['generation'][]) {
      const result = checkChipsetSupport(
        processor(generation, 'Odd CPU'),
        platform(['zen-4'], undefined, 'ASUS TUF Gaming B650-PLUS'),
      )
      expect(result.status).toBe('missing')
      expect(result.issues[0]?.message).toBe('Odd CPU does not list a generation.')
    }

    const result = checkChipsetSupport(
      processor('zen-4', 'AMD Ryzen 5 7600'),
      platform(
        ['zen-9'] as unknown as Motherboard['cpuGenerations'],
        ['not-a-generation'] as unknown as Motherboard['biosCpuGenerations'],
        'Odd board',
      ),
    )
    expect(result.status).toBe('missing')
    expect(result.issues[0]?.message).toBe(
      'Odd board does not list the processor generations its chipset supports.',
    )
  })
})

describe('sample chipset support', () => {
  function part<T>(items: readonly T[], id: string): T {
    const found = items.find((item) => (item as { id: string }).id === id)
    if (!found) throw new Error(`expected ${id} in the catalog`)
    return found
  }

  it('records a generation on every processor and chipset support on every board', () => {
    const generations = [
      'zen',
      'zen+',
      'zen-2',
      'zen-3',
      'zen-4',
      'alder-lake',
      'raptor-lake',
      'raptor-lake-refresh',
      'arrow-lake',
    ]

    expect(cpus.length).toBeGreaterThan(0)
    for (const cpu of cpus) {
      expect(generations).toContain(cpu.generation)
    }

    expect(motherboards.length).toBeGreaterThan(0)
    for (const board of motherboards) {
      expect(typeof board.chipset).toBe('string')
      expect(board.chipset?.length).toBeGreaterThan(0)
      const bios =
        'biosCpuGenerations' in board ? board.biosCpuGenerations : undefined
      const listed = [...board.cpuGenerations, ...(bios ?? [])]
      expect(listed.length).toBeGreaterThan(0)
      for (const generation of listed) {
        expect(generations).toContain(generation)
      }
    }
  })

  it('accepts the sample pairs the chipset supports outright', () => {
    const pairs = [
      ['cpu-7600', 'board-b650'],
      ['cpu-7600', 'board-b650m'],
      ['cpu-5800x', 'board-b550'],
      ['cpu-5800x', 'board-b550m'],
      ['cpu-2600', 'board-b450'],
      ['cpu-265k', 'board-z890'],
    ] as const

    for (const [cpuId, boardId] of pairs) {
      expect(
        checkChipsetSupport(part(cpus, cpuId), part(motherboards, boardId)),
      ).toEqual({ status: 'ok', issues: [] })
    }
  })

  it('warns when a sample processor needs a BIOS update', () => {
    const zen3 = part(cpus, 'cpu-5800x')
    const b450 = part(motherboards, 'board-b450')
    const intel = part(cpus, 'cpu-14600k')
    const intelF = part(cpus, 'cpu-14600kf')
    const z790 = part(motherboards, 'board-z790')

    expect(checkChipsetSupport(zen3, b450)).toEqual({
      status: 'bios',
      issues: [
        {
          code: 'chipset-bios',
          message:
            'AMD Ryzen 7 5800X (Zen 3) may need a BIOS update on MSI B450 Tomahawk MAX II (B450).',
        },
      ],
    })
    expect(checkChipsetSupport(intel, z790)).toEqual({
      status: 'bios',
      issues: [
        {
          code: 'chipset-bios',
          message:
            'Intel Core i5-14600K (Raptor Lake Refresh) may need a BIOS update on Gigabyte Z790 Aorus Elite (Z790).',
        },
      ],
    })
    expect(checkChipsetSupport(intelF, z790).status).toBe('bios')
  })

  it('flags a Zen+ processor on B550', () => {
    const zen = part(cpus, 'cpu-2600')
    const b550 = part(motherboards, 'board-b550')
    const ds3h = part(motherboards, 'board-b550m')

    expect(checkChipsetSupport(zen, b550)).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'chipset-unsupported',
          message:
            'AMD Ryzen 5 2600 (Zen+) is not supported by MSI MAG B550 Tomahawk (B550).',
        },
      ],
    })
    expect(checkChipsetSupport(zen, ds3h)).toEqual({
      status: 'unsupported',
      issues: [
        {
          code: 'chipset-unsupported',
          message:
            'AMD Ryzen 5 2600 (Zen+) is not supported by Gigabyte B550M DS3H (B550).',
        },
      ],
    })
  })

  it('skips chipset support when the sample sockets differ', () => {
    expect(
      checkChipsetSupport(part(cpus, 'cpu-7600'), part(motherboards, 'board-b550')),
    ).toEqual({ status: 'skipped', issues: [] })
    expect(
      checkChipsetSupport(part(cpus, 'cpu-5800x'), part(motherboards, 'board-b650')),
    ).toEqual({ status: 'skipped', issues: [] })
  })
})

describe('checkSataPorts', () => {
  const sata = (name: string) => ({ name, interface: 'SATA' as const })
  const nvme = (name: string) => ({ name, interface: 'M.2 NVMe' as const })
  const board = (
    sataPorts?: number | null,
    m2DisablesSataPorts?: number | null,
    name = 'Sample board',
  ) => ({ name, sataPorts, m2DisablesSataPorts })
  const drives = (count: number) =>
    Array.from({ length: count }, (_, index) => sata(`Drive ${index + 1}`))

  it('accepts one SATA drive when the motherboard has ports to spare', () => {
    expect(checkSataPorts([sata('Samsung 870 EVO 1TB')], board(4, 0))).toEqual({
      status: 'ok',
      sataPorts: 4,
      disabledPorts: 0,
      availablePorts: 4,
      issues: [],
    })
  })

  it('accepts a SATA drive count that matches the ports exactly', () => {
    expect(checkSataPorts(drives(4), board(4, 0))).toEqual({
      status: 'ok',
      sataPorts: 4,
      disabledPorts: 0,
      availablePorts: 4,
      issues: [],
    })
  })

  it('rejects more SATA drives than the motherboard has ports', () => {
    expect(checkSataPorts(drives(5), board(4, 0))).toEqual({
      status: 'too-many',
      sataPorts: 4,
      disabledPorts: 0,
      availablePorts: 4,
      issues: [
        {
          code: 'sata-ports-too-many',
          message:
            'Drive 1, Drive 2, Drive 3, Drive 4, and Drive 5 (5 SATA drives) do not fit Sample board (4 SATA ports).',
        },
      ],
    })
  })

  it('does not disable SATA ports when no M.2 drive is selected', () => {
    expect(
      checkSataPorts([sata('Samsung 870 EVO 1TB')], board(6, 2, 'MSI B450 Tomahawk MAX II')),
    ).toEqual({
      status: 'ok',
      sataPorts: 6,
      disabledPorts: 0,
      availablePorts: 6,
      issues: [],
    })
  })

  it('warns when an M.2 drive disables ports the SATA drives still fit', () => {
    expect(
      checkSataPorts(
        [nvme('WD Black SN770 1TB')],
        board(6, 2, 'MSI B450 Tomahawk MAX II'),
      ),
    ).toEqual({
      status: 'reduced',
      sataPorts: 6,
      disabledPorts: 2,
      availablePorts: 4,
      issues: [
        {
          code: 'sata-ports-reduced',
          message:
            'The M.2 slot disables 2 of 6 SATA ports on MSI B450 Tomahawk MAX II, leaving 4 SATA ports.',
        },
      ],
    })

    expect(
      checkSataPorts(
        [...drives(4), nvme('WD Black SN770 1TB')],
        board(6, 2, 'MSI B450 Tomahawk MAX II'),
      ),
    ).toEqual({
      status: 'reduced',
      sataPorts: 6,
      disabledPorts: 2,
      availablePorts: 4,
      issues: [
        {
          code: 'sata-ports-reduced',
          message:
            'Drive 1, Drive 2, Drive 3, and Drive 4 (4 SATA drives) fit in the 4 SATA ports left on MSI B450 Tomahawk MAX II. The M.2 slot disables 2 of 6 SATA ports.',
        },
      ],
    })
  })

  it('rejects SATA drives that no longer fit after the M.2 slot disables ports', () => {
    expect(
      checkSataPorts(
        [...drives(5), nvme('WD Black SN770 1TB')],
        board(6, 2, 'MSI B450 Tomahawk MAX II'),
      ),
    ).toEqual({
      status: 'too-many',
      sataPorts: 6,
      disabledPorts: 2,
      availablePorts: 4,
      issues: [
        {
          code: 'sata-ports-too-many',
          message:
            'Drive 1, Drive 2, Drive 3, Drive 4, and Drive 5 (5 SATA drives) do not fit MSI B450 Tomahawk MAX II (4 SATA ports left). The M.2 slot disables 2 of 6 SATA ports.',
        },
      ],
    })
  })

  it('disables the listed ports once when more than one M.2 drive is selected', () => {
    expect(
      checkSataPorts(
        [nvme('WD Black SN770 1TB'), nvme('Samsung 990 Pro 2TB'), ...drives(4)],
        board(6, 2),
      ).status,
    ).toBe('reduced')
    expect(
      checkSataPorts(
        [nvme('WD Black SN770 1TB'), nvme('Samsung 990 Pro 2TB')],
        board(6, 2),
      ),
    ).toMatchObject({ status: 'reduced', disabledPorts: 2, availablePorts: 4 })
  })

  it('does not treat a missing port count as zero', () => {
    expect(checkSataPorts([sata('Samsung 870 EVO 1TB')], board(undefined, 0))).toEqual({
      status: 'missing',
      sataPorts: null,
      disabledPorts: null,
      availablePorts: null,
      issues: [
        {
          code: 'sata-ports-missing',
          message: 'Sample board does not list SATA ports.',
        },
      ],
    })

    for (const sataPorts of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(checkSataPorts([sata('Samsung 870 EVO 1TB')], board(sataPorts, 0)).status).toBe(
        'missing',
      )
    }
  })

  it('does not treat a missing M.2 disable count as zero', () => {
    expect(
      checkSataPorts([nvme('WD Black SN770 1TB'), sata('Samsung 870 EVO 1TB')], board(6)),
    ).toEqual({
      status: 'missing',
      sataPorts: null,
      disabledPorts: null,
      availablePorts: null,
      issues: [
        {
          code: 'sata-ports-missing',
          message:
            'Sample board does not list how many SATA ports an M.2 drive disables.',
        },
      ],
    })

    expect(
      checkSataPorts([sata('Samsung 870 EVO 1TB')], board(6, undefined)),
    ).toEqual({
      status: 'ok',
      sataPorts: 6,
      disabledPorts: 0,
      availablePorts: 6,
      issues: [],
    })
  })

  it('asks for a drive and for a motherboard', () => {
    expect(checkSataPorts([], board(4, 0))).toEqual({
      status: 'missing',
      sataPorts: null,
      disabledPorts: null,
      availablePorts: null,
      issues: [
        {
          code: 'sata-ports-missing',
          message: 'Select a drive to check SATA ports.',
        },
      ],
    })
    expect(checkSataPorts(null, null).issues[0]?.message).toBe(
      'Select a drive to check SATA ports.',
    )
    expect(checkSataPorts([sata('Samsung 870 EVO 1TB')], null)).toEqual({
      status: 'missing',
      sataPorts: null,
      disabledPorts: null,
      availablePorts: null,
      issues: [
        {
          code: 'sata-ports-missing',
          message: 'Select a motherboard to check SATA ports.',
        },
      ],
    })
  })

  it('asks when a drive does not list an interface', () => {
    expect(
      checkSataPorts([{ name: 'Bare drive', interface: null }], board(4, 0)),
    ).toEqual({
      status: 'missing',
      sataPorts: null,
      disabledPorts: null,
      availablePorts: null,
      issues: [
        {
          code: 'sata-ports-missing',
          message: 'Bare drive does not list a SATA or M.2 interface.',
        },
      ],
    })
  })

  it('caps a disable count that is higher than the port count', () => {
    expect(
      checkSataPorts(
        [nvme('WD Black SN770 1TB'), sata('Samsung 870 EVO 1TB')],
        board(6, 8),
      ),
    ).toEqual({
      status: 'too-many',
      sataPorts: 6,
      disabledPorts: 6,
      availablePorts: 0,
      issues: [
        {
          code: 'sata-ports-too-many',
          message:
            'Samsung 870 EVO 1TB (SATA) does not fit Sample board (0 SATA ports left). The M.2 slot disables 6 of 6 SATA ports.',
        },
      ],
    })
  })

  it('records how many SATA ports an M.2 drive disables on every sample board', () => {
    const disabled: Record<string, number> = {
      'board-b650': 0,
      'board-b550': 0,
      'board-b550m': 0,
      'board-b450': 2,
      'board-z790': 0,
      'board-z890': 0,
      'board-b650m': 0,
    }

    expect(Object.keys(disabled)).toHaveLength(motherboards.length)
    for (const part of motherboards) {
      expect(part.m2DisablesSataPorts).toBe(disabled[part.id])
    }
  })

  it('warns for an NVMe drive on the B450 and keeps the other sample boards', () => {
    const sn770 = storage.find((part) => part.id === 'drive-sn770')
    const evo = storage.find((part) => part.id === 'drive-870evo')
    const b450 = motherboards.find((part) => part.id === 'board-b450')
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    if (!sn770 || !evo || !b450 || !b650) {
      throw new Error('expected the SATA port sample parts')
    }

    expect(checkSataPorts([sn770], b450).status).toBe('reduced')
    expect(checkSataPorts([sn770], b450).availablePorts).toBe(4)
    expect(checkSataPorts([evo], b450)).toMatchObject({
      status: 'ok',
      availablePorts: 6,
      disabledPorts: 0,
    })
    expect(checkSataPorts([sn770], b650)).toMatchObject({
      status: 'ok',
      sataPorts: 4,
      disabledPorts: 0,
      availablePorts: 4,
    })

    for (const part of motherboards) {
      if (part.id === 'board-b450') continue
      expect(checkSataPorts([sn770], part).status).toBe('ok')
    }
  })
})

describe('checkCpuPowerConnectors', () => {
  const cpuBoard = (
    cpuPower?: { eightPin?: number | null; fourPin?: number | null } | null,
    name = 'Sample motherboard',
  ) => ({ name, cpuPower })

  const epsSupply = (epsCables?: number | null, name = 'Sample PSU') => ({
    name,
    epsCables,
  })

  it('formats an 8-pin, an 8+4, an 8+8, and the EPS cables', () => {
    expect(formatCpuPowerSockets(1, 0)).toBe('8-pin')
    expect(formatCpuPowerSockets(1, 1)).toBe('8+4-pin')
    expect(formatCpuPowerSockets(2, 0)).toBe('8+8-pin')
    expect(formatCpuPowerSockets(0, 1)).toBe('4-pin')
    expect(formatCpuPowerSockets(0, 0)).toBe('no CPU power connector')
    expect(formatEpsCables(0)).toBe('no EPS cable')
    expect(formatEpsCables(1)).toBe('1x 4+4-pin EPS')
    expect(formatEpsCables(2)).toBe('2x 4+4-pin EPS')
  })

  it('accepts a supply that fills every CPU power socket', () => {
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 0 }, 'MSI MAG B550 Tomahawk'),
        epsSupply(1, 'Corsair CX550'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 1 }, 'ASUS TUF Gaming B650-PLUS'),
        epsSupply(2, 'Corsair RM650x'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 2, fourPin: 0 }, 'ASUS ROG Strix Z890-F'),
        epsSupply(2, 'Corsair RM850x'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 0 }, 'MSI MAG B550 Tomahawk'),
        epsSupply(2, 'Corsair RM650x'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 0, fourPin: 1 }, '4-pin board'),
        epsSupply(1, 'Corsair CX550'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 0, fourPin: 0 }, 'No CPU power'),
        epsSupply(0, 'Bare supply'),
      ),
    ).toEqual({ status: 'ok', issues: [] })
  })

  it('warns when a supply leaves an extra CPU power socket empty', () => {
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 1 }, 'ASUS TUF Gaming B650-PLUS'),
        epsSupply(1, 'Corsair CX550'),
      ),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'cpu-power-short',
          message:
            'ASUS TUF Gaming B650-PLUS (8+4-pin) can run on the EPS cable from Corsair CX550 (1x 4+4-pin EPS). The extra 4-pin connector is not connected.',
        },
      ],
    })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 2, fourPin: 0 }, 'ASUS ROG Strix Z890-F'),
        epsSupply(1, 'Corsair CX550'),
      ),
    ).toEqual({
      status: 'short',
      issues: [
        {
          code: 'cpu-power-short',
          message:
            'ASUS ROG Strix Z890-F (8+8-pin) can run on the EPS cable from Corsair CX550 (1x 4+4-pin EPS). The extra 8-pin connector is not connected.',
        },
      ],
    })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 2, fourPin: 1 }, '8+8+4 board'),
        epsSupply(2, 'Two cables'),
      ).issues[0]?.message,
    ).toBe(
      '8+8+4 board (8+8+4-pin) can run on the EPS cables from Two cables (2x 4+4-pin EPS). The extra 4-pin connector is not connected.',
    )
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 2, fourPin: 1 }, '8+8+4 board'),
        epsSupply(1, 'One cable'),
      ).issues[0]?.message,
    ).toBe(
      '8+8+4 board (8+8+4-pin) can run on the EPS cable from One cable (1x 4+4-pin EPS). The extra CPU power connectors are not connected.',
    )
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 3, fourPin: 0 }, '8+8+8 board'),
        epsSupply(1, 'One cable'),
      ).issues[0]?.message,
    ).toBe(
      '8+8+8 board (8+8+8-pin) can run on the EPS cable from One cable (1x 4+4-pin EPS). The extra 8-pin connectors are not connected.',
    )
  })

  it('rejects a supply that cannot start the board', () => {
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 0 }, 'MSI MAG B550 Tomahawk'),
        epsSupply(0, 'Bare supply'),
      ),
    ).toEqual({
      status: 'insufficient',
      issues: [
        {
          code: 'cpu-power-insufficient',
          message:
            'MSI MAG B550 Tomahawk (8-pin) needs an EPS cable to start, and Bare supply provides no EPS cable.',
        },
      ],
    })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 1 }, 'ASUS TUF Gaming B650-PLUS'),
        epsSupply(0, 'Bare supply'),
      ).issues[0]?.message,
    ).toBe(
      'ASUS TUF Gaming B650-PLUS (8+4-pin) needs an EPS cable to start, and Bare supply provides no EPS cable.',
    )
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 0, fourPin: 1 }, '4-pin board'),
        epsSupply(0, 'Bare supply'),
      ).issues[0]?.message,
    ).toBe(
      '4-pin board (4-pin) needs an EPS cable to start, and Bare supply provides no EPS cable.',
    )
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 0, fourPin: 2 }, 'Two 4-pin sockets'),
        epsSupply(1, 'Corsair CX550'),
      ),
    ).toEqual({
      status: 'insufficient',
      issues: [
        {
          code: 'cpu-power-insufficient',
          message:
            'Two 4-pin sockets (2x 4-pin) needs 2x 4+4-pin EPS to start, and Corsair CX550 provides 1x 4+4-pin EPS.',
        },
      ],
    })
  })

  it('asks for a motherboard or a power supply before comparing', () => {
    expect(checkCpuPowerConnectors(null, null)).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cpu-power-missing',
          message: 'Select a motherboard to check CPU power connectors.',
        },
      ],
    })
    expect(checkCpuPowerConnectors(null, epsSupply(2))).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cpu-power-missing',
          message: 'Select a motherboard to check CPU power connectors.',
        },
      ],
    })
    expect(
      checkCpuPowerConnectors(cpuBoard({ eightPin: 1, fourPin: 0 }), null),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cpu-power-missing',
          message: 'Select a power supply to check CPU power connectors.',
        },
      ],
    })
  })

  it('skips a comparison when the connector counts are not listed', () => {
    expect(
      checkCpuPowerConnectors(cpuBoard(undefined), epsSupply(undefined)),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cpu-power-missing',
          message:
            'Sample motherboard does not list CPU power connectors, and Sample PSU does not list EPS cables.',
        },
      ],
    })
    expect(checkCpuPowerConnectors(cpuBoard(null), epsSupply(1)).status).toBe(
      'missing',
    )
    expect(
      checkCpuPowerConnectors(cpuBoard({ eightPin: 1 }), epsSupply(1)),
    ).toEqual({
      status: 'missing',
      issues: [
        {
          code: 'cpu-power-missing',
          message: 'Sample motherboard does not list CPU power connectors.',
        },
      ],
    })
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 0 }),
        epsSupply(undefined),
      ).issues[0]?.message,
    ).toBe('Sample PSU does not list EPS cables.')
    expect(
      checkCpuPowerConnectors(
        cpuBoard({ eightPin: 1, fourPin: 0 }),
        epsSupply(null),
      ).status,
    ).toBe('missing')

    for (const eightPin of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        checkCpuPowerConnectors(
          cpuBoard({ eightPin, fourPin: 0 }),
          epsSupply(1),
        ).status,
      ).toBe('missing')
    }
    for (const epsCables of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        checkCpuPowerConnectors(
          cpuBoard({ eightPin: 1, fourPin: 0 }),
          epsSupply(epsCables),
        ).status,
      ).toBe('missing')
    }
    expect(
      checkCpuPowerConnectors(
        { name: 'Sample motherboard', cpuPower: '8+4' },
        epsSupply(1),
      ).status,
    ).toBe('missing')
  })

  it('records CPU power sockets on every board and EPS cables on every supply', () => {
    const sockets: Record<string, { eightPin: number; fourPin: number }> = {
      'board-b650': { eightPin: 1, fourPin: 1 },
      'board-b550': { eightPin: 1, fourPin: 0 },
      'board-b550m': { eightPin: 1, fourPin: 0 },
      'board-b450': { eightPin: 1, fourPin: 0 },
      'board-z790': { eightPin: 2, fourPin: 0 },
      'board-z890': { eightPin: 2, fourPin: 0 },
      'board-b650m': { eightPin: 1, fourPin: 0 },
    }
    const cables: Record<string, number> = {
      'psu-550': 1,
      'psu-650': 2,
      'psu-750': 2,
      'psu-850': 2,
      'psu-1000': 2,
      'psu-sf750': 2,
    }

    expect(Object.keys(sockets)).toHaveLength(motherboards.length)
    expect(Object.keys(cables)).toHaveLength(psus.length)
    for (const part of motherboards) {
      expect(part.cpuPower).toEqual(sockets[part.id])
    }
    for (const part of psus) {
      expect(part.epsCables).toBe(cables[part.id])
    }
  })

  it('pairs the sample boards with supplies that fit and one cable that leaves a socket empty', () => {
    const b650 = motherboards.find((part) => part.id === 'board-b650')
    const b550 = motherboards.find((part) => part.id === 'board-b550')
    const z890 = motherboards.find((part) => part.id === 'board-z890')
    const z790 = motherboards.find((part) => part.id === 'board-z790')
    const cx550 = psus.find((part) => part.id === 'psu-550')
    const rm650 = psus.find((part) => part.id === 'psu-650')
    const rm850 = psus.find((part) => part.id === 'psu-850')
    if (!b650 || !b550 || !z890 || !z790 || !cx550 || !rm650 || !rm850) {
      throw new Error('expected the CPU power sample parts')
    }

    expect(checkCpuPowerConnectors(b550, cx550)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkCpuPowerConnectors(b650, rm650)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkCpuPowerConnectors(z890, rm850)).toEqual({
      status: 'ok',
      issues: [],
    })
    expect(checkCpuPowerConnectors(b650, cx550).status).toBe('short')
    expect(checkCpuPowerConnectors(z890, cx550).status).toBe('short')
    expect(checkCpuPowerConnectors(z790, cx550).status).toBe('short')

    for (const board of motherboards) {
      const needed =
        (board.cpuPower?.eightPin ?? 0) + (board.cpuPower?.fourPin ?? 0)
      for (const supply of psus) {
        const status = checkCpuPowerConnectors(board, supply).status
        expect(status).toBe((supply.epsCables ?? 0) >= needed ? 'ok' : 'short')
      }
    }
  })
})
