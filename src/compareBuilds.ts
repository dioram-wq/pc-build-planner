import { buildStatusSummary, type BuildStatusSummary } from './buildStatus.ts'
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
  cases,
  coolers,
  cpus,
  gpus,
  memory,
  motherboards,
  psus,
  storage,
} from './parts.ts'
import { formatUsd, totalPriceUsd } from './price.ts'
import {
  buildSlots,
  type BuildSelection,
  type BuildSlot,
} from './share/buildUrl.ts'

export const compareSlotLabels: Record<BuildSlot, string> = {
  cpu: 'CPU',
  motherboard: 'Motherboard',
  memory: 'Memory',
  gpu: 'Graphics card',
  cooler: 'CPU cooler',
  case: 'Case',
  psu: 'Power supply',
  storage: 'Storage',
}

export type ResolvedBuildParts = {
  cpu: Cpu | null
  motherboard: Motherboard | null
  memory: Memory | null
  gpu: Gpu | null
  cooler: CpuCooler | null
  case: Case | null
  psu: Psu | null
  storage: StorageDrive | null
}

export type CompareSlotRow = {
  slot: BuildSlot
  category: string
  currentName: string
  comparisonName: string
  currentPriceUsd: number | null
  comparisonPriceUsd: number | null
  differs: boolean
  priceDeltaUsd: number | null
}

export type BuildComparison = {
  rows: CompareSlotRow[]
  currentTotalUsd: number
  comparisonTotalUsd: number
  priceDifferenceUsd: number
  currentWattage: number | null
  comparisonWattage: number | null
  wattageDifference: number | null
  currentStatus: BuildStatusSummary
  comparisonStatus: BuildStatusSummary
}

function knownPart<T extends { id: string }>(
  parts: readonly T[],
  id: string,
): T | null {
  if (!id) return null
  return parts.find((item) => item.id === id) ?? null
}

function finitePrice(priceUsd: number | null | undefined): number | null {
  if (typeof priceUsd !== 'number' || !Number.isFinite(priceUsd)) return null
  return priceUsd
}

function partName(part: { name: string } | null): string {
  return part ? part.name : 'None'
}

function partPriceUsd(
  part: { priceUsd?: number | null } | null,
): number | null {
  if (!part) return null
  return finitePrice(part.priceUsd)
}

// Empty slots contribute $0. A selected part with no usable price
// leaves the slot delta blank, the same way the running total skips it.
function slotContributionUsd(
  part: { priceUsd?: number | null } | null,
): number | null {
  if (!part) return 0
  return finitePrice(part.priceUsd)
}

function priceDeltaUsd(
  current: { priceUsd?: number | null } | null,
  comparison: { priceUsd?: number | null } | null,
): number | null {
  const currentUsd = slotContributionUsd(current)
  const comparisonUsd = slotContributionUsd(comparison)
  if (currentUsd == null || comparisonUsd == null) return null
  return comparisonUsd - currentUsd
}

function partForSlot(
  parts: ResolvedBuildParts,
  slot: BuildSlot,
): { id: string; name: string; priceUsd?: number | null } | null {
  return parts[slot]
}

export function resolveBuildParts(selection: BuildSelection): ResolvedBuildParts {
  return {
    cpu: knownPart(cpus, selection.cpu),
    motherboard: knownPart(motherboards, selection.motherboard),
    memory: knownPart(memory, selection.memory),
    gpu: knownPart(gpus, selection.gpu),
    cooler: knownPart(coolers, selection.cooler),
    case: knownPart(cases, selection.case),
    psu: knownPart(psus, selection.psu),
    storage: knownPart(storage, selection.storage),
  }
}

export function estimatedSystemWattage(
  parts: ResolvedBuildParts,
): number | null {
  if (!parts.cpu) return null
  return checkPowerSupply(parts.cpu, parts.gpu, parts.psu).estimatedDrawWatts
}

export function summarizeBuildParts(
  parts: ResolvedBuildParts,
): BuildStatusSummary {
  const { cpu, motherboard, memory: selectedMemory, gpu, cooler } = parts
  const pcCase = parts.case
  const psu = parts.psu
  const drive = parts.storage

  return buildStatusSummary(
    { cpu, motherboard },
    {
      socket: cpu && motherboard ? checkCpuSocket(cpu, motherboard) : null,
      chipset:
        cpu && motherboard ? checkChipsetSupport(cpu, motherboard) : null,
      memory:
        selectedMemory && motherboard
          ? checkMemoryType(selectedMemory, motherboard)
          : null,
      memoryCapacity:
        selectedMemory && motherboard
          ? checkMemoryCapacity(selectedMemory, motherboard)
          : null,
      memorySpeed:
        selectedMemory && motherboard && cpu
          ? checkMemorySpeed(selectedMemory, motherboard, cpu)
          : null,
      power: cpu ? checkPowerSupply(cpu, gpu, psu) : null,
      clearance: checkCaseClearance(pcCase, gpu, cooler),
      gpuSlotWidth: checkGpuSlotWidth(gpu, pcCase),
      storage:
        motherboard != null ? checkStorageInterface(drive, motherboard) : null,
      sataPorts:
        motherboard != null
          ? checkSataPorts(drive ? [drive] : [], motherboard)
          : null,
      driveBays: checkDriveBays(drive ? [drive] : [], pcCase),
      formFactor:
        motherboard != null
          ? checkMotherboardFormFactor(motherboard, pcCase)
          : null,
      coolerSocket: cpu ? checkCoolerSocket(cooler, cpu) : null,
      coolerTdp: cpu ? checkCoolerTdp(cooler, cpu) : null,
      gpuConnectors: checkGpuPowerConnectors(gpu, psu),
      psuFormFactor: checkPsuFormFactor(psu, pcCase),
      psuLength: checkPsuLength(psu, pcCase),
      radiator: checkRadiatorSize(cooler, pcCase),
      displayOutput: cpu ? checkDisplayOutput(cpu, gpu) : null,
      frontUsbC: checkFrontUsbC(motherboard, pcCase),
      frontUsbA: checkFrontUsbA(motherboard, pcCase),
      nvmePcie: motherboard != null ? checkNvmePcie(drive, motherboard) : null,
      gpuPcie: motherboard != null ? checkGpuPcie(gpu, motherboard) : null,
      fanHeaders: checkFanHeaders(motherboard, pcCase),
      ramClearance: checkRamClearance(selectedMemory, cooler),
      cpuPower: checkCpuPowerConnectors(motherboard, psu),
    },
  )
}

export function summarizeBuild(selection: BuildSelection): BuildStatusSummary {
  return summarizeBuildParts(resolveBuildParts(selection))
}

export function compareBuilds(
  current: BuildSelection,
  comparison: BuildSelection,
): BuildComparison {
  const currentParts = resolveBuildParts(current)
  const comparisonParts = resolveBuildParts(comparison)
  const rows: CompareSlotRow[] = buildSlots.map((slot) => {
    const currentPart = partForSlot(currentParts, slot)
    const comparisonPart = partForSlot(comparisonParts, slot)
    return {
      slot,
      category: compareSlotLabels[slot],
      currentName: partName(currentPart),
      comparisonName: partName(comparisonPart),
      currentPriceUsd: partPriceUsd(currentPart),
      comparisonPriceUsd: partPriceUsd(comparisonPart),
      differs: (currentPart?.id ?? '') !== (comparisonPart?.id ?? ''),
      priceDeltaUsd: priceDeltaUsd(currentPart, comparisonPart),
    }
  })

  const currentTotalUsd = totalPriceUsd(
    buildSlots.map((slot) => partForSlot(currentParts, slot)),
  )
  const comparisonTotalUsd = totalPriceUsd(
    buildSlots.map((slot) => partForSlot(comparisonParts, slot)),
  )
  const currentWattage = estimatedSystemWattage(currentParts)
  const comparisonWattage = estimatedSystemWattage(comparisonParts)

  return {
    rows,
    currentTotalUsd,
    comparisonTotalUsd,
    priceDifferenceUsd: comparisonTotalUsd - currentTotalUsd,
    currentWattage,
    comparisonWattage,
    wattageDifference:
      currentWattage == null || comparisonWattage == null
        ? null
        : comparisonWattage - currentWattage,
    currentStatus: summarizeBuildParts(currentParts),
    comparisonStatus: summarizeBuildParts(comparisonParts),
  }
}

export function formatPriceDelta(deltaUsd: number): string {
  if (deltaUsd === 0) return '$0'
  if (deltaUsd > 0) return `+${formatUsd(deltaUsd)}`
  return formatUsd(deltaUsd)
}

export function formatWattage(watts: number | null): string {
  if (watts == null) return '—'
  return `${watts}W`
}

export function formatWattageDelta(deltaWatts: number | null): string {
  if (deltaWatts == null) return '—'
  if (deltaWatts === 0) return '0W'
  if (deltaWatts > 0) return `+${deltaWatts}W`
  return `${deltaWatts}W`
}
