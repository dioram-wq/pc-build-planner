import type {
  ClearanceCheck,
  CoolerSocketCheck,
  CoolerTdpCheck,
  Cpu,
  DisplayOutputCheck,
  FormFactorCheck,
  GpuConnectorCheck,
  PsuFormFactorCheck,
  PsuLengthCheck,
  RadiatorCheck,
  MemoryCapacityCheck,
  MemoryCheck,
  MemorySpeedCheck,
  Motherboard,
  PowerCheck,
  SocketCheck,
  ChipsetSupportCheck,
  StorageCheck,
  SataPortCheck,
  DriveBayCheck,
  GpuSlotWidthCheck,
  FrontUsbCCheck,
  FrontUsbACheck,
  NvmePcieCheck,
  GpuPcieCheck,
  FanHeaderCheck,
  RamClearanceCheck,
  CpuPowerCheck,
} from './compatibility.ts'

export type BuildStatusLevel = 'start' | 'ok' | 'issue'

export type BuildStatusSummary = {
  level: BuildStatusLevel
  text: string
}

export type BuildStatusSelection = {
  cpu: Cpu | null
  motherboard: Motherboard | null
}

export type BuildStatusChecks = {
  socket: SocketCheck | null
  chipset: ChipsetSupportCheck | null
  memory: MemoryCheck | null
  memoryCapacity: MemoryCapacityCheck | null
  memorySpeed: MemorySpeedCheck | null
  power: PowerCheck | null
  clearance: ClearanceCheck | null
  gpuSlotWidth: GpuSlotWidthCheck | null
  storage: StorageCheck | null
  sataPorts: SataPortCheck | null
  driveBays: DriveBayCheck | null
  formFactor: FormFactorCheck | null
  coolerSocket: CoolerSocketCheck | null
  coolerTdp: CoolerTdpCheck | null
  gpuConnectors: GpuConnectorCheck | null
  psuFormFactor: PsuFormFactorCheck | null
  psuLength: PsuLengthCheck | null
  radiator: RadiatorCheck | null
  displayOutput: DisplayOutputCheck | null
  frontUsbC: FrontUsbCCheck | null
  frontUsbA: FrontUsbACheck | null
  nvmePcie: NvmePcieCheck | null
  gpuPcie: GpuPcieCheck | null
  fanHeaders: FanHeaderCheck | null
  ramClearance: RamClearanceCheck | null
  cpuPower: CpuPowerCheck | null
}

// Hard conflicts only. A tight supply, a memory kit faster than the
// motherboard or processor supports, a part that is not selected yet, a
// processor the chipset supports only after a BIOS update, chipset
// support the parts do not list, a processor and motherboard that use
// different sockets, a form factor the parts do not list, memory size
// the parts do not list,
// a memory speed the parts do not list, cooler sockets the parts do not
// list, graphics-card power connectors the parts do not list, a CPU
// power connector the supply leaves empty, CPU power connectors the
// parts do not list, a power supply size the
// parts do not list, a power supply length or a maximum power supply
// length the parts do not list, a radiator size the parts do not list,
// a cooler rating or processor TDP the parts do not list, a processor that
// does not list integrated graphics, an M.2 drive, a build with no
// 2.5" or 3.5" drive, drive bays the parts do not list, a graphics
// card slot width or case expansion slot count the parts do not list,
// a front USB-C port the motherboard cannot connect, front USB-C
// data the parts do not list, a front USB-A header the motherboard
// does not provide, a USB 3.2 Gen 1 header count the parts do not
// list, an NVMe drive newer than the
// motherboard's M.2 slots, an NVMe PCIe generation the parts do
// not list, a graphics card newer than the motherboard's
// primary x16 slot, a graphics-card PCIe generation the parts
// do not list, a case that includes more fans than the motherboard
// has chassis fan headers, fan counts the parts do not list,
// a memory kit taller than an air cooler's RAM clearance, a
// liquid cooler, a module height or RAM clearance the
// parts do not list, an M.2 slot that disables SATA ports
// while the selected drives still fit, and a SATA port count the
// parts do not list stay on the detail lines and do not count
// as compatibility issues. A count that only restates a board
// with no SATA ports is the storage-interface issue and is not
// counted again.
// The load percentage beside the wattage check is a separate line and
// is not one of these issues. An air cooler skips the radiator check.
// A build with no cooler selected skips the thermal check. A build
// with no graphics card selected skips the slot-width check. A
// selected graphics card covers display output. A case with no front
// USB-C port does not need a motherboard header. A case whose front
// USB-A ports need no USB 3.2 Gen 1 header does not need one. A
// shortfall on that header stays a warning. A SATA drive does
// not use an M.2 PCIe lane. An NVMe drive that is no newer than the
// motherboard's fastest M.2 slot runs at its own generation. A
// graphics card that is no newer than the motherboard's primary
// x16 slot runs at its own generation. A case
// that includes no fans does not need a chassis fan header. A
// liquid cooler does not use this RAM clearance check. The CPU
// fan header is reserved for the cooler and is not part of this count.
// One EPS cable starts a board that has an 8-pin socket. An empty
// extra CPU power socket does not count. A supply with no EPS cable
// for that socket does.
const compatibilityIssueCodes = new Set<string>([
  'socket-mismatch',
  'chipset-unsupported',
  'memory-mismatch',
  'memory-too-many-modules',
  'memory-over-capacity',
  'psu-insufficient',
  'gpu-too-long',
  'gpu-too-wide',
  'cooler-too-tall',
  'storage-unsupported',
  'sata-ports-too-many',
  'drive-bays-too-many-25',
  'drive-bays-too-many-35',
  'form-factor-unsupported',
  'cooler-socket-unsupported',
  'cooler-tdp-insufficient',
  'gpu-connectors-insufficient',
  'cpu-power-insufficient',
  'psu-form-factor-unsupported',
  'psu-too-long',
  'radiator-unsupported',
  'no-display-output',
])

export function buildStatusSummary(
  selection: BuildStatusSelection,
  checks: BuildStatusChecks,
): BuildStatusSummary {
  if (selection.cpu == null || selection.motherboard == null) {
    return {
      level: 'start',
      text: 'Pick a CPU and motherboard to start',
    }
  }

  const count = countCompatibilityIssues(checks)
  if (count === 0) {
    return { level: 'ok', text: 'All checks pass' }
  }

  const noun = count === 1 ? 'issue' : 'issues'
  return { level: 'issue', text: `${count} compatibility ${noun}` }
}

function countCompatibilityIssues(checks: BuildStatusChecks): number {
  const groups = [
    checks.socket?.issues,
    checks.chipset?.issues,
    checks.memory?.issues,
    checks.memoryCapacity?.issues,
    checks.memorySpeed?.issues,
    checks.power?.issues,
    checks.clearance?.issues,
    checks.gpuSlotWidth?.issues,
    checks.storage?.issues,
    checks.sataPorts?.issues,
    checks.driveBays?.issues,
    checks.formFactor?.issues,
    checks.coolerSocket?.issues,
    checks.coolerTdp?.issues,
    checks.gpuConnectors?.issues,
    checks.psuFormFactor?.issues,
    checks.psuLength?.issues,
    checks.radiator?.issues,
    checks.displayOutput?.issues,
    checks.frontUsbC?.issues,
    checks.frontUsbA?.issues,
    checks.nvmePcie?.issues,
    checks.gpuPcie?.issues,
    checks.fanHeaders?.issues,
    checks.ramClearance?.issues,
    checks.cpuPower?.issues,
  ]

  let count = 0
  for (const issues of groups) {
    if (!issues) continue
    for (const issue of issues) {
      if (countsAsCompatibilityIssue(checks, issue.code)) count += 1
    }
  }
  return count
}

function countsAsCompatibilityIssue(
  checks: BuildStatusChecks,
  code: string,
): boolean {
  if (!compatibilityIssueCodes.has(code)) return false
  // One SATA drive on a board that lists no SATA ports is already
  // storage-unsupported. Counting the same empty port list again
  // would report two issues for one mismatch. Sharing that uses up
  // the remaining ports is a separate shortfall and still counts.
  if (
    code === 'sata-ports-too-many' &&
    checks.sataPorts?.availablePorts === 0 &&
    (checks.sataPorts.disabledPorts ?? 0) === 0 &&
    checks.storage?.issues.some((issue) => issue.code === 'storage-unsupported')
  ) {
    return false
  }
  return true
}
