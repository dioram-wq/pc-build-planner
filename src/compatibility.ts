export type CpuSocket = 'AM4' | 'AM5' | 'LGA1700' | 'LGA1851'

export type CpuGeneration =
  | 'zen'
  | 'zen+'
  | 'zen-2'
  | 'zen-3'
  | 'zen-4'
  | 'alder-lake'
  | 'raptor-lake'
  | 'raptor-lake-refresh'
  | 'arrow-lake'

export type MemoryType = 'DDR4' | 'DDR5'

export type PcieGeneration = 3 | 4 | 5

export type BoardFormFactor = 'ATX' | 'Micro-ATX' | 'Mini-ITX'

export type PsuFormFactor = 'ATX' | 'SFX' | 'SFX-L'

export type Cpu = {
  id: string
  name: string
  socket: CpuSocket
  generation?: CpuGeneration | null
  tdpWatts: number
  integratedGraphics: boolean
  maxMemorySpeedMt?: number | null
}

export type Motherboard = {
  id: string
  name: string
  socket: CpuSocket
  chipset?: string | null
  cpuGenerations?: readonly CpuGeneration[] | null
  biosCpuGenerations?: readonly CpuGeneration[] | null
  memoryType: MemoryType
  m2Slots: number
  m2PcieGen?: PcieGeneration | null
  x16PcieGen?: PcieGeneration | null
  sataPorts: number
  m2DisablesSataPorts?: number | null
  formFactor: BoardFormFactor
  dimmSlots: number
  maxMemoryGb: number
  maxMemorySpeedMt?: number | null
  frontUsbCHeader: boolean
  usb32Gen1Headers: number
  fanHeaders: number
  cpuPower?: CpuPowerSockets | null
}

export type Memory = {
  id: string
  name: string
  memoryType: MemoryType
  modules: number
  capacityGb: number
  speedMt?: number | null
  heightMm?: number | null
}

export type SocketMismatch = {
  code: 'socket-mismatch'
  message: string
}

export type SocketCheck = {
  compatible: boolean
  issues: SocketMismatch[]
}

export function checkCpuSocket(cpu: Cpu, motherboard: Motherboard): SocketCheck {
  if (cpu.socket === motherboard.socket) {
    return { compatible: true, issues: [] }
  }

  return {
    compatible: false,
    issues: [
      {
        code: 'socket-mismatch',
        message: `${cpu.name} (${cpu.socket}) does not fit ${motherboard.name} (${motherboard.socket}).`,
      },
    ],
  }
}

export type ChipsetSupportStatus =
  | 'ok'
  | 'unsupported'
  | 'bios'
  | 'missing'
  | 'skipped'

export type ChipsetSupportIssue = {
  code: 'chipset-unsupported' | 'chipset-bios' | 'chipset-missing'
  message: string
}

export type ChipsetSupportCheck = {
  status: ChipsetSupportStatus
  issues: ChipsetSupportIssue[]
}

export type ChipsetCpu = {
  name: string
  socket?: CpuSocket | null
  generation?: CpuGeneration | null
}

export type ChipsetBoard = {
  name: string
  socket?: CpuSocket | null
  chipset?: string | null
  cpuGenerations?: readonly CpuGeneration[] | null
  biosCpuGenerations?: readonly CpuGeneration[] | null
}

const cpuGenerations: readonly CpuGeneration[] = [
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

const cpuGenerationLabels: Record<CpuGeneration, string> = {
  zen: 'Zen',
  'zen+': 'Zen+',
  'zen-2': 'Zen 2',
  'zen-3': 'Zen 3',
  'zen-4': 'Zen 4',
  'alder-lake': 'Alder Lake',
  'raptor-lake': 'Raptor Lake',
  'raptor-lake-refresh': 'Raptor Lake Refresh',
  'arrow-lake': 'Arrow Lake',
}

export function formatCpuGeneration(
  generation: CpuGeneration | null | undefined,
): string {
  if (!isCpuGeneration(generation)) return ''
  return cpuGenerationLabels[generation]
}

function isCpuGeneration(value: unknown): value is CpuGeneration {
  return cpuGenerations.some((generation) => generation === value)
}

function listedCpuGenerations(
  generations: readonly CpuGeneration[] | null | undefined,
): CpuGeneration[] {
  if (!generations) return []
  return generations.filter(isCpuGeneration)
}

function listedChipsetName(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const name = value.trim()
  return name.length > 0 ? name : null
}

function chipsetBoardLabel(board: ChipsetBoard): string {
  const chipset = listedChipsetName(board.chipset)
  return chipset ? `${board.name} (${chipset})` : board.name
}

function missingChipsetCheck(message: string): ChipsetSupportCheck {
  return {
    status: 'missing',
    issues: [{ code: 'chipset-missing', message }],
  }
}

/**
 * Processor generation against the generations the motherboard chipset lists.
 * A generation the chipset does not list is a conflict. A generation that
 * works only after a firmware update is a warning. Matching a listed
 * generation is ok. Different sockets skip this check, because the socket
 * check already covers that pair. A missing generation is not treated as
 * unsupported, and a chipset that lists no generations is not treated as
 * supporting none.
 */
export function checkChipsetSupport(
  cpu: ChipsetCpu | null,
  motherboard: ChipsetBoard | null,
): ChipsetSupportCheck {
  if (!cpu) {
    return missingChipsetCheck('Select a processor to check chipset support.')
  }

  if (!motherboard) {
    return missingChipsetCheck(
      'Select a motherboard to check chipset support.',
    )
  }

  const cpuSocket = isCpuSocket(cpu.socket) ? cpu.socket : null
  const boardSocket = isCpuSocket(motherboard.socket) ? motherboard.socket : null
  if (cpuSocket && boardSocket && cpuSocket !== boardSocket) {
    return { status: 'skipped', issues: [] }
  }

  const generation = isCpuGeneration(cpu.generation) ? cpu.generation : null
  const supported = listedCpuGenerations(motherboard.cpuGenerations)
  const bios = listedCpuGenerations(motherboard.biosCpuGenerations)

  if (!generation || (supported.length === 0 && bios.length === 0)) {
    return missingChipsetCheck(
      missingChipsetMessage(
        cpu.name,
        motherboard.name,
        generation != null,
        supported.length > 0 || bios.length > 0,
      ),
    )
  }

  const cpuLabel = `${cpu.name} (${formatCpuGeneration(generation)})`
  const boardLabel = chipsetBoardLabel(motherboard)

  if (supported.includes(generation)) {
    return { status: 'ok', issues: [] }
  }

  if (bios.includes(generation)) {
    return {
      status: 'bios',
      issues: [
        {
          code: 'chipset-bios',
          message: `${cpuLabel} may need a BIOS update on ${boardLabel}.`,
        },
      ],
    }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'chipset-unsupported',
        message: `${cpuLabel} is not supported by ${boardLabel}.`,
      },
    ],
  }
}

function missingChipsetMessage(
  cpuName: string,
  boardName: string,
  cpuListed: boolean,
  boardListed: boolean,
): string {
  if (!cpuListed && !boardListed) {
    return `${cpuName} does not list a generation, and ${boardName} does not list the processor generations its chipset supports.`
  }

  if (!cpuListed) {
    return `${cpuName} does not list a generation.`
  }

  return `${boardName} does not list the processor generations its chipset supports.`
}

export type MemoryMismatch = {
  code: 'memory-mismatch'
  message: string
}

export type MemoryCheck = {
  compatible: boolean
  issues: MemoryMismatch[]
}

export function checkMemoryType(
  memory: Memory,
  motherboard: Motherboard,
): MemoryCheck {
  if (memory.memoryType === motherboard.memoryType) {
    return { compatible: true, issues: [] }
  }

  return {
    compatible: false,
    issues: [
      {
        code: 'memory-mismatch',
        message: `${memory.name} (${memory.memoryType}) does not fit ${motherboard.name} (${motherboard.memoryType}).`,
      },
    ],
  }
}

export type MemoryCapacityStatus = 'ok' | 'unsupported' | 'missing'

export type MemoryModuleStatus = 'ok' | 'too-many' | 'skipped'

export type MemorySizeStatus = 'ok' | 'over' | 'skipped'

export type MemoryCapacityIssue = {
  code:
    | 'memory-too-many-modules'
    | 'memory-over-capacity'
    | 'memory-modules-missing'
    | 'memory-capacity-missing'
  message: string
}

export type MemoryCapacityCheck = {
  status: MemoryCapacityStatus
  moduleCount: MemoryModuleStatus
  capacity: MemorySizeStatus
  issues: MemoryCapacityIssue[]
}

export type MemoryCapacityKit = {
  name: string
  modules?: number | null
  capacityGb?: number | null
}

export type MemoryCapacityBoard = {
  name: string
  dimmSlots?: number | null
  maxMemoryGb?: number | null
}

export function formatModuleCount(modules: number): string {
  return `${modules} ${modules === 1 ? 'module' : 'modules'}`
}

export function formatDimmSlots(slots: number): string {
  return `${slots} ${slots === 1 ? 'DIMM slot' : 'DIMM slots'}`
}

function listedModuleCount(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    return null
  }
  return value
}

function listedDimmSlots(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function listedCapacityGb(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

export function checkMemoryCapacity(
  memory: MemoryCapacityKit,
  motherboard: MemoryCapacityBoard,
): MemoryCapacityCheck {
  const modules = listedModuleCount(memory.modules)
  const slots = listedDimmSlots(motherboard.dimmSlots)
  const capacityGb = listedCapacityGb(memory.capacityGb)
  const maxMemoryGb = listedCapacityGb(motherboard.maxMemoryGb)

  const issues: MemoryCapacityIssue[] = []
  let moduleCount: MemoryModuleStatus = 'skipped'
  let capacity: MemorySizeStatus = 'skipped'

  if (modules != null && slots != null) {
    if (modules > slots) {
      moduleCount = 'too-many'
      issues.push({
        code: 'memory-too-many-modules',
        message: `${memory.name} (${formatModuleCount(modules)}) does not fit ${motherboard.name} (${formatDimmSlots(slots)}).`,
      })
    } else {
      moduleCount = 'ok'
    }
  } else {
    issues.push({
      code: 'memory-modules-missing',
      message: missingModulesMessage(
        memory.name,
        motherboard.name,
        modules != null,
        slots != null,
      ),
    })
  }

  if (capacityGb != null && maxMemoryGb != null) {
    if (capacityGb > maxMemoryGb) {
      capacity = 'over'
      issues.push({
        code: 'memory-over-capacity',
        message: `${memory.name} (${capacityGb}GB) is more than ${motherboard.name} supports (${maxMemoryGb}GB).`,
      })
    } else {
      capacity = 'ok'
    }
  } else {
    issues.push({
      code: 'memory-capacity-missing',
      message: missingCapacityMessage(
        memory.name,
        motherboard.name,
        capacityGb != null,
        maxMemoryGb != null,
      ),
    })
  }

  let status: MemoryCapacityStatus = 'ok'
  if (moduleCount === 'too-many' || capacity === 'over') {
    status = 'unsupported'
  } else if (moduleCount === 'skipped' || capacity === 'skipped') {
    status = 'missing'
  }

  return { status, moduleCount, capacity, issues }
}

function missingModulesMessage(
  kitName: string,
  boardName: string,
  kitListed: boolean,
  boardListed: boolean,
): string {
  if (!kitListed && !boardListed) {
    return `${kitName} does not list a module count, and ${boardName} does not list DIMM slots.`
  }

  if (!kitListed) {
    return `${kitName} does not list a module count.`
  }

  return `${boardName} does not list DIMM slots.`
}

function missingCapacityMessage(
  kitName: string,
  boardName: string,
  kitListed: boolean,
  boardListed: boolean,
): string {
  if (!kitListed && !boardListed) {
    return `${kitName} does not list a capacity, and ${boardName} does not list a maximum memory size.`
  }

  if (!kitListed) {
    return `${kitName} does not list a capacity.`
  }

  return `${boardName} does not list a maximum memory size.`
}

export type MemorySpeedStatus = 'ok' | 'faster' | 'missing'

export type MemorySpeedIssue = {
  code: 'memory-faster-than-supported' | 'memory-speed-missing'
  message: string
}

export type MemorySpeedCheck = {
  status: MemorySpeedStatus
  supportedMt: number | null
  issues: MemorySpeedIssue[]
}

export type MemorySpeedKit = {
  name: string
  speedMt?: number | null
}

export type MemorySpeedBoard = {
  name: string
  maxMemorySpeedMt?: number | null
}

export type MemorySpeedCpu = {
  name: string
  maxMemorySpeedMt?: number | null
}

export function formatMemorySpeed(speedMt: number): string {
  return `${speedMt} MT/s`
}

function listedSpeedMt(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    return null
  }
  return value
}

function missingMemorySpeedCheck(message: string): MemorySpeedCheck {
  return {
    status: 'missing',
    supportedMt: null,
    issues: [{ code: 'memory-speed-missing', message }],
  }
}

export function checkMemorySpeed(
  memory: MemorySpeedKit,
  motherboard: MemorySpeedBoard,
  cpu: MemorySpeedCpu | null,
): MemorySpeedCheck {
  const kitMt = listedSpeedMt(memory.speedMt)
  const boardMt = listedSpeedMt(motherboard.maxMemorySpeedMt)
  const cpuMt = cpu ? listedSpeedMt(cpu.maxMemorySpeedMt) : null
  const limits = [boardMt, cpuMt].filter((speed) => speed != null)

  if (kitMt == null || limits.length === 0) {
    return missingMemorySpeedCheck(
      missingMemorySpeedMessage(
        memory.name,
        motherboard.name,
        kitMt != null,
        limits.length > 0,
      ),
    )
  }

  const supportedMt = Math.min(...limits)
  if (kitMt > supportedMt) {
    return {
      status: 'faster',
      supportedMt,
      issues: [
        {
          code: 'memory-faster-than-supported',
          message: fasterMemoryMessage(
            memory.name,
            kitMt,
            motherboard.name,
            boardMt,
            cpu?.name ?? null,
            cpuMt,
            supportedMt,
          ),
        },
      ],
    }
  }

  return { status: 'ok', supportedMt, issues: [] }
}

function fasterMemoryMessage(
  kitName: string,
  kitMt: number,
  boardName: string,
  boardMt: number | null,
  cpuName: string | null,
  cpuMt: number | null,
  supportedMt: number,
): string {
  const kit = `${kitName} (${formatMemorySpeed(kitMt)})`
  const run = `It will run at ${formatMemorySpeed(supportedMt)}.`

  if (boardMt != null && cpuMt != null && cpuName) {
    if (boardMt === cpuMt) {
      return `${kit} is faster than ${boardName} and ${cpuName} support (${formatMemorySpeed(supportedMt)}). ${run}`
    }

    if (cpuMt < boardMt) {
      return `${kit} is faster than ${cpuName} supports (${formatMemorySpeed(cpuMt)}). ${boardName} supports ${formatMemorySpeed(boardMt)}. ${run}`
    }

    return `${kit} is faster than ${boardName} supports (${formatMemorySpeed(boardMt)}). ${cpuName} supports ${formatMemorySpeed(cpuMt)}. ${run}`
  }

  if (boardMt != null) {
    return `${kit} is faster than ${boardName} supports (${formatMemorySpeed(boardMt)}). ${run}`
  }

  return `${kit} is faster than ${cpuName} supports (${formatMemorySpeed(supportedMt)}). ${run}`
}

function missingMemorySpeedMessage(
  kitName: string,
  boardName: string,
  kitListed: boolean,
  platformListed: boolean,
): string {
  if (!kitListed && !platformListed) {
    return `${kitName} does not list a rated speed, and ${boardName} does not list a maximum memory speed.`
  }

  if (!kitListed) {
    return `${kitName} does not list a rated speed.`
  }

  return `${boardName} does not list a maximum memory speed.`
}

export type PowerConnectorCount = {
  eightPin: number
  twelveVhpwr: number
}

export type Gpu = {
  id: string
  name: string
  boardPowerWatts: number
  lengthMm: number
  slotWidth: number
  powerConnectors: readonly PowerConnectorCount[]
  pcieGen?: PcieGeneration | null
}

export type CoolerCooling = 'air' | 'liquid'

export type RadiatorSize = 120 | 140 | 240 | 280 | 360 | 420

export type CpuCooler = {
  id: string
  name: string
  heightMm: number
  sockets: readonly CpuSocket[]
  cooling: CoolerCooling
  radiatorMm?: RadiatorSize | null
  ratedTdpWatts?: number | null
  ramClearanceMm?: number | null
}

export type CoolerSocketStatus = 'ok' | 'unsupported' | 'missing'

export type CoolerSocketIssue = {
  code: 'cooler-socket-unsupported' | 'cooler-socket-missing'
  message: string
}

export type CoolerSocketCheck = {
  status: CoolerSocketStatus
  issues: CoolerSocketIssue[]
}

export type CoolerMount = {
  name: string
  sockets?: readonly CpuSocket[] | null
}

export type CoolerSocketCpu = {
  name: string
  socket?: CpuSocket | null
}

const cpuSockets: readonly CpuSocket[] = ['AM4', 'AM5', 'LGA1700', 'LGA1851']

export function formatSocketList(sockets: readonly CpuSocket[]): string {
  return sockets.join(', ')
}

function isCpuSocket(value: unknown): value is CpuSocket {
  return cpuSockets.some((socket) => socket === value)
}

function listedSockets(
  sockets: readonly CpuSocket[] | null | undefined,
): CpuSocket[] {
  if (!sockets) return []
  return sockets.filter(isCpuSocket)
}

export function checkCoolerSocket(
  cooler: CoolerMount | null,
  cpu: CoolerSocketCpu | null,
): CoolerSocketCheck {
  if (!cooler) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Select a CPU cooler to check the sockets it supports.',
        },
      ],
    }
  }

  if (!cpu) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: 'Select a processor to check the cooler sockets.',
        },
      ],
    }
  }

  const socket = isCpuSocket(cpu.socket) ? cpu.socket : null
  const supported = listedSockets(cooler.sockets)

  if (!socket || supported.length === 0) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'cooler-socket-missing',
          message: missingCoolerSocketMessage(
            cooler.name,
            cpu.name,
            supported.length > 0,
            socket != null,
          ),
        },
      ],
    }
  }

  if (supported.includes(socket)) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'cooler-socket-unsupported',
        message: `${cooler.name} (${formatSocketList(supported)}) does not support ${cpu.name} (${socket}).`,
      },
    ],
  }
}

function missingCoolerSocketMessage(
  coolerName: string,
  cpuName: string,
  coolerListed: boolean,
  cpuListed: boolean,
): string {
  if (!coolerListed && !cpuListed) {
    return `${coolerName} does not list the sockets it supports, and ${cpuName} does not list a socket.`
  }

  if (!coolerListed) {
    return `${coolerName} does not list the sockets it supports.`
  }

  return `${cpuName} does not list a socket.`
}

export type CoolerTdpStatus = 'ok' | 'insufficient' | 'missing' | 'skipped'

export type CoolerTdpIssue = {
  code: 'cooler-tdp-insufficient' | 'cooler-tdp-missing'
  message: string
}

export type CoolerTdpCheck = {
  status: CoolerTdpStatus
  issues: CoolerTdpIssue[]
}

export type CoolerTdpMount = {
  name: string
  ratedTdpWatts?: number | null
}

export type CoolerTdpCpu = {
  name: string
  tdpWatts?: number | null
}

function listedTdpWatts(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

function missingCoolerTdpCheck(message: string): CoolerTdpCheck {
  return {
    status: 'missing',
    issues: [{ code: 'cooler-tdp-missing', message }],
  }
}

export function checkCoolerTdp(
  cooler: CoolerTdpMount | null,
  cpu: CoolerTdpCpu | null,
): CoolerTdpCheck {
  if (!cooler) {
    return { status: 'skipped', issues: [] }
  }

  if (!cpu) {
    return missingCoolerTdpCheck(
      'Select a processor to check the cooler thermal capacity.',
    )
  }

  const ratedTdpWatts = listedTdpWatts(cooler.ratedTdpWatts)
  const tdpWatts = listedTdpWatts(cpu.tdpWatts)

  if (ratedTdpWatts == null || tdpWatts == null) {
    return missingCoolerTdpCheck(
      missingCoolerTdpMessage(
        cooler.name,
        cpu.name,
        ratedTdpWatts != null,
        tdpWatts != null,
      ),
    )
  }

  if (ratedTdpWatts < tdpWatts) {
    return {
      status: 'insufficient',
      issues: [
        {
          code: 'cooler-tdp-insufficient',
          message: `${cooler.name} (${ratedTdpWatts}W) is below ${cpu.name}'s ${tdpWatts}W TDP.`,
        },
      ],
    }
  }

  return { status: 'ok', issues: [] }
}

function missingCoolerTdpMessage(
  coolerName: string,
  cpuName: string,
  coolerListed: boolean,
  cpuListed: boolean,
): string {
  if (!coolerListed && !cpuListed) {
    return `${coolerName} does not list a rated TDP, and ${cpuName} does not list a TDP.`
  }

  if (!coolerListed) {
    return `${coolerName} does not list a rated TDP.`
  }

  return `${cpuName} does not list a TDP.`
}

export type DisplayOutputStatus = 'ok' | 'no-output' | 'missing'

export type DisplayOutputIssue = {
  code: 'no-display-output' | 'display-output-unknown'
  message: string
}

export type DisplayOutputCheck = {
  status: DisplayOutputStatus
  issues: DisplayOutputIssue[]
}

export type DisplayOutputCpu = {
  name: string
  integratedGraphics?: boolean | null
}

export type DisplayOutputGpu = {
  name: string
}

function listedIntegratedGraphics(
  value: boolean | null | undefined,
): boolean | null {
  if (typeof value !== 'boolean') return null
  return value
}

function missingDisplayOutputCheck(message: string): DisplayOutputCheck {
  return {
    status: 'missing',
    issues: [{ code: 'display-output-unknown', message }],
  }
}

export function checkDisplayOutput(
  cpu: DisplayOutputCpu | null,
  gpu: DisplayOutputGpu | null,
): DisplayOutputCheck {
  if (gpu) {
    return { status: 'ok', issues: [] }
  }

  if (!cpu) {
    return missingDisplayOutputCheck(
      'Select a processor to check display output.',
    )
  }

  const integratedGraphics = listedIntegratedGraphics(cpu.integratedGraphics)
  if (integratedGraphics == null) {
    return missingDisplayOutputCheck(
      `${cpu.name} does not list whether it has integrated graphics.`,
    )
  }

  if (integratedGraphics) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'no-output',
    issues: [
      {
        code: 'no-display-output',
        message: `${cpu.name} has no integrated graphics, and no graphics card is selected.`,
      },
    ],
  }
}

export type Case = {
  id: string
  name: string
  maxGpuLengthMm: number
  maxCoolerHeightMm: number
  maxPsuLengthMm?: number | null
  supportedFormFactors: readonly BoardFormFactor[]
  supportedPsuFormFactors: readonly PsuFormFactor[]
  supportedRadiatorsMm: readonly RadiatorSize[]
  bays25: number
  bays35: number
  expansionSlots: number
  frontUsbC: boolean
  frontUsbAHeaders: number
  includedFans: number
}

export type Psu = {
  id: string
  name: string
  wattage: number
  powerConnectors: PowerConnectorCount
  formFactor: PsuFormFactor
  lengthMm?: number | null
  epsCables?: number | null
}

export const PLATFORM_ALLOWANCE_WATTS = 100

export const RECOMMENDED_HEADROOM_RATIO = 0.25

export type PowerStatus = 'ok' | 'tight' | 'insufficient' | 'missing'

export type PowerIssue = {
  code: 'psu-tight' | 'psu-insufficient' | 'psu-missing'
  message: string
}

export type PowerCheck = {
  status: PowerStatus
  estimatedDrawWatts: number
  recommendedWatts: number
  issues: PowerIssue[]
}

export function recommendedPsuWatts(estimatedDrawWatts: number): number {
  return Math.ceil(estimatedDrawWatts * (1 + RECOMMENDED_HEADROOM_RATIO))
}

export function checkPowerSupply(
  cpu: Cpu,
  gpu: Gpu | null,
  psu: Psu | null,
): PowerCheck {
  const estimatedDrawWatts =
    cpu.tdpWatts + (gpu?.boardPowerWatts ?? 0) + PLATFORM_ALLOWANCE_WATTS
  const recommendedWatts = recommendedPsuWatts(estimatedDrawWatts)

  if (!psu) {
    return {
      status: 'missing',
      estimatedDrawWatts,
      recommendedWatts,
      issues: [
        {
          code: 'psu-missing',
          message: `Select a power supply to compare against the ${estimatedDrawWatts}W estimated draw.`,
        },
      ],
    }
  }

  if (psu.wattage < estimatedDrawWatts) {
    return {
      status: 'insufficient',
      estimatedDrawWatts,
      recommendedWatts,
      issues: [
        {
          code: 'psu-insufficient',
          message: `${psu.name} (${psu.wattage}W) is below the ${estimatedDrawWatts}W estimated draw.`,
        },
      ],
    }
  }

  if (psu.wattage < recommendedWatts) {
    return {
      status: 'tight',
      estimatedDrawWatts,
      recommendedWatts,
      issues: [
        {
          code: 'psu-tight',
          message: `${psu.name} (${psu.wattage}W) covers the ${estimatedDrawWatts}W estimate but is below the ${recommendedWatts}W recommendation.`,
        },
      ],
    }
  }

  return {
    status: 'ok',
    estimatedDrawWatts,
    recommendedWatts,
    issues: [],
  }
}

/** A share of the supply above this rounded percentage asks for more headroom. */
export const PSU_HIGH_LOAD_PERCENT = 80

export type PsuLoadStatus = 'ok' | 'high' | 'missing'

export type PsuLoadIndicator = {
  status: PsuLoadStatus
  loadPercent: number | null
  message: string
}

type PsuWattState = 'missing' | 'unusable' | 'listed'

function listedDrawWatts(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null
  }
  return value
}

function psuWattState(value: number | null | undefined): PsuWattState {
  if (value == null) return 'missing'
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 'unusable'
  }
  return 'listed'
}

function missingPsuLoadMessage(drawListed: boolean, psu: PsuWattState): string {
  if (!drawListed && psu === 'missing') {
    return 'Select a power supply and a system draw to see the estimated load.'
  }

  if (!drawListed && psu === 'unusable') {
    return 'The estimated system draw and the power supply wattage are unavailable.'
  }

  if (!drawListed) {
    return 'The estimated system draw is unavailable, so the load cannot be shown.'
  }

  if (psu === 'missing') {
    return 'Select a power supply to see the estimated load.'
  }

  return 'The power supply wattage is unavailable, so the load cannot be shown.'
}

function missingPsuLoad(drawListed: boolean, psu: PsuWattState): PsuLoadIndicator {
  return {
    status: 'missing',
    loadPercent: null,
    message: missingPsuLoadMessage(drawListed, psu),
  }
}

/**
 * Share of the selected supply the estimated draw uses.
 * The wattage check in `checkPowerSupply` is unchanged: this only describes
 * the percentage and warns, without counting a conflict, when it is above 80%.
 */
export function psuLoadIndicator(
  estimatedDrawWatts: number | null | undefined,
  psuWatts: number | null | undefined,
): PsuLoadIndicator {
  const draw = listedDrawWatts(estimatedDrawWatts)
  const psu = psuWattState(psuWatts)
  if (draw == null || psu !== 'listed' || typeof psuWatts !== 'number') {
    return missingPsuLoad(draw != null, psu)
  }

  const ratio = draw / psuWatts
  const loadPercent = Math.round(ratio * 100)
  if (!Number.isFinite(ratio) || !Number.isFinite(loadPercent)) {
    return missingPsuLoad(true, 'unusable')
  }

  const summary = `Estimated load: ${loadPercent}% of ${psuWatts} W`
  if (loadPercent > PSU_HIGH_LOAD_PERCENT) {
    return {
      status: 'high',
      loadPercent,
      message: `${summary}. That is above ${PSU_HIGH_LOAD_PERCENT}%, so more headroom is recommended.`,
    }
  }

  return {
    status: 'ok',
    loadPercent,
    message: `${summary}.`,
  }
}

export type PsuRecommendationHint = {
  status: 'ok' | 'missing'
  recommendedWatts: number | null
  message: string
}

/**
 * Recommended minimum supply, the estimated draw plus the same 25% headroom
 * `checkPowerSupply` uses. This sits beside the load percentage and does not
 * change the wattage check.
 */
export function psuRecommendationHint(
  estimatedDrawWatts: number | null | undefined,
): PsuRecommendationHint {
  const draw = listedDrawWatts(estimatedDrawWatts)
  if (draw == null) {
    return {
      status: 'missing',
      recommendedWatts: null,
      message:
        'The estimated system draw is unavailable, so a recommended minimum cannot be shown.',
    }
  }

  const recommendedWatts = recommendedPsuWatts(draw)
  return {
    status: 'ok',
    recommendedWatts,
    message: `Recommended minimum: ${recommendedWatts}W (${draw}W estimated draw plus 25% headroom).`,
  }
}

export type GpuConnectorStatus = 'ok' | 'unsupported' | 'missing'

export type GpuConnectorIssue = {
  code: 'gpu-connectors-insufficient' | 'gpu-connectors-missing'
  message: string
}

export type GpuConnectorCheck = {
  status: GpuConnectorStatus
  issues: GpuConnectorIssue[]
}

export type GpuConnectorCard = {
  name: string
  powerConnectors?: readonly unknown[] | null
}

export type PsuConnectorSupply = {
  name: string
  powerConnectors?: unknown
}

function listedConnectorCount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object'
}

function listedConnectorSet(value: unknown): PowerConnectorCount | null {
  if (!isRecord(value)) return null
  const eightPin = listedConnectorCount(value.eightPin)
  const twelveVhpwr = listedConnectorCount(value.twelveVhpwr)
  if (eightPin == null || twelveVhpwr == null) return null
  return { eightPin, twelveVhpwr }
}

function listedRequirements(
  requirements: readonly unknown[] | null | undefined,
): PowerConnectorCount[] | null {
  if (!Array.isArray(requirements) || requirements.length === 0) return null
  const listed: PowerConnectorCount[] = []
  for (const requirement of requirements) {
    const set = listedConnectorSet(requirement)
    if (set) listed.push(set)
  }
  if (listed.length === 0) return null
  return listed
}

function formatConnectorBundle(counts: PowerConnectorCount): string {
  const parts: string[] = []
  if (counts.eightPin > 0) parts.push(`${counts.eightPin}x 8-pin`)
  if (counts.twelveVhpwr > 0) parts.push(`${counts.twelveVhpwr}x 12VHPWR`)
  if (parts.length === 0) return 'no power connectors'
  if (parts.length === 1) return parts[0]
  return `${parts[0]} and ${parts[1]}`
}

export function formatRequiredPowerConnectors(
  requirements: readonly PowerConnectorCount[],
): string {
  if (requirements.length === 0) return 'no power connectors'
  return requirements
    .map((requirement) => formatConnectorBundle(requirement))
    .join(' or ')
}

export function formatSuppliedPowerConnectors(counts: PowerConnectorCount): string {
  const parts: string[] = []
  if (counts.eightPin > 0) parts.push(`${counts.eightPin}x 8-pin`)
  if (counts.twelveVhpwr > 0) parts.push(`${counts.twelveVhpwr}x 12VHPWR`)
  if (parts.length === 0) return 'no 8-pin or 12VHPWR connectors'
  return parts.join(', ')
}

function covers(supply: PowerConnectorCount, need: PowerConnectorCount): boolean {
  return supply.eightPin >= need.eightPin && supply.twelveVhpwr >= need.twelveVhpwr
}

function missingConnectorCheck(message: string): GpuConnectorCheck {
  return {
    status: 'missing',
    issues: [{ code: 'gpu-connectors-missing', message }],
  }
}

function missingConnectorMessage(
  gpuName: string,
  psuName: string,
  gpuListed: boolean,
  psuListed: boolean,
): string {
  if (!gpuListed && !psuListed) {
    return `${gpuName} does not list power connectors, and ${psuName} does not list the power connectors it provides.`
  }

  if (!gpuListed) {
    return `${gpuName} does not list power connectors.`
  }

  return `${psuName} does not list the power connectors it provides.`
}

export function checkGpuPowerConnectors(
  gpu: GpuConnectorCard | null,
  psu: PsuConnectorSupply | null,
): GpuConnectorCheck {
  if (!gpu) {
    return missingConnectorCheck(
      'Select a graphics card to check its power connectors.',
    )
  }

  if (!psu) {
    return missingConnectorCheck(
      'Select a power supply to check the graphics card power connectors.',
    )
  }

  const requirements = listedRequirements(gpu.powerConnectors)
  const supplied = listedConnectorSet(psu.powerConnectors)

  if (!requirements || !supplied) {
    return missingConnectorCheck(
      missingConnectorMessage(
        gpu.name,
        psu.name,
        requirements != null,
        supplied != null,
      ),
    )
  }

  if (requirements.some((requirement) => covers(supplied, requirement))) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'gpu-connectors-insufficient',
        message: `${gpu.name} (${formatRequiredPowerConnectors(requirements)}) does not fit ${psu.name} (${formatSuppliedPowerConnectors(supplied)}).`,
      },
    ],
  }
}

export type GpuLengthStatus = 'ok' | 'too-long' | 'skipped'

export type CoolerHeightStatus = 'ok' | 'too-tall' | 'skipped'

export type ClearanceIssue = {
  code: 'gpu-too-long' | 'cooler-too-tall' | 'case-missing'
  message: string
}

export type ClearanceCheck = {
  gpuLength: GpuLengthStatus
  coolerHeight: CoolerHeightStatus
  issues: ClearanceIssue[]
}

export function checkCaseClearance(
  pcCase: Case | null,
  gpu: Gpu | null,
  cooler: CpuCooler | null,
): ClearanceCheck {
  if (!pcCase) {
    return {
      gpuLength: 'skipped',
      coolerHeight: 'skipped',
      issues: [
        {
          code: 'case-missing',
          message:
            'Select a case to check graphics card length and cooler height.',
        },
      ],
    }
  }

  const issues: ClearanceIssue[] = []
  let gpuLength: GpuLengthStatus = 'skipped'
  let coolerHeight: CoolerHeightStatus = 'skipped'

  if (gpu) {
    if (gpu.lengthMm > pcCase.maxGpuLengthMm) {
      gpuLength = 'too-long'
      issues.push({
        code: 'gpu-too-long',
        message: `${gpu.name} (${gpu.lengthMm}mm) is longer than ${pcCase.name} allows (${pcCase.maxGpuLengthMm}mm).`,
      })
    } else {
      gpuLength = 'ok'
    }
  }

  if (cooler) {
    if (cooler.heightMm > pcCase.maxCoolerHeightMm) {
      coolerHeight = 'too-tall'
      issues.push({
        code: 'cooler-too-tall',
        message: `${cooler.name} (${cooler.heightMm}mm) is taller than ${pcCase.name} allows (${pcCase.maxCoolerHeightMm}mm).`,
      })
    } else {
      coolerHeight = 'ok'
    }
  }

  return { gpuLength, coolerHeight, issues }
}

export type GpuSlotWidthStatus = 'ok' | 'too-wide' | 'missing' | 'skipped'

export type GpuSlotWidthIssue = {
  code: 'gpu-too-wide' | 'gpu-slot-width-missing' | 'gpu-slot-width-case-missing'
  message: string
}

export type GpuSlotWidthCheck = {
  status: GpuSlotWidthStatus
  issues: GpuSlotWidthIssue[]
}

export type GpuSlotCard = {
  name: string
  slotWidth?: number | null
}

export type ExpansionSlotCase = {
  name: string
  expansionSlots?: number | null
}

export function formatSlotWidth(slots: number): string {
  return `${slots} ${slots === 1 ? 'slot' : 'slots'}`
}

export function formatExpansionSlots(slots: number): string {
  return `${slots} ${slots === 1 ? 'expansion slot' : 'expansion slots'}`
}

function listedSlotWidth(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

function listedExpansionSlots(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function missingSlotWidthCheck(message: string): GpuSlotWidthCheck {
  return {
    status: 'missing',
    issues: [{ code: 'gpu-slot-width-missing', message }],
  }
}

export function checkGpuSlotWidth(
  gpu: GpuSlotCard | null,
  pcCase: ExpansionSlotCase | null,
): GpuSlotWidthCheck {
  if (!gpu) {
    return { status: 'skipped', issues: [] }
  }

  if (!pcCase) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'gpu-slot-width-case-missing',
          message: 'Select a case to check the graphics card slot width.',
        },
      ],
    }
  }

  const slotWidth = listedSlotWidth(gpu.slotWidth)
  const expansionSlots = listedExpansionSlots(pcCase.expansionSlots)

  if (slotWidth == null || expansionSlots == null) {
    return missingSlotWidthCheck(
      missingSlotWidthMessage(
        gpu.name,
        pcCase.name,
        slotWidth != null,
        expansionSlots != null,
      ),
    )
  }

  if (slotWidth > expansionSlots) {
    return {
      status: 'too-wide',
      issues: [
        {
          code: 'gpu-too-wide',
          message: `${gpu.name} (${formatSlotWidth(slotWidth)}) is wider than ${pcCase.name} allows (${formatExpansionSlots(expansionSlots)}).`,
        },
      ],
    }
  }

  return { status: 'ok', issues: [] }
}

function missingSlotWidthMessage(
  gpuName: string,
  caseName: string,
  gpuListed: boolean,
  caseListed: boolean,
): string {
  if (!gpuListed && !caseListed) {
    return `${gpuName} does not list a slot width, and ${caseName} does not list expansion slots.`
  }

  if (!gpuListed) {
    return `${gpuName} does not list a slot width.`
  }

  return `${caseName} does not list expansion slots.`
}

export type StorageInterface = 'M.2 NVMe' | 'SATA'

export type DriveFormFactor = 'M.2' | '2.5"' | '3.5"'

export type StorageDrive = {
  id: string
  name: string
  interface: StorageInterface
  formFactor: DriveFormFactor
  pcieGen?: PcieGeneration | null
}

export type StorageStatus = 'ok' | 'unsupported' | 'missing'

export type StorageIssue = {
  code: 'storage-unsupported' | 'storage-missing'
  message: string
}

export type StorageCheck = {
  status: StorageStatus
  issues: StorageIssue[]
}

export function checkStorageInterface(
  drive: StorageDrive | null,
  motherboard: Motherboard,
): StorageCheck {
  if (!drive) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'storage-missing',
          message:
            'Select a drive to check its interface against the motherboard.',
        },
      ],
    }
  }

  const slots =
    drive.interface === 'M.2 NVMe' ? motherboard.m2Slots : motherboard.sataPorts

  if (slots > 0) {
    return { status: 'ok', issues: [] }
  }

  const slotLabel = drive.interface === 'M.2 NVMe' ? 'M.2 slots' : 'SATA ports'

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'storage-unsupported',
        message: `${drive.name} (${drive.interface}) does not fit ${motherboard.name} (${slots} ${slotLabel}).`,
      },
    ],
  }
}

export type FormFactorStatus = 'ok' | 'unsupported' | 'missing'

export type FormFactorIssue = {
  code: 'form-factor-unsupported' | 'form-factor-missing'
  message: string
}

export type FormFactorCheck = {
  status: FormFactorStatus
  issues: FormFactorIssue[]
}

export type FormFactorBoard = {
  name: string
  formFactor?: BoardFormFactor | null
}

export type FormFactorCase = {
  name: string
  supportedFormFactors?: readonly BoardFormFactor[] | null
}

const boardFormFactors: readonly BoardFormFactor[] = [
  'ATX',
  'Micro-ATX',
  'Mini-ITX',
]

export function formatFormFactorList(
  formFactors: readonly BoardFormFactor[],
): string {
  return formFactors.join(', ')
}

function isBoardFormFactor(value: unknown): value is BoardFormFactor {
  return boardFormFactors.some((formFactor) => formFactor === value)
}

function listedFormFactors(
  formFactors: readonly BoardFormFactor[] | null | undefined,
): BoardFormFactor[] {
  if (!formFactors) return []
  return formFactors.filter(isBoardFormFactor)
}

export function checkMotherboardFormFactor(
  motherboard: FormFactorBoard,
  pcCase: FormFactorCase | null,
): FormFactorCheck {
  if (!pcCase) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message: 'Select a case to check the motherboard form factor.',
        },
      ],
    }
  }

  const formFactor = isBoardFormFactor(motherboard.formFactor)
    ? motherboard.formFactor
    : null
  const supported = listedFormFactors(pcCase.supportedFormFactors)

  if (!formFactor || supported.length === 0) {
    return {
      status: 'missing',
      issues: [
        {
          code: 'form-factor-missing',
          message: missingFormFactorMessage(
            motherboard.name,
            pcCase.name,
            formFactor != null,
            supported.length > 0,
          ),
        },
      ],
    }
  }

  if (supported.includes(formFactor)) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'form-factor-unsupported',
        message: `${motherboard.name} (${formFactor}) does not fit ${pcCase.name} (${formatFormFactorList(supported)}).`,
      },
    ],
  }
}

function missingFormFactorMessage(
  boardName: string,
  caseName: string,
  boardListed: boolean,
  caseListed: boolean,
): string {
  if (!boardListed && !caseListed) {
    return `${boardName} does not list a form factor, and ${caseName} does not list the motherboard sizes it supports.`
  }

  if (!boardListed) {
    return `${boardName} does not list a form factor.`
  }

  return `${caseName} does not list the motherboard sizes it supports.`
}

export type PsuFormFactorStatus = 'ok' | 'unsupported' | 'missing'

export type PsuFormFactorIssue = {
  code: 'psu-form-factor-unsupported' | 'psu-form-factor-missing'
  message: string
}

export type PsuFormFactorCheck = {
  status: PsuFormFactorStatus
  issues: PsuFormFactorIssue[]
}

export type PsuFormFactorSupply = {
  name: string
  formFactor?: PsuFormFactor | null
}

export type PsuFormFactorCase = {
  name: string
  supportedPsuFormFactors?: readonly PsuFormFactor[] | null
}

const psuFormFactors: readonly PsuFormFactor[] = ['ATX', 'SFX', 'SFX-L']

export function formatPsuFormFactorList(
  formFactors: readonly PsuFormFactor[],
): string {
  return formFactors.join(', ')
}

function isPsuFormFactor(value: unknown): value is PsuFormFactor {
  return psuFormFactors.some((formFactor) => formFactor === value)
}

function listedPsuFormFactors(
  formFactors: readonly PsuFormFactor[] | null | undefined,
): PsuFormFactor[] {
  if (!formFactors) return []
  return formFactors.filter(isPsuFormFactor)
}

function missingPsuFormFactorCheck(message: string): PsuFormFactorCheck {
  return {
    status: 'missing',
    issues: [{ code: 'psu-form-factor-missing', message }],
  }
}

export function checkPsuFormFactor(
  psu: PsuFormFactorSupply | null,
  pcCase: PsuFormFactorCase | null,
): PsuFormFactorCheck {
  if (!psu) {
    return missingPsuFormFactorCheck(
      'Select a power supply to check its form factor.',
    )
  }

  if (!pcCase) {
    return missingPsuFormFactorCheck(
      'Select a case to check the power supply form factor.',
    )
  }

  const formFactor = isPsuFormFactor(psu.formFactor) ? psu.formFactor : null
  const supported = listedPsuFormFactors(pcCase.supportedPsuFormFactors)

  if (!formFactor || supported.length === 0) {
    return missingPsuFormFactorCheck(
      missingPsuFormFactorMessage(
        psu.name,
        pcCase.name,
        formFactor != null,
        supported.length > 0,
      ),
    )
  }

  if (supported.includes(formFactor)) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'psu-form-factor-unsupported',
        message: `${psu.name} (${formFactor}) does not fit ${pcCase.name} (${formatPsuFormFactorList(supported)}).`,
      },
    ],
  }
}

function missingPsuFormFactorMessage(
  psuName: string,
  caseName: string,
  psuListed: boolean,
  caseListed: boolean,
): string {
  if (!psuListed && !caseListed) {
    return `${psuName} does not list a form factor, and ${caseName} does not list the power supply sizes it supports.`
  }

  if (!psuListed) {
    return `${psuName} does not list a form factor.`
  }

  return `${caseName} does not list the power supply sizes it supports.`
}

export type PsuLengthStatus = 'ok' | 'too-long' | 'missing'

export type PsuLengthIssue = {
  code: 'psu-too-long' | 'psu-length-missing'
  message: string
}

export type PsuLengthCheck = {
  status: PsuLengthStatus
  issues: PsuLengthIssue[]
}

export type PsuLengthSupply = {
  name: string
  lengthMm?: number | null
}

export type PsuLengthCase = {
  name: string
  maxPsuLengthMm?: number | null
}

function missingPsuLengthCheck(message: string): PsuLengthCheck {
  return {
    status: 'missing',
    issues: [{ code: 'psu-length-missing', message }],
  }
}

/**
 * Supply depth against the longest supply the case lists.
 * A longer supply is a conflict. Matching the limit exactly is ok.
 * A missing length is not treated as zero.
 */
export function checkPsuLength(
  psu: PsuLengthSupply | null,
  pcCase: PsuLengthCase | null,
): PsuLengthCheck {
  if (!psu) {
    return missingPsuLengthCheck(
      'Select a power supply to check its length.',
    )
  }

  if (!pcCase) {
    return missingPsuLengthCheck(
      'Select a case to check the power supply length.',
    )
  }

  const lengthMm = listedPositiveMm(psu.lengthMm)
  const maxPsuLengthMm = listedPositiveMm(pcCase.maxPsuLengthMm)

  if (lengthMm == null || maxPsuLengthMm == null) {
    return missingPsuLengthCheck(
      missingPsuLengthMessage(
        psu.name,
        pcCase.name,
        lengthMm != null,
        maxPsuLengthMm != null,
      ),
    )
  }

  if (lengthMm > maxPsuLengthMm) {
    return {
      status: 'too-long',
      issues: [
        {
          code: 'psu-too-long',
          message: `${psu.name} (${lengthMm}mm) is longer than ${pcCase.name} allows (${maxPsuLengthMm}mm).`,
        },
      ],
    }
  }

  return { status: 'ok', issues: [] }
}

function missingPsuLengthMessage(
  psuName: string,
  caseName: string,
  psuListed: boolean,
  caseListed: boolean,
): string {
  if (!psuListed && !caseListed) {
    return `${psuName} does not list a length, and ${caseName} does not list a maximum power supply length.`
  }

  if (!psuListed) {
    return `${psuName} does not list a length.`
  }

  return `${caseName} does not list a maximum power supply length.`
}

export type RadiatorStatus = 'ok' | 'unsupported' | 'missing' | 'skipped'

export type RadiatorIssue = {
  code: 'radiator-unsupported' | 'radiator-missing'
  message: string
}

export type RadiatorCheck = {
  status: RadiatorStatus
  issues: RadiatorIssue[]
}

export type RadiatorCooler = {
  name: string
  cooling?: CoolerCooling | null
  radiatorMm?: number | null
}

export type RadiatorCase = {
  name: string
  supportedRadiatorsMm?: readonly number[] | null
}

const radiatorSizes: readonly RadiatorSize[] = [120, 140, 240, 280, 360, 420]

export function formatRadiatorList(sizes: readonly number[]): string {
  return sizes.map((size) => `${size}mm`).join(', ')
}

function isRadiatorSize(value: unknown): value is RadiatorSize {
  return radiatorSizes.some((size) => size === value)
}

function listedRadiatorMm(value: number | null | undefined): RadiatorSize | null {
  return isRadiatorSize(value) ? value : null
}

function listedRadiators(
  sizes: readonly number[] | null | undefined,
): RadiatorSize[] {
  if (!sizes) return []
  return sizes.filter(isRadiatorSize)
}

function missingRadiatorCheck(message: string): RadiatorCheck {
  return {
    status: 'missing',
    issues: [{ code: 'radiator-missing', message }],
  }
}

export function checkRadiatorSize(
  cooler: RadiatorCooler | null,
  pcCase: RadiatorCase | null,
): RadiatorCheck {
  if (!cooler) {
    return missingRadiatorCheck(
      'Select a CPU cooler to check the radiator size.',
    )
  }

  if (cooler.cooling === 'air') {
    return { status: 'skipped', issues: [] }
  }

  if (!pcCase) {
    return missingRadiatorCheck('Select a case to check the radiator size.')
  }

  const radiatorMm = listedRadiatorMm(cooler.radiatorMm)
  const supported = listedRadiators(pcCase.supportedRadiatorsMm)

  if (radiatorMm == null || supported.length === 0) {
    return missingRadiatorCheck(
      missingRadiatorMessage(
        cooler.name,
        pcCase.name,
        radiatorMm != null,
        supported.length > 0,
      ),
    )
  }

  if (supported.includes(radiatorMm)) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unsupported',
    issues: [
      {
        code: 'radiator-unsupported',
        message: `${cooler.name} (${radiatorMm}mm) does not fit ${pcCase.name} (${formatRadiatorList(supported)}).`,
      },
    ],
  }
}

function missingRadiatorMessage(
  coolerName: string,
  caseName: string,
  coolerListed: boolean,
  caseListed: boolean,
): string {
  if (!coolerListed && !caseListed) {
    return `${coolerName} does not list a radiator size, and ${caseName} does not list the radiator sizes it supports.`
  }

  if (!coolerListed) {
    return `${coolerName} does not list a radiator size.`
  }

  return `${caseName} does not list the radiator sizes it supports.`
}

export type DriveBaySize = '2.5"' | '3.5"'

export type DriveBayStatus = 'ok' | 'unsupported' | 'missing' | 'skipped'

export type DriveBayFit = 'ok' | 'too-many' | 'skipped'

export type DriveBayIssue = {
  code:
    | 'drive-bays-too-many-25'
    | 'drive-bays-too-many-35'
    | 'drive-bays-form-factor-missing'
    | 'drive-bays-case-missing'
    | 'drive-bays-missing-25'
    | 'drive-bays-missing-35'
  message: string
}

export type DriveBayCheck = {
  status: DriveBayStatus
  bays25: DriveBayFit
  bays35: DriveBayFit
  issues: DriveBayIssue[]
}

export type DriveBayDrive = {
  name: string
  formFactor?: DriveFormFactor | null
}

export type DriveBayCase = {
  name: string
  bays25?: number | null
  bays35?: number | null
}

const driveFormFactors: readonly DriveFormFactor[] = ['M.2', '2.5"', '3.5"']

export function formatDriveBayCount(count: number, size: DriveBaySize): string {
  return `${count} ${size} ${count === 1 ? 'bay' : 'bays'}`
}

function formatDriveCount(count: number, size: DriveBaySize): string {
  return `${count} ${size} ${count === 1 ? 'drive' : 'drives'}`
}

function isDriveFormFactor(value: unknown): value is DriveFormFactor {
  return driveFormFactors.some((formFactor) => formFactor === value)
}

function listedBayCount(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
}

function missingDriveFormFactorMessage(drives: readonly DriveBayDrive[]): string {
  const names = joinNames(drives.map((drive) => drive.name))
  if (drives.length === 1) {
    return `${names} does not list a 2.5" or 3.5" form factor.`
  }
  return `${names} do not list a 2.5" or 3.5" form factor.`
}

function tooManyDrivesMessage(
  drives: readonly DriveBayDrive[],
  size: DriveBaySize,
  caseName: string,
  bays: number,
): string {
  const bayLabel = formatDriveBayCount(bays, size)
  if (drives.length === 1) {
    return `${drives[0].name} (${size}) does not fit ${caseName} (${bayLabel}).`
  }

  const names = joinNames(drives.map((drive) => drive.name))
  return `${names} (${formatDriveCount(drives.length, size)}) do not fit ${caseName} (${bayLabel}).`
}

function compareDriveBays(
  drives: readonly DriveBayDrive[],
  size: DriveBaySize,
  bays: number | null,
  pcCase: DriveBayCase,
): { fit: DriveBayFit; issue: DriveBayIssue | null } {
  if (drives.length === 0) return { fit: 'skipped', issue: null }

  if (bays == null) {
    return {
      fit: 'skipped',
      issue: {
        code: size === '2.5"' ? 'drive-bays-missing-25' : 'drive-bays-missing-35',
        message: `${pcCase.name} does not list ${size} drive bays.`,
      },
    }
  }

  if (drives.length > bays) {
    return {
      fit: 'too-many',
      issue: {
        code: size === '2.5"' ? 'drive-bays-too-many-25' : 'drive-bays-too-many-35',
        message: tooManyDrivesMessage(drives, size, pcCase.name, bays),
      },
    }
  }

  return { fit: 'ok', issue: null }
}

export function checkDriveBays(
  drives: readonly DriveBayDrive[] | null,
  pcCase: DriveBayCase | null,
): DriveBayCheck {
  const listed = drives ?? []
  const unknown = listed.filter((drive) => !isDriveFormFactor(drive.formFactor))
  const drives25 = listed.filter((drive) => drive.formFactor === '2.5"')
  const drives35 = listed.filter((drive) => drive.formFactor === '3.5"')

  if (drives25.length === 0 && drives35.length === 0 && unknown.length === 0) {
    if (listed.some((drive) => drive.formFactor === 'M.2')) {
      return { status: 'ok', bays25: 'skipped', bays35: 'skipped', issues: [] }
    }
    return { status: 'skipped', bays25: 'skipped', bays35: 'skipped', issues: [] }
  }

  const issues: DriveBayIssue[] = []
  if (unknown.length > 0) {
    issues.push({
      code: 'drive-bays-form-factor-missing',
      message: missingDriveFormFactorMessage(unknown),
    })
  }

  if ((drives25.length > 0 || drives35.length > 0) && !pcCase) {
    issues.push({
      code: 'drive-bays-case-missing',
      message: 'Select a case to check drive bays.',
    })
    return { status: 'missing', bays25: 'skipped', bays35: 'skipped', issues }
  }

  let bays25: DriveBayFit = 'skipped'
  let bays35: DriveBayFit = 'skipped'
  if (pcCase) {
    const compared25 = compareDriveBays(
      drives25,
      '2.5"',
      listedBayCount(pcCase.bays25),
      pcCase,
    )
    const compared35 = compareDriveBays(
      drives35,
      '3.5"',
      listedBayCount(pcCase.bays35),
      pcCase,
    )
    bays25 = compared25.fit
    bays35 = compared35.fit
    if (compared25.issue) issues.push(compared25.issue)
    if (compared35.issue) issues.push(compared35.issue)
  }

  if (bays25 === 'too-many' || bays35 === 'too-many') {
    return { status: 'unsupported', bays25, bays35, issues }
  }

  if (issues.length > 0) {
    return { status: 'missing', bays25, bays35, issues }
  }

  return { status: 'ok', bays25, bays35, issues }
}

export type FrontUsbCStatus = 'ok' | 'unconnected' | 'missing'

export type FrontUsbCIssue = {
  code: 'front-usb-c-unconnected' | 'front-usb-c-missing'
  message: string
}

export type FrontUsbCCheck = {
  status: FrontUsbCStatus
  issues: FrontUsbCIssue[]
}

export type FrontUsbCBoard = {
  name: string
  frontUsbCHeader?: boolean | null
}

export type FrontUsbCCase = {
  name: string
  frontUsbC?: boolean | null
}

function listedFrontUsbC(value: boolean | null | undefined): boolean | null {
  if (typeof value !== 'boolean') return null
  return value
}

function missingFrontUsbCCheck(message: string): FrontUsbCCheck {
  return {
    status: 'missing',
    issues: [{ code: 'front-usb-c-missing', message }],
  }
}

export function checkFrontUsbC(
  motherboard: FrontUsbCBoard | null,
  pcCase: FrontUsbCCase | null,
): FrontUsbCCheck {
  if (!pcCase) {
    return missingFrontUsbCCheck(
      'Select a case to check the front USB-C port.',
    )
  }

  const frontUsbC = listedFrontUsbC(pcCase.frontUsbC)
  if (frontUsbC === false) {
    return { status: 'ok', issues: [] }
  }

  if (!motherboard) {
    if (frontUsbC == null) {
      return missingFrontUsbCCheck(
        `${pcCase.name} does not list whether it has a front USB-C port.`,
      )
    }

    return missingFrontUsbCCheck(
      'Select a motherboard to check the front USB-C header.',
    )
  }

  const header = listedFrontUsbC(motherboard.frontUsbCHeader)
  if (frontUsbC == null || header == null) {
    return missingFrontUsbCCheck(
      missingFrontUsbCMessage(
        motherboard.name,
        pcCase.name,
        header != null,
        frontUsbC != null,
      ),
    )
  }

  if (header) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'unconnected',
    issues: [
      {
        code: 'front-usb-c-unconnected',
        message: `${pcCase.name} has a front USB-C port, but ${motherboard.name} has no internal USB-C header. The port will not work.`,
      },
    ],
  }
}

function missingFrontUsbCMessage(
  boardName: string,
  caseName: string,
  boardListed: boolean,
  caseListed: boolean,
): string {
  if (!caseListed && !boardListed) {
    return `${caseName} does not list whether it has a front USB-C port, and ${boardName} does not list an internal USB-C header.`
  }

  if (!caseListed) {
    return `${caseName} does not list whether it has a front USB-C port.`
  }

  return `${boardName} does not list an internal USB-C header.`
}

export function formatUsb32Gen1Headers(count: number): string {
  if (count === 0) return 'no USB 3.2 Gen 1 header'
  return `${count} USB 3.2 Gen 1 ${count === 1 ? 'header' : 'headers'}`
}

export type FrontUsbAStatus = 'ok' | 'short' | 'missing'

export type FrontUsbAIssue = {
  code: 'front-usb-a-short' | 'front-usb-a-missing'
  message: string
}

export type FrontUsbACheck = {
  status: FrontUsbAStatus
  issues: FrontUsbAIssue[]
}

export type FrontUsbABoard = {
  name: string
  usb32Gen1Headers?: number | null
}

export type FrontUsbACase = {
  name: string
  frontUsbAHeaders?: number | null
}

function listedUsb32Gen1HeaderCount(
  value: number | null | undefined,
): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function missingFrontUsbACheck(message: string): FrontUsbACheck {
  return {
    status: 'missing',
    issues: [{ code: 'front-usb-a-missing', message }],
  }
}

function frontUsbAShortMessage(
  caseName: string,
  boardName: string,
  required: number,
  provided: number,
): string {
  const unmet = required - provided
  const consequence =
    provided === 0
      ? 'The front USB-A ports will not work.'
      : unmet === 1
        ? 'One front USB-A header will not connect.'
        : 'The extra front USB-A headers will not connect.'
  return `${caseName} (${formatUsb32Gen1Headers(required)}) needs more USB 3.2 Gen 1 headers than ${boardName} provides (${formatUsb32Gen1Headers(provided)}). ${consequence}`
}

export function checkFrontUsbA(
  motherboard: FrontUsbABoard | null,
  pcCase: FrontUsbACase | null,
): FrontUsbACheck {
  if (!pcCase) {
    return missingFrontUsbACheck(
      'Select a case to check the front USB-A ports.',
    )
  }

  const required = listedUsb32Gen1HeaderCount(pcCase.frontUsbAHeaders)
  if (required === 0) {
    return { status: 'ok', issues: [] }
  }

  if (!motherboard) {
    if (required == null) {
      return missingFrontUsbACheck(
        `${pcCase.name} does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.`,
      )
    }

    return missingFrontUsbACheck(
      'Select a motherboard to check the USB 3.2 Gen 1 headers.',
    )
  }

  const provided = listedUsb32Gen1HeaderCount(motherboard.usb32Gen1Headers)
  if (required == null || provided == null) {
    return missingFrontUsbACheck(
      missingFrontUsbAMessage(
        motherboard.name,
        pcCase.name,
        provided != null,
        required != null,
      ),
    )
  }

  if (required <= provided) {
    return { status: 'ok', issues: [] }
  }

  return {
    status: 'short',
    issues: [
      {
        code: 'front-usb-a-short',
        message: frontUsbAShortMessage(
          pcCase.name,
          motherboard.name,
          required,
          provided,
        ),
      },
    ],
  }
}

function missingFrontUsbAMessage(
  boardName: string,
  caseName: string,
  boardListed: boolean,
  caseListed: boolean,
): string {
  if (!caseListed && !boardListed) {
    return `${caseName} does not list how many USB 3.2 Gen 1 headers its front USB-A ports need, and ${boardName} does not list internal USB 3.2 Gen 1 headers.`
  }

  if (!caseListed) {
    return `${caseName} does not list how many USB 3.2 Gen 1 headers its front USB-A ports need.`
  }

  return `${boardName} does not list internal USB 3.2 Gen 1 headers.`
}

export function formatPcieGeneration(generation: number): string {
  return `PCIe ${generation}.0`
}

function listedPcieGeneration(
  value: number | null | undefined,
): PcieGeneration | null {
  if (value === 3 || value === 4 || value === 5) return value
  return null
}

export type NvmePcieStatus = 'ok' | 'newer' | 'missing'

export type NvmePcieIssue = {
  code: 'nvme-pcie-newer' | 'nvme-pcie-missing'
  message: string
}

export type NvmePcieCheck = {
  status: NvmePcieStatus
  linkGen: PcieGeneration | null
  issues: NvmePcieIssue[]
}

export type NvmePcieDrive = {
  name: string
  interface: StorageInterface
  pcieGen?: number | null
}

export type NvmePcieBoard = {
  name: string
  m2PcieGen?: number | null
}

function missingNvmePcieCheck(message: string): NvmePcieCheck {
  return {
    status: 'missing',
    linkGen: null,
    issues: [{ code: 'nvme-pcie-missing', message }],
  }
}

export function checkNvmePcie(
  drive: NvmePcieDrive | null,
  motherboard: NvmePcieBoard | null,
): NvmePcieCheck {
  if (!drive) {
    return missingNvmePcieCheck(
      'Select a drive to check its PCIe generation against the motherboard.',
    )
  }

  if (drive.interface !== 'M.2 NVMe') {
    return { status: 'ok', linkGen: null, issues: [] }
  }

  const driveGen = listedPcieGeneration(drive.pcieGen)
  const boardGen = motherboard
    ? listedPcieGeneration(motherboard.m2PcieGen)
    : null

  if (!motherboard) {
    if (driveGen == null) {
      return missingNvmePcieCheck(
        `${drive.name} does not list a PCIe generation.`,
      )
    }

    return missingNvmePcieCheck(
      'Select a motherboard to check the M.2 PCIe generation.',
    )
  }

  if (driveGen == null || boardGen == null) {
    return missingNvmePcieCheck(
      missingNvmePcieMessage(
        drive.name,
        motherboard.name,
        driveGen != null,
        boardGen != null,
      ),
    )
  }

  if (driveGen > boardGen) {
    return {
      status: 'newer',
      linkGen: boardGen,
      issues: [
        {
          code: 'nvme-pcie-newer',
          message: `${drive.name} (${formatPcieGeneration(driveGen)}) is newer than the M.2 slots on ${motherboard.name} support (${formatPcieGeneration(boardGen)}). It will run at ${formatPcieGeneration(boardGen)}.`,
        },
      ],
    }
  }

  return { status: 'ok', linkGen: driveGen, issues: [] }
}

function missingNvmePcieMessage(
  driveName: string,
  boardName: string,
  driveListed: boolean,
  boardListed: boolean,
): string {
  if (!driveListed && !boardListed) {
    return `${driveName} does not list a PCIe generation, and ${boardName} does not list an M.2 PCIe generation.`
  }

  if (!driveListed) {
    return `${driveName} does not list a PCIe generation.`
  }

  return `${boardName} does not list an M.2 PCIe generation.`
}

export type GpuPcieStatus = 'ok' | 'newer' | 'missing'

export type GpuPcieIssue = {
  code: 'gpu-pcie-newer' | 'gpu-pcie-missing'
  message: string
}

export type GpuPcieCheck = {
  status: GpuPcieStatus
  linkGen: PcieGeneration | null
  issues: GpuPcieIssue[]
}

export type GpuPcieCard = {
  name: string
  pcieGen?: number | null
}

export type GpuPcieBoard = {
  name: string
  x16PcieGen?: number | null
}

function missingGpuPcieCheck(message: string): GpuPcieCheck {
  return {
    status: 'missing',
    linkGen: null,
    issues: [{ code: 'gpu-pcie-missing', message }],
  }
}

export function checkGpuPcie(
  gpu: GpuPcieCard | null,
  motherboard: GpuPcieBoard | null,
): GpuPcieCheck {
  if (!gpu) {
    return missingGpuPcieCheck(
      'Select a graphics card to check its PCIe generation against the motherboard.',
    )
  }

  const gpuGen = listedPcieGeneration(gpu.pcieGen)
  const slotGen = motherboard ? listedPcieGeneration(motherboard.x16PcieGen) : null

  if (!motherboard) {
    if (gpuGen == null) {
      return missingGpuPcieCheck(
        `${gpu.name} does not list a PCIe generation.`,
      )
    }

    return missingGpuPcieCheck(
      'Select a motherboard to check the primary x16 PCIe generation.',
    )
  }

  if (gpuGen == null || slotGen == null) {
    return missingGpuPcieCheck(
      missingGpuPcieMessage(
        gpu.name,
        motherboard.name,
        gpuGen != null,
        slotGen != null,
      ),
    )
  }

  if (gpuGen > slotGen) {
    return {
      status: 'newer',
      linkGen: slotGen,
      issues: [
        {
          code: 'gpu-pcie-newer',
          message: `${gpu.name} (${formatPcieGeneration(gpuGen)}) is newer than the primary x16 slot on ${motherboard.name} supports (${formatPcieGeneration(slotGen)}). It will run at ${formatPcieGeneration(slotGen)}.`,
        },
      ],
    }
  }

  return { status: 'ok', linkGen: gpuGen, issues: [] }
}

function missingGpuPcieMessage(
  gpuName: string,
  boardName: string,
  gpuListed: boolean,
  boardListed: boolean,
): string {
  if (!gpuListed && !boardListed) {
    return `${gpuName} does not list a PCIe generation, and ${boardName} does not list a primary x16 PCIe generation.`
  }

  if (!gpuListed) {
    return `${gpuName} does not list a PCIe generation.`
  }

  return `${boardName} does not list a primary x16 PCIe generation.`
}

export function formatIncludedFans(count: number): string {
  if (count === 0) return 'no fans'
  return `${count} ${count === 1 ? 'fan' : 'fans'}`
}

export function formatFanHeaders(count: number): string {
  if (count === 0) return 'no fan headers'
  return `${count} ${count === 1 ? 'fan header' : 'fan headers'}`
}

function listedFanCount(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

export type FanHeaderStatus = 'ok' | 'short' | 'missing'

export type FanHeaderIssue = {
  code: 'fan-headers-short' | 'fan-headers-missing'
  message: string
}

export type FanHeaderCheck = {
  status: FanHeaderStatus
  issues: FanHeaderIssue[]
}

export type FanHeaderBoard = {
  name: string
  fanHeaders?: number | null
}

export type FanHeaderCase = {
  name: string
  includedFans?: number | null
}

function missingFanHeaderCheck(message: string): FanHeaderCheck {
  return {
    status: 'missing',
    issues: [{ code: 'fan-headers-missing', message }],
  }
}

export function checkFanHeaders(
  motherboard: FanHeaderBoard | null,
  pcCase: FanHeaderCase | null,
): FanHeaderCheck {
  if (!pcCase) {
    return missingFanHeaderCheck(
      'Select a case to check its included fans against the motherboard fan headers.',
    )
  }

  const includedFans = listedFanCount(pcCase.includedFans)
  if (includedFans === 0) {
    return { status: 'ok', issues: [] }
  }

  if (!motherboard) {
    if (includedFans == null) {
      return missingFanHeaderCheck(
        `${pcCase.name} does not list how many fans it includes.`,
      )
    }

    return missingFanHeaderCheck(
      'Select a motherboard to check the chassis fan headers.',
    )
  }

  const fanHeaders = listedFanCount(motherboard.fanHeaders)
  if (includedFans == null || fanHeaders == null) {
    return missingFanHeaderCheck(
      missingFanHeaderMessage(
        motherboard.name,
        pcCase.name,
        fanHeaders != null,
        includedFans != null,
      ),
    )
  }

  if (includedFans <= fanHeaders) {
    return { status: 'ok', issues: [] }
  }

  const extra = includedFans - fanHeaders
  return {
    status: 'short',
    issues: [
      {
        code: 'fan-headers-short',
        message: `${pcCase.name} (${formatIncludedFans(includedFans)}) needs more chassis fan headers than ${motherboard.name} provides (${formatFanHeaders(fanHeaders)}). A splitter or hub can power ${extra === 1 ? 'the extra fan' : 'the extra fans'}.`,
      },
    ],
  }
}

function missingFanHeaderMessage(
  boardName: string,
  caseName: string,
  boardListed: boolean,
  caseListed: boolean,
): string {
  if (!caseListed && !boardListed) {
    return `${caseName} does not list how many fans it includes, and ${boardName} does not list chassis fan headers.`
  }

  if (!caseListed) {
    return `${caseName} does not list how many fans it includes.`
  }

  return `${boardName} does not list chassis fan headers.`
}

export type RamClearanceStatus = 'ok' | 'too-tall' | 'missing' | 'skipped'

export type RamClearanceIssue = {
  code: 'ram-clearance-too-tall' | 'ram-clearance-missing'
  message: string
}

export type RamClearanceCheck = {
  status: RamClearanceStatus
  issues: RamClearanceIssue[]
}

export type RamClearanceKit = {
  name: string
  heightMm?: number | null
}

export type RamClearanceCooler = {
  name: string
  cooling?: CoolerCooling | null
  ramClearanceMm?: number | null
}

function listedPositiveMm(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

function missingRamClearanceCheck(message: string): RamClearanceCheck {
  return {
    status: 'missing',
    issues: [{ code: 'ram-clearance-missing', message }],
  }
}

/**
 * Module height against an air cooler's DIMM clearance.
 * A kit that is taller is a warning: the rest of the build still fits, and
 * moving the fan can clear it. A liquid cooler does not overhang the DIMMs
 * in this check. A missing height or clearance is not treated as zero.
 */
export function checkRamClearance(
  memory: RamClearanceKit | null,
  cooler: RamClearanceCooler | null,
): RamClearanceCheck {
  if (cooler?.cooling === 'liquid') {
    return { status: 'skipped', issues: [] }
  }

  if (!cooler) {
    return missingRamClearanceCheck(
      'Select a CPU cooler to check RAM clearance.',
    )
  }

  if (!memory) {
    return missingRamClearanceCheck(
      'Select a memory kit to check its height against the cooler.',
    )
  }

  const heightMm = listedPositiveMm(memory.heightMm)
  const clearanceMm = listedPositiveMm(cooler.ramClearanceMm)

  if (heightMm == null || clearanceMm == null) {
    return missingRamClearanceCheck(
      missingRamClearanceMessage(
        memory.name,
        cooler.name,
        heightMm != null,
        clearanceMm != null,
      ),
    )
  }

  if (heightMm > clearanceMm) {
    return {
      status: 'too-tall',
      issues: [
        {
          code: 'ram-clearance-too-tall',
          message: `${memory.name} (${heightMm}mm) is taller than ${cooler.name}'s RAM clearance (${clearanceMm}mm).`,
        },
      ],
    }
  }

  return { status: 'ok', issues: [] }
}

function missingRamClearanceMessage(
  kitName: string,
  coolerName: string,
  kitListed: boolean,
  coolerListed: boolean,
): string {
  if (!kitListed && !coolerListed) {
    return `${kitName} does not list a module height, and ${coolerName} does not list RAM clearance.`
  }

  if (!kitListed) {
    return `${kitName} does not list a module height.`
  }

  return `${coolerName} does not list RAM clearance.`
}

export type SataPortStatus = 'ok' | 'too-many' | 'reduced' | 'missing'

export type SataPortIssue = {
  code: 'sata-ports-too-many' | 'sata-ports-reduced' | 'sata-ports-missing'
  message: string
}

export type SataPortCheck = {
  status: SataPortStatus
  sataPorts: number | null
  disabledPorts: number | null
  availablePorts: number | null
  issues: SataPortIssue[]
}

export type SataPortDrive = {
  name: string
  interface?: string | null
}

export type SataPortBoard = {
  name: string
  sataPorts?: number | null
  m2DisablesSataPorts?: number | null
}

export function formatSataPorts(count: number): string {
  return `${count} SATA ${count === 1 ? 'port' : 'ports'}`
}

function listedSataPortCount(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function sataPortResult(
  status: SataPortStatus,
  issues: SataPortIssue[],
  counts?: {
    sataPorts: number
    disabledPorts: number
    availablePorts: number
  },
): SataPortCheck {
  return {
    status,
    sataPorts: counts?.sataPorts ?? null,
    disabledPorts: counts?.disabledPorts ?? null,
    availablePorts: counts?.availablePorts ?? null,
    issues,
  }
}

function missingSataPortCheck(message: string): SataPortCheck {
  return sataPortResult('missing', [{ code: 'sata-ports-missing', message }])
}

function missingSataInterfaceMessage(drives: readonly SataPortDrive[]): string {
  const names = joinNames(drives.map((drive) => drive.name))
  if (drives.length === 1) {
    return `${names} does not list a SATA or M.2 interface.`
  }
  return `${names} do not list a SATA or M.2 interface.`
}

function sataDrivePhrase(drives: readonly SataPortDrive[]): string {
  if (drives.length === 1) return `${drives[0].name} (SATA)`
  const names = joinNames(drives.map((drive) => drive.name))
  return `${names} (${drives.length} SATA drives)`
}

function tooManySataMessage(
  drives: readonly SataPortDrive[],
  boardName: string,
  available: number,
  total: number,
  disabled: number,
): string {
  const verb = drives.length === 1 ? 'does not fit' : 'do not fit'
  const left = disabled > 0 ? ' left' : ''
  const fit = `${sataDrivePhrase(drives)} ${verb} ${boardName} (${formatSataPorts(available)}${left}).`
  if (disabled === 0) return fit
  return `${fit} The M.2 slot disables ${disabled} of ${total} SATA ports.`
}

function reducedSataMessage(
  drives: readonly SataPortDrive[],
  boardName: string,
  available: number,
  total: number,
  disabled: number,
): string {
  const sharing = `The M.2 slot disables ${disabled} of ${total} SATA ports on ${boardName}, leaving ${formatSataPorts(available)}.`
  if (drives.length === 0) return sharing
  const verb = drives.length === 1 ? 'fits' : 'fit'
  return `${sataDrivePhrase(drives)} ${verb} in the ${formatSataPorts(available)} left on ${boardName}. The M.2 slot disables ${disabled} of ${total} SATA ports.`
}

/**
 * SATA drives against the motherboard's SATA ports. Each SATA drive needs
 * one port. An M.2 drive does not use a port. When the board lists ports
 * that turn off while an M.2 slot is occupied, one occupied slot disables
 * that many, and further M.2 drives do not disable more. The disabled count
 * is not applied when no M.2 drive is selected. A missing port count, or a
 * missing disable count while an M.2 drive is selected, is not treated as
 * zero. Ports left over are ok. More SATA drives than the ports that remain
 * is a conflict. Disabled ports the selected drives do not need are a
 * warning.
 */
export function checkSataPorts(
  drives: readonly SataPortDrive[] | null,
  motherboard: SataPortBoard | null,
): SataPortCheck {
  const listed = drives ?? []
  if (listed.length === 0) {
    return missingSataPortCheck('Select a drive to check SATA ports.')
  }

  const sata = listed.filter((drive) => drive.interface === 'SATA')
  const m2 = listed.filter((drive) => drive.interface === 'M.2 NVMe')
  const unknown = listed.filter(
    (drive) => drive.interface !== 'SATA' && drive.interface !== 'M.2 NVMe',
  )

  const issues: SataPortIssue[] = []
  if (unknown.length > 0) {
    issues.push({
      code: 'sata-ports-missing',
      message: missingSataInterfaceMessage(unknown),
    })
  }

  if (sata.length === 0 && m2.length === 0) {
    return sataPortResult('missing', issues)
  }

  if (!motherboard) {
    issues.push({
      code: 'sata-ports-missing',
      message: 'Select a motherboard to check SATA ports.',
    })
    return sataPortResult('missing', issues)
  }

  const sataPorts = listedSataPortCount(motherboard.sataPorts)
  const sharing = listedSataPortCount(motherboard.m2DisablesSataPorts)
  if (sataPorts == null) {
    issues.push({
      code: 'sata-ports-missing',
      message: `${motherboard.name} does not list SATA ports.`,
    })
  }
  if (m2.length > 0 && sharing == null) {
    issues.push({
      code: 'sata-ports-missing',
      message: `${motherboard.name} does not list how many SATA ports an M.2 drive disables.`,
    })
  }

  if (sataPorts == null || (m2.length > 0 && sharing == null)) {
    return sataPortResult('missing', issues)
  }

  const disabledPorts = m2.length > 0 ? Math.min(sharing ?? 0, sataPorts) : 0
  const availablePorts = sataPorts - disabledPorts
  const counts = { sataPorts, disabledPorts, availablePorts }

  if (sata.length > availablePorts) {
    issues.push({
      code: 'sata-ports-too-many',
      message: tooManySataMessage(
        sata,
        motherboard.name,
        availablePorts,
        sataPorts,
        disabledPorts,
      ),
    })
    return sataPortResult('too-many', issues, counts)
  }

  if (disabledPorts > 0) {
    issues.push({
      code: 'sata-ports-reduced',
      message: reducedSataMessage(
        sata,
        motherboard.name,
        availablePorts,
        sataPorts,
        disabledPorts,
      ),
    })
  }

  if (issues.some((issue) => issue.code === 'sata-ports-missing')) {
    return sataPortResult('missing', issues, counts)
  }

  if (disabledPorts > 0) {
    return sataPortResult('reduced', issues, counts)
  }

  return sataPortResult('ok', [], counts)
}

export type CpuPowerSockets = {
  eightPin: number
  fourPin: number
}

export type CpuPowerStatus = 'ok' | 'short' | 'insufficient' | 'missing'

export type CpuPowerIssue = {
  code: 'cpu-power-short' | 'cpu-power-insufficient' | 'cpu-power-missing'
  message: string
}

export type CpuPowerCheck = {
  status: CpuPowerStatus
  issues: CpuPowerIssue[]
}

export type CpuPowerBoard = {
  name: string
  cpuPower?: unknown
}

export type CpuPowerSupply = {
  name: string
  epsCables?: number | null
}

export function formatCpuPowerSockets(eightPin: number, fourPin: number): string {
  if (eightPin === 0 && fourPin === 0) return 'no CPU power connector'
  if (eightPin === 0) {
    return fourPin === 1 ? '4-pin' : `${fourPin}x 4-pin`
  }

  const pins = [
    ...Array.from({ length: eightPin }, () => '8'),
    ...Array.from({ length: fourPin }, () => '4'),
  ]
  return `${pins.join('+')}-pin`
}

export function formatEpsCables(count: number): string {
  if (count === 0) return 'no EPS cable'
  return `${count}x 4+4-pin EPS`
}

function listedEpsCount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

function listedCpuPower(value: unknown): CpuPowerSockets | null {
  if (!isRecord(value)) return null
  const eightPin = listedEpsCount(value.eightPin)
  const fourPin = listedEpsCount(value.fourPin)
  if (eightPin == null || fourPin == null) return null
  return { eightPin, fourPin }
}

function requiredEpsCables(eightPin: number, fourPin: number): number {
  if (eightPin > 0) return 1
  return fourPin
}

function missingCpuPowerCheck(message: string): CpuPowerCheck {
  return {
    status: 'missing',
    issues: [{ code: 'cpu-power-missing', message }],
  }
}

function missingCpuPowerMessage(
  boardName: string,
  psuName: string,
  boardListed: boolean,
  psuListed: boolean,
): string {
  if (!boardListed && !psuListed) {
    return `${boardName} does not list CPU power connectors, and ${psuName} does not list EPS cables.`
  }

  if (!boardListed) {
    return `${boardName} does not list CPU power connectors.`
  }

  return `${psuName} does not list EPS cables.`
}

function emptyCpuPowerSentence(
  unfilledEight: number,
  unfilledFour: number,
): string {
  if (unfilledEight === 0 && unfilledFour === 1) {
    return 'The extra 4-pin connector is not connected.'
  }
  if (unfilledEight === 1 && unfilledFour === 0) {
    return 'The extra 8-pin connector is not connected.'
  }
  if (unfilledEight === 0 && unfilledFour > 1) {
    return 'The extra 4-pin connectors are not connected.'
  }
  if (unfilledFour === 0 && unfilledEight > 1) {
    return 'The extra 8-pin connectors are not connected.'
  }
  return 'The extra CPU power connectors are not connected.'
}

function shortCpuPowerMessage(
  boardName: string,
  sockets: CpuPowerSockets,
  psuName: string,
  supplied: number,
): string {
  const filledEight = Math.min(supplied, sockets.eightPin)
  const filledFour = Math.min(sockets.fourPin, Math.max(0, supplied - filledEight))
  const cable = supplied === 1 ? 'EPS cable' : 'EPS cables'
  return `${boardName} (${formatCpuPowerSockets(sockets.eightPin, sockets.fourPin)}) can run on the ${cable} from ${psuName} (${formatEpsCables(supplied)}). ${emptyCpuPowerSentence(sockets.eightPin - filledEight, sockets.fourPin - filledFour)}`
}

function insufficientCpuPowerMessage(
  boardName: string,
  sockets: CpuPowerSockets,
  psuName: string,
  supplied: number,
  required: number,
): string {
  const need = required === 1 ? 'an EPS cable' : formatEpsCables(required)
  return `${boardName} (${formatCpuPowerSockets(sockets.eightPin, sockets.fourPin)}) needs ${need} to start, and ${psuName} provides ${formatEpsCables(supplied)}.`
}

/**
 * Motherboard CPU power sockets against the supply's EPS cables.
 * Each cable is a 4+4-pin EPS plug and fills one socket: an 8-pin
 * socket uses both halves, and a 4-pin socket uses one half. One
 * cable cannot fill two sockets. A board with an 8-pin socket can
 * start on one cable. Further 8-pin sockets, and a 4-pin socket
 * beside an 8-pin, are extra. Leaving an extra socket empty is a
 * warning. Fewer cables than the board needs to start is a conflict.
 * A board with only 4-pin sockets needs a cable for each of them.
 * A missing count is not treated as zero.
 */
export function checkCpuPowerConnectors(
  motherboard: CpuPowerBoard | null,
  psu: CpuPowerSupply | null,
): CpuPowerCheck {
  if (!motherboard) {
    return missingCpuPowerCheck(
      'Select a motherboard to check CPU power connectors.',
    )
  }

  if (!psu) {
    return missingCpuPowerCheck(
      'Select a power supply to check CPU power connectors.',
    )
  }

  const sockets = listedCpuPower(motherboard.cpuPower)
  const supplied = listedEpsCount(psu.epsCables)
  if (!sockets || supplied == null) {
    return missingCpuPowerCheck(
      missingCpuPowerMessage(
        motherboard.name,
        psu.name,
        sockets != null,
        supplied != null,
      ),
    )
  }

  const total = sockets.eightPin + sockets.fourPin
  const required = requiredEpsCables(sockets.eightPin, sockets.fourPin)
  if (supplied < required) {
    return {
      status: 'insufficient',
      issues: [
        {
          code: 'cpu-power-insufficient',
          message: insufficientCpuPowerMessage(
            motherboard.name,
            sockets,
            psu.name,
            supplied,
            required,
          ),
        },
      ],
    }
  }

  if (supplied < total) {
    return {
      status: 'short',
      issues: [
        {
          code: 'cpu-power-short',
          message: shortCpuPowerMessage(
            motherboard.name,
            sockets,
            psu.name,
            supplied,
          ),
        },
      ],
    }
  }

  return { status: 'ok', issues: [] }
}
