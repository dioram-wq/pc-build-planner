import {
  checkCaseClearance,
  checkChipsetSupport,
  checkCoolerSocket,
  checkCoolerTdp,
  checkCpuPowerConnectors,
  checkCpuSocket,
  checkDisplayOutput,
  checkDriveBays,
  checkGpuPowerConnectors,
  checkGpuSlotWidth,
  checkMemoryCapacity,
  checkMemoryType,
  checkMotherboardFormFactor,
  checkPowerSupply,
  checkPsuFormFactor,
  checkPsuLength,
  checkRadiatorSize,
  checkStorageInterface,
  formatCpuGeneration,
  formatDimmSlots,
  formatCpuPowerSockets,
  formatDriveBayCount,
  formatEpsCables,
  formatExpansionSlots,
  formatFormFactorList,
  formatModuleCount,
  formatPsuFormFactorList,
  formatRadiatorList,
  formatRequiredPowerConnectors,
  formatSlotWidth,
  formatSocketList,
  formatSuppliedPowerConnectors,
  type Case,
  type Cpu,
  type CpuCooler,
  type Gpu,
  type Memory,
  type Motherboard,
  type Psu,
  type StorageDrive,
} from './compatibility.ts'

export type SelectedBuild = {
  cpu: Cpu | null
  motherboard: Motherboard | null
  memory: Memory | null
  gpu: Gpu | null
  cooler: CpuCooler | null
  case: Case | null
  psu: Psu | null
  storage: StorageDrive | null
}

export type PartOptionCheck = {
  compatible: boolean
  conflicts: readonly string[]
}

type PartBySlot = {
  cpu: Cpu
  motherboard: Motherboard
  memory: Memory
  gpu: Gpu
  cooler: CpuCooler
  case: Case
  psu: Psu
  storage: StorageDrive
}

export type PartSlot = keyof PartBySlot

type PartCandidate =
  | Cpu
  | Motherboard
  | Memory
  | Gpu
  | CpuCooler
  | Case
  | Psu
  | StorageDrive

export function formatIncompatibleOption(conflicts: readonly string[]): string {
  if (conflicts.length === 0) return ''
  return ` — incompatible: ${conflicts.join(', ')}`
}

export function checkPartOption(
  slot: 'cpu',
  candidate: Cpu,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'motherboard',
  candidate: Motherboard,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'memory',
  candidate: Memory,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'gpu',
  candidate: Gpu,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'cooler',
  candidate: CpuCooler,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'case',
  candidate: Case,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'psu',
  candidate: Psu,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot: 'storage',
  candidate: StorageDrive,
  build: SelectedBuild,
): PartOptionCheck
export function checkPartOption(
  slot:
    | 'cpu'
    | 'motherboard'
    | 'memory'
    | 'gpu'
    | 'cooler'
    | 'case'
    | 'psu'
    | 'storage',
  candidate: PartCandidate,
  build: SelectedBuild,
): PartOptionCheck {
  switch (slot) {
    case 'cpu':
      return cpuConflicts(candidate as Cpu, build)
    case 'motherboard':
      return motherboardConflicts(candidate as Motherboard, build)
    case 'memory':
      return memoryConflicts(candidate as Memory, build)
    case 'gpu':
      return gpuConflicts(candidate as Gpu, build)
    case 'cooler':
      return coolerConflicts(candidate as CpuCooler, build)
    case 'case':
      return caseConflicts(candidate as Case, build)
    case 'psu':
      return psuConflicts(candidate as Psu, build)
    case 'storage':
      return storageConflicts(candidate as StorageDrive, build)
    default: {
      const unexpected: never = slot
      throw new Error(`Unknown part slot: ${String(unexpected)}`)
    }
  }
}

const checkAnyPartOption = checkPartOption as (
  slot: PartSlot,
  candidate: PartCandidate,
  build: SelectedBuild,
) => PartOptionCheck

export function filterPartOptions<
  Slot extends PartSlot,
  T extends PartBySlot[Slot],
>(
  slot: Slot,
  candidates: readonly T[],
  build: SelectedBuild,
  selectedId: string,
  hideIncompatible: boolean,
): readonly T[] {
  if (!hideIncompatible) return candidates

  return candidates.filter((candidate) => {
    if (candidate.id === selectedId) return true
    return checkAnyPartOption(slot, candidate, build).compatible
  })
}

type PricedOption = {
  name: string
  priceUsd?: number | null
}

function listedPriceUsd(priceUsd: number | null | undefined): number | null {
  if (typeof priceUsd !== 'number' || !Number.isFinite(priceUsd)) return null
  return priceUsd
}

// Cheapest first. A missing price sits after every priced option.
// Equal prices, and two missing prices, keep a stable name order.
export function sortPartOptionsByPrice<T extends PricedOption>(
  candidates: readonly T[],
): T[] {
  return [...candidates].sort((left, right) => {
    const leftPrice = listedPriceUsd(left.priceUsd)
    const rightPrice = listedPriceUsd(right.priceUsd)

    if (leftPrice == null && rightPrice == null) {
      return left.name.localeCompare(right.name)
    }
    if (leftPrice == null) return 1
    if (rightPrice == null) return -1
    if (leftPrice !== rightPrice) return leftPrice - rightPrice
    return left.name.localeCompare(right.name)
  })
}

function optionResult(conflicts: string[]): PartOptionCheck {
  if (conflicts.length === 0) {
    return { compatible: true, conflicts: [] }
  }

  return { compatible: false, conflicts }
}

function cpuConflicts(candidate: Cpu, build: SelectedBuild): PartOptionCheck {
  const conflicts: string[] = []

  if (
    build.motherboard &&
    !checkCpuSocket(candidate, build.motherboard).compatible
  ) {
    conflicts.push(`socket ${build.motherboard.socket}`)
  }

  if (build.motherboard) {
    const chipset = cpuChipsetConflict(candidate, build.motherboard)
    if (chipset) conflicts.push(chipset)
  }

  if (build.cooler) {
    const cooler = cpuCoolerSocketConflict(candidate, build.cooler)
    if (cooler) conflicts.push(cooler)
    const tdp = cpuCoolerTdpConflict(candidate, build.cooler)
    if (tdp) conflicts.push(tdp)
  }

  if (!build.gpu) {
    const display = cpuDisplayOutputConflict(candidate)
    if (display) conflicts.push(display)
  }

  return optionResult(conflicts)
}

function motherboardConflicts(
  candidate: Motherboard,
  build: SelectedBuild,
): PartOptionCheck {
  const conflicts: string[] = []

  if (build.cpu && !checkCpuSocket(build.cpu, candidate).compatible) {
    conflicts.push(`socket ${build.cpu.socket}`)
  }

  if (build.cpu) {
    const chipset = boardChipsetConflict(candidate, build.cpu)
    if (chipset) conflicts.push(chipset)
  }

  if (build.memory && !checkMemoryType(build.memory, candidate).compatible) {
    conflicts.push(`memory ${build.memory.memoryType}`)
  }

  if (build.memory) {
    conflicts.push(...boardCapacityConflicts(candidate, build.memory))
  }

  if (build.storage) {
    const storage = storageSlotConflict(build.storage, candidate)
    if (storage) conflicts.push(storage)
  }

  if (build.case) {
    const formFactor = motherboardFormFactorConflict(candidate, build.case)
    if (formFactor) conflicts.push(formFactor)
  }

  if (build.psu) {
    const cpuPower = boardCpuPowerConflict(candidate, build.psu)
    if (cpuPower) conflicts.push(cpuPower)
  }

  return optionResult(conflicts)
}

function memoryConflicts(
  candidate: Memory,
  build: SelectedBuild,
): PartOptionCheck {
  if (!build.motherboard) return optionResult([])

  const conflicts: string[] = []
  if (!checkMemoryType(candidate, build.motherboard).compatible) {
    conflicts.push(`memory ${build.motherboard.memoryType}`)
  }
  conflicts.push(...kitCapacityConflicts(candidate, build.motherboard))

  return optionResult(conflicts)
}

function gpuConflicts(candidate: Gpu, build: SelectedBuild): PartOptionCheck {
  const conflicts: string[] = []

  if (build.case) {
    const clearance = checkCaseClearance(build.case, candidate, null)
    if (clearance.gpuLength === 'too-long') {
      conflicts.push(`${build.case.maxGpuLengthMm}mm GPU limit`)
    }

    const slots = gpuSlotWidthConflict(candidate, build.case)
    if (slots) conflicts.push(slots)
  }

  if (build.psu) {
    const connectors = gpuConnectorConflict(candidate, build.psu)
    if (connectors) conflicts.push(connectors)
  }

  return optionResult(conflicts)
}

function coolerConflicts(
  candidate: CpuCooler,
  build: SelectedBuild,
): PartOptionCheck {
  const conflicts: string[] = []

  if (build.cpu) {
    const socket = coolerSocketConflict(candidate, build.cpu)
    if (socket) conflicts.push(socket)
    const tdp = coolerTdpConflict(candidate, build.cpu)
    if (tdp) conflicts.push(tdp)
  }

  if (build.case) {
    const clearance = checkCaseClearance(build.case, null, candidate)
    if (clearance.coolerHeight === 'too-tall') {
      conflicts.push(`${build.case.maxCoolerHeightMm}mm cooler limit`)
    }

    const radiator = coolerRadiatorConflict(candidate, build.case)
    if (radiator) conflicts.push(radiator)
  }

  return optionResult(conflicts)
}

function caseConflicts(candidate: Case, build: SelectedBuild): PartOptionCheck {
  const clearance = checkCaseClearance(candidate, build.gpu, build.cooler)
  const conflicts: string[] = []

  if (build.motherboard) {
    const formFactor = caseFormFactorConflict(candidate, build.motherboard)
    if (formFactor) conflicts.push(formFactor)
  }

  if (build.psu) {
    const psuSize = casePsuFormFactorConflict(candidate, build.psu)
    if (psuSize) conflicts.push(psuSize)
    const psuLength = casePsuLengthConflict(candidate, build.psu)
    if (psuLength) conflicts.push(psuLength)
  }

  if (clearance.gpuLength === 'too-long' && build.gpu) {
    conflicts.push(`${build.gpu.lengthMm}mm GPU`)
  }

  if (build.gpu) {
    const slots = caseSlotWidthConflict(candidate, build.gpu)
    if (slots) conflicts.push(slots)
  }

  if (clearance.coolerHeight === 'too-tall' && build.cooler) {
    conflicts.push(`${build.cooler.heightMm}mm cooler`)
  }

  if (build.cooler) {
    const radiator = caseRadiatorConflict(candidate, build.cooler)
    if (radiator) conflicts.push(radiator)
  }

  if (build.storage) {
    const bays = caseBayConflict(candidate, build.storage)
    if (bays) conflicts.push(bays)
  }

  return optionResult(conflicts)
}

function psuConflicts(candidate: Psu, build: SelectedBuild): PartOptionCheck {
  const conflicts: string[] = []

  if (build.cpu) {
    const power = checkPowerSupply(build.cpu, build.gpu, candidate)
    if (power.status === 'insufficient') {
      conflicts.push(`below ${power.estimatedDrawWatts}W`)
    }
  }

  if (build.gpu) {
    const connectors = psuConnectorConflict(build.gpu, candidate)
    if (connectors) conflicts.push(connectors)
  }

  if (build.motherboard) {
    const cpuPower = psuCpuPowerConflict(candidate, build.motherboard)
    if (cpuPower) conflicts.push(cpuPower)
  }

  if (build.case) {
    const size = psuFormFactorConflict(candidate, build.case)
    if (size) conflicts.push(size)
    const length = psuLengthConflict(candidate, build.case)
    if (length) conflicts.push(length)
  }

  return optionResult(conflicts)
}

function storageConflicts(
  candidate: StorageDrive,
  build: SelectedBuild,
): PartOptionCheck {
  const conflicts: string[] = []

  if (build.motherboard) {
    const storage = storageSlotConflict(candidate, build.motherboard)
    if (storage) conflicts.push(storage)
  }

  if (build.case) {
    const bays = storageBayConflict(candidate, build.case)
    if (bays) conflicts.push(bays)
  }

  return optionResult(conflicts)
}

function kitCapacityConflicts(kit: Memory, board: Motherboard): string[] {
  const result = checkMemoryCapacity(kit, board)
  const conflicts: string[] = []

  if (result.moduleCount === 'too-many' && typeof board.dimmSlots === 'number') {
    conflicts.push(formatDimmSlots(board.dimmSlots))
  }

  if (result.capacity === 'over' && typeof board.maxMemoryGb === 'number') {
    conflicts.push(`${board.maxMemoryGb}GB memory limit`)
  }

  return conflicts
}

function boardCapacityConflicts(board: Motherboard, kit: Memory): string[] {
  const result = checkMemoryCapacity(kit, board)
  const conflicts: string[] = []

  if (result.moduleCount === 'too-many' && typeof kit.modules === 'number') {
    conflicts.push(formatModuleCount(kit.modules))
  }

  if (result.capacity === 'over' && typeof kit.capacityGb === 'number') {
    conflicts.push(`${kit.capacityGb}GB memory`)
  }

  return conflicts
}

function cpuChipsetConflict(cpu: Cpu, motherboard: Motherboard): string | null {
  if (checkChipsetSupport(cpu, motherboard).status !== 'unsupported') return null
  const chipset =
    typeof motherboard.chipset === 'string' ? motherboard.chipset.trim() : ''
  return chipset ? `${chipset} chipset` : 'unsupported chipset'
}

function boardChipsetConflict(motherboard: Motherboard, cpu: Cpu): string | null {
  if (checkChipsetSupport(cpu, motherboard).status !== 'unsupported') return null
  const generation = formatCpuGeneration(cpu.generation)
  return generation ? `${generation} processor` : 'unsupported processor'
}

function motherboardFormFactorConflict(
  motherboard: Motherboard,
  pcCase: Case,
): string | null {
  const result = checkMotherboardFormFactor(motherboard, pcCase)
  if (result.status !== 'unsupported') return null

  return `case supports ${formatFormFactorList(pcCase.supportedFormFactors)}`
}

function caseFormFactorConflict(
  pcCase: Case,
  motherboard: Motherboard,
): string | null {
  const result = checkMotherboardFormFactor(motherboard, pcCase)
  if (result.status !== 'unsupported' || !motherboard.formFactor) return null

  return `${motherboard.formFactor} motherboard`
}

function psuFormFactorConflict(psu: Psu, pcCase: Case): string | null {
  const result = checkPsuFormFactor(psu, pcCase)
  if (result.status !== 'unsupported') return null

  return `case supports ${formatPsuFormFactorList(pcCase.supportedPsuFormFactors)} PSU`
}

function casePsuFormFactorConflict(pcCase: Case, psu: Psu): string | null {
  const result = checkPsuFormFactor(psu, pcCase)
  if (result.status !== 'unsupported' || !psu.formFactor) return null

  return `${psu.formFactor} power supply`
}

function psuLengthConflict(psu: Psu, pcCase: Case): string | null {
  const result = checkPsuLength(psu, pcCase)
  if (result.status !== 'too-long' || typeof pcCase.maxPsuLengthMm !== 'number') {
    return null
  }

  return `${pcCase.maxPsuLengthMm}mm PSU limit`
}

function casePsuLengthConflict(pcCase: Case, psu: Psu): string | null {
  const result = checkPsuLength(psu, pcCase)
  if (result.status !== 'too-long' || typeof psu.lengthMm !== 'number') {
    return null
  }

  return `${psu.lengthMm}mm power supply`
}

function coolerRadiatorConflict(cooler: CpuCooler, pcCase: Case): string | null {
  const result = checkRadiatorSize(cooler, pcCase)
  if (result.status !== 'unsupported') return null

  return `case supports ${formatRadiatorList(pcCase.supportedRadiatorsMm)}`
}

function caseRadiatorConflict(pcCase: Case, cooler: CpuCooler): string | null {
  const result = checkRadiatorSize(cooler, pcCase)
  if (result.status !== 'unsupported' || typeof cooler.radiatorMm !== 'number') {
    return null
  }

  return `${cooler.radiatorMm}mm radiator`
}

function coolerTdpConflict(cooler: CpuCooler, cpu: Cpu): string | null {
  const result = checkCoolerTdp(cooler, cpu)
  if (result.status !== 'insufficient') return null

  return `below ${cpu.tdpWatts}W`
}

function cpuCoolerTdpConflict(cpu: Cpu, cooler: CpuCooler): string | null {
  const result = checkCoolerTdp(cooler, cpu)
  if (
    result.status !== 'insufficient' ||
    typeof cooler.ratedTdpWatts !== 'number'
  ) {
    return null
  }

  return `cooler rated ${cooler.ratedTdpWatts}W`
}

function coolerSocketConflict(cooler: CpuCooler, cpu: Cpu): string | null {
  const result = checkCoolerSocket(cooler, cpu)
  if (result.status !== 'unsupported') return null

  return `socket ${cpu.socket}`
}

function cpuDisplayOutputConflict(cpu: Cpu): string | null {
  const result = checkDisplayOutput(cpu, null)
  if (result.status !== 'no-output') return null
  return 'no graphics card'
}

function cpuCoolerSocketConflict(cpu: Cpu, cooler: CpuCooler): string | null {
  const result = checkCoolerSocket(cooler, cpu)
  if (result.status !== 'unsupported') return null

  return `cooler supports ${formatSocketList(cooler.sockets)}`
}

function gpuSlotWidthConflict(gpu: Gpu, pcCase: Case): string | null {
  const result = checkGpuSlotWidth(gpu, pcCase)
  if (result.status !== 'too-wide') return null
  return formatExpansionSlots(pcCase.expansionSlots)
}

function caseSlotWidthConflict(pcCase: Case, gpu: Gpu): string | null {
  const result = checkGpuSlotWidth(gpu, pcCase)
  if (result.status !== 'too-wide') return null
  return `${formatSlotWidth(gpu.slotWidth)} GPU`
}

function gpuConnectorConflict(gpu: Gpu, psu: Psu): string | null {
  const result = checkGpuPowerConnectors(gpu, psu)
  if (result.status !== 'unsupported') return null
  return `supply has ${formatSuppliedPowerConnectors(psu.powerConnectors)}`
}

function psuConnectorConflict(gpu: Gpu, psu: Psu): string | null {
  const result = checkGpuPowerConnectors(gpu, psu)
  if (result.status !== 'unsupported') return null
  return `GPU needs ${formatRequiredPowerConnectors(gpu.powerConnectors)}`
}

function boardCpuPowerConflict(board: Motherboard, psu: Psu): string | null {
  const result = checkCpuPowerConnectors(board, psu)
  if (result.status !== 'insufficient' || typeof psu.epsCables !== 'number') {
    return null
  }
  return `supply has ${formatEpsCables(psu.epsCables)}`
}

function psuCpuPowerConflict(psu: Psu, board: Motherboard): string | null {
  const result = checkCpuPowerConnectors(board, psu)
  const sockets = board.cpuPower
  if (
    result.status !== 'insufficient' ||
    !sockets ||
    typeof sockets.eightPin !== 'number' ||
    typeof sockets.fourPin !== 'number'
  ) {
    return null
  }
  return `board needs ${formatCpuPowerSockets(sockets.eightPin, sockets.fourPin)}`
}

function storageSlotConflict(
  drive: StorageDrive,
  motherboard: Motherboard,
): string | null {
  const storage = checkStorageInterface(drive, motherboard)
  if (storage.status !== 'unsupported') return null

  return drive.interface === 'M.2 NVMe' ? 'no M.2 slots' : 'no SATA ports'
}

function storageBayConflict(drive: StorageDrive, pcCase: Case): string | null {
  const result = checkDriveBays([drive], pcCase)
  if (result.bays25 === 'too-many') {
    return formatDriveBayCount(pcCase.bays25, '2.5"')
  }
  if (result.bays35 === 'too-many') {
    return formatDriveBayCount(pcCase.bays35, '3.5"')
  }
  return null
}

function caseBayConflict(pcCase: Case, drive: StorageDrive): string | null {
  const result = checkDriveBays([drive], pcCase)
  if (result.bays25 === 'too-many') return '2.5" drive'
  if (result.bays35 === 'too-many') return '3.5" drive'
  return null
}
