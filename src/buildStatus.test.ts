import { describe, expect, it } from 'vitest'
import { buildStatusSummary, type BuildStatusChecks } from './buildStatus.ts'
import {
  checkCaseClearance,
  checkCoolerSocket,
  checkCoolerTdp,
  checkChipsetSupport,
  checkCpuPowerConnectors,
  checkCpuSocket,
  checkDisplayOutput,
  checkGpuPowerConnectors,
  checkMemoryCapacity,
  checkMemorySpeed,
  checkMemoryType,
  checkMotherboardFormFactor,
  checkPowerSupply,
  checkPsuFormFactor,
  checkPsuLength,
  checkDriveBays,
  checkFrontUsbA,
  checkFrontUsbC,
  checkGpuSlotWidth,
  checkNvmePcie,
  checkGpuPcie,
  checkFanHeaders,
  checkRamClearance,
  checkRadiatorSize,
  checkSataPorts,
  checkStorageInterface,
  type BoardFormFactor,
  type Case,
  type Cpu,
  type CpuCooler,
  type CpuSocket,
  type Gpu,
  type Memory,
  type MemoryType,
  type Motherboard,
  type Psu,
  type StorageDrive,
  type StorageInterface,
} from './compatibility.ts'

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

function checksFor(parts: {
  cpu: Cpu
  motherboard: Motherboard
  memory: Memory
  gpu: Gpu | null
  cooler: CpuCooler | null
  pcCase: Case | null
  psu: Psu | null
  storage: StorageDrive | null
}) {
  return {
    socket: checkCpuSocket(parts.cpu, parts.motherboard),
    chipset: checkChipsetSupport(parts.cpu, parts.motherboard),
    memory: checkMemoryType(parts.memory, parts.motherboard),
    memoryCapacity: checkMemoryCapacity(parts.memory, parts.motherboard),
    memorySpeed: checkMemorySpeed(parts.memory, parts.motherboard, parts.cpu),
    power: checkPowerSupply(parts.cpu, parts.gpu, parts.psu),
    clearance: checkCaseClearance(parts.pcCase, parts.gpu, parts.cooler),
    storage: checkStorageInterface(parts.storage, parts.motherboard),
    sataPorts: checkSataPorts(
      parts.storage ? [parts.storage] : [],
      parts.motherboard,
    ),
    formFactor: checkMotherboardFormFactor(parts.motherboard, parts.pcCase),
    coolerSocket: checkCoolerSocket(parts.cooler, parts.cpu),
    coolerTdp: checkCoolerTdp(parts.cooler, parts.cpu),
    gpuConnectors: checkGpuPowerConnectors(parts.gpu, parts.psu),
    psuFormFactor: checkPsuFormFactor(parts.psu, parts.pcCase),
    psuLength: checkPsuLength(parts.psu, parts.pcCase),
    radiator: checkRadiatorSize(parts.cooler, parts.pcCase),
    displayOutput: checkDisplayOutput(parts.cpu, parts.gpu),
    gpuSlotWidth: checkGpuSlotWidth(parts.gpu, parts.pcCase),
    frontUsbC: checkFrontUsbC(parts.motherboard, parts.pcCase),
    frontUsbA: checkFrontUsbA(parts.motherboard, parts.pcCase),
    nvmePcie: checkNvmePcie(parts.storage, parts.motherboard),
    gpuPcie: checkGpuPcie(parts.gpu, parts.motherboard),
    fanHeaders: checkFanHeaders(parts.motherboard, parts.pcCase),
    ramClearance: checkRamClearance(parts.memory, parts.cooler),
    cpuPower: checkCpuPowerConnectors(parts.motherboard, parts.psu),
    driveBays: checkDriveBays(
      parts.storage ? [parts.storage] : [],
      parts.pcCase,
    ),
  }
}

const passing = () =>
  checksFor({
    cpu: cpu('AM5', 'AMD Ryzen 5 7600', 65),
    motherboard: board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4),
    memory: kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000'),
    gpu: card(115, 'NVIDIA GeForce RTX 4060', 240),
    cooler: tower(70, 'Noctua NH-L12S'),
    pcCase: chassis(355, 170, 'Fractal Design North'),
    psu: supply(650, 'Corsair RM650x'),
    storage: drive('M.2 NVMe', 'WD Black SN770 1TB'),
  })

describe('buildStatusSummary', () => {
  it('asks for a CPU and motherboard when the selection is empty', () => {
    expect(
      buildStatusSummary(
        { cpu: null, motherboard: null },
        {
          socket: null,
          chipset: null,
          memory: null,
          memoryCapacity: null,
          memorySpeed: null,
          power: null,
          clearance: null,
          storage: null,
          sataPorts: null,
          formFactor: null,
          coolerSocket: null,
          coolerTdp: null,
          gpuConnectors: null,
          psuFormFactor: null,
          psuLength: null,
          radiator: null,
          displayOutput: null,
          gpuSlotWidth: null,
          driveBays: null,
          frontUsbC: null,
          frontUsbA: null,
          nvmePcie: null,
          gpuPcie: null,
          fanHeaders: null,
          ramClearance: null,
          cpuPower: null,
        },
      ),
    ).toEqual({
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    })
  })

  it('asks for both core parts when only one of them is selected', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600')
    const emptyChecks: BuildStatusChecks = {
      socket: null,
      chipset: null,
      memory: null,
      memoryCapacity: null,
      memorySpeed: null,
      power: null,
      clearance: null,
      storage: null,
      sataPorts: null,
      formFactor: null,
      coolerSocket: null,
      coolerTdp: null,
      gpuConnectors: null,
      psuFormFactor: null,
      psuLength: null,
      radiator: null,
      displayOutput: null,
      gpuSlotWidth: null,
      driveBays: null,
      frontUsbC: null,
      frontUsbA: null,
      nvmePcie: null,
      gpuPcie: null,
      fanHeaders: null,
      ramClearance: null,
      cpuPower: null,
    }

    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: null }, emptyChecks),
    ).toEqual({
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    })
    expect(
      buildStatusSummary(
        { cpu: null, motherboard: board('AM5') },
        emptyChecks,
      ),
    ).toEqual({
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    })
  })

  it('stays on the starting prompt when other checks already report issues', () => {
    const summary = buildStatusSummary(
      { cpu: null, motherboard: null },
      {
        socket: null,
        chipset: null,
        memory: null,
        memoryCapacity: null,
        memorySpeed: null,
        power: null,
        clearance: checkCaseClearance(
          chassis(270, 61, 'SilverStone SUGO SG13'),
          card(450, 'NVIDIA GeForce RTX 4090', 304),
          tower(165, 'Noctua NH-D15'),
        ),
        storage: null,
        sataPorts: null,
        formFactor: null,
        coolerSocket: null,
        coolerTdp: null,
        gpuConnectors: null,
        psuFormFactor: null,
        psuLength: null,
        radiator: null,
        displayOutput: null,
        gpuSlotWidth: null,
        driveBays: null,
        frontUsbC: null,
        frontUsbA: null,
        nvmePcie: null,
        gpuPcie: null,
        fanHeaders: null,
        ramClearance: null,
        cpuPower: null,
      },
    )

    expect(summary).toEqual({
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    })
  })

  it('reports that every check passes', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)

    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, passing())).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('reports one compatibility issue', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)

    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('counts several compatibility issues', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const two = passing()
    two.clearance = checkCaseClearance(
      chassis(270, 61, 'SilverStone SUGO SG13'),
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      tower(165, 'Noctua NH-D15'),
    )

    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, two)).toEqual({
      level: 'issue',
      text: '2 compatibility issues',
    })

    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const three = passing()
    three.socket = checkCpuSocket(ryzen, b550)
    three.memory = checkMemoryType(
      kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000'),
      b550,
    )
    three.power = checkPowerSupply(
      ryzen,
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      supply(550, 'Corsair CX550'),
    )

    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, three)).toEqual(
      { level: 'issue', text: '3 compatibility issues' },
    )
  })

  it('ignores a tight supply and parts that are not selected yet', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = checksFor({
      cpu: ryzen,
      motherboard: b650,
      memory: kit('DDR5'),
      gpu: card(450, 'NVIDIA GeForce RTX 4090', 304),
      cooler: null,
      pcCase: null,
      psu: supply(650, 'Corsair RM650x'),
      storage: null,
    })

    expect(checks.power.status).toBe('tight')
    expect(checks.clearance.issues.map((issue) => issue.code)).toEqual([
      'case-missing',
    ])
    expect(checks.storage.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('counts a kit with too many modules', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const compact = board(
      'AM5',
      'ASRock B650M-HDV/M.2',
      'DDR5',
      1,
      4,
      'Micro-ATX',
      2,
      96,
    )
    const checks = passing()
    checks.memoryCapacity = checkMemoryCapacity(
      kit('DDR5', 'Corsair Vengeance 64GB DDR5-5600', 4, 64),
      compact,
    )

    expect(checks.memoryCapacity.moduleCount).toBe('too-many')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: compact }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts a kit over the memory maximum', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const compact = board(
      'AM5',
      'ASRock B650M-HDV/M.2',
      'DDR5',
      1,
      4,
      'Micro-ATX',
      2,
      96,
    )
    const checks = passing()
    checks.memoryCapacity = checkMemoryCapacity(
      kit('DDR5', 'Kingston Fury Beast 128GB DDR5-5600', 2, 128),
      compact,
    )

    expect(checks.memoryCapacity.capacity).toBe('over')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: compact }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts both a module miss and a capacity miss', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const compact = board(
      'AM5',
      'ASRock B650M-HDV/M.2',
      'DDR5',
      1,
      4,
      'Micro-ATX',
      2,
      96,
    )
    const checks = passing()
    checks.memoryCapacity = checkMemoryCapacity(
      kit('DDR5', 'Large kit', 4, 128),
      compact,
    )

    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: compact }, checks),
    ).toEqual({ level: 'issue', text: '2 compatibility issues' })
  })

  it('ignores memory capacity the parts do not list', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.memoryCapacity = checkMemoryCapacity(
      { name: 'Unlisted kit' },
      { name: 'Mystery board' },
    )
    expect(checks.memoryCapacity.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.memoryCapacity = checkMemoryCapacity(
      { name: 'Unlisted kit', modules: 2 },
      { name: 'Mystery board', dimmSlots: 4, maxMemoryGb: 128 },
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('still counts a listed miss when the other memory figure is missing', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.memoryCapacity = checkMemoryCapacity(
      { name: 'Four stick kit', modules: 4 },
      { name: 'Compact board', dimmSlots: 2 },
    )

    expect(checks.memoryCapacity.status).toBe('unsupported')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores a kit that is faster than the platform supports', () => {
    const ryzen = {
      ...cpu('AM5', 'AMD Ryzen 5 7600', 65),
      maxMemorySpeedMt: 5200,
    }
    const b650 = {
      ...board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4),
      maxMemorySpeedMt: 7600,
    }
    const checks = passing()
    checks.memorySpeed = checkMemorySpeed(
      { ...kit('DDR5', 'Corsair Vengeance 32GB DDR5-6000'), speedMt: 6000 },
      b650,
      ryzen,
    )

    expect(checks.memorySpeed.status).toBe('faster')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('ignores memory speed the parts do not list', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.memorySpeed = checkMemorySpeed(
      { name: 'Unlisted kit' },
      { name: 'Mystery board' },
      null,
    )

    expect(checks.memorySpeed.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('still counts a hard conflict when the memory is also faster than supported', () => {
    const ryzen = {
      ...cpu('AM5', 'AMD Ryzen 5 7600', 65),
      maxMemorySpeedMt: 5200,
    }
    const b550 = {
      ...board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6),
      maxMemorySpeedMt: 5100,
    }
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.memorySpeed = checkMemorySpeed(
      { name: 'Fast kit', speedMt: 6000 },
      b550,
      ryzen,
    )

    expect(checks.memorySpeed.status).toBe('faster')
    expect(checks.socket.compatible).toBe(false)
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts a motherboard the case cannot take', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4, 'ATX')
    const checks = passing()
    checks.formFactor = checkMotherboardFormFactor(
      b650,
      chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX']),
    )

    expect(checks.formFactor.status).toBe('unsupported')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts a cooler that does not support the processor socket', () => {
    const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
    const z790 = board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5', 4, 6)
    const checks = checksFor({
      cpu: intel,
      motherboard: z790,
      memory: kit('DDR5'),
      gpu: card(115, 'NVIDIA GeForce RTX 4060', 240),
      cooler: tower(37, 'Noctua NH-L9a', ['AM4', 'AM5']),
      pcCase: chassis(355, 170, 'Fractal Design North'),
      psu: supply(650, 'Corsair RM650x'),
      storage: drive('M.2 NVMe', 'WD Black SN770 1TB'),
    })

    expect(checks.coolerSocket.status).toBe('unsupported')
    expect(checks.socket.compatible).toBe(true)
    expect(
      buildStatusSummary({ cpu: intel, motherboard: z790 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores a missing cooler and sockets the parts do not list', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    expect(checks.coolerSocket.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerSocket = checkCoolerSocket(null, ryzen)
    expect(checks.coolerSocket.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerSocket = checkCoolerSocket({ name: 'Unlisted cooler' }, ryzen)
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerSocket = checkCoolerSocket(tower(70, 'Noctua NH-L12S'), {
      name: 'Mystery CPU',
    })
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a graphics card the supply cannot power', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.gpuConnectors = checkGpuPowerConnectors(
      card(263, 'AMD Radeon RX 7800 XT', 267, [
        { eightPin: 2, twelveVhpwr: 0 },
      ]),
      supply(650, 'Small supply', { eightPin: 1, twelveVhpwr: 0 }),
    )

    expect(checks.gpuConnectors.status).toBe('unsupported')
    expect(checks.power.status).not.toBe('insufficient')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores a missing card, a missing supply, and unlisted power connectors', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    expect(checks.gpuConnectors.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.gpuConnectors = checkGpuPowerConnectors(
      null,
      supply(550, 'Corsair CX550'),
    )
    expect(checks.gpuConnectors.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.gpuConnectors = checkGpuPowerConnectors(
      card(115, 'NVIDIA GeForce RTX 4060', 240),
      null,
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.gpuConnectors = checkGpuPowerConnectors(
      { name: 'Unlisted GPU' },
      { name: 'Mystery PSU' },
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('ignores a missing case and parts that do not list a form factor', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4, 'ATX')
    const checks = passing()

    checks.formFactor = checkMotherboardFormFactor(b650, null)
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.formFactor = checkMotherboardFormFactor(b650, {
      name: 'Mystery case',
      supportedFormFactors: [],
    })
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.formFactor = checkMotherboardFormFactor(
      { name: 'Unlisted board' },
      chassis(355, 170, 'Fractal Design North'),
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a power supply the case cannot take', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.psuFormFactor = checkPsuFormFactor(
      supply(750, 'Corsair SF750', { eightPin: 4, twelveVhpwr: 0 }, 'SFX'),
      chassis(
        355,
        170,
        'Fractal Design North',
        ['ATX', 'Micro-ATX', 'Mini-ITX'],
        ['ATX'],
      ),
    )

    expect(checks.psuFormFactor.status).toBe('unsupported')
    expect(checks.formFactor.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores a missing supply, a missing case, and unlisted power supply sizes', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    expect(checks.psuFormFactor.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.psuFormFactor = checkPsuFormFactor(
      null,
      chassis(355, 170, 'Fractal Design North'),
    )
    expect(checks.psuFormFactor.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.psuFormFactor = checkPsuFormFactor(
      supply(550, 'Corsair CX550'),
      null,
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.psuFormFactor = checkPsuFormFactor(
      { name: 'Unlisted supply' },
      { name: 'Mystery case' },
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a radiator the case cannot take', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.radiator = checkRadiatorSize(
      {
        name: 'Arctic Liquid Freezer III 360',
        cooling: 'liquid',
        radiatorMm: 360,
      },
      chassis(
        381,
        165,
        'NZXT H510',
        ['ATX', 'Micro-ATX', 'Mini-ITX'],
        ['ATX'],
        [120, 140, 240, 280],
      ),
    )

    expect(checks.radiator.status).toBe('unsupported')
    expect(checks.clearance.coolerHeight).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores an air cooler, a missing part, and an unlisted radiator size', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    expect(checks.radiator.status).toBe('skipped')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.radiator = checkRadiatorSize(
      null,
      chassis(355, 170, 'Fractal Design North'),
    )
    expect(checks.radiator.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.radiator = checkRadiatorSize(
      {
        name: 'Arctic Liquid Freezer III 360',
        cooling: 'liquid',
        radiatorMm: 360,
      },
      null,
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.radiator = checkRadiatorSize(
      { name: 'Mystery cooler' },
      { name: 'Mystery case' },
    )
    expect(checks.radiator.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a cooler rated below the processor TDP', () => {
    const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
    const z790 = board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5', 4, 6)
    const checks = checksFor({
      cpu: intel,
      motherboard: z790,
      memory: kit('DDR5'),
      gpu: card(115, 'NVIDIA GeForce RTX 4060', 240),
      cooler: { ...tower(70, 'Noctua NH-L12S'), ratedTdpWatts: 95 },
      pcCase: chassis(355, 170, 'Fractal Design North'),
      psu: supply(750, 'Seasonic Focus GX-750'),
      storage: drive('M.2 NVMe', 'WD Black SN770 1TB'),
    })

    expect(checks.coolerTdp.status).toBe('insufficient')
    expect(checks.coolerSocket.status).toBe('ok')
    expect(checks.power.status).not.toBe('insufficient')
    expect(
      buildStatusSummary({ cpu: intel, motherboard: z790 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts a socket miss and a thermal shortfall separately', () => {
    const intel = cpu('LGA1700', 'Intel Core i5-14600K', 125)
    const z790 = board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5', 4, 6)
    const checks = checksFor({
      cpu: intel,
      motherboard: z790,
      memory: kit('DDR5'),
      gpu: card(115, 'NVIDIA GeForce RTX 4060', 240),
      cooler: {
        ...tower(37, 'Noctua NH-L9a', ['AM4', 'AM5']),
        ratedTdpWatts: 65,
      },
      pcCase: chassis(355, 170, 'Fractal Design North'),
      psu: supply(750, 'Seasonic Focus GX-750'),
      storage: drive('M.2 NVMe', 'WD Black SN770 1TB'),
    })

    expect(checks.coolerSocket.status).toBe('unsupported')
    expect(checks.coolerTdp.status).toBe('insufficient')
    expect(
      buildStatusSummary({ cpu: intel, motherboard: z790 }, checks),
    ).toEqual({ level: 'issue', text: '2 compatibility issues' })
  })

  it('ignores a missing cooler and ratings the parts do not list', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    expect(checks.coolerTdp.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerTdp = checkCoolerTdp(null, ryzen)
    expect(checks.coolerTdp.status).toBe('skipped')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerTdp = checkCoolerTdp({ name: 'Unlisted cooler' }, ryzen)
    expect(checks.coolerTdp.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerTdp = checkCoolerTdp(
      { name: 'Noctua NH-L12S', ratedTdpWatts: 95 },
      { name: 'Mystery CPU' },
    )
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.coolerTdp = checkCoolerTdp(
      { name: 'Noctua NH-L12S', ratedTdpWatts: 95 },
      ryzen,
    )
    expect(checks.coolerTdp.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a processor with no integrated graphics and no graphics card', () => {
    const kf = cpu('LGA1700', 'Intel Core i5-14600KF', 125, false)
    const z790 = board('LGA1700', 'Gigabyte Z790 Aorus Elite', 'DDR5', 4, 6)
    const checks = checksFor({
      cpu: kf,
      motherboard: z790,
      memory: kit('DDR5'),
      gpu: null,
      cooler: { ...tower(165, 'Noctua NH-D15'), ratedTdpWatts: 250 },
      pcCase: chassis(355, 170, 'Fractal Design North'),
      psu: supply(650, 'Corsair RM650x'),
      storage: drive('M.2 NVMe', 'WD Black SN770 1TB'),
    })

    expect(checks.displayOutput.status).toBe('no-output')
    expect(checks.displayOutput.issues.map((issue) => issue.code)).toEqual([
      'no-display-output',
    ])
    expect(checks.coolerTdp.status).toBe('ok')
    expect(checks.socket.compatible).toBe(true)
    expect(
      buildStatusSummary({ cpu: kf, motherboard: z790 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('ignores integrated graphics, a selected graphics card, and an unlisted flag', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65, true)
    const kf = cpu('LGA1700', 'Intel Core i5-14600KF', 125, false)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.displayOutput = checkDisplayOutput(ryzen, null)
    expect(checks.displayOutput.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.displayOutput = checkDisplayOutput(
      kf,
      card(115, 'NVIDIA GeForce RTX 4060', 240),
    )
    expect(checks.displayOutput.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: kf, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.displayOutput = checkDisplayOutput({ name: 'Mystery CPU' }, null)
    expect(checks.displayOutput.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.displayOutput = checkDisplayOutput(null, null)
    expect(checks.displayOutput.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a drive the case does not have a bay for', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.driveBays = checkDriveBays(
      [
        { name: 'Seagate BarraCuda 2TB', formFactor: '3.5"' },
        { name: 'WD Blue 2TB', formFactor: '3.5"' },
      ],
      chassis(330, 155, 'Cooler Master NR200P', ['Mini-ITX'], ['SFX'], [120], 2, 1),
    )

    expect(checks.driveBays.status).toBe('unsupported')
    expect(checks.driveBays.issues.map((issue) => issue.code)).toEqual([
      'drive-bays-too-many-35',
    ])
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '1 compatibility issue' })
  })

  it('counts a 2.5" overflow and a 3.5" overflow separately', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.driveBays = checkDriveBays(
      [
        { name: 'Samsung 870 EVO 1TB', formFactor: '2.5"' },
        { name: 'Crucial MX500 1TB', formFactor: '2.5"' },
        { name: 'Seagate BarraCuda 2TB', formFactor: '3.5"' },
        { name: 'WD Blue 2TB', formFactor: '3.5"' },
      ],
      chassis(270, 61, 'SilverStone SUGO SG13', ['Mini-ITX'], ['ATX', 'SFX'], [120], 1, 1),
    )

    expect(checks.driveBays.bays25).toBe('too-many')
    expect(checks.driveBays.bays35).toBe('too-many')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'issue', text: '2 compatibility issues' })
  })

  it('ignores a missing case, a missing form factor, an M.2 drive, and no drive', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    const pcCase = chassis(355, 170, 'Fractal Design North')

    checks.driveBays = checkDriveBays(
      [{ name: 'Samsung 870 EVO 1TB', formFactor: '2.5"' }],
      null,
    )
    expect(checks.driveBays.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.driveBays = checkDriveBays([{ name: 'Bare drive' }], pcCase)
    expect(checks.driveBays.status).toBe('missing')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.driveBays = checkDriveBays(
      [{ name: 'WD Black SN770 1TB', formFactor: 'M.2' }],
      null,
    )
    expect(checks.driveBays.status).toBe('ok')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })

    checks.driveBays = checkDriveBays([], pcCase)
    expect(checks.driveBays.status).toBe('skipped')
    expect(
      buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks),
    ).toEqual({ level: 'ok', text: 'All checks pass' })
  })

  it('counts a graphics card wider than the case', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'AMD Radeon RX 7800 XT', slotWidth: 2.5 },
      { name: 'SilverStone SUGO SG13', expansionSlots: 2 },
    )

    expect(checks.gpuSlotWidth.status).toBe('too-wide')
    expect(checks.gpuSlotWidth.issues.map((issue) => issue.code)).toEqual([
      'gpu-too-wide',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('counts a card that is too long and too wide as two issues', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.clearance = checkCaseClearance(
      chassis(270, 170, 'SilverStone SUGO SG13'),
      card(450, 'NVIDIA GeForce RTX 4090', 304),
      null,
    )
    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4090', slotWidth: 3 },
      { name: 'SilverStone SUGO SG13', expansionSlots: 2 },
    )

    expect(checks.clearance.issues.map((issue) => issue.code)).toEqual([
      'gpu-too-long',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'issue', text: '2 compatibility issues' },
    )
  })

  it('keeps an exact slot fit and a narrower card out of the issue count', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4060', slotWidth: 2 },
      { name: 'SilverStone SUGO SG13', expansionSlots: 2 },
    )
    expect(checks.gpuSlotWidth.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4090', slotWidth: 3 },
      { name: 'Cooler Master NR200P', expansionSlots: 3 },
    )
    expect(checks.gpuSlotWidth.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4060', slotWidth: 2 },
      { name: 'Fractal Design North', expansionSlots: 7 },
    )
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a missing slot width, a missing slot count, and a card or case that is not selected', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    const pcCase = { name: 'Fractal Design North', expansionSlots: 7 }

    checks.gpuSlotWidth = checkGpuSlotWidth({ name: 'Bare card' }, pcCase)
    expect(checks.gpuSlotWidth.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4090', slotWidth: 3 },
      { name: 'Mystery case' },
    )
    expect(checks.gpuSlotWidth.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuSlotWidth = checkGpuSlotWidth(
      { name: 'NVIDIA GeForce RTX 4090', slotWidth: 3 },
      null,
    )
    expect(checks.gpuSlotWidth.issues.map((issue) => issue.code)).toEqual([
      'gpu-slot-width-case-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuSlotWidth = checkGpuSlotWidth(null, pcCase)
    expect(checks.gpuSlotWidth.status).toBe('skipped')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a front USB-C port the motherboard cannot connect', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.frontUsbC = checkFrontUsbC(
      { name: 'Gigabyte B550M DS3H', frontUsbCHeader: false },
      { name: 'Fractal Design North', frontUsbC: true },
    )
    expect(checks.frontUsbC.status).toBe('unconnected')
    expect(checks.frontUsbC.issues.map((issue) => issue.code)).toEqual([
      'front-usb-c-unconnected',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbC = checkFrontUsbC(
      { name: 'ASUS TUF Gaming B650-PLUS', frontUsbCHeader: true },
      { name: 'SilverStone SUGO SG13', frontUsbC: false },
    )
    expect(checks.frontUsbC.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores missing front USB-C data', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.frontUsbC = checkFrontUsbC(
      { name: 'Mystery board' },
      { name: 'Mystery case' },
    )
    expect(checks.frontUsbC.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbC = checkFrontUsbC(null, null)
    expect(checks.frontUsbC.issues.map((issue) => issue.code)).toEqual([
      'front-usb-c-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when the front USB-C port will not work', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.frontUsbC = checkFrontUsbC(
      { name: 'Gigabyte B550M DS3H', frontUsbCHeader: false },
      { name: 'Fractal Design North', frontUsbC: true },
    )

    expect(checks.frontUsbC.status).toBe('unconnected')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('ignores a front USB-A header the motherboard does not provide', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.frontUsbA = checkFrontUsbA(
      { name: 'ASUS TUF Gaming B650-PLUS', usb32Gen1Headers: 1 },
      { name: 'Four-port case', frontUsbAHeaders: 2 },
    )
    expect(checks.frontUsbA.status).toBe('short')
    expect(checks.frontUsbA.issues.map((issue) => issue.code)).toEqual([
      'front-usb-a-short',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbA = checkFrontUsbA(
      { name: 'Bare board', usb32Gen1Headers: 0 },
      { name: 'Fractal Design North', frontUsbAHeaders: 1 },
    )
    expect(checks.frontUsbA.status).toBe('short')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbA = checkFrontUsbA(
      { name: 'ASUS ROG Strix Z890-F', usb32Gen1Headers: 2 },
      { name: 'Fractal Design North', frontUsbAHeaders: 1 },
    )
    expect(checks.frontUsbA.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbA = checkFrontUsbA(
      { name: 'Bare board', usb32Gen1Headers: 0 },
      { name: 'USB 2.0 case', frontUsbAHeaders: 0 },
    )
    expect(checks.frontUsbA.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores missing front USB-A header data', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.frontUsbA = checkFrontUsbA(
      { name: 'Mystery board' },
      { name: 'Mystery case' },
    )
    expect(checks.frontUsbA.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.frontUsbA = checkFrontUsbA(null, null)
    expect(checks.frontUsbA.issues.map((issue) => issue.code)).toEqual([
      'front-usb-a-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when a front USB-A header is missing', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.frontUsbA = checkFrontUsbA(
      { name: 'Bare board', usb32Gen1Headers: 0 },
      { name: 'Fractal Design North', frontUsbAHeaders: 1 },
    )

    expect(checks.frontUsbA.status).toBe('short')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('ignores an NVMe drive newer than the motherboard M.2 slots', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.nvmePcie = checkNvmePcie(
      { name: 'Crucial T705 1TB', interface: 'M.2 NVMe', pcieGen: 5 },
      { name: 'Gigabyte Z790 Aorus Elite', m2PcieGen: 4 },
    )
    expect(checks.nvmePcie.status).toBe('newer')
    expect(checks.nvmePcie.issues.map((issue) => issue.code)).toEqual([
      'nvme-pcie-newer',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.nvmePcie = checkNvmePcie(
      { name: 'WD Black SN770 1TB', interface: 'M.2 NVMe', pcieGen: 4 },
      { name: 'ASUS TUF Gaming B650-PLUS', m2PcieGen: 5 },
    )
    expect(checks.nvmePcie.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.nvmePcie = checkNvmePcie(
      { name: 'Samsung 870 EVO 1TB', interface: 'SATA' },
      { name: 'Gigabyte Z790 Aorus Elite', m2PcieGen: 4 },
    )
    expect(checks.nvmePcie.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a missing NVMe PCIe generation', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.nvmePcie = checkNvmePcie(
      { name: 'Bare NVMe', interface: 'M.2 NVMe' },
      { name: 'Mystery board' },
    )
    expect(checks.nvmePcie.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.nvmePcie = checkNvmePcie(null, { name: 'ASUS TUF Gaming B650-PLUS', m2PcieGen: 5 })
    expect(checks.nvmePcie.issues.map((issue) => issue.code)).toEqual([
      'nvme-pcie-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when an NVMe drive will run slower', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.nvmePcie = checkNvmePcie(
      { name: 'Crucial T705 1TB', interface: 'M.2 NVMe', pcieGen: 5 },
      { name: 'MSI MAG B550 Tomahawk', m2PcieGen: 4 },
    )

    expect(checks.nvmePcie.status).toBe('newer')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('ignores a case that includes more fans than the motherboard has headers', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.fanHeaders = checkFanHeaders(
      { name: 'Gigabyte B550M DS3H', fanHeaders: 2 },
      { name: 'Lian Li Lancool 216', includedFans: 3 },
    )
    expect(checks.fanHeaders.status).toBe('short')
    expect(checks.fanHeaders.issues.map((issue) => issue.code)).toEqual([
      'fan-headers-short',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.fanHeaders = checkFanHeaders(
      { name: 'ASUS TUF Gaming B650-PLUS', fanHeaders: 4 },
      { name: 'Fractal Design North', includedFans: 2 },
    )
    expect(checks.fanHeaders.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.fanHeaders = checkFanHeaders(
      { name: 'Gigabyte B550M DS3H', fanHeaders: 2 },
      { name: 'SilverStone SUGO SG13', includedFans: 0 },
    )
    expect(checks.fanHeaders.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores missing fan header data', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.fanHeaders = checkFanHeaders(
      { name: 'Mystery board' },
      { name: 'Mystery case' },
    )
    expect(checks.fanHeaders.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.fanHeaders = checkFanHeaders(null, null)
    expect(checks.fanHeaders.issues.map((issue) => issue.code)).toEqual([
      'fan-headers-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when the case needs a fan splitter', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.fanHeaders = checkFanHeaders(
      { name: 'Gigabyte B550M DS3H', fanHeaders: 2 },
      { name: 'Lian Li Lancool 216', includedFans: 3 },
    )

    expect(checks.fanHeaders.status).toBe('short')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('ignores a graphics card newer than the primary x16 slot', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.gpuPcie = checkGpuPcie(
      { name: 'NVIDIA GeForce RTX 4060', pcieGen: 4 },
      { name: 'PCIe 3.0 board', x16PcieGen: 3 },
    )
    expect(checks.gpuPcie.status).toBe('newer')
    expect(checks.gpuPcie.issues.map((issue) => issue.code)).toEqual([
      'gpu-pcie-newer',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuPcie = checkGpuPcie(
      { name: 'NVIDIA GeForce RTX 4060', pcieGen: 4 },
      { name: 'ASUS TUF Gaming B650-PLUS', x16PcieGen: 4 },
    )
    expect(checks.gpuPcie.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuPcie = checkGpuPcie(
      { name: 'NVIDIA GeForce RTX 4060', pcieGen: 4 },
      { name: 'ASUS ROG Strix Z890-F', x16PcieGen: 5 },
    )
    expect(checks.gpuPcie.status).toBe('ok')
    expect(checks.gpuPcie.linkGen).toBe(4)
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a missing graphics card PCIe generation', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.gpuPcie = checkGpuPcie(
      { name: 'Bare card' },
      { name: 'Mystery board' },
    )
    expect(checks.gpuPcie.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.gpuPcie = checkGpuPcie(null, {
      name: 'ASUS TUF Gaming B650-PLUS',
      x16PcieGen: 4,
    })
    expect(checks.gpuPcie.issues.map((issue) => issue.code)).toEqual([
      'gpu-pcie-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when the graphics card will run slower', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.gpuPcie = checkGpuPcie(
      { name: 'NVIDIA GeForce RTX 5070', pcieGen: 5 },
      { name: 'ASUS TUF Gaming B650-PLUS', x16PcieGen: 4 },
    )

    expect(checks.gpuPcie.status).toBe('newer')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('ignores a memory kit taller than the air cooler RAM clearance', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.ramClearance = checkRamClearance(
      { name: 'Corsair Vengeance 32GB DDR5-6000', heightMm: 35 },
      { name: 'Noctua NH-D15', cooling: 'air', ramClearanceMm: 32 },
    )
    expect(checks.ramClearance.status).toBe('too-tall')
    expect(checks.ramClearance.issues.map((issue) => issue.code)).toEqual([
      'ram-clearance-too-tall',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.ramClearance = checkRamClearance(
      { name: 'Corsair Vengeance 32GB DDR5-6000', heightMm: 35 },
      { name: 'Noctua NH-L12S', cooling: 'air', ramClearanceMm: 35 },
    )
    expect(checks.ramClearance.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.ramClearance = checkRamClearance(
      { name: 'G.Skill Flare X5 32GB DDR5-5600', heightMm: 33 },
      { name: 'Noctua NH-L12S', cooling: 'air', ramClearanceMm: 35 },
    )
    expect(checks.ramClearance.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a missing RAM clearance and a liquid cooler', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.ramClearance = checkRamClearance(
      { name: 'Bare kit' },
      { name: 'Noctua NH-L9a', cooling: 'air' },
    )
    expect(checks.ramClearance.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.ramClearance = checkRamClearance(
      { name: 'Tall kit', heightMm: 56 },
      { name: 'Arctic Liquid Freezer III 360', cooling: 'liquid' },
    )
    expect(checks.ramClearance.status).toBe('skipped')
    expect(checks.ramClearance.issues).toEqual([])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.ramClearance = checkRamClearance(null, null)
    expect(checks.ramClearance.issues.map((issue) => issue.code)).toEqual([
      'ram-clearance-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('still counts another conflict when the kit is taller than the cooler', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.ramClearance = checkRamClearance(
      { name: 'Corsair Vengeance 32GB DDR5-6000', heightMm: 42 },
      { name: 'Noctua NH-L12S', cooling: 'air', ramClearanceMm: 35 },
    )

    expect(checks.ramClearance.status).toBe('too-tall')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('counts a power supply that is longer than the case', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.psuLength = checkPsuLength(
      { name: 'Corsair RM650x', lengthMm: 160 },
      { name: 'SilverStone SUGO SG13', maxPsuLengthMm: 150 },
    )

    expect(checks.psuLength.status).toBe('too-long')
    expect(checks.psuLength.issues.map((issue) => issue.code)).toEqual([
      'psu-too-long',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'issue', text: '1 compatibility issue' },
    )
  })

  it('keeps an exact length and a shorter supply out of the issue count', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.psuLength = checkPsuLength(
      { name: 'Corsair CX550', lengthMm: 150 },
      { name: 'SilverStone SUGO SG13', maxPsuLengthMm: 150 },
    )
    expect(checks.psuLength.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.psuLength = checkPsuLength(
      { name: 'Corsair CX550', lengthMm: 140 },
      { name: 'Fractal Design North', maxPsuLengthMm: 255 },
    )
    expect(checks.psuLength.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('ignores a missing length, a missing limit, and a supply or case that is not selected', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    const pcCase = { name: 'Fractal Design North', maxPsuLengthMm: 255 }

    checks.psuLength = checkPsuLength({ name: 'Bare supply' }, pcCase)
    expect(checks.psuLength.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.psuLength = checkPsuLength(
      { name: 'Corsair RM650x', lengthMm: 160 },
      { name: 'Mystery case' },
    )
    expect(checks.psuLength.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.psuLength = checkPsuLength(
      { name: 'Bare supply', lengthMm: null },
      { name: 'Mystery case', maxPsuLengthMm: null },
    )
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.psuLength = checkPsuLength(null, pcCase)
    expect(checks.psuLength.issues.map((issue) => issue.code)).toEqual([
      'psu-length-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.psuLength = checkPsuLength(
      { name: 'Corsair CX550', lengthMm: 140 },
      null,
    )
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('counts the length with another conflict', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.psuLength = checkPsuLength(
      { name: 'Corsair RM650x', lengthMm: 160 },
      { name: 'SilverStone SUGO SG13', maxPsuLengthMm: 150 },
    )

    expect(checks.socket.compatible).toBe(false)
    expect(checks.psuLength.status).toBe('too-long')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual(
      { level: 'issue', text: '2 compatibility issues' },
    )
  })

  it('counts a processor the chipset does not support', () => {
    const zen = cpu('AM4', 'AMD Ryzen 5 2600', 65, false)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4')
    const checks = passing()
    checks.chipset = checkChipsetSupport(
      { ...zen, generation: 'zen+' },
      { ...b550, chipset: 'B550', cpuGenerations: ['zen-2', 'zen-3'] },
    )

    expect(checks.chipset.status).toBe('unsupported')
    expect(checks.chipset.issues.map((issue) => issue.code)).toEqual([
      'chipset-unsupported',
    ])
    expect(buildStatusSummary({ cpu: zen, motherboard: b550 }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('ignores a BIOS update, missing chipset data, and different sockets', () => {
    const zen3 = cpu('AM4', 'AMD Ryzen 7 5800X', 105, false)
    const b450 = board('AM4', 'MSI B450 Tomahawk MAX II', 'DDR4')
    const checks = passing()

    checks.chipset = checkChipsetSupport(
      { ...zen3, generation: 'zen-3' },
      {
        ...b450,
        chipset: 'B450',
        cpuGenerations: ['zen', 'zen+', 'zen-2'],
        biosCpuGenerations: ['zen-3'],
      },
    )
    expect(checks.chipset.status).toBe('bios')
    expect(checks.chipset.issues.map((issue) => issue.code)).toEqual([
      'chipset-bios',
    ])
    expect(buildStatusSummary({ cpu: zen3, motherboard: b450 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.chipset = checkChipsetSupport(
      { name: 'Bare CPU', socket: 'AM4' },
      { ...b450, chipset: 'B450', cpuGenerations: ['zen-3'] },
    )
    expect(checks.chipset.status).toBe('missing')
    expect(buildStatusSummary({ cpu: zen3, motherboard: b450 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )

    checks.chipset = checkChipsetSupport(
      { ...zen3, generation: 'zen-3' },
      {
        name: 'ASUS TUF Gaming B650-PLUS',
        socket: 'AM5',
        chipset: 'B650',
        cpuGenerations: ['zen-4'],
      },
    )
    expect(checks.chipset.status).toBe('skipped')
    expect(checks.chipset.issues).toEqual([])
    expect(buildStatusSummary({ cpu: zen3, motherboard: b450 }, checks)).toEqual(
      { level: 'ok', text: 'All checks pass' },
    )
  })

  it('counts the chipset with another conflict', () => {
    const zen = cpu('AM4', 'AMD Ryzen 5 2600', 65, false)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4')
    const checks = passing()
    checks.chipset = checkChipsetSupport(
      { ...zen, generation: 'zen+' },
      { ...b550, chipset: 'B550', cpuGenerations: ['zen-2', 'zen-3'] },
    )
    checks.socket = checkCpuSocket(cpu('AM5', 'AMD Ryzen 5 7600'), b550)

    expect(checks.chipset.status).toBe('unsupported')
    expect(checks.socket.compatible).toBe(false)
    expect(buildStatusSummary({ cpu: zen, motherboard: b550 }, checks)).toEqual({
      level: 'issue',
      text: '2 compatibility issues',
    })
  })

  it('counts SATA drives that do not fit the ports that remain', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()
    checks.sataPorts = checkSataPorts(
      Array.from({ length: 5 }, (_, index) => ({
        name: `Drive ${index + 1}`,
        interface: 'SATA',
      })),
      { name: 'ASUS TUF Gaming B650-PLUS', sataPorts: 4, m2DisablesSataPorts: 0 },
    )

    expect(checks.sataPorts.status).toBe('too-many')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('keeps disabled SATA ports the drives still fit out of the issue count', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b450 = board('AM4', 'MSI B450 Tomahawk MAX II', 'DDR4', 1, 6)
    const checks = passing()
    checks.sataPorts = checkSataPorts(
      [{ name: 'WD Black SN770 1TB', interface: 'M.2 NVMe' }],
      { ...b450, m2DisablesSataPorts: 2 },
    )

    expect(checks.sataPorts.status).toBe('reduced')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b450 }, checks)).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })
  })

  it('does not count an empty SATA port list twice', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const empty = board('AM5', 'No SATA', 'DDR5', 2, 0)
    const sata = drive('SATA', 'Samsung 870 EVO 1TB')
    const checks = passing()
    checks.storage = checkStorageInterface(sata, empty)
    checks.sataPorts = checkSataPorts([sata], empty)

    expect(checks.storage.status).toBe('unsupported')
    expect(checks.sataPorts.status).toBe('too-many')
    expect(checks.sataPorts.availablePorts).toBe(0)
    expect(buildStatusSummary({ cpu: ryzen, motherboard: empty }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('counts sharing that uses up every remaining SATA port', () => {
    const ryzen = cpu('AM4', 'AMD Ryzen 5 2600', 65, false)
    const shared = {
      ...board('AM4', 'MSI B450 Tomahawk MAX II', 'DDR4', 1, 2),
      m2DisablesSataPorts: 2,
    }
    const sata = drive('SATA', 'Samsung 870 EVO 1TB')
    const checks = passing()
    checks.storage = checkStorageInterface(sata, shared)
    checks.sataPorts = checkSataPorts(
      [sata, { name: 'WD Black SN770 1TB', interface: 'M.2 NVMe' }],
      shared,
    )

    expect(checks.storage.status).toBe('ok')
    expect(checks.sataPorts).toMatchObject({
      status: 'too-many',
      availablePorts: 0,
      disabledPorts: 2,
    })
    expect(buildStatusSummary({ cpu: ryzen, motherboard: shared }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('ignores an extra CPU power connector the supply leaves empty', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.cpuPower = checkCpuPowerConnectors(
      {
        name: 'ASUS TUF Gaming B650-PLUS',
        cpuPower: { eightPin: 1, fourPin: 1 },
      },
      { name: 'Corsair CX550', epsCables: 1 },
    )
    expect(checks.cpuPower.status).toBe('short')
    expect(checks.cpuPower.issues.map((issue) => issue.code)).toEqual([
      'cpu-power-short',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })

    checks.cpuPower = checkCpuPowerConnectors(
      {
        name: 'ASUS ROG Strix Z890-F',
        cpuPower: { eightPin: 2, fourPin: 0 },
      },
      { name: 'Corsair RM850x', epsCables: 2 },
    )
    expect(checks.cpuPower.status).toBe('ok')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })
  })

  it('counts a supply that cannot start the motherboard', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.cpuPower = checkCpuPowerConnectors(
      {
        name: 'ASUS TUF Gaming B650-PLUS',
        cpuPower: { eightPin: 1, fourPin: 1 },
      },
      { name: 'Bare supply', epsCables: 0 },
    )
    expect(checks.cpuPower.status).toBe('insufficient')
    expect(checks.cpuPower.issues.map((issue) => issue.code)).toEqual([
      'cpu-power-insufficient',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('ignores missing CPU power connector data', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b650 = board('AM5', 'ASUS TUF Gaming B650-PLUS', 'DDR5', 2, 4)
    const checks = passing()

    checks.cpuPower = checkCpuPowerConnectors(
      { name: 'Mystery board' },
      { name: 'Mystery supply' },
    )
    expect(checks.cpuPower.status).toBe('missing')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })

    checks.cpuPower = checkCpuPowerConnectors(null, null)
    expect(checks.cpuPower.issues.map((issue) => issue.code)).toEqual([
      'cpu-power-missing',
    ])
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b650 }, checks)).toEqual({
      level: 'ok',
      text: 'All checks pass',
    })
  })

  it('still counts another conflict when an extra CPU socket is empty', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.cpuPower = checkCpuPowerConnectors(
      {
        name: 'ASUS TUF Gaming B650-PLUS',
        cpuPower: { eightPin: 1, fourPin: 1 },
      },
      { name: 'Corsair CX550', epsCables: 1 },
    )

    expect(checks.cpuPower.status).toBe('short')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual({
      level: 'issue',
      text: '1 compatibility issue',
    })
  })

  it('counts a missing EPS cable along with another conflict', () => {
    const ryzen = cpu('AM5', 'AMD Ryzen 5 7600', 65)
    const b550 = board('AM4', 'MSI MAG B550 Tomahawk', 'DDR4', 2, 6)
    const checks = passing()
    checks.socket = checkCpuSocket(ryzen, b550)
    checks.cpuPower = checkCpuPowerConnectors(
      { name: 'MSI MAG B550 Tomahawk', cpuPower: { eightPin: 1, fourPin: 0 } },
      { name: 'Bare supply', epsCables: 0 },
    )

    expect(checks.socket.compatible).toBe(false)
    expect(checks.cpuPower.status).toBe('insufficient')
    expect(buildStatusSummary({ cpu: ryzen, motherboard: b550 }, checks)).toEqual({
      level: 'issue',
      text: '2 compatibility issues',
    })
  })
})
