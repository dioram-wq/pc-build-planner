import { describe, expect, it } from 'vitest'
import type {
  BoardFormFactor,
  Case,
  Cpu,
  CpuCooler,
  CpuSocket,
  Gpu,
  Memory,
  MemoryType,
  Motherboard,
  Psu,
  StorageDrive,
  StorageInterface,
} from './compatibility.ts'
import {
  checkPartOption,
  filterPartOptions,
  formatIncompatibleOption,
  sortPartOptionsByPrice,
  type SelectedBuild,
} from './partOption.ts'
import { cpus, gpus, motherboards, psus } from './parts.ts'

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
    id: `board-${socket}-${memoryType}`,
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
    id: `drive-${storageInterface}`,
    name,
    interface: storageInterface,
    formFactor: storageInterface === 'M.2 NVMe' ? 'M.2' : '2.5"',
  }
}

function emptyBuild(): SelectedBuild {
  return {
    cpu: null,
    motherboard: null,
    memory: null,
    gpu: null,
    cooler: null,
    case: null,
    psu: null,
    storage: null,
  }
}

function selected(partial: Partial<SelectedBuild> = {}): SelectedBuild {
  return { ...emptyBuild(), ...partial }
}

const compatible = { compatible: true, conflicts: [] }

describe('formatIncompatibleOption', () => {
  it('returns an empty suffix when there is no conflict', () => {
    expect(formatIncompatibleOption([])).toBe('')
  })

  it('names one conflict after an em dash', () => {
    expect(formatIncompatibleOption(['socket AM5'])).toBe(
      ' — incompatible: socket AM5',
    )
  })

  it('joins several conflicts in the order given', () => {
    expect(
      formatIncompatibleOption(['socket AM5', 'memory DDR5', 'no M.2 slots']),
    ).toBe(' — incompatible: socket AM5, memory DDR5, no M.2 slots')
  })
})

describe('checkPartOption', () => {
  describe('compatible parts', () => {
    const ryzen = () => cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = () => board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 4)
    const ddr5 = () => kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000')
    const rtx4060 = () => card(115, 'NVIDIA GeForce RTX 4060', 240)
    const lowCooler = () => tower(70, 'Noctua NH-L12S')
    const north = () => chassis(355, 170, 'Fractal Design North')
    const rm650 = () => supply(650, 'Corsair RM650x')
    const nvme = () => drive('M.2 NVMe', 'WD Black SN770 1TB')

    const matching = () =>
      selected({
        cpu: ryzen(),
        motherboard: b650(),
        memory: ddr5(),
        gpu: rtx4060(),
        cooler: lowCooler(),
        case: north(),
        psu: rm650(),
        storage: nvme(),
      })

    it('accepts a processor that uses the motherboard socket', () => {
      expect(checkPartOption('cpu', ryzen(), matching())).toEqual(compatible)
    })

    it('accepts a processor with no integrated graphics when a graphics card is selected', () => {
      const kf = cpu('LGA1700', 'Intel Core i5-14600KF', 125, false)

      expect(
        checkPartOption(
          'cpu',
          kf,
          selected({ gpu: card(115, 'NVIDIA GeForce RTX 4060', 240) }),
        ),
      ).toEqual(compatible)
    })

    it('accepts a motherboard that matches the processor, memory, and drive', () => {
      expect(checkPartOption('motherboard', b650(), matching())).toEqual(
        compatible,
      )
    })

    it('accepts memory that uses the motherboard type', () => {
      expect(checkPartOption('memory', ddr5(), matching())).toEqual(compatible)
    })

    it('accepts a kit that fits the slots and the maximum', () => {
      const motherboard = board(
        'AM5',
        'ASRock B650M-HDV/M.2',
        'DDR5',
        1,
        4,
        'Micro-ATX',
        2,
        96,
      )
      const memory = kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000', 2, 32)
      const build = selected({ motherboard, memory })

      expect(checkPartOption('memory', memory, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
    })

    it('accepts a kit that matches the slot count and the maximum exactly', () => {
      const motherboard = board('AM5', 'Exact board', 'DDR5', 2, 4, 'ATX', 2, 64)
      const memory = kit('DDR5', 'Exact kit', 2, 64)
      const build = selected({ motherboard, memory })

      expect(checkPartOption('memory', memory, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
    })

    it('accepts a cooler that supports the processor socket', () => {
      const cooler = tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])
      const build = selected({ cpu: ryzen(), cooler })

      expect(checkPartOption('cooler', cooler, build)).toEqual(compatible)
      expect(checkPartOption('cpu', ryzen(), build)).toEqual(compatible)
    })

    it('accepts a cooler that lists only the processor socket', () => {
      const cooler = tower(40, 'AM5 only', ['AM5'])
      const build = selected({ cpu: ryzen(), cooler, case: north() })

      expect(checkPartOption('cooler', cooler, build)).toEqual(compatible)
      expect(checkPartOption('cpu', ryzen(), build)).toEqual(compatible)
    })

    it('accepts a graphics card and cooler that fit the case exactly', () => {
      const fit = chassis(240, 70)
      const build = selected({
        gpu: rtx4060(),
        cooler: lowCooler(),
        case: fit,
      })

      expect(checkPartOption('gpu', rtx4060(), build)).toEqual(compatible)
      expect(checkPartOption('cooler', lowCooler(), build)).toEqual(compatible)
      expect(checkPartOption('case', fit, build)).toEqual(compatible)
    })

    it('accepts a SATA drive when the motherboard has a SATA port', () => {
      const sata = drive('SATA', 'Samsung 870 EVO 1TB')
      const motherboard = board('AM5', 'Sample motherboard', 'DDR5', 1, 1)
      const build = selected({ motherboard, storage: sata })

      expect(checkPartOption('storage', sata, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
    })

    it('accepts a supply that covers the estimated draw', () => {
      expect(checkPartOption('psu', rm650(), matching())).toEqual(compatible)
    })

    it('accepts a card when the supply matches its 8-pin count', () => {
      const gpu = card(263, 'AMD Radeon RX 7800 XT', 267, [
        { eightPin: 2, twelveVhpwr: 0 },
      ])
      const psu = supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 })
      const build = selected({ gpu, psu, case: north() })

      expect(checkPartOption('gpu', gpu, build)).toEqual(compatible)
      expect(checkPartOption('psu', psu, build)).toEqual(compatible)
    })

    it('accepts a 12VHPWR supply for a card that lists that alternative', () => {
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304, [
        { eightPin: 3, twelveVhpwr: 0 },
        { eightPin: 0, twelveVhpwr: 1 },
      ])
      const psu = supply(1000, 'be quiet! Straight Power 12', {
        eightPin: 0,
        twelveVhpwr: 1,
      })

      expect(checkPartOption('gpu', gpu, selected({ gpu, psu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', psu, selected({ gpu, psu }))).toEqual(
        compatible,
      )
    })

    it('leaves an NVMe drive newer than the M.2 slots unmarked', () => {
      const driveGen5 = {
        ...drive('M.2 NVMe', 'Crucial T705 1TB'),
        pcieGen: 5 as const,
      }
      const driveGen4 = {
        ...drive('M.2 NVMe', 'WD Black SN770 1TB'),
        pcieGen: 4 as const,
      }
      const gen4Board = {
        ...board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5'),
        m2PcieGen: 4 as const,
      }
      const gen5Board = {
        ...board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5'),
        m2PcieGen: 5 as const,
      }
      const unlistedDrive = drive('M.2 NVMe', 'Bare NVMe')
      const unlistedBoard = board('AM5', 'Mystery board')

      expect(
        checkPartOption(
          'storage',
          driveGen5,
          selected({ motherboard: gen4Board, storage: driveGen5 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          gen4Board,
          selected({ motherboard: gen4Board, storage: driveGen5 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'storage',
          driveGen4,
          selected({ motherboard: gen5Board, storage: driveGen4 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'storage',
          unlistedDrive,
          selected({ motherboard: gen4Board, storage: unlistedDrive }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          unlistedBoard,
          selected({ motherboard: unlistedBoard, storage: driveGen4 }),
        ),
      ).toEqual(compatible)
    })

    it('leaves a graphics card newer than the primary x16 slot unmarked', () => {
      const gen5 = {
        ...card(250, 'NVIDIA GeForce RTX 5070', 242, [
          { eightPin: 2, twelveVhpwr: 0 },
          { eightPin: 0, twelveVhpwr: 1 },
        ]),
        pcieGen: 5 as const,
      }
      const gen4 = {
        ...card(115, 'NVIDIA GeForce RTX 4060', 240),
        pcieGen: 4 as const,
      }
      const gen4Board = {
        ...board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5'),
        x16PcieGen: 4 as const,
      }
      const gen5Board = {
        ...board('LGA1851', 'ASUS ROG Strix Z890-F', 'DDR5'),
        x16PcieGen: 5 as const,
      }
      const unlistedCard = card(115, 'Bare card', 240)
      const unlistedBoard = board('AM5', 'Mystery board')

      expect(
        checkPartOption(
          'gpu',
          gen5,
          selected({ motherboard: gen4Board, gpu: gen5 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          gen4Board,
          selected({ motherboard: gen4Board, gpu: gen5 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'gpu',
          gen4,
          selected({ motherboard: gen5Board, gpu: gen4 }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'gpu',
          unlistedCard,
          selected({ motherboard: gen4Board, gpu: unlistedCard }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          unlistedBoard,
          selected({ motherboard: unlistedBoard, gpu: gen4 }),
        ),
      ).toEqual(compatible)
    })

    it('leaves a kit taller than the cooler RAM clearance unmarked', () => {
      const tall = { ...kit('DDR5', 'G.Skill Ripjaws V 32GB DDR4-3200'), heightMm: 42 }
      const short = {
        ...kit('DDR5', 'G.Skill Flare X5 32GB DDR5-5600'),
        heightMm: 33,
      }
      const bare = kit('DDR5', 'Bare kit')
      const tight = { ...tower(165, 'Noctua NH-D15'), ramClearanceMm: 32 }
      const roomy = {
        ...tower(157, 'Thermalright Peerless Assassin 120'),
        ramClearanceMm: 45,
      }
      const unlisted = tower(37, 'Noctua NH-L9a')
      const aio = {
        ...liquid(360, 'Arctic Liquid Freezer III 360'),
        ramClearanceMm: 32,
      }

      expect(
        checkPartOption('memory', tall, selected({ memory: tall, cooler: tight })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', tight, selected({ memory: tall, cooler: tight })),
      ).toEqual(compatible)
      expect(
        checkPartOption('memory', short, selected({ memory: short, cooler: roomy })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', aio, selected({ memory: tall, cooler: aio })),
      ).toEqual(compatible)
      expect(
        checkPartOption('memory', bare, selected({ memory: bare, cooler: tight })),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'cooler',
          unlisted,
          selected({ memory: tall, cooler: unlisted }),
        ),
      ).toEqual(compatible)
    })

    it('leaves a front USB-C mismatch unmarked', () => {
      const motherboard = {
        ...board('AM4', 'Gigabyte B550M DS3H', 'DDR4'),
        frontUsbCHeader: false,
      }
      const withPort = {
        ...chassis(355, 170, 'Fractal Design North'),
        frontUsbC: true,
      }
      const withoutPort = {
        ...chassis(270, 61, 'SilverStone SUGO SG13'),
        frontUsbC: false,
      }
      const unlisted = {
        ...chassis(355, 170, 'Mystery case'),
        frontUsbC: undefined,
      } as unknown as Case
      const build = selected({ motherboard, case: withPort })

      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
      expect(checkPartOption('case', withPort, build)).toEqual(compatible)
      expect(
        checkPartOption('case', withoutPort, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption('motherboard', motherboard, selected({ case: unlisted })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', unlisted, selected({ motherboard })),
      ).toEqual(compatible)
    })

    it('leaves a front USB-A header shortfall unmarked', () => {
      const motherboard = {
        ...board('AM5', 'ASUS TUF Gaming B650-PLUS'),
        usb32Gen1Headers: 1,
      }
      const short = {
        ...chassis(355, 170, 'Four-port case'),
        frontUsbAHeaders: 2,
      }
      const north = {
        ...chassis(355, 170, 'Fractal Design North'),
        frontUsbAHeaders: 1,
      }
      const none = {
        ...chassis(270, 61, 'USB 2.0 case'),
        frontUsbAHeaders: 0,
      }
      const bare = {
        ...board('AM4', 'Bare board', 'DDR4'),
        usb32Gen1Headers: 0,
      }
      const unlistedCase = {
        ...chassis(355, 170, 'Mystery case'),
        frontUsbAHeaders: undefined,
      } as unknown as Case
      const unlistedBoard = {
        ...board('AM5', 'Mystery board'),
        usb32Gen1Headers: undefined,
      } as unknown as Motherboard
      const build = selected({ motherboard, case: short })

      expect(checkPartOption('case', short, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
      expect(
        checkPartOption('case', north, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', none, selected({ motherboard: bare })),
      ).toEqual(compatible)
      expect(
        checkPartOption('motherboard', bare, selected({ case: north })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', unlistedCase, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          unlistedBoard,
          selected({ case: short }),
        ),
      ).toEqual(compatible)
    })

    it('leaves a fan header shortfall unmarked', () => {
      const motherboard = {
        ...board('AM4', 'Gigabyte B550M DS3H', 'DDR4'),
        fanHeaders: 2,
      }
      const lancool = {
        ...chassis(392, 180, 'Lian Li Lancool 216'),
        includedFans: 3,
      }
      const north = {
        ...chassis(355, 170, 'Fractal Design North'),
        includedFans: 2,
      }
      const sg13 = {
        ...chassis(270, 61, 'SilverStone SUGO SG13'),
        includedFans: 0,
      }
      const unlistedCase = {
        ...chassis(355, 170, 'Mystery case'),
        includedFans: undefined,
      } as unknown as Case
      const unlistedBoard = {
        ...board('AM4', 'Mystery board', 'DDR4'),
        fanHeaders: undefined,
      } as unknown as Motherboard
      const build = selected({ motherboard, case: lancool })

      expect(checkPartOption('case', lancool, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
      expect(
        checkPartOption('case', north, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', sg13, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', unlistedCase, selected({ motherboard })),
      ).toEqual(compatible)
      expect(
        checkPartOption('motherboard', unlistedBoard, selected({ case: lancool })),
      ).toEqual(compatible)
    })

    it('leaves a kit faster than the supported speed unmarked', () => {
      const memory = { ...kit('DDR5', 'Fast kit'), speedMt: 7200 }
      const motherboard = { ...board('AM5', 'Board'), maxMemorySpeedMt: 6000 }
      const processor = { ...cpu('AM5', 'CPU'), maxMemorySpeedMt: 5200 }
      const build = selected({ cpu: processor, motherboard, memory })

      expect(checkPartOption('memory', memory, build)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
      expect(checkPartOption('cpu', processor, build)).toEqual(compatible)
    })

    it('leaves a tight supply unmarked when it still covers the draw', () => {
      const build = selected({
        cpu: ryzen(),
        gpu: rtx4060(),
      })

      expect(checkPartOption('psu', supply(280), build)).toEqual(compatible)
      expect(checkPartOption('psu', supply(350), build)).toEqual(compatible)
    })

    it('ignores the part already chosen in the same slot', () => {
      const build = selected({
        cpu: cpu('AM4'),
        motherboard: b650(),
      })

      expect(checkPartOption('cpu', ryzen(), build)).toEqual(compatible)
    })

    it('accepts a motherboard the case lists and a case that lists that board', () => {
      const motherboard = board('AM5', 'ATX board', 'DDR5', 2, 4, 'Micro-ATX')
      const pcCase = chassis(355, 170, 'ATX case', ['ATX', 'Micro-ATX'])
      const build = selected({ motherboard, case: pcCase })

      expect(checkPartOption('motherboard', motherboard, build)).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, build)).toEqual(compatible)
    })

    it('does not mark a processor or graphics card for power draw', () => {
      const hotCpu = cpu('AM5', 'Hot CPU', 250)
      const hungryGpu = card(450, 'Hungry GPU', 200)
      const build = selected({
        cpu: hotCpu,
        motherboard: b650(),
        gpu: hungryGpu,
        case: north(),
        psu: supply(100),
      })

      expect(checkPartOption('cpu', hotCpu, build)).toEqual(compatible)
      expect(checkPartOption('gpu', hungryGpu, build)).toEqual(compatible)
      expect(checkPartOption('psu', supply(100), build)).toEqual({
        compatible: false,
        conflicts: ['below 800W'],
      })
    })
  })

  describe('incompatible parts', () => {
    it('names the motherboard socket a processor does not match', () => {
      expect(
        checkPartOption(
          'cpu',
          cpu('AM4', 'AMD Ryzen 7 5800X'),
          selected({ motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS') }),
        ),
      ).toEqual({ compatible: false, conflicts: ['socket AM5'] })
    })

    it('names the processor socket a motherboard does not match', () => {
      expect(
        checkPartOption(
          'motherboard',
          board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5'),
          selected({ cpu: cpu('AM5', 'AMD Ryzen 5 7600') }),
        ),
      ).toEqual({ compatible: false, conflicts: ['socket AM5'] })
    })

    it('names the memory type a kit does not match', () => {
      expect(
        checkPartOption(
          'memory',
          kit('DDR4', 'Corsair Vengeance LPX 32GB DDR4-3600'),
          selected({ motherboard: board('AM5', 'B650', 'DDR5') }),
        ),
      ).toEqual({ compatible: false, conflicts: ['memory DDR5'] })
    })

    it('marks a kit with too many modules, and the board for that kit', () => {
      const motherboard = board(
        'AM5',
        'ASRock B650M-HDV/M.2',
        'DDR5',
        1,
        4,
        'Micro-ATX',
        2,
        96,
      )
      const memory = kit('DDR5', 'Corsair Vengeance 64GB DDR5-5600', 4, 64)

      expect(
        checkPartOption('memory', memory, selected({ motherboard })),
      ).toEqual({ compatible: false, conflicts: ['2 DIMM slots'] })
      expect(
        checkPartOption('motherboard', motherboard, selected({ memory })),
      ).toEqual({ compatible: false, conflicts: ['4 modules'] })
    })

    it('marks a kit over the maximum, and the board for that kit', () => {
      const motherboard = board(
        'AM5',
        'ASRock B650M-HDV/M.2',
        'DDR5',
        1,
        4,
        'Micro-ATX',
        2,
        96,
      )
      const memory = kit('DDR5', 'Kingston Fury Beast 128GB DDR5-5600', 2, 128)

      expect(
        checkPartOption('memory', memory, selected({ motherboard })),
      ).toEqual({ compatible: false, conflicts: ['96GB memory limit'] })
      expect(
        checkPartOption('motherboard', motherboard, selected({ memory })),
      ).toEqual({ compatible: false, conflicts: ['128GB memory'] })
    })

    it('marks one module and one gigabyte over the limit', () => {
      const motherboard = board('AM5', 'Compact board', 'DDR5', 1, 2, 'ATX', 2, 64)
      const memory = kit('DDR5', 'Tall kit', 3, 65)

      expect(
        checkPartOption('memory', memory, selected({ motherboard })),
      ).toEqual({
        compatible: false,
        conflicts: ['2 DIMM slots', '64GB memory limit'],
      })
      expect(
        checkPartOption('motherboard', motherboard, selected({ memory })),
      ).toEqual({
        compatible: false,
        conflicts: ['3 modules', '65GB memory'],
      })
    })

    it('lists the memory type before capacity on a kit', () => {
      expect(
        checkPartOption(
          'memory',
          kit('DDR4', 'Old kit', 4, 128),
          selected({
            motherboard: board('AM5', 'B650', 'DDR5', 2, 4, 'ATX', 2, 96),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['memory DDR5', '2 DIMM slots', '96GB memory limit'],
      })
    })

    it('lists memory capacity after the type and before storage', () => {
      expect(
        checkPartOption(
          'motherboard',
          board('AM4', 'Tiny board', 'DDR4', 0, 0, 'ATX', 2, 64),
          selected({
            cpu: cpu('AM5'),
            memory: kit('DDR5', 'Large kit', 4, 128),
            storage: drive('M.2 NVMe'),
            case: chassis(330, 155, 'Mini case', ['Mini-ITX']),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: [
          'socket AM5',
          'memory DDR5',
          '4 modules',
          '128GB memory',
          'no M.2 slots',
          'case supports Mini-ITX',
        ],
      })
    })

    it('names the kit type a motherboard does not match', () => {
      expect(
        checkPartOption(
          'motherboard',
          board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4'),
          selected({
            cpu: cpu('AM4'),
            memory: kit('DDR5'),
          }),
        ),
      ).toEqual({ compatible: false, conflicts: ['memory DDR5'] })
    })

    it('lists socket, memory, and storage conflicts in that order', () => {
      expect(
        checkPartOption(
          'motherboard',
          board('AM4', 'Tiny board', 'DDR4', 0, 0),
          selected({
            cpu: cpu('AM5'),
            memory: kit('DDR5'),
            storage: drive('M.2 NVMe'),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM5', 'memory DDR5', 'no M.2 slots'],
      })
    })

    it('marks a graphics card one millimetre over the case limit', () => {
      const pcCase = chassis(270, 61, 'SilverStone SUGO SG13')
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 271)

      expect(
        checkPartOption('gpu', gpu, selected({ case: pcCase })),
      ).toEqual({ compatible: false, conflicts: ['270mm GPU limit'] })
      expect(
        checkPartOption('case', pcCase, selected({ gpu })),
      ).toEqual({ compatible: false, conflicts: ['271mm GPU'] })
    })

    it('marks a cooler that misses the processor socket, and the processor for that cooler', () => {
      const cooler = tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)

      expect(
        checkPartOption('cooler', cooler, selected({ cpu: intel })),
      ).toEqual({ compatible: false, conflicts: ['socket LGA1700'] })
      expect(checkPartOption('cpu', intel, selected({ cooler }))).toEqual({
        compatible: false,
        conflicts: ['cooler supports AM4, AM5'],
      })
    })

    it('marks a cooler rated below the processor, and the processor for that cooler', () => {
      const cooler = { ...tower(70, 'Noctua NH-L12S'), ratedTdpWatts: 95 }
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)

      expect(
        checkPartOption('cooler', cooler, selected({ cpu: intel })),
      ).toEqual({ compatible: false, conflicts: ['below 125W'] })
      expect(checkPartOption('cpu', intel, selected({ cooler }))).toEqual({
        compatible: false,
        conflicts: ['cooler rated 95W'],
      })
    })

    it('leaves a cooler unmarked when its rating meets the processor TDP', () => {
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
      const matching = { ...tower(165, 'Noctua NH-D15'), ratedTdpWatts: 125 }
      const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
      const exact = { ...tower(37, 'Noctua NH-L9a'), ratedTdpWatts: 65 }

      expect(
        checkPartOption('cooler', matching, selected({ cpu: intel })),
      ).toEqual(compatible)
      expect(checkPartOption('cpu', intel, selected({ cooler: matching }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('cooler', exact, selected({ cpu: ryzen })),
      ).toEqual(compatible)
      expect(checkPartOption('cpu', ryzen, selected({ cooler: exact }))).toEqual(
        compatible,
      )
    })

    it('lists the thermal shortfall after the socket when both miss', () => {
      const cooler = {
        ...tower(37, 'Noctua NH-L9a', ['AM4', 'AM5']),
        ratedTdpWatts: 65,
      }
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)

      expect(
        checkPartOption('cooler', cooler, selected({ cpu: intel })),
      ).toEqual({
        compatible: false,
        conflicts: ['socket LGA1700', 'below 125W'],
      })
      expect(
        checkPartOption(
          'cpu',
          intel,
          selected({
            motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS'),
            cooler,
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM5', 'cooler supports AM4, AM5', 'cooler rated 65W'],
      })
    })

    it('lists the cooler sockets after the motherboard socket', () => {
      const cooler = tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])

      expect(
        checkPartOption(
          'cpu',
          cpu('LGA1700', 'Intel Core i5-14600K', 125),
          selected({
            motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS'),
            cooler,
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM5', 'cooler supports AM4, AM5'],
      })
    })

    it('lists the processor socket before the cooler height limit', () => {
      const cooler = tower(165, 'Noctua NH-D15', ['AM4', 'AM5'])
      const pcCase = chassis(330, 155, 'Cooler Master NR200P')

      expect(
        checkPartOption(
          'cooler',
          cooler,
          selected({
            cpu: cpu('LGA1700', 'Intel Core i5-14600K', 125),
            case: pcCase,
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket LGA1700', '155mm cooler limit'],
      })
    })

    it('marks a cooler one millimetre over the case limit', () => {
      const pcCase = chassis(330, 155, 'Cooler Master NR200P')
      const cooler = tower(156, 'Noctua NH-D15')

      expect(
        checkPartOption('cooler', cooler, selected({ case: pcCase })),
      ).toEqual({ compatible: false, conflicts: ['155mm cooler limit'] })
      expect(
        checkPartOption('case', pcCase, selected({ cooler })),
      ).toEqual({ compatible: false, conflicts: ['156mm cooler'] })
    })

    it('marks a case for the card and the cooler that miss its limits', () => {
      const pcCase = chassis(270, 61, 'SilverStone SUGO SG13')
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304)
      const cooler = tower(165, 'Noctua NH-D15')

      expect(checkPartOption('case', pcCase, selected({ gpu, cooler }))).toEqual(
        { compatible: false, conflicts: ['304mm GPU', '165mm cooler'] },
      )
    })

    it('marks only the clearance problem that fails', () => {
      const pcCase = chassis(270, 170)
      const gpu = card(200, 'Sample GPU', 304)
      const cooler = tower(70)

      expect(checkPartOption('case', pcCase, selected({ gpu, cooler }))).toEqual(
        { compatible: false, conflicts: ['304mm GPU'] },
      )
    })

    it('marks an M.2 drive when the motherboard has no M.2 slots', () => {
      const nvme = drive('M.2 NVMe', 'WD Black SN770 1TB')
      const motherboard = board('AM5', 'Sample motherboard', 'DDR5', 0, 6)

      expect(
        checkPartOption('storage', nvme, selected({ motherboard })),
      ).toEqual({ compatible: false, conflicts: ['no M.2 slots'] })
      expect(
        checkPartOption('motherboard', motherboard, selected({ storage: nvme })),
      ).toEqual({ compatible: false, conflicts: ['no M.2 slots'] })
    })

    it('marks a SATA drive when the motherboard has no SATA ports', () => {
      const sata = drive('SATA', 'Samsung 870 EVO 1TB')
      const motherboard = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 3, 0)

      expect(
        checkPartOption('storage', sata, selected({ motherboard })),
      ).toEqual({ compatible: false, conflicts: ['no SATA ports'] })
      expect(
        checkPartOption(
          'motherboard',
          motherboard,
          selected({ storage: sata }),
        ),
      ).toEqual({ compatible: false, conflicts: ['no SATA ports'] })
    })

    it('does not mark a drive when an M.2 slot only disables spare SATA ports', () => {
      const b450 = motherboards.find((part) => part.id === 'board-b450')
      if (!b450) throw new Error('expected the B450 sample board')
      const nvme = drive('M.2 NVMe', 'WD Black SN770 1TB')
      const sata = drive('SATA', 'Samsung 870 EVO 1TB')

      expect(checkPartOption('storage', nvme, selected({ motherboard: b450 }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('motherboard', b450, selected({ storage: nvme })),
      ).toEqual(compatible)
      expect(checkPartOption('storage', sata, selected({ motherboard: b450 }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('motherboard', b450, selected({ storage: sata })),
      ).toEqual(compatible)
    })

    it('marks a card the supply cannot plug in, and the supply for that card', () => {
      const gpu = card(263, 'AMD Radeon RX 7800 XT', 267, [
        { eightPin: 2, twelveVhpwr: 0 },
      ])
      const psu = supply(650, 'Small supply', { eightPin: 1, twelveVhpwr: 0 })
      const build = selected({
        cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65),
        gpu,
        psu,
      })

      expect(checkPartOption('gpu', gpu, build)).toEqual({
        compatible: false,
        conflicts: ['supply has 1x 8-pin'],
      })
      expect(checkPartOption('psu', psu, build)).toEqual({
        compatible: false,
        conflicts: ['GPU needs 2x 8-pin'],
      })
    })

    it('lists power connectors after the graphics card length limit', () => {
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304, [
        { eightPin: 3, twelveVhpwr: 0 },
        { eightPin: 0, twelveVhpwr: 1 },
      ])
      const pcCase = chassis(270, 170, 'SilverStone SUGO SG13')
      const psu = supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 })

      expect(
        checkPartOption('gpu', gpu, selected({ case: pcCase, psu })),
      ).toEqual({
        compatible: false,
        conflicts: ['270mm GPU limit', 'supply has 2x 8-pin'],
      })
    })

    it('lists power connectors after a wattage shortfall', () => {
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304, [
        { eightPin: 3, twelveVhpwr: 0 },
        { eightPin: 0, twelveVhpwr: 1 },
      ])
      const psu = supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 })

      expect(
        checkPartOption(
          'psu',
          psu,
          selected({ cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65), gpu }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['below 615W', 'GPU needs 3x 8-pin or 1x 12VHPWR'],
      })
    })

    it('marks a supply below the estimated draw and names that draw', () => {
      const build = selected({
        cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65),
        gpu: card(450, 'NVIDIA GeForce RTX 4090', 304),
      })

      expect(checkPartOption('psu', supply(550, 'Corsair CX550'), build)).toEqual(
        { compatible: false, conflicts: ['below 615W'] },
      )
      expect(checkPartOption('psu', supply(614), build)).toEqual({
        compatible: false,
        conflicts: ['below 615W'],
      })
      expect(checkPartOption('psu', supply(615), build)).toEqual(compatible)
    })

    it('marks a supply below the integrated-graphics draw', () => {
      const build = selected({ cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65) })

      expect(checkPartOption('psu', supply(164), build)).toEqual({
        compatible: false,
        conflicts: ['below 165W'],
      })
      expect(checkPartOption('psu', supply(0, 'Unrated supply'), build)).toEqual(
        { compatible: false, conflicts: ['below 165W'] },
      )
    })

    it('marks a motherboard the case does not list, and the case for that board', () => {
      const motherboard = board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX')
      const pcCase = chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX'])
      const build = selected({ motherboard, case: pcCase })

      expect(checkPartOption('motherboard', motherboard, build)).toEqual({
        compatible: false,
        conflicts: ['case supports Mini-ITX'],
      })
      expect(checkPartOption('case', pcCase, build)).toEqual({
        compatible: false,
        conflicts: ['ATX motherboard'],
      })
    })

    it('lists form factor after the other motherboard conflicts', () => {
      expect(
        checkPartOption(
          'motherboard',
          board('AM4', 'Tiny board', 'DDR4', 0, 0, 'ATX'),
          selected({
            cpu: cpu('AM5'),
            memory: kit('DDR5'),
            storage: drive('M.2 NVMe'),
            case: chassis(330, 155, 'Mini case', ['Mini-ITX']),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: [
          'socket AM5',
          'memory DDR5',
          'no M.2 slots',
          'case supports Mini-ITX',
        ],
      })
    })

    it('marks a supply the case does not list, and the case for that supply', () => {
      const psu = supply(
        750,
        'Corsair SF750',
        { eightPin: 4, twelveVhpwr: 0 },
        'SFX',
      )
      const pcCase = chassis(
        355,
        170,
        'Fractal Design North',
        ['ATX', 'Micro-ATX', 'Mini-ITX'],
        ['ATX'],
      )
      const build = selected({ psu, case: pcCase })

      expect(checkPartOption('psu', psu, build)).toEqual({
        compatible: false,
        conflicts: ['case supports ATX PSU'],
      })
      expect(checkPartOption('case', pcCase, build)).toEqual({
        compatible: false,
        conflicts: ['SFX power supply'],
      })
    })

    it('lists the power supply size after the motherboard size on a case', () => {
      const pcCase = chassis(270, 61, 'Compact case', ['Mini-ITX'], [
        'SFX',
        'SFX-L',
      ])

      expect(
        checkPartOption(
          'case',
          pcCase,
          selected({
            motherboard: board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX'),
            psu: supply(
              550,
              'Corsair CX550',
              { eightPin: 2, twelveVhpwr: 0 },
              'ATX',
            ),
            gpu: card(450, 'NVIDIA GeForce RTX 4090', 304),
            cooler: tower(165, 'Noctua NH-D15'),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: [
          'ATX motherboard',
          'ATX power supply',
          '304mm GPU',
          '165mm cooler',
        ],
      })
    })

    it('lists the case power supply sizes after a wattage shortfall', () => {
      const psu = supply(
        550,
        'Corsair CX550',
        { eightPin: 2, twelveVhpwr: 0 },
        'ATX',
      )
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304, [
        { eightPin: 3, twelveVhpwr: 0 },
        { eightPin: 0, twelveVhpwr: 1 },
      ])

      expect(
        checkPartOption(
          'psu',
          psu,
          selected({
            cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65),
            gpu,
            case: chassis(
              330,
              155,
              'Cooler Master NR200P',
              ['Mini-ITX'],
              ['SFX', 'SFX-L'],
            ),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: [
          'below 615W',
          'GPU needs 3x 8-pin or 1x 12VHPWR',
          'case supports SFX, SFX-L PSU',
        ],
      })
    })

    it('lists the motherboard size before clearance conflicts on a case', () => {
      const pcCase = chassis(270, 61, 'SilverStone SUGO SG13', ['Mini-ITX'])

      expect(
        checkPartOption(
          'case',
          pcCase,
          selected({
            motherboard: board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX'),
            gpu: card(450, 'NVIDIA GeForce RTX 4090', 304),
            cooler: tower(165, 'Noctua NH-D15'),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['ATX motherboard', '304mm GPU', '165mm cooler'],
      })
    })

    it('marks a processor with no integrated graphics when no graphics card is selected', () => {
      const kf = cpu('LGA1700', 'Intel Core i5-14600KF', 125, false)
      const zen3 = cpu('AM4', 'AMD Ryzen 7 5800X', 105, false)

      expect(checkPartOption('cpu', kf, selected())).toEqual({
        compatible: false,
        conflicts: ['no graphics card'],
      })
      expect(checkPartOption('cpu', zen3, selected())).toEqual({
        compatible: false,
        conflicts: ['no graphics card'],
      })
    })

    it('lists the missing graphics card after the other processor conflicts', () => {
      const kf = cpu('LGA1700', 'Intel Core i5-14600KF', 125, false)
      const cooler = {
        ...tower(37, 'Noctua NH-L9a', ['AM4', 'AM5']),
        ratedTdpWatts: 65,
      }

      expect(
        checkPartOption(
          'cpu',
          kf,
          selected({
            motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS'),
            cooler,
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: [
          'socket AM5',
          'cooler supports AM4, AM5',
          'cooler rated 65W',
          'no graphics card',
        ],
      })
    })

    it('uses the sample catalog sockets, clearance, and wattage', () => {
      const ryzen = cpus.find((part) => part.id === 'cpu-7600')
      const am4 = cpus.find((part) => part.id === 'cpu-5800x')
      const b650 = motherboards.find((part) => part.id === 'board-b650')
      const card4090 = gpus.find((part) => part.id === 'gpu-4090')
      const cx550 = psus.find((part) => part.id === 'psu-550')
      const rm650 = psus.find((part) => part.id === 'psu-650')
      if (!ryzen || !am4 || !b650 || !card4090 || !cx550 || !rm650) {
        throw new Error('expected sample CPU, board, GPU, and supplies')
      }

      expect(
        checkPartOption('cpu', am4, selected({ motherboard: b650 })),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM5', 'no graphics card'],
      })
      expect(
        checkPartOption('cpu', ryzen, selected({ motherboard: b650 })),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'psu',
          cx550,
          selected({ cpu: ryzen, gpu: card4090 }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['below 615W', 'GPU needs 3x 8-pin or 1x 12VHPWR'],
      })
      expect(
        checkPartOption(
          'psu',
          rm650,
          selected({ cpu: ryzen, gpu: card4090 }),
        ),
      ).toEqual(compatible)
    })
  })

  describe('nothing selected yet', () => {
    const bare = emptyBuild()

    it('accepts every candidate while the build is empty', () => {
      expect(checkPartOption('cpu', cpu('AM4'), bare)).toEqual(compatible)
      expect(
        checkPartOption('motherboard', board('AM4', 'Old', 'DDR4', 0, 0), bare),
      ).toEqual(compatible)
      expect(checkPartOption('memory', kit('DDR4'), bare)).toEqual(compatible)
      expect(checkPartOption('gpu', card(450, 'Huge', 400), bare)).toEqual(
        compatible,
      )
      expect(checkPartOption('cooler', tower(200), bare)).toEqual(compatible)
      expect(checkPartOption('case', chassis(100, 20), bare)).toEqual(compatible)
      expect(checkPartOption('psu', supply(1), bare)).toEqual(compatible)
      expect(checkPartOption('storage', drive('SATA'), bare)).toEqual(compatible)
    })

    it('skips graphics-card length when no case is selected', () => {
      expect(
        checkPartOption('gpu', card(450, 'Huge', 400), selected()),
      ).toEqual(compatible)
    })

    it('skips cooler sockets until a processor or a cooler is selected', () => {
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
      const amdOnly = tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])

      expect(checkPartOption('cooler', amdOnly, selected())).toEqual(compatible)
      expect(checkPartOption('cpu', intel, selected())).toEqual(compatible)
    })

    it('leaves a processor with integrated graphics unmarked when no graphics card is selected', () => {
      const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65, true)

      expect(checkPartOption('cpu', ryzen, selected())).toEqual(compatible)
    })

    it('leaves a processor unmarked when integrated graphics are not listed', () => {
      const listed = cpu('AM4', 'AMD Ryzen 7 5800X', 105, false)
      const missing = {
        ...listed,
        integratedGraphics: undefined,
      } as unknown as Cpu
      const empty = {
        ...listed,
        integratedGraphics: null,
      } as unknown as Cpu

      expect(checkPartOption('cpu', missing, selected())).toEqual(compatible)
      expect(checkPartOption('cpu', empty, selected())).toEqual(compatible)
    })

    it('skips cooler TDP until a cooler is selected', () => {
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
      const short = { ...tower(70, 'Noctua NH-L12S'), ratedTdpWatts: 65 }

      expect(checkPartOption('cpu', intel, selected())).toEqual(compatible)
      expect(checkPartOption('cooler', short, selected())).toEqual(compatible)
    })

    it('leaves the options unmarked when the TDP data is missing', () => {
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
      const cooler = { ...tower(70, 'Noctua NH-L12S'), ratedTdpWatts: 95 }
      const bareCooler = {
        ...cooler,
        ratedTdpWatts: undefined,
      } as unknown as CpuCooler
      const bareCpu = { ...intel, tdpWatts: undefined } as unknown as Cpu
      const zero = { ...cooler, ratedTdpWatts: 0 }

      expect(
        checkPartOption('cooler', bareCooler, selected({ cpu: intel })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cpu', intel, selected({ cooler: bareCooler })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', cooler, selected({ cpu: bareCpu })),
      ).toEqual(compatible)
      expect(checkPartOption('cpu', bareCpu, selected({ cooler }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('cooler', zero, selected({ cpu: intel })),
      ).toEqual(compatible)
      expect(checkPartOption('cpu', intel, selected({ cooler: zero }))).toEqual(
        compatible,
      )
    })

    it('leaves the options unmarked when the socket data is missing', () => {
      const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
      const cooler = tower(37, 'Noctua NH-L9a', ['AM4', 'AM5'])
      const bareCooler = {
        ...cooler,
        sockets: undefined,
      } as unknown as CpuCooler
      const emptyCooler = {
        ...cooler,
        sockets: [],
      } as unknown as CpuCooler
      const bareCpu = { ...intel, socket: undefined } as unknown as Cpu

      expect(
        checkPartOption('cooler', bareCooler, selected({ cpu: intel })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cpu', intel, selected({ cooler: bareCooler })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', emptyCooler, selected({ cpu: intel })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', cooler, selected({ cpu: bareCpu })),
      ).toEqual(compatible)
      expect(checkPartOption('cpu', bareCpu, selected({ cooler }))).toEqual(
        compatible,
      )
    })

    it('skips cooler height when no case is selected', () => {
      expect(checkPartOption('cooler', tower(200), selected())).toEqual(
        compatible,
      )
    })

    it('skips case clearance for a part that is not selected', () => {
      const pcCase = chassis(100, 20, 'Tiny case')

      expect(
        checkPartOption('case', pcCase, selected({ gpu: null, cooler: null })),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'case',
          pcCase,
          selected({ gpu: card(200, 'Long', 300) }),
        ),
      ).toEqual({ compatible: false, conflicts: ['300mm GPU'] })
      expect(
        checkPartOption('case', pcCase, selected({ cooler: tower(80) })),
      ).toEqual({ compatible: false, conflicts: ['80mm cooler'] })
    })

    it('skips storage until a motherboard or a drive is selected', () => {
      const nvme = drive('M.2 NVMe')
      const emptyBoard = board('AM5', 'No slots', 'DDR5', 0, 0)

      expect(checkPartOption('storage', nvme, selected())).toEqual(compatible)
      expect(checkPartOption('motherboard', emptyBoard, selected())).toEqual(
        compatible,
      )
    })

    it('skips power until a processor is selected', () => {
      expect(
        checkPartOption(
          'psu',
          supply(1),
          selected({ gpu: card(450, 'Hungry', 300) }),
        ),
      ).toEqual(compatible)
    })

    it('skips power connectors until a card or a supply is selected', () => {
      const gpu = card(450, 'NVIDIA GeForce RTX 4090', 304, [
        { eightPin: 3, twelveVhpwr: 0 },
        { eightPin: 0, twelveVhpwr: 1 },
      ])
      const psu = supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 })

      expect(checkPartOption('gpu', gpu, selected())).toEqual(compatible)
      expect(
        checkPartOption(
          'psu',
          psu,
          selected({ cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65) }),
        ),
      ).toEqual(compatible)
    })

    it('leaves the options unmarked when the connector data is missing', () => {
      const gpu = card(263, 'AMD Radeon RX 7800 XT', 267, [
        { eightPin: 2, twelveVhpwr: 0 },
      ])
      const psu = supply(550, 'Corsair CX550', { eightPin: 1, twelveVhpwr: 0 })
      const bareGpu = { ...gpu, powerConnectors: undefined } as unknown as Gpu
      const barePsu = { ...psu, powerConnectors: undefined } as unknown as Psu
      const emptyGpu = { ...gpu, powerConnectors: [] } as unknown as Gpu

      expect(checkPartOption('gpu', gpu, selected({ psu: barePsu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', barePsu, selected({ gpu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('gpu', bareGpu, selected({ psu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', psu, selected({ gpu: bareGpu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('gpu', emptyGpu, selected({ psu }))).toEqual(
        compatible,
      )
    })

    it('skips form factor until a case or a motherboard is selected', () => {
      const atx = board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX')
      const mini = chassis(330, 155, 'Mini case', ['Mini-ITX'])

      expect(checkPartOption('motherboard', atx, selected())).toEqual(
        compatible,
      )
      expect(checkPartOption('case', mini, selected())).toEqual(compatible)
    })

    it('skips power supply form factor until a case or a supply is selected', () => {
      const sfxSupply = supply(
        750,
        'Corsair SF750',
        { eightPin: 4, twelveVhpwr: 0 },
        'SFX',
      )
      const atxCase = chassis(355, 170, 'ATX case', ['ATX'], ['ATX'])

      expect(checkPartOption('psu', sfxSupply, selected())).toEqual(compatible)
      expect(checkPartOption('case', atxCase, selected())).toEqual(compatible)
    })

    it('leaves the options unmarked when the power supply size is missing', () => {
      const psu = supply(
        550,
        'Corsair CX550',
        { eightPin: 2, twelveVhpwr: 0 },
        'ATX',
      )
      const mystery = chassis(355, 170, 'Mystery case', ['ATX'], [])
      const listed = selected({ psu, case: mystery })

      expect(checkPartOption('psu', psu, listed)).toEqual(compatible)
      expect(checkPartOption('case', mystery, listed)).toEqual(compatible)

      const bare = { ...psu, formFactor: undefined } as unknown as Psu
      const pcCase = chassis(
        355,
        170,
        'Fractal Design North',
        ['ATX', 'Micro-ATX', 'Mini-ITX'],
        ['ATX'],
      )
      const unlisted = selected({ psu: bare, case: pcCase })

      expect(checkPartOption('psu', bare, unlisted)).toEqual(compatible)
      expect(checkPartOption('case', pcCase, unlisted)).toEqual(compatible)
    })

    it('leaves the options unmarked when the size data is missing', () => {
      const motherboard = board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX')
      const mystery = chassis(355, 170, 'Mystery case', [])
      const listed = selected({ motherboard, case: mystery })

      expect(checkPartOption('motherboard', motherboard, listed)).toEqual(
        compatible,
      )
      expect(checkPartOption('case', mystery, listed)).toEqual(compatible)

      const bare = {
        ...motherboard,
        formFactor: undefined,
      } as unknown as Motherboard
      const pcCase = chassis(355, 170, 'Fractal Design North')
      const unlisted = selected({ motherboard: bare, case: pcCase })

      expect(checkPartOption('motherboard', bare, unlisted)).toEqual(compatible)
      expect(checkPartOption('case', pcCase, unlisted)).toEqual(compatible)
    })

    it('skips memory capacity until a motherboard or a kit is selected', () => {
      const huge = kit('DDR5', 'Huge', 4, 256)
      const tiny = board('AM5', 'Tiny', 'DDR5', 1, 4, 'ATX', 2, 32)

      expect(checkPartOption('memory', huge, selected())).toEqual(compatible)
      expect(checkPartOption('motherboard', tiny, selected())).toEqual(
        compatible,
      )
    })

    it('leaves the options unmarked when the capacity data is missing', () => {
      const motherboard = board('AM5', 'ATX board', 'DDR5', 2, 4, 'ATX', 2, 64)
      const memory = kit('DDR5', 'Large kit', 4, 128)
      const bareBoard = {
        ...motherboard,
        dimmSlots: undefined,
        maxMemoryGb: undefined,
      } as unknown as Motherboard
      const bareKit = {
        ...memory,
        modules: undefined,
        capacityGb: undefined,
      } as unknown as Memory
      const listedBoard = selected({ motherboard: bareBoard, memory })
      const listedKit = selected({ motherboard, memory: bareKit })

      expect(checkPartOption('memory', memory, listedBoard)).toEqual(compatible)
      expect(checkPartOption('motherboard', bareBoard, listedBoard)).toEqual(
        compatible,
      )
      expect(checkPartOption('memory', bareKit, listedKit)).toEqual(compatible)
      expect(checkPartOption('motherboard', motherboard, listedKit)).toEqual(
        compatible,
      )
    })

    it('marks only the capacity figure that is listed and fails', () => {
      const motherboard = {
        ...board('AM5', 'Compact board', 'DDR5', 1, 2, 'ATX', 2, 64),
        maxMemoryGb: undefined,
      } as unknown as Motherboard
      const memory = kit('DDR5', 'Four sticks', 4, 32)

      expect(
        checkPartOption('memory', memory, selected({ motherboard })),
      ).toEqual({ compatible: false, conflicts: ['2 DIMM slots'] })
      expect(
        checkPartOption('motherboard', motherboard, selected({ memory })),
      ).toEqual({ compatible: false, conflicts: ['4 modules'] })
    })

    it('marks a 360mm cooler the case does not list, and the case for that cooler', () => {
      const cooler = liquid(360, 'Arctic Liquid Freezer III 360')
      const pcCase = chassis(
        381,
        165,
        'NZXT H510',
        ['ATX', 'Micro-ATX', 'Mini-ITX'],
        ['ATX'],
        [120, 140, 240, 280],
      )
      const build = selected({ cooler, case: pcCase })

      expect(checkPartOption('cooler', cooler, build)).toEqual({
        compatible: false,
        conflicts: ['case supports 120mm, 140mm, 240mm, 280mm'],
      })
      expect(checkPartOption('case', pcCase, build)).toEqual({
        compatible: false,
        conflicts: ['360mm radiator'],
      })
    })

    it('lists the radiator after the cooler height when both miss', () => {
      const cooler = liquid(360, 'Arctic Liquid Freezer III 360', 166)
      const pcCase = chassis(
        381,
        165,
        'NZXT H510',
        ['ATX'],
        ['ATX'],
        [120, 240],
      )

      expect(checkPartOption('cooler', cooler, selected({ case: pcCase }))).toEqual(
        {
          compatible: false,
          conflicts: ['165mm cooler limit', 'case supports 120mm, 240mm'],
        },
      )
      expect(checkPartOption('case', pcCase, selected({ cooler }))).toEqual({
        compatible: false,
        conflicts: ['166mm cooler', '360mm radiator'],
      })
    })

    it('leaves an air cooler unmarked for radiator size', () => {
      const cooler = tower(70, 'Noctua NH-L12S')
      const pcCase = chassis(
        381,
        165,
        'NZXT H510',
        ['ATX'],
        ['ATX'],
        [120, 240],
      )

      expect(checkPartOption('cooler', cooler, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ cooler }))).toEqual(
        compatible,
      )
    })

    it('skips the radiator check until a liquid cooler and a case are selected', () => {
      const cooler = liquid(360, 'Arctic Liquid Freezer III 360')
      const pcCase = chassis(381, 165, 'NZXT H510', ['ATX'], ['ATX'], [120, 240])

      expect(checkPartOption('cooler', cooler, selected())).toEqual(compatible)
      expect(checkPartOption('case', pcCase, selected())).toEqual(compatible)
    })

    it('leaves the options unmarked when the radiator size is missing', () => {
      const cooler = liquid(360, 'Arctic Liquid Freezer III 360')
      const bareCooler = {
        ...cooler,
        cooling: undefined,
        radiatorMm: undefined,
      } as unknown as CpuCooler
      const pcCase = chassis(355, 170, 'Fractal Design North')
      const mystery = chassis(
        355,
        170,
        'Mystery case',
        ['ATX'],
        ['ATX'],
        [],
      )

      expect(
        checkPartOption('cooler', bareCooler, selected({ case: pcCase })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', pcCase, selected({ cooler: bareCooler })),
      ).toEqual(compatible)
      expect(
        checkPartOption('cooler', cooler, selected({ case: mystery })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', mystery, selected({ cooler })),
      ).toEqual(compatible)
    })

    it('skips the processor and memory checks until a motherboard is selected', () => {
      expect(checkPartOption('cpu', cpu('LGA1851'), selected())).toEqual(
        compatible,
      )
      expect(checkPartOption('memory', kit('DDR4'), selected())).toEqual(
        compatible,
      )
    })

    it('marks a drive the case has no bay for, and the case for that drive', () => {
      const hdd: StorageDrive = {
        id: 'drive-hdd',
        name: 'Seagate BarraCuda 2TB',
        interface: 'SATA',
        formFactor: '3.5"',
      }
      const pcCase = chassis(
        330,
        155,
        'Slim case',
        ['Mini-ITX'],
        ['SFX'],
        [120],
        2,
        0,
      )

      expect(checkPartOption('storage', hdd, selected({ case: pcCase }))).toEqual(
        { compatible: false, conflicts: ['0 3.5" bays'] },
      )
      expect(checkPartOption('case', pcCase, selected({ storage: hdd }))).toEqual(
        { compatible: false, conflicts: ['3.5" drive'] },
      )
    })

    it('leaves a drive unmarked when it matches the bay count exactly', () => {
      const hdd: StorageDrive = {
        id: 'drive-hdd',
        name: 'Seagate BarraCuda 2TB',
        interface: 'SATA',
        formFactor: '3.5"',
      }
      const ssd: StorageDrive = {
        id: 'drive-ssd',
        name: 'Samsung 870 EVO 1TB',
        interface: 'SATA',
        formFactor: '2.5"',
      }
      const pcCase = chassis(
        330,
        155,
        'Cooler Master NR200P',
        ['Mini-ITX'],
        ['SFX'],
        [120],
        1,
        1,
      )

      expect(checkPartOption('storage', hdd, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('storage', ssd, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ storage: hdd }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ storage: ssd }))).toEqual(
        compatible,
      )
    })

    it('does not mark an M.2 drive or parts that do not list a size', () => {
      const nvme = drive('M.2 NVMe', 'WD Black SN770 1TB')
      const pcCase = chassis(
        100,
        20,
        'Tiny case',
        ['Mini-ITX'],
        ['SFX'],
        [120],
        0,
        0,
      )

      expect(checkPartOption('storage', nvme, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ storage: nvme }))).toEqual(
        compatible,
      )

      const bare = {
        ...drive('SATA', 'Bare drive'),
        formFactor: undefined,
      } as unknown as StorageDrive
      expect(checkPartOption('storage', bare, selected({ case: pcCase }))).toEqual(
        compatible,
      )

      const mystery = {
        ...pcCase,
        bays25: undefined,
        bays35: undefined,
      } as unknown as Case
      const ssd = drive('SATA', 'Samsung 870 EVO 1TB')
      expect(checkPartOption('storage', ssd, selected({ case: mystery }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', mystery, selected({ storage: ssd }))).toEqual(
        compatible,
      )
    })

    it('lists a missing drive bay after a missing SATA port', () => {
      const ssd = drive('SATA', 'Samsung 870 EVO 1TB')
      const motherboard = board('AM5', 'No SATA', 'DDR5', 2, 0)
      const pcCase = chassis(100, 20, 'Tiny', ['ATX'], ['ATX'], [120], 0, 2)

      expect(
        checkPartOption('storage', ssd, selected({ motherboard, case: pcCase })),
      ).toEqual({
        compatible: false,
        conflicts: ['no SATA ports', '0 2.5" bays'],
      })
    })
  })

  describe('graphics card slot width', () => {
    const dualConnectors = [{ eightPin: 2, twelveVhpwr: 0 }] as const
    const tripleOrCable = [
      { eightPin: 3, twelveVhpwr: 0 },
      { eightPin: 0, twelveVhpwr: 1 },
    ] as const

    it('marks a card wider than the case, and the case for that card', () => {
      const gpu = card(
        263,
        'AMD Radeon RX 7800 XT',
        267,
        dualConnectors,
        2.5,
      )
      const pcCase = {
        ...chassis(270, 61, 'SilverStone SUGO SG13'),
        expansionSlots: 2,
      }

      expect(checkPartOption('gpu', gpu, selected({ case: pcCase }))).toEqual({
        compatible: false,
        conflicts: ['2 expansion slots'],
      })
      expect(checkPartOption('case', pcCase, selected({ gpu }))).toEqual({
        compatible: false,
        conflicts: ['2.5 slots GPU'],
      })
    })

    it('leaves an exact fit and a narrower card unmarked', () => {
      const dual = card(115, 'NVIDIA GeForce RTX 4060', 240, dualConnectors, 2)
      const triple = card(
        450,
        'NVIDIA GeForce RTX 4090',
        304,
        tripleOrCable,
        3,
      )
      const sg13 = {
        ...chassis(270, 170, 'SilverStone SUGO SG13'),
        expansionSlots: 2,
      }
      const nr200 = {
        ...chassis(330, 155, 'Cooler Master NR200P'),
        expansionSlots: 3,
      }
      const north = chassis(355, 170, 'Fractal Design North')

      expect(checkPartOption('gpu', dual, selected({ case: sg13 }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', sg13, selected({ gpu: dual }))).toEqual(
        compatible,
      )
      expect(checkPartOption('gpu', triple, selected({ case: nr200 }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', nr200, selected({ gpu: triple }))).toEqual(
        compatible,
      )
      expect(checkPartOption('gpu', triple, selected({ case: north }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', north, selected({ gpu: dual }))).toEqual(
        compatible,
      )
    })

    it('lists the slot width after the length limit and before the power connectors', () => {
      const gpu = card(
        450,
        'NVIDIA GeForce RTX 4090',
        304,
        tripleOrCable,
        3,
      )
      const pcCase = {
        ...chassis(270, 170, 'SilverStone SUGO SG13'),
        expansionSlots: 2,
      }
      const psu = supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 })

      expect(
        checkPartOption('gpu', gpu, selected({ case: pcCase, psu })),
      ).toEqual({
        compatible: false,
        conflicts: [
          '270mm GPU limit',
          '2 expansion slots',
          'supply has 2x 8-pin',
        ],
      })
      expect(checkPartOption('case', pcCase, selected({ gpu }))).toEqual({
        compatible: false,
        conflicts: ['304mm GPU', '3 slots GPU'],
      })
    })

    it('leaves the options unmarked when the slot width or expansion slots are missing', () => {
      const gpu = card(115, 'Bare card', 240)
      const bareGpu = { ...gpu, slotWidth: undefined } as unknown as Gpu
      const pcCase = chassis(270, 61, 'SilverStone SUGO SG13')
      const mystery = {
        ...pcCase,
        expansionSlots: undefined,
      } as unknown as Case

      expect(
        checkPartOption('gpu', bareGpu, selected({ case: pcCase })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', pcCase, selected({ gpu: bareGpu })),
      ).toEqual(compatible)
      expect(checkPartOption('gpu', gpu, selected({ case: mystery }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', mystery, selected({ gpu }))).toEqual(
        compatible,
      )
      expect(checkPartOption('gpu', gpu, selected())).toEqual(compatible)
    })

    it('marks a supply the case is too short for, and the case for that supply', () => {
      const psu = {
        ...supply(650, 'Corsair RM650x', { eightPin: 4, twelveVhpwr: 0 }, 'ATX'),
        lengthMm: 160,
      }
      const pcCase = {
        ...chassis(
          270,
          61,
          'SilverStone SUGO SG13',
          ['Mini-ITX'],
          ['ATX', 'SFX'],
          [120, 140],
        ),
        maxPsuLengthMm: 150,
      }
      const build = selected({ psu, case: pcCase })

      expect(checkPartOption('psu', psu, build)).toEqual({
        compatible: false,
        conflicts: ['150mm PSU limit'],
      })
      expect(checkPartOption('case', pcCase, build)).toEqual({
        compatible: false,
        conflicts: ['160mm power supply'],
      })
    })

    it('leaves an exact length and a shorter supply unmarked', () => {
      const exact = {
        ...supply(550, 'Corsair CX550', { eightPin: 2, twelveVhpwr: 0 }, 'ATX'),
        lengthMm: 150,
      }
      const shorter = { ...exact, lengthMm: 140, name: 'Seasonic Focus GX-750' }
      const pcCase = {
        ...chassis(270, 170, 'SilverStone SUGO SG13', ['ATX'], ['ATX']),
        maxPsuLengthMm: 150,
      }

      expect(checkPartOption('psu', exact, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ psu: exact }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('psu', shorter, selected({ case: pcCase })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', pcCase, selected({ psu: shorter })),
      ).toEqual(compatible)
    })

    it('lists the length after the form factor when both miss', () => {
      const psu = {
        ...supply(650, 'Corsair RM650x', { eightPin: 4, twelveVhpwr: 0 }, 'ATX'),
        lengthMm: 160,
      }
      const pcCase = {
        ...chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX'], ['SFX', 'SFX-L']),
        maxPsuLengthMm: 135,
      }
      const build = selected({ psu, case: pcCase })

      expect(checkPartOption('psu', psu, build)).toEqual({
        compatible: false,
        conflicts: ['case supports SFX, SFX-L PSU', '135mm PSU limit'],
      })
      expect(checkPartOption('case', pcCase, build)).toEqual({
        compatible: false,
        conflicts: ['ATX power supply', '160mm power supply'],
      })
    })

    it('skips power supply length until a case or a supply is selected', () => {
      const psu = {
        ...supply(650, 'Corsair RM650x', { eightPin: 4, twelveVhpwr: 0 }, 'ATX'),
        lengthMm: 160,
      }
      const pcCase = {
        ...chassis(270, 61, 'SilverStone SUGO SG13'),
        maxPsuLengthMm: 150,
      }

      expect(checkPartOption('psu', psu, selected())).toEqual(compatible)
      expect(checkPartOption('case', pcCase, selected())).toEqual(compatible)
    })

    it('leaves the options unmarked when the power supply length is missing', () => {
      const psu = {
        ...supply(650, 'Corsair RM650x', { eightPin: 4, twelveVhpwr: 0 }, 'ATX'),
        lengthMm: 160,
      }
      const pcCase = {
        ...chassis(270, 61, 'SilverStone SUGO SG13', ['ATX'], ['ATX']),
        maxPsuLengthMm: 150,
      }
      const bare = { ...psu, lengthMm: undefined }
      const mystery = { ...pcCase, maxPsuLengthMm: undefined }

      expect(checkPartOption('psu', bare, selected({ case: pcCase }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', pcCase, selected({ psu: bare }))).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', psu, selected({ case: mystery }))).toEqual(
        compatible,
      )
      expect(checkPartOption('case', mystery, selected({ psu }))).toEqual(
        compatible,
      )
      expect(
        checkPartOption('psu', bare, selected({ case: mystery })),
      ).toEqual(compatible)
      expect(
        checkPartOption('case', mystery, selected({ psu: bare })),
      ).toEqual(compatible)
    })
  })

  describe('chipset support', () => {
    const zen = {
      ...cpu('AM4', 'AMD Ryzen 5 2600', 65, false),
      generation: 'zen+' as const,
    }
    const zen3 = {
      ...cpu('AM4', 'AMD Ryzen 7 5800X', 105, false),
      generation: 'zen-3' as const,
    }
    const b550 = {
      ...board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4'),
      chipset: 'B550',
      cpuGenerations: ['zen-2', 'zen-3'] as const,
    }
    const b450 = {
      ...board('AM4', 'MSI B450 Tomahawk MAX II', 'DDR4'),
      chipset: 'B450',
      cpuGenerations: ['zen', 'zen+', 'zen-2'] as const,
      biosCpuGenerations: ['zen-3'] as const,
    }

    it('accepts a generation the chipset lists', () => {
      expect(
        checkPartOption('cpu', zen, selected({ motherboard: b450, gpu: card(115) })),
      ).toEqual(compatible)
      expect(
        checkPartOption('motherboard', b450, selected({ cpu: zen, gpu: card(115) })),
      ).toEqual(compatible)
    })

    it('marks a processor the chipset does not support, and the board for that processor', () => {
      expect(
        checkPartOption('cpu', zen, selected({ motherboard: b550, gpu: card(115) })),
      ).toEqual({
        compatible: false,
        conflicts: ['B550 chipset'],
      })
      expect(
        checkPartOption(
          'motherboard',
          b550,
          selected({ cpu: zen, gpu: card(115) }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['Zen+ processor'],
      })
    })

    it('lists the chipset before a cooler the processor does not fit', () => {
      const cooler = tower(70, 'Intel cooler', ['LGA1700'])

      expect(
        checkPartOption(
          'cpu',
          zen,
          selected({ motherboard: b550, cooler, gpu: card(115) }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['B550 chipset', 'cooler supports LGA1700'],
      })
    })

    it('lists the processor generation before a memory type the board does not match', () => {
      expect(
        checkPartOption(
          'motherboard',
          b550,
          selected({
            cpu: zen,
            memory: kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000'),
            gpu: card(115),
          }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['Zen+ processor', 'memory DDR5'],
      })
    })

    it('leaves a BIOS update unmarked', () => {
      expect(
        checkPartOption(
          'cpu',
          zen3,
          selected({ motherboard: b450, gpu: card(115) }),
        ),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          b450,
          selected({ cpu: zen3, gpu: card(115) }),
        ),
      ).toEqual(compatible)
    })

    it('leaves missing chipset data unmarked', () => {
      const bare = cpu('AM4', 'Bare CPU')
      const mystery = board('AM4', 'Mystery board')

      expect(
        checkPartOption('cpu', bare, selected({ motherboard: b550, gpu: card(115) })),
      ).toEqual(compatible)
      expect(
        checkPartOption(
          'motherboard',
          mystery,
          selected({ cpu: zen, gpu: card(115) }),
        ),
      ).toEqual(compatible)
    })

    it('does not add a chipset mark when the sockets differ', () => {
      const b650 = {
        ...board('AM5', 'ASUS TUF Gaming B650-PLUS'),
        chipset: 'B650',
        cpuGenerations: ['zen-4'] as const,
      }

      expect(
        checkPartOption('cpu', zen, selected({ motherboard: b650, gpu: card(115) })),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM5'],
      })
      expect(
        checkPartOption(
          'motherboard',
          b650,
          selected({ cpu: zen, gpu: card(115) }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM4'],
      })
    })

    it('names an unsupported chipset when the board lists no chipset name', () => {
      const nameless = {
        ...board('AM4', 'Mystery board'),
        chipset: '   ',
        cpuGenerations: ['zen-3'] as const,
      }

      expect(
        checkPartOption(
          'cpu',
          zen,
          selected({ motherboard: nameless, gpu: card(115) }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['unsupported chipset'],
      })
    })
  })

  describe('CPU power connectors', () => {
    const withPower = (
      part: Motherboard,
      eightPin: number,
      fourPin: number,
    ): Motherboard => ({
      ...part,
      cpuPower: { eightPin, fourPin },
    })

    const withCables = (part: Psu, epsCables: number): Psu => ({
      ...part,
      epsCables,
    })

    it('leaves an empty extra CPU socket unmarked', () => {
      const b650 = withPower(board('AM5', 'ASUS TUF Gaming B650-PLUS'), 1, 1)
      const one = withCables(supply(550, 'Corsair CX550'), 1)
      const two = withCables(supply(650, 'Corsair RM650x'), 2)
      const build = selected({ motherboard: b650, psu: one })

      expect(checkPartOption('motherboard', b650, build)).toEqual(compatible)
      expect(checkPartOption('psu', one, build)).toEqual(compatible)
      expect(
        checkPartOption('psu', two, selected({ motherboard: b650 })),
      ).toEqual(compatible)
      expect(
        checkPartOption('motherboard', b650, selected({ psu: two })),
      ).toEqual(compatible)
    })

    it('marks a supply that cannot start the board', () => {
      const b650 = withPower(board('AM5', 'ASUS TUF Gaming B650-PLUS'), 1, 1)
      const single = withPower(board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4'), 1, 0)
      const none = withCables(supply(550, 'Bare supply'), 0)
      const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)

      expect(checkPartOption('motherboard', b650, selected({ psu: none }))).toEqual({
        compatible: false,
        conflicts: ['supply has no EPS cable'],
      })
      expect(checkPartOption('psu', none, selected({ motherboard: b650 }))).toEqual({
        compatible: false,
        conflicts: ['board needs 8+4-pin'],
      })
      expect(
        checkPartOption('psu', none, selected({ motherboard: single })),
      ).toEqual({
        compatible: false,
        conflicts: ['board needs 8-pin'],
      })
      expect(
        checkPartOption(
          'psu',
          { ...none, wattage: 50 },
          selected({ cpu: ryzen, motherboard: b650 }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['below 165W', 'board needs 8+4-pin'],
      })
      expect(
        checkPartOption(
          'motherboard',
          b650,
          selected({ cpu: cpu('AM4', 'AMD Ryzen 7 5800X', 105), psu: none }),
        ),
      ).toEqual({
        compatible: false,
        conflicts: ['socket AM4', 'supply has no EPS cable'],
      })
    })

    it('leaves missing CPU power data unmarked', () => {
      const listed = withPower(board('AM5', 'ASUS TUF Gaming B650-PLUS'), 1, 1)
      const unlisted = board('AM5', 'Mystery board')
      const none = withCables(supply(550, 'Bare supply'), 0)
      const bareSupply = supply(550, 'Unlisted supply')

      expect(
        checkPartOption('motherboard', unlisted, selected({ psu: none })),
      ).toEqual(compatible)
      expect(
        checkPartOption('psu', bareSupply, selected({ motherboard: listed })),
      ).toEqual(compatible)
      expect(checkPartOption('motherboard', listed, selected())).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', none, selected())).toEqual(compatible)
    })

    it('leaves the sample shortfall unmarked and a fitting supply unmarked', () => {
      const b650 = motherboards.find((part) => part.id === 'board-b650')
      const cx550 = psus.find((part) => part.id === 'psu-550')
      const rm650 = psus.find((part) => part.id === 'psu-650')
      if (!b650 || !cx550 || !rm650) {
        throw new Error('expected the CPU power sample parts')
      }

      expect(
        checkPartOption('motherboard', b650, selected({ psu: cx550 })),
      ).toEqual(compatible)
      expect(checkPartOption('psu', cx550, selected({ motherboard: b650 }))).toEqual(
        compatible,
      )
      expect(checkPartOption('psu', rm650, selected({ motherboard: b650 }))).toEqual(
        compatible,
      )
    })
  })
})

describe('filterPartOptions', () => {
  const am5 = cpu('AM5', 'AMD Ryzen 5 7600', 65, true)
  const am4 = cpu('AM4', 'AMD Ryzen 7 5800X', 105, false)
  const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125, true)
  const processors = [intel, am5, am4]
  const am5Build = () =>
    selected({
      motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS'),
      gpu: card(115, 'NVIDIA GeForce RTX 4060', 240),
    })

  it('returns every candidate when hiding is off', () => {
    expect(
      filterPartOptions('cpu', processors, am5Build(), am5.id, false),
    ).toEqual(processors)
  })

  it('hides incompatible candidates when hiding is on', () => {
    expect(
      filterPartOptions('cpu', processors, am5Build(), am5.id, true),
    ).toEqual([am5])
  })

  it('keeps an incompatible selected part and drops the other conflicts', () => {
    const build = selected({ ...am5Build(), cpu: am4 })

    expect(
      filterPartOptions('cpu', processors, build, am4.id, true),
    ).toEqual([am5, am4])
    expect(checkPartOption('cpu', am4, build).compatible).toBe(false)
  })

  it('keeps a compatible selected part once', () => {
    const visible = filterPartOptions(
      'cpu',
      processors,
      am5Build(),
      am5.id,
      true,
    )

    expect(visible).toEqual([am5])
    expect(visible.filter((part) => part.id === am5.id)).toHaveLength(1)
  })

  it('hides every incompatible candidate when nothing in that slot is selected', () => {
    expect(filterPartOptions('cpu', processors, am5Build(), '', true)).toEqual([
      am5,
    ])
  })

  it('filters each slot with checkPartOption and still keeps the selection', () => {
    const ddr5 = { ...kit('DDR5', 'DDR5 kit'), id: 'ddr5' }
    const ddr4 = { ...kit('DDR4', 'DDR4 kit'), id: 'ddr4' }
    const otherDdr4 = { ...kit('DDR4', 'Other DDR4 kit'), id: 'ddr4-b' }
    const memoryBoard = board('AM5', 'DDR5 board', 'DDR5')

    const am5Board = { ...board('AM5', 'AM5 board'), id: 'board-am5' }
    const am4Board = { ...board('AM4', 'AM4 board', 'DDR4'), id: 'board-am4' }

    const shortCard = { ...card(115, 'Short card', 200), id: 'gpu-short' }
    const longCard = { ...card(115, 'Long card', 400), id: 'gpu-long' }
    const gpuCase = chassis(300, 170, 'GPU case')

    const shortCooler = {
      ...tower(40, 'Short cooler', ['AM5']),
      id: 'cooler-short',
    }
    const tallCooler = {
      ...tower(200, 'Tall cooler', ['AM5']),
      id: 'cooler-tall',
    }
    const coolerCase = chassis(400, 100, 'Cooler case')

    const roomyCase = { ...chassis(400, 200, 'Roomy case'), id: 'case-roomy' }
    const tinyCase = { ...chassis(100, 200, 'Tiny case'), id: 'case-tiny' }
    const longGpu = card(115, 'Long GPU', 300)

    const strongSupply = { ...supply(650, 'Strong supply'), id: 'psu-strong' }
    const weakSupply = { ...supply(100, 'Weak supply'), id: 'psu-weak' }
    const drawingCpu = cpu('AM5', 'Drawing CPU', 65, true)

    const sata = { ...drive('SATA', 'SATA drive'), id: 'drive-sata' }
    const nvme = { ...drive('M.2 NVMe', 'NVMe drive'), id: 'drive-nvme' }
    const noM2 = board('AM5', 'No M.2', 'DDR5', 0, 4)

    const boardBuild = selected({ cpu: am5 })
    const memoryBuild = selected({ motherboard: memoryBoard })
    const gpuBuild = selected({ case: gpuCase })
    const coolerBuild = selected({ case: coolerCase })
    const caseBuild = selected({ gpu: longGpu })
    const psuBuild = selected({ cpu: drawingCpu })
    const storageBuild = selected({ motherboard: noM2 })

    expect(checkPartOption('motherboard', am4Board, boardBuild).compatible).toBe(
      false,
    )
    expect(checkPartOption('memory', ddr4, memoryBuild).compatible).toBe(false)
    expect(checkPartOption('gpu', longCard, gpuBuild).compatible).toBe(false)
    expect(checkPartOption('cooler', tallCooler, coolerBuild).compatible).toBe(
      false,
    )
    expect(checkPartOption('case', tinyCase, caseBuild).compatible).toBe(false)
    expect(checkPartOption('psu', weakSupply, psuBuild).compatible).toBe(false)
    expect(checkPartOption('storage', nvme, storageBuild).compatible).toBe(
      false,
    )

    expectKept(
      [am4Board, am5Board],
      am4Board.id,
      [am4Board.id, am5Board.id],
      (parts, hiding) =>
        filterPartOptions('motherboard', parts, boardBuild, am4Board.id, hiding),
    )
    expectKept(
      [ddr5, ddr4, otherDdr4],
      ddr4.id,
      [ddr5.id, ddr4.id],
      (parts, hiding) =>
        filterPartOptions('memory', parts, memoryBuild, ddr4.id, hiding),
    )
    expectKept(
      [shortCard, longCard],
      longCard.id,
      [shortCard.id, longCard.id],
      (parts, hiding) =>
        filterPartOptions('gpu', parts, gpuBuild, longCard.id, hiding),
    )
    expectKept(
      [tallCooler, shortCooler],
      tallCooler.id,
      [tallCooler.id, shortCooler.id],
      (parts, hiding) =>
        filterPartOptions('cooler', parts, coolerBuild, tallCooler.id, hiding),
    )
    expectKept(
      [tinyCase, roomyCase],
      tinyCase.id,
      [tinyCase.id, roomyCase.id],
      (parts, hiding) =>
        filterPartOptions('case', parts, caseBuild, tinyCase.id, hiding),
    )
    expectKept(
      [weakSupply, strongSupply],
      weakSupply.id,
      [weakSupply.id, strongSupply.id],
      (parts, hiding) =>
        filterPartOptions('psu', parts, psuBuild, weakSupply.id, hiding),
    )
    expectKept(
      [sata, nvme],
      nvme.id,
      [sata.id, nvme.id],
      (parts, hiding) =>
        filterPartOptions('storage', parts, storageBuild, nvme.id, hiding),
    )
  })
})

describe('sortPartOptionsByPrice', () => {
  it('lists cheaper parts first and leaves the original list unchanged', () => {
    const expensive = { id: 'a', name: 'Expensive', priceUsd: 300 }
    const cheap = { id: 'b', name: 'Cheap', priceUsd: 80 }
    const mid = { id: 'c', name: 'Mid', priceUsd: 150 }
    const original = [expensive, cheap, mid]

    expect(sortPartOptionsByPrice(original)).toEqual([cheap, mid, expensive])
    expect(original).toEqual([expensive, cheap, mid])
  })

  it('breaks a price tie by name', () => {
    const later = { id: 'gpu-5070', name: 'NVIDIA GeForce RTX 5070', priceUsd: 549 }
    const earlier = {
      id: 'gpu-4070',
      name: 'NVIDIA GeForce RTX 4070',
      priceUsd: 549,
    }

    expect(sortPartOptionsByPrice([later, earlier])).toEqual([earlier, later])
  })

  it('puts a missing or unusable price after every priced part', () => {
    const unpriced = { id: 'bare', name: 'Bare board', priceUsd: null }
    const infinite = { id: 'odd', name: 'Odd board', priceUsd: Number.NaN }
    const priced = { id: 'board', name: 'Priced board', priceUsd: 90 }

    expect(sortPartOptionsByPrice([unpriced, infinite, priced])).toEqual([
      priced,
      unpriced,
      infinite,
    ])
  })

  it('sorts two unpriced parts by name', () => {
    const zeta = { id: 'z', name: 'Zeta', priceUsd: null }
    const alpha = { id: 'a', name: 'Alpha' }

    expect(sortPartOptionsByPrice([zeta, alpha])).toEqual([alpha, zeta])
  })

  it('sorts the sample processors from lowest price to highest', () => {
    expect(sortPartOptionsByPrice(cpus).map((part) => part.id)).toEqual([
      'cpu-2600',
      'cpu-5800x',
      'cpu-7600',
      'cpu-14600kf',
      'cpu-14600k',
      'cpu-265k',
    ])
  })
})

function expectKept<T extends { id: string }>(
  candidates: readonly T[],
  selectedId: string,
  visibleIds: readonly string[],
  listed: (parts: readonly T[], hideIncompatible: boolean) => readonly T[],
) {
  expect(listed(candidates, false).map((part) => part.id)).toEqual(
    candidates.map((part) => part.id),
  )
  const visible = listed(candidates, true)
  expect(visible.map((part) => part.id)).toEqual(visibleIds)
  expect(visible.some((part) => part.id === selectedId)).toBe(true)
}
