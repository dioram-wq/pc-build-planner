import { describe, expect, it } from 'vitest'
import {
  checkCaseClearance,
  checkChipsetSupport,
  checkCoolerSocket,
  checkCoolerTdp,
  checkCpuPowerConnectors,
  checkCpuSocket,
  checkDisplayOutput,
  checkDriveBays,
  checkFanHeaders,
  checkFrontUsbA,
  checkFrontUsbC,
  checkGpuPcie,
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
  checkRadiatorSize,
  checkRamClearance,
  checkSataPorts,
  checkStorageInterface,
  psuLoadIndicator,
  type Case,
  type Cpu,
  type CpuCooler,
  type Gpu,
  type Memory,
  type Motherboard,
  type Psu,
  type StorageDrive,
} from './compatibility.ts'
import {
  checkMatchesFilter,
  classifyCompatibilityChecks,
  compatibilityCheckCount,
  countCompatibilityChecks,
  defaultCheckFilter,
  emptyAttentionMessage,
  filterCompatibilityChecks,
  formatCheckFilterLabel,
  type CheckTone,
  type CompatibilityCheckItem,
  type CompatibilityCheckSnapshot,
} from './checkFilter.ts'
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

function partById<T extends { id: string }>(
  parts: readonly T[],
  id: string,
): T {
  const part = parts.find((item) => item.id === id)
  if (!part) throw new Error(`Unknown part id: ${id}`)
  return part
}

function snapshotFor(selection: {
  cpu: Cpu | null
  motherboard: Motherboard | null
  memory: Memory | null
  gpu: Gpu | null
  cooler: CpuCooler | null
  case: Case | null
  psu: Psu | null
  storage: StorageDrive | null
}): CompatibilityCheckSnapshot {
  const { cpu, motherboard, gpu, cooler, psu } = selection
  const drive = selection.storage
  const pcCase = selection.case
  const power = cpu ? checkPowerSupply(cpu, gpu, psu) : null

  return {
    socket: cpu && motherboard ? checkCpuSocket(cpu, motherboard) : null,
    chipset:
      cpu && motherboard ? checkChipsetSupport(cpu, motherboard) : null,
    coolerSocket: cpu ? checkCoolerSocket(cooler, cpu) : null,
    coolerTdp: cpu ? checkCoolerTdp(cooler, cpu) : null,
    memory:
      selection.memory && motherboard
        ? checkMemoryType(selection.memory, motherboard)
        : null,
    memoryCapacity:
      selection.memory && motherboard
        ? checkMemoryCapacity(selection.memory, motherboard)
        : null,
    memorySpeed:
      selection.memory && motherboard && cpu
        ? checkMemorySpeed(selection.memory, motherboard, cpu)
        : null,
    ramClearance: checkRamClearance(selection.memory, cooler),
    power,
    powerLoad: power
      ? psuLoadIndicator(power.estimatedDrawWatts, psu ? psu.wattage : null)
      : null,
    gpuConnectors: checkGpuPowerConnectors(gpu, psu),
    cpuPower: checkCpuPowerConnectors(motherboard, psu),
    displayOutput: cpu ? checkDisplayOutput(cpu, gpu) : null,
    formFactor:
      motherboard != null
        ? checkMotherboardFormFactor(motherboard, pcCase)
        : null,
    frontUsbC: checkFrontUsbC(motherboard, pcCase),
    frontUsbA: checkFrontUsbA(motherboard, pcCase),
    fanHeaders: checkFanHeaders(motherboard, pcCase),
    psuFormFactor: checkPsuFormFactor(psu, pcCase),
    psuLength: checkPsuLength(psu, pcCase),
    clearance: checkCaseClearance(pcCase, gpu, cooler),
    caseSelected: pcCase != null,
    gpuSlotWidth: checkGpuSlotWidth(gpu, pcCase),
    gpuPcie: motherboard != null ? checkGpuPcie(gpu, motherboard) : null,
    radiator: checkRadiatorSize(cooler, pcCase),
    storage:
      motherboard != null ? checkStorageInterface(drive, motherboard) : null,
    sataPorts:
      motherboard != null
        ? checkSataPorts(drive ? [drive] : [], motherboard)
        : null,
    driveSelected: drive != null,
    nvmePcie: motherboard != null ? checkNvmePcie(drive, motherboard) : null,
    driveBays: checkDriveBays(drive ? [drive] : [], pcCase),
  }
}

function starterSnapshot(): CompatibilityCheckSnapshot {
  return snapshotFor({
    cpu: partById(cpus, 'cpu-7600'),
    motherboard: partById(motherboards, 'board-b650'),
    memory: partById(memory, 'mem-ddr5-6000'),
    gpu: partById(gpus, 'gpu-4060'),
    cooler: partById(coolers, 'cooler-l12s'),
    case: partById(cases, 'case-north'),
    psu: partById(psus, 'psu-550'),
    storage: partById(storage, 'drive-sn770'),
  })
}

function toneOf(
  items: readonly CompatibilityCheckItem[],
  id: CompatibilityCheckItem['id'],
): CheckTone {
  const item = items.find((entry) => entry.id === id)
  if (!item) throw new Error(`Missing check ${id}`)
  return item.tone
}

describe('check filter modes', () => {
  it('defaults to showing every check', () => {
    expect(defaultCheckFilter).toBe('all')
    expect(compatibilityCheckCount).toBe(26)
  })

  it('keeps issues and warnings in attention mode', () => {
    expect(checkMatchesFilter('ok', 'all')).toBe(true)
    expect(checkMatchesFilter('missing', 'all')).toBe(true)
    expect(checkMatchesFilter('issue', 'attention')).toBe(true)
    expect(checkMatchesFilter('warning', 'attention')).toBe(true)
    expect(checkMatchesFilter('ok', 'attention')).toBe(false)
    expect(checkMatchesFilter('missing', 'attention')).toBe(false)
  })

  it('filters a list of checks and counts each tone', () => {
    const items: CompatibilityCheckItem[] = [
      { id: 'socket', tone: 'ok' },
      { id: 'chipset', tone: 'warning' },
      { id: 'memory', tone: 'issue' },
      { id: 'storage', tone: 'missing' },
    ]

    expect(filterCompatibilityChecks(items, 'all')).toEqual(items)
    expect(filterCompatibilityChecks(items, 'attention')).toEqual([
      { id: 'chipset', tone: 'warning' },
      { id: 'memory', tone: 'issue' },
    ])
    expect(countCompatibilityChecks(items)).toEqual({
      all: 4,
      attention: 2,
      issues: 1,
      warnings: 1,
    })
    expect(formatCheckFilterLabel('all', countCompatibilityChecks(items))).toBe(
      'All (4)',
    )
    expect(
      formatCheckFilterLabel('attention', countCompatibilityChecks(items)),
    ).toBe('Issues & warnings (2)')
    expect(emptyAttentionMessage).toBe(
      'No compatibility issues or warnings for the current build.',
    )
  })
})

describe('classifyCompatibilityChecks', () => {
  it('classifies the starter build warnings and leaves passing checks ok', () => {
    const items = classifyCompatibilityChecks(starterSnapshot())

    expect(items).toHaveLength(compatibilityCheckCount)
    expect(toneOf(items, 'socket')).toBe('ok')
    expect(toneOf(items, 'memorySpeed')).toBe('warning')
    expect(toneOf(items, 'cpuPower')).toBe('warning')
    expect(toneOf(items, 'ramClearance')).toBe('ok')
    expect(countCompatibilityChecks(items)).toEqual({
      all: 26,
      attention: 2,
      issues: 0,
      warnings: 2,
    })
  })

  it('marks a socket mismatch as an issue and a missing cooler as missing', () => {
    const items = classifyCompatibilityChecks(
      snapshotFor({
        cpu: partById(cpus, 'cpu-7600'),
        motherboard: partById(motherboards, 'board-b550'),
        memory: partById(memory, 'mem-ddr5-6000'),
        gpu: partById(gpus, 'gpu-4060'),
        cooler: null,
        case: partById(cases, 'case-north'),
        psu: partById(psus, 'psu-550'),
        storage: partById(storage, 'drive-sn770'),
      }),
    )

    expect(toneOf(items, 'socket')).toBe('issue')
    expect(toneOf(items, 'chipset')).toBe('missing')
    expect(toneOf(items, 'coolerSocket')).toBe('missing')
    expect(toneOf(items, 'coolerTdp')).toBe('missing')
    expect(countCompatibilityChecks(items).issues).toBeGreaterThan(0)
  })

  it('treats a tight supply and a high load as warnings, and a short supply as an issue', () => {
    const tight = classifyCompatibilityChecks(
      snapshotFor({
        cpu: partById(cpus, 'cpu-7600'),
        motherboard: partById(motherboards, 'board-b650'),
        memory: partById(memory, 'mem-ddr5-6000'),
        gpu: partById(gpus, 'gpu-4060'),
        cooler: partById(coolers, 'cooler-l12s'),
        case: partById(cases, 'case-north'),
        psu: {
          ...partById(psus, 'psu-550'),
          wattage: 300,
        },
        storage: partById(storage, 'drive-sn770'),
      }),
    )
    expect(toneOf(tight, 'power')).toBe('warning')

    const highLoad = classifyCompatibilityChecks(
      snapshotFor({
        cpu: partById(cpus, 'cpu-7600'),
        motherboard: partById(motherboards, 'board-b650'),
        memory: partById(memory, 'mem-ddr5-6000'),
        gpu: partById(gpus, 'gpu-4060'),
        cooler: partById(coolers, 'cooler-l12s'),
        case: partById(cases, 'case-north'),
        psu: {
          ...partById(psus, 'psu-550'),
          wattage: 320,
        },
        storage: partById(storage, 'drive-sn770'),
      }),
    )
    expect(toneOf(highLoad, 'power')).toBe('warning')

    const short = classifyCompatibilityChecks(
      snapshotFor({
        cpu: partById(cpus, 'cpu-7600'),
        motherboard: partById(motherboards, 'board-b650'),
        memory: partById(memory, 'mem-ddr5-6000'),
        gpu: partById(gpus, 'gpu-4060'),
        cooler: partById(coolers, 'cooler-l12s'),
        case: partById(cases, 'case-north'),
        psu: {
          ...partById(psus, 'psu-550'),
          wattage: 200,
        },
        storage: partById(storage, 'drive-sn770'),
      }),
    )
    expect(toneOf(short, 'power')).toBe('issue')
  })

  it('marks missing required parts as missing and a clean high-end build with no attention items', () => {
    const empty = classifyCompatibilityChecks(
      snapshotFor({
        cpu: null,
        motherboard: null,
        memory: null,
        gpu: null,
        cooler: null,
        case: null,
        psu: null,
        storage: null,
      }),
    )
    expect(empty.every((item) => item.tone === 'missing')).toBe(true)
    expect(countCompatibilityChecks(empty).attention).toBe(0)

    const highEnd = classifyCompatibilityChecks(
      snapshotFor({
        cpu: partById(cpus, 'cpu-265k'),
        motherboard: partById(motherboards, 'board-z890'),
        memory: partById(memory, 'mem-ddr5-5600'),
        gpu: partById(gpus, 'gpu-4090'),
        cooler: partById(coolers, 'cooler-lf360'),
        case: partById(cases, 'case-north'),
        psu: partById(psus, 'psu-1000'),
        storage: partById(storage, 'drive-t705'),
      }),
    )
    expect(toneOf(highEnd, 'ramClearance')).toBe('missing')
    expect(countCompatibilityChecks(highEnd).attention).toBe(0)
    expect(filterCompatibilityChecks(highEnd, 'attention')).toEqual([])
  })
})
