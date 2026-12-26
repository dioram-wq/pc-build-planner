import type {
  ChipsetSupportCheck,
  ClearanceCheck,
  CoolerSocketCheck,
  CoolerTdpCheck,
  CpuPowerCheck,
  DisplayOutputCheck,
  DriveBayCheck,
  FanHeaderCheck,
  FormFactorCheck,
  FrontUsbACheck,
  FrontUsbCCheck,
  GpuConnectorCheck,
  GpuPcieCheck,
  GpuSlotWidthCheck,
  MemoryCapacityCheck,
  MemoryCheck,
  MemorySpeedCheck,
  NvmePcieCheck,
  PowerCheck,
  PsuFormFactorCheck,
  PsuLengthCheck,
  PsuLoadIndicator,
  RadiatorCheck,
  RamClearanceCheck,
  SataPortCheck,
  SocketCheck,
  StorageCheck,
} from './compatibility.ts'

// The planner lists twenty-six compatibility checks. Power-supply load sits
// beside the wattage check and is classified with that same check.
export const compatibilityCheckCount = 26

export type CheckFilterMode = 'all' | 'attention'

export const defaultCheckFilter: CheckFilterMode = 'all'

export type CheckTone = 'ok' | 'issue' | 'warning' | 'missing'

export type CompatibilityCheckId =
  | 'socket'
  | 'chipset'
  | 'coolerSocket'
  | 'coolerTdp'
  | 'memory'
  | 'memoryCapacity'
  | 'memorySpeed'
  | 'ramClearance'
  | 'power'
  | 'gpuConnectors'
  | 'cpuPower'
  | 'displayOutput'
  | 'formFactor'
  | 'frontUsbC'
  | 'frontUsbA'
  | 'fanHeaders'
  | 'psuFormFactor'
  | 'psuLength'
  | 'clearance'
  | 'gpuSlotWidth'
  | 'gpuPcie'
  | 'radiator'
  | 'storage'
  | 'sataPorts'
  | 'nvmePcie'
  | 'driveBays'

export type CompatibilityCheckItem = {
  id: CompatibilityCheckId
  tone: CheckTone
}

export type CompatibilityCheckCounts = {
  all: number
  attention: number
  issues: number
  warnings: number
}

export type CompatibilityCheckSnapshot = {
  socket: SocketCheck | null
  chipset: ChipsetSupportCheck | null
  coolerSocket: CoolerSocketCheck | null
  coolerTdp: CoolerTdpCheck | null
  memory: MemoryCheck | null
  memoryCapacity: MemoryCapacityCheck | null
  memorySpeed: MemorySpeedCheck | null
  ramClearance: RamClearanceCheck
  power: PowerCheck | null
  powerLoad: PsuLoadIndicator | null
  gpuConnectors: GpuConnectorCheck
  cpuPower: CpuPowerCheck
  displayOutput: DisplayOutputCheck | null
  formFactor: FormFactorCheck | null
  frontUsbC: FrontUsbCCheck
  frontUsbA: FrontUsbACheck
  fanHeaders: FanHeaderCheck
  psuFormFactor: PsuFormFactorCheck
  psuLength: PsuLengthCheck
  clearance: ClearanceCheck
  caseSelected: boolean
  gpuSlotWidth: GpuSlotWidthCheck
  gpuPcie: GpuPcieCheck | null
  radiator: RadiatorCheck
  storage: StorageCheck | null
  sataPorts: SataPortCheck | null
  driveSelected: boolean
  nvmePcie: NvmePcieCheck | null
  driveBays: DriveBayCheck
}

export const emptyAttentionMessage =
  'No compatibility issues or warnings for the current build.'

export function checkMatchesFilter(
  tone: CheckTone,
  mode: CheckFilterMode,
): boolean {
  if (mode === 'all') return true
  return tone === 'issue' || tone === 'warning'
}

export function filterCompatibilityChecks<T extends { tone: CheckTone }>(
  items: readonly T[],
  mode: CheckFilterMode,
): T[] {
  return items.filter((item) => checkMatchesFilter(item.tone, mode))
}

export function countCompatibilityChecks(
  items: readonly { tone: CheckTone }[],
): CompatibilityCheckCounts {
  let issues = 0
  let warnings = 0
  for (const item of items) {
    if (item.tone === 'issue') issues += 1
    if (item.tone === 'warning') warnings += 1
  }
  return {
    all: items.length,
    attention: issues + warnings,
    issues,
    warnings,
  }
}

export function formatCheckFilterLabel(
  mode: CheckFilterMode,
  counts: CompatibilityCheckCounts,
): string {
  if (mode === 'attention') {
    return `Issues & warnings (${counts.attention})`
  }
  return `All (${counts.all})`
}

export function classifyCompatibilityChecks(
  snapshot: CompatibilityCheckSnapshot,
): CompatibilityCheckItem[] {
  return [
    { id: 'socket', tone: socketTone(snapshot.socket) },
    { id: 'chipset', tone: chipsetTone(snapshot.chipset) },
    {
      id: 'coolerSocket',
      tone: statusTone(snapshot.coolerSocket, issueIf('unsupported')),
    },
    {
      id: 'coolerTdp',
      tone: statusTone(snapshot.coolerTdp, issueIf('insufficient')),
    },
    { id: 'memory', tone: memoryTone(snapshot.memory) },
    {
      id: 'memoryCapacity',
      tone: statusTone(snapshot.memoryCapacity, issueIf('unsupported')),
    },
    {
      id: 'memorySpeed',
      tone: statusTone(snapshot.memorySpeed, warningIf('faster')),
    },
    {
      id: 'ramClearance',
      tone: statusTone(snapshot.ramClearance, warningIf('too-tall')),
    },
    { id: 'power', tone: powerTone(snapshot.power, snapshot.powerLoad) },
    {
      id: 'gpuConnectors',
      tone: statusTone(snapshot.gpuConnectors, issueIf('unsupported')),
    },
    {
      id: 'cpuPower',
      tone: statusTone(snapshot.cpuPower, {
        issue: ['insufficient'],
        warning: ['short'],
      }),
    },
    {
      id: 'displayOutput',
      tone: statusTone(snapshot.displayOutput, issueIf('no-output')),
    },
    {
      id: 'formFactor',
      tone: statusTone(snapshot.formFactor, issueIf('unsupported')),
    },
    {
      id: 'frontUsbC',
      tone: statusTone(snapshot.frontUsbC, warningIf('unconnected')),
    },
    { id: 'frontUsbA', tone: statusTone(snapshot.frontUsbA, warningIf('short')) },
    {
      id: 'fanHeaders',
      tone: statusTone(snapshot.fanHeaders, warningIf('short')),
    },
    {
      id: 'psuFormFactor',
      tone: statusTone(snapshot.psuFormFactor, issueIf('unsupported')),
    },
    { id: 'psuLength', tone: statusTone(snapshot.psuLength, issueIf('too-long')) },
    {
      id: 'clearance',
      tone: clearanceTone(snapshot.clearance, snapshot.caseSelected),
    },
    {
      id: 'gpuSlotWidth',
      tone: statusTone(snapshot.gpuSlotWidth, issueIf('too-wide')),
    },
    { id: 'gpuPcie', tone: statusTone(snapshot.gpuPcie, warningIf('newer')) },
    {
      id: 'radiator',
      tone: statusTone(snapshot.radiator, issueIf('unsupported')),
    },
    { id: 'storage', tone: statusTone(snapshot.storage, issueIf('unsupported')) },
    {
      id: 'sataPorts',
      tone: sataTone(snapshot.sataPorts, snapshot.driveSelected),
    },
    { id: 'nvmePcie', tone: statusTone(snapshot.nvmePcie, warningIf('newer')) },
    {
      id: 'driveBays',
      tone: statusTone(snapshot.driveBays, issueIf('unsupported')),
    },
  ]
}

function socketTone(result: SocketCheck | null): CheckTone {
  if (!result) return 'missing'
  return result.compatible ? 'ok' : 'issue'
}

function memoryTone(result: MemoryCheck | null): CheckTone {
  if (!result) return 'missing'
  return result.compatible ? 'ok' : 'issue'
}

function chipsetTone(result: ChipsetSupportCheck | null): CheckTone {
  if (!result) return 'missing'
  if (result.status === 'ok') return 'ok'
  if (result.status === 'unsupported') return 'issue'
  if (result.status === 'bios') return 'warning'
  return 'missing'
}

function powerTone(
  power: PowerCheck | null,
  load: PsuLoadIndicator | null,
): CheckTone {
  if (!power) return 'missing'
  if (power.status === 'insufficient') return 'issue'
  if (power.status === 'tight' || load?.status === 'high') return 'warning'
  if (power.status === 'ok') return 'ok'
  return 'missing'
}

function clearanceTone(
  result: ClearanceCheck,
  caseSelected: boolean,
): CheckTone {
  const fits =
    result.issues.length === 0 &&
    (result.gpuLength === 'ok' || result.coolerHeight === 'ok')
  if (fits && caseSelected) return 'ok'
  if (result.gpuLength === 'too-long' || result.coolerHeight === 'too-tall') {
    return 'issue'
  }
  return 'missing'
}

function sataTone(
  result: SataPortCheck | null,
  driveSelected: boolean,
): CheckTone {
  if (!driveSelected || !result) return 'missing'
  if (result.status === 'ok') return 'ok'
  if (result.status === 'too-many') return 'issue'
  if (result.status === 'reduced') return 'warning'
  return 'missing'
}

function issueIf(status: string): {
  issue: readonly string[]
  warning: readonly string[]
} {
  return { issue: [status], warning: [] }
}

function warningIf(status: string): {
  issue: readonly string[]
  warning: readonly string[]
} {
  return { issue: [], warning: [status] }
}

function statusTone(
  result: { status: string } | null,
  groups: { issue: readonly string[]; warning: readonly string[] },
): CheckTone {
  if (!result) return 'missing'
  if (result.status === 'ok') return 'ok'
  if (groups.issue.includes(result.status)) return 'issue'
  if (groups.warning.includes(result.status)) return 'warning'
  return 'missing'
}
