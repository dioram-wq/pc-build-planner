import { describe, expect, it } from 'vitest'
import { buildStatusSummary } from './buildStatus.ts'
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
import { starterBuilds, type StarterBuild } from './presets.ts'
import { totalPriceUsd } from './price.ts'
import {
  allowsEmptyRequiredParts,
  buildSlots,
  decodeBudgetUsd,
  decodeBuild,
  encodePlannerQuery,
  type BuildCatalog,
} from './share/buildUrl.ts'

const catalog: BuildCatalog = {
  cpu: cpus.map((part) => part.id),
  motherboard: motherboards.map((part) => part.id),
  memory: memory.map((part) => part.id),
  gpu: gpus.map((part) => part.id),
  cooler: coolers.map((part) => part.id),
  case: cases.map((part) => part.id),
  psu: psus.map((part) => part.id),
  storage: storage.map((part) => part.id),
}

function partById<T extends { id: string }>(
  parts: readonly T[],
  id: string,
): T {
  const part = parts.find((item) => item.id === id)
  if (!part) throw new Error(`Unknown part id: ${id}`)
  return part
}

type Issue = { code: string; message: string }

function recordCheck(
  found: string[],
  label: string,
  status: string,
  allowed: readonly string[],
  issues: readonly Issue[],
) {
  for (const issue of issues) {
    found.push(`${label}: ${issue.code}: ${issue.message}`)
  }
  if (!allowed.includes(status)) {
    found.push(`${label}: status ${status}`)
  }
}

function compatibilityProblems(preset: StarterBuild): string[] {
  const cpu = partById(cpus, preset.selection.cpu)
  const motherboard = partById(motherboards, preset.selection.motherboard)
  const memoryKit = partById(memory, preset.selection.memory)
  const gpu = partById(gpus, preset.selection.gpu)
  const cooler = partById(coolers, preset.selection.cooler)
  const pcCase = partById(cases, preset.selection.case)
  const psu = partById(psus, preset.selection.psu)
  const drive = partById(storage, preset.selection.storage)
  const found: string[] = []

  const socket = checkCpuSocket(cpu, motherboard)
  recordCheck(
    found,
    'socket',
    socket.compatible ? 'ok' : 'conflict',
    ['ok'],
    socket.issues,
  )

  const chipset = checkChipsetSupport(cpu, motherboard)
  recordCheck(found, 'chipset', chipset.status, ['ok'], chipset.issues)

  const memoryType = checkMemoryType(memoryKit, motherboard)
  recordCheck(
    found,
    'memory type',
    memoryType.compatible ? 'ok' : 'conflict',
    ['ok'],
    memoryType.issues,
  )

  const memoryCapacity = checkMemoryCapacity(memoryKit, motherboard)
  recordCheck(
    found,
    'memory capacity',
    memoryCapacity.status,
    ['ok'],
    memoryCapacity.issues,
  )

  const memorySpeed = checkMemorySpeed(memoryKit, motherboard, cpu)
  recordCheck(found, 'memory speed', memorySpeed.status, ['ok'], memorySpeed.issues)

  const power = checkPowerSupply(cpu, gpu, psu)
  recordCheck(found, 'power', power.status, ['ok'], power.issues)
  const load = psuLoadIndicator(power.estimatedDrawWatts, psu.wattage)
  recordCheck(found, 'power load', load.status, ['ok'], [])
  if (load.status !== 'ok') found.push(`power load: ${load.message}`)

  const clearance = checkCaseClearance(pcCase, gpu, cooler)
  recordCheck(found, 'gpu length', clearance.gpuLength, ['ok'], clearance.issues)
  recordCheck(found, 'cooler height', clearance.coolerHeight, ['ok'], [])

  const slotWidth = checkGpuSlotWidth(gpu, pcCase)
  recordCheck(found, 'slot width', slotWidth.status, ['ok'], slotWidth.issues)

  const storageFit = checkStorageInterface(drive, motherboard)
  recordCheck(found, 'storage', storageFit.status, ['ok'], storageFit.issues)

  const sata = checkSataPorts([drive], motherboard)
  recordCheck(found, 'sata', sata.status, ['ok'], sata.issues)

  const bays = checkDriveBays([drive], pcCase)
  recordCheck(found, 'drive bays', bays.status, ['ok'], bays.issues)

  const formFactor = checkMotherboardFormFactor(motherboard, pcCase)
  recordCheck(found, 'form factor', formFactor.status, ['ok'], formFactor.issues)

  const coolerSocket = checkCoolerSocket(cooler, cpu)
  recordCheck(
    found,
    'cooler socket',
    coolerSocket.status,
    ['ok'],
    coolerSocket.issues,
  )

  const coolerTdp = checkCoolerTdp(cooler, cpu)
  recordCheck(found, 'cooler tdp', coolerTdp.status, ['ok'], coolerTdp.issues)

  const gpuPower = checkGpuPowerConnectors(gpu, psu)
  recordCheck(found, 'gpu power', gpuPower.status, ['ok'], gpuPower.issues)

  const psuForm = checkPsuFormFactor(psu, pcCase)
  recordCheck(found, 'psu form factor', psuForm.status, ['ok'], psuForm.issues)

  const psuLength = checkPsuLength(psu, pcCase)
  recordCheck(found, 'psu length', psuLength.status, ['ok'], psuLength.issues)

  const radiator = checkRadiatorSize(cooler, pcCase)
  recordCheck(
    found,
    'radiator',
    radiator.status,
    [cooler.cooling === 'air' ? 'skipped' : 'ok'],
    radiator.issues,
  )

  const display = checkDisplayOutput(cpu, gpu)
  recordCheck(found, 'display', display.status, ['ok'], display.issues)

  const frontUsbC = checkFrontUsbC(motherboard, pcCase)
  recordCheck(found, 'front usb-c', frontUsbC.status, ['ok'], frontUsbC.issues)

  const frontUsbA = checkFrontUsbA(motherboard, pcCase)
  recordCheck(found, 'front usb-a', frontUsbA.status, ['ok'], frontUsbA.issues)

  const nvme = checkNvmePcie(drive, motherboard)
  recordCheck(found, 'nvme pcie', nvme.status, ['ok'], nvme.issues)

  const gpuPcie = checkGpuPcie(gpu, motherboard)
  recordCheck(found, 'gpu pcie', gpuPcie.status, ['ok'], gpuPcie.issues)

  const fans = checkFanHeaders(motherboard, pcCase)
  recordCheck(found, 'fans', fans.status, ['ok'], fans.issues)

  const ram = checkRamClearance(memoryKit, cooler)
  recordCheck(
    found,
    'ram clearance',
    ram.status,
    [cooler.cooling === 'liquid' ? 'skipped' : 'ok'],
    ram.issues,
  )

  const cpuPower = checkCpuPowerConnectors(motherboard, psu)
  recordCheck(found, 'cpu power', cpuPower.status, ['ok'], cpuPower.issues)

  const summary = buildStatusSummary(
    { cpu, motherboard },
    {
      socket,
      chipset,
      memory: memoryType,
      memoryCapacity,
      memorySpeed,
      power,
      clearance,
      gpuSlotWidth: slotWidth,
      storage: storageFit,
      sataPorts: sata,
      driveBays: bays,
      formFactor,
      coolerSocket,
      coolerTdp,
      gpuConnectors: gpuPower,
      psuFormFactor: psuForm,
      psuLength,
      radiator,
      displayOutput: display,
      frontUsbC,
      frontUsbA,
      nvmePcie: nvme,
      gpuPcie,
      fanHeaders: fans,
      ramClearance: ram,
      cpuPower,
    },
  )
  if (summary.level !== 'ok' || summary.text !== 'All checks pass') {
    found.push(`summary: ${summary.level} ${summary.text}`)
  }

  return found
}

describe('starterBuilds', () => {
  it('lists four distinct curated builds', () => {
    expect(starterBuilds).toHaveLength(4)
    expect(new Set(starterBuilds.map((preset) => preset.id)).size).toBe(4)
    expect(new Set(starterBuilds.map((preset) => preset.label)).size).toBe(4)
    const selections = starterBuilds.map((preset) =>
      JSON.stringify(preset.selection),
    )
    expect(new Set(selections).size).toBe(4)
  })

  it('references a real catalog part in every slot', () => {
    for (const preset of starterBuilds) {
      expect(preset.label.length, preset.id).toBeGreaterThan(0)
      expect(preset.description.length, preset.id).toBeGreaterThan(0)
      for (const slot of buildSlots) {
        const id = preset.selection[slot]
        expect(id, `${preset.id} ${slot}`).not.toBe('')
        expect(catalog[slot], `${preset.id} ${slot} ${id}`).toContain(id)
      }
      if (preset.budgetUsd != null) {
        expect(Number.isSafeInteger(preset.budgetUsd), preset.id).toBe(true)
        expect(preset.budgetUsd, preset.id).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('round-trips through the share link without marking the build empty', () => {
    for (const preset of starterBuilds) {
      const query = encodePlannerQuery(preset.selection, preset.budgetUsd)
      expect(allowsEmptyRequiredParts(query), preset.id).toBe(false)
      expect(decodeBuild(query, catalog), preset.id).toEqual(preset.selection)
      expect(decodeBudgetUsd(query), preset.id).toBe(preset.budgetUsd)
    }
  })

  it('passes every compatibility check with no conflict and no warning', () => {
    for (const preset of starterBuilds) {
      const total = totalPriceUsd([
        partById(cpus, preset.selection.cpu),
        partById(motherboards, preset.selection.motherboard),
        partById(memory, preset.selection.memory),
        partById(gpus, preset.selection.gpu),
        partById(coolers, preset.selection.cooler),
        partById(cases, preset.selection.case),
        partById(psus, preset.selection.psu),
        partById(storage, preset.selection.storage),
      ])
      if (preset.budgetUsd != null) {
        expect(preset.budgetUsd, preset.id).toBeGreaterThanOrEqual(total)
      }
      expect(compatibilityProblems(preset), preset.id).toEqual([])
    }
  })
})
