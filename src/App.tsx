import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  buildStatusSummary,
  type BuildStatusSummary,
} from './buildStatus.ts'
import {
  checkMatchesFilter,
  classifyCompatibilityChecks,
  countCompatibilityChecks,
  defaultCheckFilter,
  emptyAttentionMessage,
  filterCompatibilityChecks,
  formatCheckFilterLabel,
  type CheckFilterMode,
  type CompatibilityCheckId,
  type CompatibilityCheckItem,
} from './checkFilter.ts'
import {
  compareBuilds,
  formatPriceDelta,
  formatWattage,
  formatWattageDelta,
  type BuildComparison,
} from './compareBuilds.ts'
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
  psuLoadIndicator,
  psuRecommendationHint,
  checkRadiatorSize,
  checkRamClearance,
  checkSataPorts,
  checkStorageInterface,
  formatCpuGeneration,
  formatCpuPowerSockets,
  formatDimmSlots,
  formatEpsCables,
  formatDriveBayCount,
  formatExpansionSlots,
  formatFanHeaders,
  formatIncludedFans,
  formatUsb32Gen1Headers,
  formatFormFactorList,
  formatPcieGeneration,
  formatMemorySpeed,
  formatModuleCount,
  formatPsuFormFactorList,
  formatRadiatorList,
  formatSataPorts,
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
import {
  checkPartOption,
  filterPartOptions,
  formatIncompatibleOption,
  sortPartOptionsByPrice,
  type SelectedBuild,
} from './partOption.ts'
import { parseBuildJson, serializeBuildJson } from './buildJson.ts'
import { formatBuildAsMarkdown, formatBuildAsText } from './partsList.ts'
import { starterBuilds, type StarterBuild } from './presets.ts'
import { missingPartPrompt, resetBuild } from './resetBuild.ts'
import {
  deleteSavedBuild,
  duplicateSavedBuild,
  listSavedBuilds,
  renameSavedBuild,
  saveBuild,
  suggestedDuplicateName,
  type SavedBuild,
} from './savedBuilds.ts'
import {
  rememberPartChange,
  rememberUndoneChange,
  redoLastPartChange,
  selectionsEqual,
  undoLastPartChange,
} from './undoBuild.ts'
import {
  redoAriaKeyshortcuts,
  redoShortcutTitle,
  undoAriaKeyshortcuts,
  undoRedoActionFromKey,
  undoShortcutTitle,
} from './undoShortcut.ts'
import {
  buildPriceBreakdown,
  compareBudget,
  countUnpricedParts,
  formatBudgetComparison,
  formatUsd,
  parseBudgetUsd,
  totalPriceUsd,
  type PriceBreakdownSlot,
} from './price.ts'
import {
  allowsEmptyRequiredParts,
  buildSlots,
  decodeBudgetUsd,
  decodeBuild,
  emptyBuild,
  encodePlannerQuery,
  isEmptyBuild,
  type BuildCatalog,
  type BuildSelection,
} from './share/buildUrl.ts'

function listedMemorySpeed(speedMt: number | null | undefined): number | null {
  if (typeof speedMt !== 'number' || !Number.isInteger(speedMt) || speedMt < 1) {
    return null
  }
  return speedMt
}

function frontUsbCHeaderLabel(header: boolean): string {
  return header ? 'USB-C header' : 'no USB-C header'
}

function listedPcieGeneration(
  generation: number | null | undefined,
): 3 | 4 | 5 | null {
  if (generation === 3 || generation === 4 || generation === 5) return generation
  return null
}

function pcieGenerationLabel(generation: number | null | undefined): string {
  const listed = listedPcieGeneration(generation)
  if (listed == null) return ''
  return ` · ${formatPcieGeneration(listed)}`
}

function x16PcieLabel(generation: number | null | undefined): string {
  const listed = listedPcieGeneration(generation)
  if (listed == null) return ''
  return ` · ${formatPcieGeneration(listed)} x16`
}

function driveInterfaceLabel(drive: StorageDrive): string {
  const generation =
    drive.interface === 'M.2 NVMe' ? pcieGenerationLabel(drive.pcieGen) : ''
  const size = drive.formFactor === 'M.2' ? '' : ` · ${drive.formFactor}`
  return `${drive.interface}${generation}${size}`
}

function frontUsbCPortLabel(port: boolean): string {
  return port ? 'front USB-C' : 'no front USB-C'
}

function generationLabel(generation: Cpu['generation']): string {
  const listed = formatCpuGeneration(generation)
  if (!listed) return ''
  return ` · ${listed}`
}

function chipsetLabel(chipset: string | null | undefined): string {
  if (typeof chipset !== 'string') return ''
  const listed = chipset.trim()
  if (!listed) return ''
  return ` · ${listed}`
}

function memorySpeedLabel(speedMt: number | null | undefined): string {
  const listed = listedMemorySpeed(speedMt)
  if (listed == null) return ''
  return ` · ${formatMemorySpeed(listed)}`
}

function listedPositiveMm(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

function moduleHeightLabel(heightMm: number | null | undefined): string {
  const listed = listedPositiveMm(heightMm)
  if (listed == null) return ''
  return ` · ${listed}mm`
}

function ramClearanceLabel(cooler: CpuCooler): string {
  if (cooler.cooling === 'liquid') return ''
  const listed = listedPositiveMm(cooler.ramClearanceMm)
  if (listed == null) return ''
  return ` · ${listed}mm RAM`
}

function psuLengthLabel(lengthMm: number | null | undefined): string {
  const listed = listedPositiveMm(lengthMm)
  if (listed == null) return ''
  return ` · ${listed}mm`
}

function maxPsuLengthLabel(maxPsuLengthMm: number | null | undefined): string {
  const listed = listedPositiveMm(maxPsuLengthMm)
  if (listed == null) return ''
  return ` · ${listed}mm PSU`
}

function memorySpeedFitMessage(
  memoryKit: Memory,
  motherboard: Motherboard,
  cpu: Cpu,
): string {
  const limits: string[] = []
  const boardMt = listedMemorySpeed(motherboard.maxMemorySpeedMt)
  const cpuMt = listedMemorySpeed(cpu.maxMemorySpeedMt)
  if (boardMt != null) {
    limits.push(`${motherboard.name} (${formatMemorySpeed(boardMt)})`)
  }
  if (cpuMt != null) {
    limits.push(`${cpu.name} (${formatMemorySpeed(cpuMt)})`)
  }
  const kitMt = listedMemorySpeed(memoryKit.speedMt)
  const rated = kitMt == null ? '' : ` (${formatMemorySpeed(kitMt)})`
  return `Compatible. ${memoryKit.name}${rated} fits ${limits.join(' and ')}.`
}

function storageSlotSummary(
  drive: StorageDrive,
  motherboard: Motherboard,
): string {
  if (drive.interface === 'M.2 NVMe') {
    const count = motherboard.m2Slots
    return `${count} M.2 ${count === 1 ? 'slot' : 'slots'}`
  }

  const count = motherboard.sataPorts
  return `${count} SATA ${count === 1 ? 'port' : 'ports'}`
}

function sataPortOptionLabel(
  ports: number,
  disabled: number | null | undefined,
): string {
  if (typeof disabled !== 'number' || !Number.isInteger(disabled) || disabled <= 0) {
    return `${ports} SATA`
  }
  return `${ports} SATA, ${disabled} off with M.2`
}

function cpuPowerOptionLabel(
  cpuPower: { eightPin: number; fourPin: number } | null | undefined,
): string {
  if (!cpuPower) return ''
  const { eightPin, fourPin } = cpuPower
  if (
    !Number.isInteger(eightPin) ||
    eightPin < 0 ||
    !Number.isInteger(fourPin) ||
    fourPin < 0
  ) {
    return ''
  }
  return ` · ${formatCpuPowerSockets(eightPin, fourPin)}`
}

function epsCableLabel(count: number | null | undefined): string {
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
    return ''
  }
  return ` · ${formatEpsCables(count)}`
}

function partIds<T extends { id: string }>(
  parts: readonly T[],
): readonly string[] {
  return parts.map((part) => part.id)
}

const buildCatalog: BuildCatalog = {
  cpu: partIds(cpus),
  motherboard: partIds(motherboards),
  memory: partIds(memory),
  gpu: partIds(gpus),
  cooler: partIds(coolers),
  case: partIds(cases),
  psu: partIds(psus),
  storage: partIds(storage),
}

const defaultBuild: BuildSelection = {
  cpu: cpus[0].id,
  motherboard: motherboards[0].id,
  memory: memory[0].id,
  gpu: gpus[0].id,
  cooler: coolers[0].id,
  case: cases[0].id,
  psu: psus[0].id,
  storage: storage[0].id,
}

function downloadJsonFile(filename: string, contents: string) {
  const blob = new Blob([contents], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text()

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    }
    reader.onerror = () => {
      reject(reader.error ?? new Error('Could not read file'))
    }
    reader.readAsText(file)
  })
}

function locationSource(): string {
  if (window.location.search.length > 1) return window.location.search
  if (window.location.hash.length > 1) return window.location.hash
  return ''
}

function budgetFromLocation(): string {
  const decoded = decodeBudgetUsd(locationSource())
  return decoded == null ? '' : String(decoded)
}

function sharedBudgetUsd(input: string): number | null {
  const parsed = parseBudgetUsd(input)
  return parsed.state === 'set' ? parsed.budgetUsd : null
}

function selectionFromLocation(): BuildSelection {
  const source = locationSource()
  if (!source) return defaultBuild

  const decoded = decodeBuild(source, buildCatalog)
  const keepEmpty = allowsEmptyRequiredParts(source)
  if (isEmptyBuild(decoded) && !keepEmpty) return defaultBuild

  return {
    cpu: decoded.cpu || (keepEmpty ? '' : defaultBuild.cpu),
    motherboard:
      decoded.motherboard || (keepEmpty ? '' : defaultBuild.motherboard),
    memory: decoded.memory || (keepEmpty ? '' : defaultBuild.memory),
    gpu: decoded.gpu,
    cooler: decoded.cooler,
    case: decoded.case,
    psu: decoded.psu,
    storage: decoded.storage,
  }
}

function findPart<T extends { id: string }>(
  parts: readonly T[],
  id: string,
): T | null {
  if (!id) return null
  const part = parts.find((item) => item.id === id)
  if (!part) {
    throw new Error(`Unknown part id: ${id}`)
  }
  return part
}

function knownPart<T extends { id: string }>(
  parts: readonly T[],
  id: string,
): T | null {
  if (!id) return null
  return parts.find((item) => item.id === id) ?? null
}

function selectionFromSaved(saved: SavedBuild): BuildSelection {
  const selection = emptyBuild()
  for (const slot of buildSlots) {
    const id = saved.selection[slot]
    if (id && buildCatalog[slot].includes(id)) selection[slot] = id
  }
  return selection
}

function savedBuildSummary(saved: SavedBuild): {
  partCount: number
  totalUsd: number
} {
  const parts = [
    knownPart(cpus, saved.selection.cpu),
    knownPart(motherboards, saved.selection.motherboard),
    knownPart(memory, saved.selection.memory),
    knownPart(gpus, saved.selection.gpu),
    knownPart(coolers, saved.selection.cooler),
    knownPart(cases, saved.selection.case),
    knownPart(psus, saved.selection.psu),
    knownPart(storage, saved.selection.storage),
  ]
  return {
    partCount: parts.filter((part) => part != null).length,
    totalUsd: totalPriceUsd(parts),
  }
}

function savedBuildDetail(saved: SavedBuild): string {
  const { partCount, totalUsd } = savedBuildSummary(saved)
  const parts = partCount === 1 ? '1 part' : `${partCount} parts`
  return `${parts} · ${formatUsd(totalUsd)}`
}

function MissingStatus({
  heading,
  detail,
}: {
  heading: string
  detail: string
}) {
  return (
    <div className="status missing" role="status">
      <p>{heading}</p>
      <ul>
        <li>{detail}</li>
      </ul>
    </div>
  )
}

function checkedOrMissing<T>(
  prompt: { heading: string; detail: string } | null,
  value: T | null,
  render: (value: T) => ReactNode,
): ReactNode {
  if (prompt || value == null) {
    const message = prompt ?? {
      heading: 'Part not selected.',
      detail: 'Select the missing part to run this check.',
    }
    return <MissingStatus heading={message.heading} detail={message.detail} />
  }
  return render(value)
}

function presetIsLoaded(preset: StarterBuild, build: BuildSelection): boolean {
  return buildSlots.every((slot) => build[slot] === preset.selection[slot])
}

function SavedBuilds({
  builds,
  name,
  note,
  canSave,
  renamingName,
  renameInput,
  duplicatingName,
  duplicateInput,
  onNameChange,
  onSave,
  onLoad,
  onDelete,
  onStartRename,
  onRenameInputChange,
  onRename,
  onCancelRename,
  onStartDuplicate,
  onDuplicateInputChange,
  onDuplicate,
  onCancelDuplicate,
}: {
  builds: readonly SavedBuild[]
  name: string
  note: string
  canSave: boolean
  renamingName: string | null
  renameInput: string
  duplicatingName: string | null
  duplicateInput: string
  onNameChange: (value: string) => void
  onSave: () => void
  onLoad: (build: SavedBuild) => void
  onDelete: (build: SavedBuild) => void
  onStartRename: (build: SavedBuild) => void
  onRenameInputChange: (value: string) => void
  onRename: () => void
  onCancelRename: () => void
  onStartDuplicate: (build: SavedBuild) => void
  onDuplicateInputChange: (value: string) => void
  onDuplicate: () => void
  onCancelDuplicate: () => void
}) {
  return (
    <div className="saved-builds">
      <p id="saved-builds-label" className="saved-builds-label">
        Saved builds
      </p>
      <form
        className="saved-build-form"
        aria-labelledby="saved-builds-label"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="saved-build-name-field" htmlFor="saved-build-name">
          Name
          <input
            id="saved-build-name"
            autoComplete="off"
            placeholder="Office PC"
            value={name}
            onChange={(event) => {
              onNameChange(event.target.value)
            }}
          />
        </label>
        <button type="submit" className="copy-link" disabled={!canSave}>
          Save build
        </button>
      </form>
      {note ? (
        <p className="saved-build-note" role="status">
          {note}
        </p>
      ) : null}
      {builds.length > 0 ? (
        <ul className="saved-build-list" aria-label="Saved builds">
          {builds.map((saved) => {
            const renaming = renamingName === saved.name
            const duplicating = duplicatingName === saved.name
            return (
              <li key={saved.name} className="saved-build">
                <div className="saved-build-copy">
                  <span className="saved-build-title">{saved.name}</span>
                  <span className="saved-build-detail">
                    {savedBuildDetail(saved)}
                  </span>
                </div>
                {renaming ? (
                  <form
                    className="saved-build-rename-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      onRename()
                    }}
                  >
                    <label
                      className="saved-build-name-field"
                      htmlFor="rename-saved-build"
                    >
                      New name
                      <input
                        id="rename-saved-build"
                        autoComplete="off"
                        value={renameInput}
                        onChange={(event) => {
                          onRenameInputChange(event.target.value)
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== 'Escape') return
                          event.preventDefault()
                          onCancelRename()
                        }}
                      />
                    </label>
                    <div className="saved-build-actions">
                      <button type="submit" className="copy-link">
                        {`Rename ${saved.name}`}
                      </button>
                      <button
                        type="button"
                        className="copy-link"
                        onClick={onCancelRename}
                      >
                        Cancel rename
                      </button>
                    </div>
                  </form>
                ) : duplicating ? (
                  <form
                    className="saved-build-duplicate-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      onDuplicate()
                    }}
                  >
                    <label
                      className="saved-build-name-field"
                      htmlFor="duplicate-saved-build"
                    >
                      Copy name
                      <input
                        id="duplicate-saved-build"
                        autoComplete="off"
                        value={duplicateInput}
                        onChange={(event) => {
                          onDuplicateInputChange(event.target.value)
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== 'Escape') return
                          event.preventDefault()
                          onCancelDuplicate()
                        }}
                      />
                    </label>
                    <div className="saved-build-actions">
                      <button type="submit" className="copy-link">
                        {`Duplicate ${saved.name}`}
                      </button>
                      <button
                        type="button"
                        className="copy-link"
                        onClick={onCancelDuplicate}
                      >
                        Cancel duplicate
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="saved-build-actions">
                    <button
                      type="button"
                      className="copy-link"
                      onClick={() => {
                        onLoad(saved)
                      }}
                    >
                      {`Load ${saved.name}`}
                    </button>
                    <button
                      type="button"
                      className="copy-link"
                      onClick={() => {
                        onStartRename(saved)
                      }}
                    >
                      {`Rename ${saved.name}`}
                    </button>
                    <button
                      type="button"
                      className="copy-link"
                      onClick={() => {
                        onStartDuplicate(saved)
                      }}
                    >
                      {`Duplicate ${saved.name}`}
                    </button>
                    <button
                      type="button"
                      className="copy-link saved-build-delete"
                      onClick={() => {
                        onDelete(saved)
                      }}
                    >
                      {`Delete ${saved.name}`}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="saved-build-empty">No saved builds yet.</p>
      )}
    </div>
  )
}

type CompareTarget =
  | { kind: 'starter'; id: string }
  | { kind: 'saved'; name: string }

function compareTargetValue(target: CompareTarget | null): string {
  if (!target) return ''
  if (target.kind === 'starter') return `starter:${target.id}`
  return `saved:${target.name}`
}

function parseCompareTarget(value: string): CompareTarget | null {
  if (value.startsWith('starter:')) {
    const id = value.slice('starter:'.length)
    return id ? { kind: 'starter', id } : null
  }
  if (value.startsWith('saved:')) {
    const name = value.slice('saved:'.length)
    return name ? { kind: 'saved', name } : null
  }
  return null
}

function comparisonSelection(
  target: CompareTarget | null,
  saved: readonly SavedBuild[],
): { label: string; selection: BuildSelection } | null {
  if (!target) return null
  if (target.kind === 'starter') {
    const preset = starterBuilds.find((item) => item.id === target.id)
    if (!preset) return null
    return { label: preset.label, selection: { ...preset.selection } }
  }
  const savedBuild = saved.find((item) => item.name === target.name)
  if (!savedBuild) return null
  return {
    label: savedBuild.name,
    selection: selectionFromSaved(savedBuild),
  }
}

function formatComparedPrice(priceUsd: number | null): string {
  if (priceUsd == null) return '—'
  return formatUsd(priceUsd)
}

function CompareBuilds({
  savedBuilds,
  target,
  comparison,
  comparisonLabel,
  onTargetChange,
}: {
  savedBuilds: readonly SavedBuild[]
  target: CompareTarget | null
  comparison: BuildComparison | null
  comparisonLabel: string
  onTargetChange: (target: CompareTarget | null) => void
}) {
  return (
    <div className="compare-builds">
      <label className="compare-with" htmlFor="compare-with">
        Compare with...
        <select
          id="compare-with"
          value={compareTargetValue(target)}
          onChange={(event) => {
            onTargetChange(parseCompareTarget(event.target.value))
          }}
        >
          <option value="">None</option>
          <optgroup label="Starter builds">
            {starterBuilds.map((preset) => (
              <option key={preset.id} value={`starter:${preset.id}`}>
                {preset.label}
              </option>
            ))}
          </optgroup>
          {savedBuilds.length > 0 ? (
            <optgroup label="Saved builds">
              {savedBuilds.map((saved) => (
                <option key={saved.name} value={`saved:${saved.name}`}>
                  {saved.name}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </label>
      {comparison ? (
        <div className="compare-panel">
          <p
            className="compare-summary"
            role="status"
            aria-label={`Comparison with ${comparisonLabel}`}
          >
            {`${comparisonLabel}: ${formatUsd(comparison.comparisonTotalUsd)} · ${formatWattage(comparison.comparisonWattage)} · ${comparison.comparisonStatus.text}`}
          </p>
          <div
            className="compare-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={`Comparison table for ${comparisonLabel}`}
          >
            <table className="compare-table">
              <caption>
                {`Current build compared with ${comparisonLabel}`}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Current build</th>
                  <th scope="col">{comparisonLabel}</th>
                  <th scope="col">Difference</th>
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row) => (
                  <tr
                    key={row.slot}
                    className={row.differs ? 'is-different' : undefined}
                  >
                    <th scope="row">
                      {row.category}
                      {row.differs ? (
                        <>
                          {' '}
                          <span className="compare-differs">Differs</span>
                        </>
                      ) : null}
                    </th>
                    <td>
                      <span className="compare-part">{row.currentName}</span>
                      {row.currentName !== 'None' ? (
                        <span className="compare-price">
                          {formatComparedPrice(row.currentPriceUsd)}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span className="compare-part">{row.comparisonName}</span>
                      {row.comparisonName !== 'None' ? (
                        <span className="compare-price">
                          {formatComparedPrice(row.comparisonPriceUsd)}
                        </span>
                      ) : null}
                    </td>
                    <td className="compare-delta">
                      {row.priceDeltaUsd == null
                        ? '—'
                        : formatPriceDelta(row.priceDeltaUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{formatUsd(comparison.currentTotalUsd)}</td>
                  <td>{formatUsd(comparison.comparisonTotalUsd)}</td>
                  <td className="compare-delta">
                    {formatPriceDelta(comparison.priceDifferenceUsd)}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Estimated wattage</th>
                  <td>{formatWattage(comparison.currentWattage)}</td>
                  <td>{formatWattage(comparison.comparisonWattage)}</td>
                  <td className="compare-delta">
                    {formatWattageDelta(comparison.wattageDifference)}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Compatibility</th>
                  <td>{comparison.currentStatus.text}</td>
                  <td>{comparison.comparisonStatus.text}</td>
                  <td className="compare-delta">
                    {comparison.currentStatus.text ===
                    comparison.comparisonStatus.text
                      ? 'Same'
                      : 'Differs'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function StarterBuilds({
  build,
  onSelect,
}: {
  build: BuildSelection
  onSelect: (preset: StarterBuild) => void
}) {
  return (
    <div className="starter-builds">
      <p id="starter-builds-label" className="starter-builds-label">
        Starter builds
      </p>
      <div
        className="starter-build-list"
        role="group"
        aria-labelledby="starter-builds-label"
      >
        {starterBuilds.map((preset) => {
          const pressed = presetIsLoaded(preset, build)
          return (
            <button
              key={preset.id}
              type="button"
              className={pressed ? 'starter-build is-selected' : 'starter-build'}
              aria-pressed={pressed}
              onClick={() => {
                onSelect(preset)
              }}
            >
              <span className="starter-build-name">{preset.label}</span>
              <span className="starter-build-detail">{preset.description}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CheckFilter({
  mode,
  items,
  onModeChange,
}: {
  mode: CheckFilterMode
  items: readonly CompatibilityCheckItem[]
  onModeChange: (mode: CheckFilterMode) => void
}) {
  const counts = countCompatibilityChecks(items)
  const modes: readonly CheckFilterMode[] = ['all', 'attention']

  return (
    <div className="check-filter">
      <p id="check-filter-label" className="check-filter-label">
        Compatibility
      </p>
      <div
        className="check-filter-list"
        role="group"
        aria-labelledby="check-filter-label"
      >
        {modes.map((option) => {
          const pressed = option === mode
          return (
            <button
              key={option}
              type="button"
              className={
                pressed
                  ? 'check-filter-option is-selected'
                  : 'check-filter-option'
              }
              aria-pressed={pressed}
              onClick={() => {
                onModeChange(option)
              }}
            >
              {formatCheckFilterLabel(option, counts)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function FilteredCheck({
  id,
  items,
  mode,
  children,
}: {
  id: CompatibilityCheckId
  items: readonly CompatibilityCheckItem[]
  mode: CheckFilterMode
  children: ReactNode
}) {
  const item = items.find((entry) => entry.id === id)
  if (!item || !checkMatchesFilter(item.tone, mode)) return null
  return children
}

function BuildSummary({ summary }: { summary: BuildStatusSummary }) {
  let tone = 'missing'
  if (summary.level === 'ok') tone = 'ok'
  if (summary.level === 'issue') tone = 'bad'

  return (
    <p
      className={`build-summary status ${tone}`}
      role="status"
      aria-label={`Build status: ${summary.text}`}
    >
      {summary.text}
    </p>
  )
}

function SocketStatus({
  cpu,
  motherboard,
}: {
  cpu: Cpu
  motherboard: Motherboard
}) {
  const result = checkCpuSocket(cpu, motherboard)

  if (result.compatible) {
    return (
      <p className="status ok" role="status">
        Compatible. Both parts use {cpu.socket}.
      </p>
    )
  }

  return (
    <div className="status bad" role="status">
      <p>Incompatible.</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function ChipsetStatus({
  cpu,
  motherboard,
}: {
  cpu: Cpu
  motherboard: Motherboard
}) {
  const result = checkChipsetSupport(cpu, motherboard)
  const generation = formatCpuGeneration(cpu.generation)
  const chipset = typeof motherboard.chipset === 'string' ? motherboard.chipset.trim() : ''

  if (result.status === 'skipped') {
    return (
      <div className="status missing" role="status">
        <p>Different sockets.</p>
        <ul>
          <li>
            {`${cpu.name} (${cpu.socket}) and ${motherboard.name} (${motherboard.socket}) use different sockets, so chipset support does not apply.`}
          </li>
        </ul>
      </div>
    )
  }

  if (result.status === 'ok' && generation) {
    const board = chipset ? `${motherboard.name} (${chipset})` : motherboard.name
    return (
      <p className="status ok" role="status">
        {`Compatible. ${cpu.name} (${generation}) is supported by ${board}.`}
      </p>
    )
  }

  let heading = 'Chipset support unknown.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Chipset does not support this processor.'
    tone = 'bad'
  } else if (result.status === 'bios') {
    heading = 'May need a BIOS update.'
    tone = 'warn'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function CoolerSocketStatus({
  cooler,
  cpu,
}: {
  cooler: CpuCooler | null
  cpu: Cpu
}) {
  const result = checkCoolerSocket(cooler, cpu)

  if (result.status === 'ok' && cooler) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${cooler.name} supports ${cpu.name} (${cpu.socket}).`}
      </p>
    )
  }

  let heading = 'No CPU cooler selected.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Cooler does not fit.'
    tone = 'bad'
  } else if (cooler) {
    heading = 'Cooler sockets unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function CoolerTdpStatus({
  cooler,
  cpu,
}: {
  cooler: CpuCooler | null
  cpu: Cpu
}) {
  const result = checkCoolerTdp(cooler, cpu)

  if (result.status === 'skipped') {
    return (
      <div className="status missing" role="status">
        <p>No aftermarket cooler.</p>
        <ul>
          <li>No cooler is selected, so the thermal check does not apply.</li>
        </ul>
      </div>
    )
  }

  if (
    result.status === 'ok' &&
    cooler &&
    typeof cooler.ratedTdpWatts === 'number'
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${cooler.name} (${cooler.ratedTdpWatts}W) covers ${cpu.name} (${cpu.tdpWatts}W).`}
      </p>
    )
  }

  let heading = 'Cooler rating unknown.'
  let tone = 'missing'
  if (result.status === 'insufficient') {
    heading = 'Cooler is below the CPU TDP.'
    tone = 'bad'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function MemoryStatus({
  memory,
  motherboard,
}: {
  memory: Memory
  motherboard: Motherboard
}) {
  const result = checkMemoryType(memory, motherboard)

  if (result.compatible) {
    return (
      <p className="status ok" role="status">
        Compatible. Both parts use {memory.memoryType}.
      </p>
    )
  }

  return (
    <div className="status bad" role="status">
      <p>Incompatible.</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function MemoryCapacityStatus({
  memory,
  motherboard,
}: {
  memory: Memory
  motherboard: Motherboard
}) {
  const result = checkMemoryCapacity(memory, motherboard)

  if (result.status === 'ok') {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${memory.name} (${formatModuleCount(memory.modules)}, ${memory.capacityGb}GB) fits ${motherboard.name} (${formatDimmSlots(motherboard.dimmSlots)}, ${motherboard.maxMemoryGb}GB).`}
      </p>
    )
  }

  let heading = 'Memory capacity unknown.'
  let tone = 'missing'
  if (result.moduleCount === 'too-many' && result.capacity === 'over') {
    heading = 'Does not fit.'
    tone = 'bad'
  } else if (result.moduleCount === 'too-many') {
    heading = 'Too many modules.'
    tone = 'bad'
  } else if (result.capacity === 'over') {
    heading = 'Over the memory limit.'
    tone = 'bad'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function RamClearanceStatus({
  memory,
  cooler,
}: {
  memory: Memory | null
  cooler: CpuCooler | null
}) {
  const result = checkRamClearance(memory, cooler)
  const heightMm = memory ? listedPositiveMm(memory.heightMm) : null
  const clearanceMm = cooler ? listedPositiveMm(cooler.ramClearanceMm) : null

  if (result.status === 'skipped' && cooler?.cooling === 'liquid') {
    return (
      <div className="status missing" role="status">
        <p>Liquid cooler.</p>
        <ul>
          <li>
            {`${cooler.name} is a liquid cooler, so RAM clearance does not apply.`}
          </li>
        </ul>
      </div>
    )
  }

  if (
    result.status === 'ok' &&
    memory &&
    cooler &&
    heightMm != null &&
    clearanceMm != null
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${memory.name} (${heightMm}mm) fits ${cooler.name} (${clearanceMm}mm RAM clearance).`}
      </p>
    )
  }

  let heading = 'RAM clearance unknown.'
  let tone = 'missing'
  if (result.status === 'too-tall') {
    heading = 'Taller than the RAM clearance.'
    tone = 'warn'
  } else if (!cooler) {
    heading = 'No CPU cooler for RAM clearance.'
  } else if (!memory) {
    heading = 'No memory kit for RAM clearance.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function MemorySpeedStatus({
  memory,
  motherboard,
  cpu,
}: {
  memory: Memory
  motherboard: Motherboard
  cpu: Cpu
}) {
  const result = checkMemorySpeed(memory, motherboard, cpu)

  if (result.status === 'ok') {
    return (
      <p className="status ok" role="status">
        {memorySpeedFitMessage(memory, motherboard, cpu)}
      </p>
    )
  }

  let heading = 'Memory speed unknown.'
  let tone = 'missing'
  if (result.status === 'faster') {
    heading = 'Faster than supported.'
    tone = 'warn'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function PowerSupplyStatus({
  cpu,
  gpu,
  psu,
}: {
  cpu: Cpu
  gpu: Gpu | null
  psu: Psu | null
}) {
  const result = checkPowerSupply(cpu, gpu, psu)
  const load = psuLoadIndicator(
    result.estimatedDrawWatts,
    psu ? psu.wattage : null,
  )
  const hint = psuRecommendationHint(result.estimatedDrawWatts)
  let loadTone = 'missing'
  if (load.status === 'high') loadTone = 'warn'
  if (load.status === 'ok') loadTone = 'ok'
  const hintTone = hint.status === 'ok' ? 'hint' : 'missing'

  let wattageStatus: ReactNode
  if (result.status === 'ok' && psu) {
    wattageStatus = (
      <p className="status ok" role="status">
        {`Estimated draw is ${result.estimatedDrawWatts}W. ${psu.name} (${psu.wattage}W) meets the ${result.recommendedWatts}W recommendation.`}
      </p>
    )
  } else {
    let heading = 'No power supply selected.'
    let tone = 'missing'
    if (result.status === 'tight') {
      heading = 'Tight.'
      tone = 'tight'
    } else if (result.status === 'insufficient') {
      heading = 'Insufficient.'
      tone = 'bad'
    }

    wattageStatus = (
      <div className={`status ${tone}`} role="status">
        <p>{heading}</p>
        <ul>
          {result.issues.map((issue) => (
            <li key={issue.code}>{issue.message}</li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <>
      {wattageStatus}
      <p className={`status ${loadTone}`} role="status">
        {load.message}
      </p>
      <p className={`status ${hintTone}`} role="status">
        {hint.message}
      </p>
    </>
  )
}

function DisplayOutputStatus({
  cpu,
  gpu,
}: {
  cpu: Cpu
  gpu: Gpu | null
}) {
  const result = checkDisplayOutput(cpu, gpu)

  if (result.status === 'ok' && gpu) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${gpu.name} provides display output.`}
      </p>
    )
  }

  if (result.status === 'ok' && cpu.integratedGraphics) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${cpu.name} has integrated graphics.`}
      </p>
    )
  }

  let heading = 'Integrated graphics unknown.'
  let tone = 'missing'
  if (result.status === 'no-output') {
    heading = 'No display output.'
    tone = 'bad'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function CpuPowerStatus({
  motherboard,
  psu,
}: {
  motherboard: Motherboard | null
  psu: Psu | null
}) {
  const result = checkCpuPowerConnectors(motherboard, psu)
  const sockets = motherboard?.cpuPower
  const cables = psu?.epsCables

  if (
    result.status === 'ok' &&
    motherboard &&
    psu &&
    sockets &&
    typeof sockets.eightPin === 'number' &&
    typeof sockets.fourPin === 'number' &&
    typeof cables === 'number'
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${motherboard.name} (${formatCpuPowerSockets(sockets.eightPin, sockets.fourPin)}) fits ${psu.name} (${formatEpsCables(cables)}).`}
      </p>
    )
  }

  let heading = 'CPU power connectors unknown.'
  let tone = 'missing'
  if (result.status === 'short') {
    heading = 'CPU power connector left empty.'
    tone = 'warn'
  } else if (result.status === 'insufficient') {
    heading = 'Not enough CPU power connectors.'
    tone = 'bad'
  } else if (!motherboard) {
    heading = 'No motherboard for CPU power.'
  } else if (!psu) {
    heading = 'No power supply for CPU power.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function GpuConnectorStatus({ gpu, psu }: { gpu: Gpu | null; psu: Psu | null }) {
  const result = checkGpuPowerConnectors(gpu, psu)

  if (result.status === 'ok' && gpu && psu) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${gpu.name} (${formatRequiredPowerConnectors(gpu.powerConnectors)}) fits ${psu.name} (${formatSuppliedPowerConnectors(psu.powerConnectors)}).`}
      </p>
    )
  }

  let heading = 'No graphics card selected.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Not enough power connectors.'
    tone = 'bad'
  } else if (gpu && !psu) {
    heading = 'No power supply for the graphics card.'
  } else if (gpu && psu) {
    heading = 'Power connectors unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function FormFactorStatus({
  motherboard,
  pcCase,
}: {
  motherboard: Motherboard
  pcCase: Case | null
}) {
  const result = checkMotherboardFormFactor(motherboard, pcCase)

  if (result.status === 'ok' && pcCase) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${motherboard.name} (${motherboard.formFactor}) fits ${pcCase.name} (${formatFormFactorList(pcCase.supportedFormFactors)}).`}
      </p>
    )
  }

  let heading = 'No case selected.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Board does not fit.'
    tone = 'bad'
  } else if (pcCase) {
    heading = 'Form factor unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function PsuFormFactorStatus({
  psu,
  pcCase,
}: {
  psu: Psu | null
  pcCase: Case | null
}) {
  const result = checkPsuFormFactor(psu, pcCase)

  if (result.status === 'ok' && psu && pcCase) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${psu.name} (${psu.formFactor}) fits ${pcCase.name} (${formatPsuFormFactorList(pcCase.supportedPsuFormFactors)}).`}
      </p>
    )
  }

  let heading = 'No power supply size selected.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Power supply does not fit.'
    tone = 'bad'
  } else if (psu && !pcCase) {
    heading = 'No case for the power supply.'
  } else if (psu && pcCase) {
    heading = 'Power supply form factor unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function PsuLengthStatus({
  psu,
  pcCase,
}: {
  psu: Psu | null
  pcCase: Case | null
}) {
  const result = checkPsuLength(psu, pcCase)
  const lengthMm = psu ? listedPositiveMm(psu.lengthMm) : null
  const maxPsuLengthMm = pcCase ? listedPositiveMm(pcCase.maxPsuLengthMm) : null

  if (
    result.status === 'ok' &&
    psu &&
    pcCase &&
    lengthMm != null &&
    maxPsuLengthMm != null
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${psu.name} (${lengthMm}mm) fits ${pcCase.name} (${maxPsuLengthMm}mm).`}
      </p>
    )
  }

  let heading = 'No power supply length selected.'
  let tone = 'missing'
  if (result.status === 'too-long') {
    heading = 'Power supply is too long.'
    tone = 'bad'
  } else if (psu && !pcCase) {
    heading = 'No case for the power supply length.'
  } else if (psu && pcCase) {
    heading = 'Power supply length unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function RadiatorStatus({
  cooler,
  pcCase,
}: {
  cooler: CpuCooler | null
  pcCase: Case | null
}) {
  const result = checkRadiatorSize(cooler, pcCase)

  if (result.status === 'skipped' && cooler) {
    return (
      <div className="status missing" role="status">
        <p>Air cooler.</p>
        <ul>
          <li>{`${cooler.name} has no radiator, so this check does not apply.`}</li>
        </ul>
      </div>
    )
  }

  if (
    result.status === 'ok' &&
    cooler &&
    pcCase &&
    typeof cooler.radiatorMm === 'number'
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${cooler.name} (${cooler.radiatorMm}mm) fits ${pcCase.name} (${formatRadiatorList(pcCase.supportedRadiatorsMm)}).`}
      </p>
    )
  }

  let heading = 'No CPU cooler selected for the radiator.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Radiator does not fit.'
    tone = 'bad'
  } else if (cooler && !pcCase) {
    heading = 'No case for the radiator.'
  } else if (cooler && pcCase) {
    heading = 'Radiator size unknown.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function GpuSlotWidthStatus({
  gpu,
  pcCase,
}: {
  gpu: Gpu | null
  pcCase: Case | null
}) {
  const result = checkGpuSlotWidth(gpu, pcCase)

  if (result.status === 'skipped') {
    return (
      <div className="status missing" role="status">
        <p>No graphics card for slot width.</p>
        <ul>
          <li>
            Select a graphics card to check how many expansion slots it uses.
          </li>
        </ul>
      </div>
    )
  }

  if (result.status === 'ok' && gpu && pcCase) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${gpu.name} (${formatSlotWidth(gpu.slotWidth)}) fits ${pcCase.name} (${formatExpansionSlots(pcCase.expansionSlots)}).`}
      </p>
    )
  }

  let heading = 'Slot width unknown.'
  let tone = 'missing'
  if (result.status === 'too-wide') {
    heading = 'Too wide.'
    tone = 'bad'
  } else if (gpu && !pcCase) {
    heading = 'No case for the graphics card slots.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function GpuPcieStatus({
  gpu,
  motherboard,
}: {
  gpu: Gpu | null
  motherboard: Motherboard
}) {
  const result = checkGpuPcie(gpu, motherboard)
  const gpuGen = gpu ? listedPcieGeneration(gpu.pcieGen) : null
  const slotGen = listedPcieGeneration(motherboard.x16PcieGen)

  if (result.status === 'ok' && gpu && gpuGen != null && slotGen != null) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${gpu.name} (${formatPcieGeneration(gpuGen)}) fits ${motherboard.name} (${formatPcieGeneration(slotGen)} x16).`}
      </p>
    )
  }

  let heading = 'Graphics card PCIe generation unknown.'
  let tone = 'missing'
  if (result.status === 'newer') {
    heading = 'Runs at a slower link.'
    tone = 'warn'
  } else if (!gpu) {
    heading = 'No graphics card for the PCIe slot.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function ClearanceStatus({
  pcCase,
  gpu,
  cooler,
}: {
  pcCase: Case | null
  gpu: Gpu | null
  cooler: CpuCooler | null
}) {
  const result = checkCaseClearance(pcCase, gpu, cooler)
  const fits =
    result.issues.length === 0 &&
    (result.gpuLength === 'ok' || result.coolerHeight === 'ok')

  if (fits && pcCase) {
    const sentences: string[] = []
    if (result.gpuLength === 'ok' && gpu) {
      sentences.push(
        `${gpu.name} (${gpu.lengthMm}mm) fits ${pcCase.name} (${pcCase.maxGpuLengthMm}mm).`,
      )
    }
    if (result.coolerHeight === 'ok' && cooler) {
      sentences.push(
        `${cooler.name} (${cooler.heightMm}mm) fits the ${pcCase.maxCoolerHeightMm}mm cooler limit.`,
      )
    }

    return (
      <p className="status ok" role="status">
        {sentences.join(' ')}
      </p>
    )
  }

  if (result.issues.length === 0 && pcCase) {
    return (
      <div className="status missing" role="status">
        <p>Nothing selected to check.</p>
        <ul>
          <li>
            {`Select a graphics card or a CPU cooler to check clearance in ${pcCase.name}.`}
          </li>
        </ul>
      </div>
    )
  }

  let heading = 'No case selected.'
  let tone = 'missing'
  if (result.gpuLength === 'too-long' && result.coolerHeight === 'too-tall') {
    heading = 'Does not fit.'
    tone = 'bad'
  } else if (result.gpuLength === 'too-long') {
    heading = 'Too long.'
    tone = 'bad'
  } else if (result.coolerHeight === 'too-tall') {
    heading = 'Too tall.'
    tone = 'bad'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function FanHeaderStatus({
  motherboard,
  pcCase,
}: {
  motherboard: Motherboard | null
  pcCase: Case | null
}) {
  const result = checkFanHeaders(motherboard, pcCase)

  if (result.status === 'ok' && pcCase && pcCase.includedFans === 0) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name} includes no fans, so no chassis fan header is needed.`}
      </p>
    )
  }

  if (
    result.status === 'ok' &&
    pcCase &&
    motherboard &&
    pcCase.includedFans > 0
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name} (${formatIncludedFans(pcCase.includedFans)}) fits ${motherboard.name} (${formatFanHeaders(motherboard.fanHeaders)}).`}
      </p>
    )
  }

  let heading = 'Fan headers unknown.'
  let tone = 'missing'
  if (result.status === 'short') {
    heading = 'Needs a fan splitter.'
    tone = 'warn'
  } else if (!pcCase) {
    heading = 'No case for the included fans.'
  } else if (!motherboard) {
    heading = 'No motherboard for the case fans.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function FrontUsbCStatus({
  motherboard,
  pcCase,
}: {
  motherboard: Motherboard | null
  pcCase: Case | null
}) {
  const result = checkFrontUsbC(motherboard, pcCase)

  if (result.status === 'ok' && pcCase && pcCase.frontUsbC === false) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name} has no front USB-C port.`}
      </p>
    )
  }

  if (
    result.status === 'ok' &&
    pcCase &&
    motherboard &&
    pcCase.frontUsbC &&
    motherboard.frontUsbCHeader
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name}'s front USB-C port connects to ${motherboard.name}.`}
      </p>
    )
  }

  let heading = 'Front USB-C unknown.'
  let tone = 'missing'
  if (result.status === 'unconnected') {
    heading = 'Front USB-C will not work.'
    tone = 'warn'
  } else if (!pcCase) {
    heading = 'No case for the front USB-C port.'
  } else if (pcCase.frontUsbC && !motherboard) {
    heading = 'No motherboard for the front USB-C port.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function FrontUsbAStatus({
  motherboard,
  pcCase,
}: {
  motherboard: Motherboard | null
  pcCase: Case | null
}) {
  const result = checkFrontUsbA(motherboard, pcCase)

  if (result.status === 'ok' && pcCase && pcCase.frontUsbAHeaders === 0) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name} has no front USB-A ports that need a USB 3.2 Gen 1 header.`}
      </p>
    )
  }

  if (
    result.status === 'ok' &&
    pcCase &&
    motherboard &&
    pcCase.frontUsbAHeaders > 0
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${pcCase.name} (${formatUsb32Gen1Headers(pcCase.frontUsbAHeaders)}) connects to ${motherboard.name} (${formatUsb32Gen1Headers(motherboard.usb32Gen1Headers)}).`}
      </p>
    )
  }

  let heading = 'Front USB-A unknown.'
  let tone = 'missing'
  if (result.status === 'short') {
    heading = 'Not enough USB 3.2 Gen 1 headers.'
    tone = 'warn'
  } else if (!pcCase) {
    heading = 'No case for the front USB-A ports.'
  } else if (!motherboard) {
    heading = 'No motherboard for the front USB-A ports.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function DriveBayStatus({
  drive,
  pcCase,
}: {
  drive: StorageDrive | null
  pcCase: Case | null
}) {
  const result = checkDriveBays(drive ? [drive] : [], pcCase)
  const baySize =
    drive?.formFactor === '2.5"' || drive?.formFactor === '3.5"'
      ? drive.formFactor
      : null

  if (result.status === 'ok' && drive?.formFactor === 'M.2') {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (M.2) does not use a 2.5" or 3.5" bay.`}
      </p>
    )
  }

  if (result.status === 'ok' && drive && pcCase && baySize) {
    const bays = baySize === '2.5"' ? pcCase.bays25 : pcCase.bays35
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (${baySize}) fits ${pcCase.name} (${formatDriveBayCount(bays, baySize)}).`}
      </p>
    )
  }

  if (result.status === 'skipped') {
    return (
      <div className="status missing" role="status">
        <p>No 2.5" or 3.5" drive selected.</p>
        <ul>
          <li>Select a 2.5" or 3.5" drive to check the case's drive bays.</li>
        </ul>
      </div>
    )
  }

  let heading = 'Drive bays unknown.'
  let tone = 'missing'
  if (result.bays25 === 'too-many' && result.bays35 === 'too-many') {
    heading = 'Too many drives.'
    tone = 'bad'
  } else if (result.bays25 === 'too-many') {
    heading = 'Too many 2.5" drives.'
    tone = 'bad'
  } else if (result.bays35 === 'too-many') {
    heading = 'Too many 3.5" drives.'
    tone = 'bad'
  } else if (!pcCase && baySize) {
    heading = 'No case selected.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function StorageStatus({
  drive,
  motherboard,
}: {
  drive: StorageDrive | null
  motherboard: Motherboard
}) {
  const result = checkStorageInterface(drive, motherboard)

  if (result.status === 'ok' && drive) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (${drive.interface}) fits ${motherboard.name} (${storageSlotSummary(drive, motherboard)}).`}
      </p>
    )
  }

  let heading = 'No storage selected.'
  let tone = 'missing'
  if (result.status === 'unsupported') {
    heading = 'Unsupported.'
    tone = 'bad'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function SataPortStatus({
  drive,
  motherboard,
}: {
  drive: StorageDrive | null
  motherboard: Motherboard
}) {
  const result = checkSataPorts(drive ? [drive] : [], motherboard)

  if (!drive) {
    return (
      <div className="status missing" role="status">
        <p>No drive selected for the SATA ports.</p>
        <ul>
          <li>Select a drive to check SATA ports.</li>
        </ul>
      </div>
    )
  }

  if (
    result.status === 'ok' &&
    drive.interface === 'M.2 NVMe' &&
    result.sataPorts != null
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (M.2) does not use a SATA port. ${motherboard.name} keeps ${formatSataPorts(result.sataPorts)}.`}
      </p>
    )
  }

  if (
    result.status === 'ok' &&
    drive.interface === 'SATA' &&
    result.sataPorts != null
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (SATA) uses 1 of ${formatSataPorts(result.sataPorts)} on ${motherboard.name}.`}
      </p>
    )
  }

  let heading = 'SATA ports unknown.'
  let tone = 'missing'
  if (result.status === 'too-many') {
    heading = 'Not enough SATA ports.'
    tone = 'bad'
  } else if (result.status === 'reduced') {
    heading = 'SATA ports disabled.'
    tone = 'warn'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

function NvmePcieStatus({
  drive,
  motherboard,
}: {
  drive: StorageDrive | null
  motherboard: Motherboard
}) {
  const result = checkNvmePcie(drive, motherboard)
  const driveGen = drive ? listedPcieGeneration(drive.pcieGen) : null
  const boardGen = listedPcieGeneration(motherboard.m2PcieGen)

  if (result.status === 'ok' && drive?.interface === 'SATA') {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (SATA) does not use an M.2 PCIe lane.`}
      </p>
    )
  }

  if (
    result.status === 'ok' &&
    drive?.interface === 'M.2 NVMe' &&
    driveGen != null &&
    boardGen != null
  ) {
    return (
      <p className="status ok" role="status">
        {`Compatible. ${drive.name} (${formatPcieGeneration(driveGen)}) fits ${motherboard.name} (${formatPcieGeneration(boardGen)} M.2).`}
      </p>
    )
  }

  let heading = 'PCIe generation unknown.'
  let tone = 'missing'
  if (result.status === 'newer') {
    heading = 'Runs at a slower speed.'
    tone = 'warn'
  } else if (!drive) {
    heading = 'No drive selected.'
  }

  return (
    <div className={`status ${tone}`} role="status">
      <p>{heading}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={issue.code}>{issue.message}</li>
        ))}
      </ul>
    </div>
  )
}

export function PriceBreakdown({
  slots,
  budgetInput = '',
  onBudgetChange,
}: {
  slots: readonly PriceBreakdownSlot[]
  budgetInput?: string
  onBudgetChange?: (value: string) => void
}) {
  const lines = buildPriceBreakdown(slots)
  const parts = slots.map((slot) => slot.part ?? null)
  const totalUsd = totalPriceUsd(parts)
  const parsedBudget = parseBudgetUsd(budgetInput)
  const comparison =
    parsedBudget.state === 'set'
      ? compareBudget(
          totalUsd,
          parsedBudget.budgetUsd,
          countUnpricedParts(parts),
        )
      : null
  const budgetMessage =
    parsedBudget.state === 'invalid'
      ? 'Enter a whole-dollar budget, or leave it blank.'
      : comparison
        ? formatBudgetComparison(comparison)
        : null
  const budgetTone =
    parsedBudget.state === 'invalid'
      ? 'warn'
      : comparison?.state === 'over'
        ? 'over'
        : 'ok'

  return (
    <div className="price-summary">
      <p className="total" role="status">{`Total ${formatUsd(totalUsd)}`}</p>
      {onBudgetChange ? (
        <div className="budget-field">
          <label htmlFor="budget">Budget</label>
          <div
            className={`budget-input${parsedBudget.state === 'invalid' ? ' invalid' : ''}`}
          >
            <span aria-hidden="true">$</span>
            <input
              id="budget"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Optional"
              value={budgetInput}
              aria-invalid={parsedBudget.state === 'invalid'}
              aria-describedby={budgetMessage ? 'budget-note' : undefined}
              onChange={(event) => {
                onBudgetChange(event.target.value)
              }}
            />
          </div>
        </div>
      ) : null}
      {budgetMessage ? (
        <p
          id="budget-note"
          className={`budget-note ${budgetTone}`}
          role="status"
        >
          {budgetMessage}
        </p>
      ) : null}
      {lines.length > 0 ? (
        <ul className="breakdown" aria-label="Price breakdown">
          {lines.map((line) => (
            <li key={line.category}>
              <span className="breakdown-part">{line.name}</span>
              <span className="breakdown-price">
                {line.priceUsd == null ? '—' : formatUsd(line.priceUsd)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function CatalogOption({
  id,
  label,
  conflicts,
}: {
  id: string
  label: string
  conflicts: readonly string[]
}) {
  const note = formatIncompatibleOption(conflicts)

  return (
    <option value={id} className={note ? 'incompatible' : undefined}>
      {label}
      {note}
    </option>
  )
}

export default function App() {
  const [build, setBuild] = useState(selectionFromLocation)
  const [budgetInput, setBudgetInput] = useState(budgetFromLocation)
  const [hideIncompatible, setHideIncompatible] = useState(false)
  const [copyNote, setCopyNote] = useState('')
  const [jsonNote, setJsonNote] = useState('')
  const [savedBuilds, setSavedBuilds] = useState(listSavedBuilds)
  const [savedBuildName, setSavedBuildName] = useState('')
  const [savedBuildNote, setSavedBuildNote] = useState('')
  const [renamingSavedBuild, setRenamingSavedBuild] = useState<string | null>(
    null,
  )
  const [renameSavedBuildInput, setRenameSavedBuildInput] = useState('')
  const [duplicatingSavedBuild, setDuplicatingSavedBuild] = useState<
    string | null
  >(null)
  const [duplicateSavedBuildInput, setDuplicateSavedBuildInput] = useState('')
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [undoHistory, setUndoHistory] = useState<BuildSelection[]>([])
  const [redoHistory, setRedoHistory] = useState<BuildSelection[]>([])
  const [compareTarget, setCompareTarget] = useState<CompareTarget | null>(
    null,
  )
  const [checkFilter, setCheckFilter] = useState<CheckFilterMode>(
    defaultCheckFilter,
  )
  const resetButtonRef = useRef<HTMLButtonElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const undoHistoryRef = useRef(undoHistory)
  undoHistoryRef.current = undoHistory
  const redoHistoryRef = useRef(redoHistory)
  redoHistoryRef.current = redoHistory
  const buildRef = useRef(build)
  buildRef.current = build
  const cpu = findPart(cpus, build.cpu)
  const motherboard = findPart(motherboards, build.motherboard)
  const selectedMemory = findPart(memory, build.memory)
  const gpu = build.gpu ? findPart(gpus, build.gpu) : null
  const cooler = build.cooler ? findPart(coolers, build.cooler) : null
  const pcCase = build.case ? findPart(cases, build.case) : null
  const psu = build.psu ? findPart(psus, build.psu) : null
  const drive = build.storage ? findPart(storage, build.storage) : null
  const processorNeedsGraphicsCard =
    cpu != null && checkDisplayOutput(cpu, null).status === 'no-output'
  const showIntegratedGraphicsOption =
    !hideIncompatible || build.gpu === '' || !processorNeedsGraphicsCard
  const selected: SelectedBuild = {
    cpu,
    motherboard,
    memory: selectedMemory,
    gpu,
    cooler,
    case: pcCase,
    psu,
    storage: drive,
  }
  const checks = {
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
  }
  const summary = buildStatusSummary({ cpu, motherboard }, checks)
  const checkItems = classifyCompatibilityChecks({
    ...checks,
    powerLoad: checks.power
      ? psuLoadIndicator(
          checks.power.estimatedDrawWatts,
          psu ? psu.wattage : null,
        )
      : null,
    caseSelected: pcCase != null,
    driveSelected: drive != null,
  })
  const visibleChecks = filterCompatibilityChecks(checkItems, checkFilter)
  const socketPrompt = missingPartPrompt(
    [
      { name: 'CPU', selected: cpu != null },
      { name: 'motherboard', selected: motherboard != null },
    ],
    'the socket',
  )
  const chipsetPrompt = missingPartPrompt(
    [
      { name: 'CPU', selected: cpu != null },
      { name: 'motherboard', selected: motherboard != null },
    ],
    'chipset support',
  )
  const coolerSocketPrompt = missingPartPrompt(
    [{ name: 'CPU', selected: cpu != null }],
    'the cooler socket',
  )
  const coolerTdpPrompt = missingPartPrompt(
    [{ name: 'CPU', selected: cpu != null }],
    'the cooler rating',
  )
  const memoryTypePrompt = missingPartPrompt(
    [
      { name: 'motherboard', selected: motherboard != null },
      { name: 'memory kit', selected: selectedMemory != null },
    ],
    'the memory type',
  )
  const memoryCapacityPrompt = missingPartPrompt(
    [
      { name: 'motherboard', selected: motherboard != null },
      { name: 'memory kit', selected: selectedMemory != null },
    ],
    'the memory capacity',
  )
  const memorySpeedPrompt = missingPartPrompt(
    [
      { name: 'CPU', selected: cpu != null },
      { name: 'motherboard', selected: motherboard != null },
      { name: 'memory kit', selected: selectedMemory != null },
    ],
    'the memory speed',
  )
  const powerPrompt = missingPartPrompt(
    [{ name: 'CPU', selected: cpu != null }],
    'the power supply',
  )
  const displayPrompt = missingPartPrompt(
    [{ name: 'CPU', selected: cpu != null }],
    'display output',
  )
  const formFactorPrompt = missingPartPrompt(
    [{ name: 'motherboard', selected: motherboard != null }],
    'the motherboard form factor',
  )
  const storagePrompt = missingPartPrompt(
    [{ name: 'motherboard', selected: motherboard != null }],
    'the drive interface',
  )
  const gpuPciePrompt = missingPartPrompt(
    [{ name: 'motherboard', selected: motherboard != null }],
    'the graphics card PCIe generation',
  )
  const priceSlots: PriceBreakdownSlot[] = [
    { category: 'CPU', part: cpu },
    { category: 'Motherboard', part: motherboard },
    { category: 'Memory', part: selectedMemory },
    { category: 'Graphics card', part: gpu },
    { category: 'CPU cooler', part: cooler },
    { category: 'Case', part: pcCase },
    { category: 'Power supply', part: psu },
    { category: 'Storage', part: drive },
  ]
  const compared = comparisonSelection(compareTarget, savedBuilds)
  const comparison = compared ? compareBuilds(build, compared.selection) : null

  useEffect(() => {
    if (!confirmingReset) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setConfirmingReset(false)
      resetButtonRef.current?.focus()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [confirmingReset])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const action = undoRedoActionFromKey(event)
      if (!action) return

      if (action === 'undo') {
        const undone = undoLastPartChange(undoHistoryRef.current)
        if (!undone) return

        event.preventDefault()
        setCopyNote('')
        setJsonNote('')
        setSavedBuildNote('')
        setConfirmingReset(false)
        setRedoHistory((redo) =>
          rememberUndoneChange(redo, buildRef.current),
        )
        setUndoHistory(undone.history)
        setBuild(undone.selection)
        return
      }

      const redone = redoLastPartChange(redoHistoryRef.current)
      if (!redone) return

      event.preventDefault()
      setCopyNote('')
      setJsonNote('')
      setSavedBuildNote('')
      setConfirmingReset(false)
      setUndoHistory((history) =>
        rememberPartChange(history, buildRef.current, redone.selection),
      )
      setRedoHistory(redone.redo)
      setBuild(redone.selection)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    const encoded = encodePlannerQuery(build, sharedBudgetUsd(budgetInput))
    const nextSearch = encoded ? `?${encoded}` : ''
    if (window.location.search === nextSearch && window.location.hash === '') {
      return
    }
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${nextSearch}`,
    )
  }, [build, budgetInput])

  function rememberCurrentParts(next: BuildSelection) {
    const current = buildRef.current
    setUndoHistory((history) => rememberPartChange(history, current, next))
    if (!selectionsEqual(current, next)) setRedoHistory([])
  }

  function update(slot: keyof BuildSelection, value: string) {
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    const current = buildRef.current
    if (current[slot] === value) return

    const next = { ...current, [slot]: value }
    rememberCurrentParts(next)
    setBuild(next)
  }

  function undoPartChange() {
    const undone = undoLastPartChange(undoHistoryRef.current)
    if (!undone) return

    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    setRedoHistory((redo) => rememberUndoneChange(redo, buildRef.current))
    setUndoHistory(undone.history)
    setBuild(undone.selection)
  }

  function redoPartChange() {
    const redone = redoLastPartChange(redoHistoryRef.current)
    if (!redone) return

    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    setUndoHistory((history) =>
      rememberPartChange(history, buildRef.current, redone.selection),
    )
    setRedoHistory(redone.redo)
    setBuild(redone.selection)
  }

  function copyPartsList() {
    setJsonNote('')
    const text = formatBuildAsText(priceSlots, summary.text)
    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      setCopyNote('Could not copy the parts list')
      return
    }

    void writeText.call(navigator.clipboard, text).then(
      () => {
        setCopyNote('Copied')
      },
      () => {
        setCopyNote('Could not copy the parts list')
      },
    )
  }

  function copyMarkdownPartsList() {
    setJsonNote('')
    const text = formatBuildAsMarkdown(priceSlots, summary.text, {
      budgetUsd: sharedBudgetUsd(budgetInput),
      estimatedWattage: cpu
        ? checkPowerSupply(cpu, gpu, psu).estimatedDrawWatts
        : null,
    })
    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      setCopyNote('Could not copy the Markdown parts list')
      return
    }

    void writeText.call(navigator.clipboard, text).then(
      () => {
        setCopyNote('Copied')
      },
      () => {
        setCopyNote('Could not copy the Markdown parts list')
      },
    )
  }

  function updateBudget(value: string) {
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    setBudgetInput(value)
  }

  function askReset() {
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(true)
  }

  function cancelReset() {
    setConfirmingReset(false)
    resetButtonRef.current?.focus()
  }

  function applyReset() {
    const cleared = resetBuild()
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    rememberCurrentParts(cleared.selection)
    setBuild(cleared.selection)
    setBudgetInput(cleared.budgetInput)
    resetButtonRef.current?.focus()
  }

  function applyPreset(preset: StarterBuild) {
    const next = { ...preset.selection }
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    rememberCurrentParts(next)
    setBuild(next)
    setBudgetInput(preset.budgetUsd == null ? '' : String(preset.budgetUsd))
  }

  function applySavedBuild(saved: SavedBuild) {
    const next = selectionFromSaved(saved)
    setCopyNote('')
    setJsonNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    rememberCurrentParts(next)
    setBuild(next)
    setBudgetInput(saved.budgetUsd == null ? '' : String(saved.budgetUsd))
  }

  function saveCurrentBuild() {
    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    const parsedBudget = parseBudgetUsd(budgetInput)
    const result = saveBuild(
      savedBuildName,
      build,
      parsedBudget.state === 'set' ? parsedBudget.budgetUsd : null,
    )
    if (!result.ok) {
      if (result.reason === 'empty-name') {
        setSavedBuildNote('Enter a name to save this build.')
      } else if (result.reason === 'empty-build') {
        setSavedBuildNote('Select at least one part to save this build.')
      } else {
        setSavedBuildNote('Could not save this build.')
      }
      return
    }

    setSavedBuilds(result.builds)
    setSavedBuildName('')
    setSavedBuildNote(`Saved ${result.build.name}`)
    setRenamingSavedBuild(null)
    setRenameSavedBuildInput('')
    setDuplicatingSavedBuild(null)
    setDuplicateSavedBuildInput('')
  }

  function removeSavedBuild(saved: SavedBuild) {
    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    setSavedBuilds(deleteSavedBuild(saved.name))
    setSavedBuildNote(`Deleted ${saved.name}`)
    if (renamingSavedBuild === saved.name) {
      setRenamingSavedBuild(null)
      setRenameSavedBuildInput('')
    }
    if (duplicatingSavedBuild === saved.name) {
      setDuplicatingSavedBuild(null)
      setDuplicateSavedBuildInput('')
    }
    setCompareTarget((current) => {
      if (current?.kind === 'saved' && current.name === saved.name) return null
      return current
    })
  }

  function startRenameSavedBuild(saved: SavedBuild) {
    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    setSavedBuildNote('')
    setDuplicatingSavedBuild(null)
    setDuplicateSavedBuildInput('')
    setRenamingSavedBuild(saved.name)
    setRenameSavedBuildInput(saved.name)
  }

  function cancelRenameSavedBuild() {
    setRenamingSavedBuild(null)
    setRenameSavedBuildInput('')
    setSavedBuildNote('')
  }

  function applyRenameSavedBuild() {
    if (!renamingSavedBuild) return

    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    const previousName = renamingSavedBuild
    const result = renameSavedBuild(previousName, renameSavedBuildInput)
    if (!result.ok) {
      if (result.reason === 'empty-name') {
        setSavedBuildNote('Enter a name to rename this build.')
      } else if (result.reason === 'duplicate-name') {
        setSavedBuildNote('A saved build already uses that name.')
      } else if (result.reason === 'missing') {
        setSavedBuilds(listSavedBuilds())
        setRenamingSavedBuild(null)
        setRenameSavedBuildInput('')
        setSavedBuildNote('That saved build is no longer available.')
      } else {
        setSavedBuildNote('Could not rename this build.')
      }
      return
    }

    setSavedBuilds(result.builds)
    setRenamingSavedBuild(null)
    setRenameSavedBuildInput('')
    if (result.build.name === previousName) {
      setSavedBuildNote('')
      return
    }

    setSavedBuildNote(`Renamed ${previousName} to ${result.build.name}`)
    setCompareTarget((current) => {
      if (current?.kind === 'saved' && current.name === previousName) {
        return { kind: 'saved', name: result.build.name }
      }
      return current
    })
  }

  function startDuplicateSavedBuild(saved: SavedBuild) {
    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    setSavedBuildNote('')
    setRenamingSavedBuild(null)
    setRenameSavedBuildInput('')
    setDuplicatingSavedBuild(saved.name)
    setDuplicateSavedBuildInput(suggestedDuplicateName(saved.name))
  }

  function cancelDuplicateSavedBuild() {
    setDuplicatingSavedBuild(null)
    setDuplicateSavedBuildInput('')
    setSavedBuildNote('')
  }

  function applyDuplicateSavedBuild() {
    if (!duplicatingSavedBuild) return

    setCopyNote('')
    setJsonNote('')
    setConfirmingReset(false)
    const sourceName = duplicatingSavedBuild
    const result = duplicateSavedBuild(sourceName, duplicateSavedBuildInput)
    if (!result.ok) {
      if (result.reason === 'empty-name') {
        setSavedBuildNote('Enter a name to duplicate this build.')
      } else if (result.reason === 'duplicate-name') {
        setSavedBuildNote('A saved build already uses that name.')
      } else if (result.reason === 'missing') {
        setSavedBuilds(listSavedBuilds())
        setDuplicatingSavedBuild(null)
        setDuplicateSavedBuildInput('')
        setSavedBuildNote('That saved build is no longer available.')
      } else {
        setSavedBuildNote('Could not duplicate this build.')
      }
      return
    }

    setSavedBuilds(result.builds)
    setDuplicatingSavedBuild(null)
    setDuplicateSavedBuildInput('')
    setSavedBuildNote(`Duplicated ${sourceName} as ${result.build.name}`)
  }

  function copyLink() {
    setJsonNote('')
    const encoded = encodePlannerQuery(build, sharedBudgetUsd(budgetInput))
    const url = new URL(window.location.href)
    url.search = encoded
    url.hash = ''
    window.history.replaceState(null, '', `${url.pathname}${url.search}`)

    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      setCopyNote('Could not copy the link')
      return
    }

    void writeText.call(navigator.clipboard, url.toString()).then(
      () => {
        setCopyNote('Link copied')
      },
      () => {
        setCopyNote('Could not copy the link')
      },
    )
  }

  function exportBuildJson() {
    setCopyNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    try {
      downloadJsonFile(
        'pc-build.json',
        serializeBuildJson(build, sharedBudgetUsd(budgetInput)),
      )
      setJsonNote('Exported JSON')
    } catch {
      setJsonNote('Could not export this build as JSON.')
    }
  }

  async function importBuildJson(file: File | undefined) {
    setCopyNote('')
    setSavedBuildNote('')
    setConfirmingReset(false)
    if (!file) {
      setJsonNote('')
      return
    }

    try {
      const text = await readFileText(file)
      const result = parseBuildJson(text, buildCatalog)
      if (!result.ok) {
        setJsonNote(result.error)
        return
      }

      rememberCurrentParts(result.selection)
      setBuild(result.selection)
      setBudgetInput(result.budgetUsd == null ? '' : String(result.budgetUsd))
      setJsonNote('Imported JSON')
    } catch {
      setJsonNote('Could not read that JSON file.')
    } finally {
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  return (
    <main className={comparison ? 'page is-comparing' : 'page'}>
      <header className="masthead">
        <p className="eyebrow">Parts desk</p>
        <h1>PC Build Planner</h1>
        <p className="lede">
          Choose a processor, a motherboard, memory, a graphics card, a CPU
          cooler, a case, a power supply, and storage. Starter builds fill
          those lists and a suggested budget in one click. The planner checks that
          the CPU socket matches the board, that the motherboard chipset
          supports the processor generation, that the memory type matches
          the board, that the memory
          kit fits the board's slots and capacity, that a kit faster than
          the motherboard or the processor supports will run at the lower
          speed, that the cooler supports the processor socket and is rated
          for its TDP, that a memory kit taller than an air cooler's RAM
          clearance may not fit under the fan, that the supply
          covers the estimated draw, shows that estimate as a percentage of
          the supply, shows the recommended minimum wattage with 25%
          headroom, and covers the graphics card's power connectors, that
          the case supports
          the motherboard and the power supply form factor, that the power
          supply is no longer than the case allows, that a front
          USB-C port on the case connects to an internal USB-C header on the
          motherboard, that the case's front USB-A ports have enough USB 3.2
          Gen 1 headers on the motherboard, that the fans included with the case fit the
          motherboard's chassis fan headers, that the cooler
          and graphics card fit the case, that the graphics card is no wider
          than the case's expansion slots, that a graphics card newer than
          the motherboard's primary x16 slot still runs at the slower link,
          that a liquid cooler's radiator
          fits the case, that the motherboard supports the drive
          interface, that SATA drives fit the motherboard's SATA ports,
          including ports an occupied M.2 slot disables, that an NVMe drive
          newer than the motherboard's M.2
          slots still runs at the slower speed, that 2.5" and 3.5" drives
          fit the case's drive bays,
          and that the processor or a graphics card can drive a
          display. Compare with... puts the current build beside a
          starter build or a saved build, with the part, price, wattage,
          and compatibility differences. A line at the top of the build counts any
          compatibility issues. A kit that is only faster than the supported
          memory speed stays a warning, and so does a load above 80% of the
          supply, a front USB-C port whose motherboard has no internal
          header, a front USB-A port whose motherboard is short a USB 3.2
          Gen 1 header, a graphics card newer than the motherboard's primary
          x16 slot, an NVMe drive newer than the motherboard's M.2
          slots, a case that includes more fans than the motherboard
          has chassis fan headers, a memory kit taller than an air
          cooler's RAM clearance, an occupied M.2 slot that disables SATA
          ports while the selected drives still fit, and a processor the
          chipset supports only after a BIOS update. Options that conflict with the parts already
          chosen are marked in each list and can still be selected. Hide
          incompatible parts, off until it is checked, removes those marked
          options from each list and keeps the selected part visible when it
          already conflicts. Sample
          prices for the selected parts are listed and totaled below. An
          optional budget shows how much of it the build uses, what is left,
          or how far over it is. Copy
          parts list copies those parts, the total, and the build status as
          plain text. Copy as Markdown copies the same build as a Markdown
          table, with the budget and estimated wattage when those apply. Export
          JSON downloads the current parts and optional budget, and Import
          JSON loads a chosen file back into the planner. Reset
          build clears every selected part and the optional
          budget after a confirmation. A named build can be saved in this
          browser, loaded later, renamed, and duplicated. Undo last part change puts the previous
          parts back, including after a starter, a saved build, a JSON
          import, or a reset. Redo last part change puts an undone
          selection back until a new part change clears it. The budget
          stays as it is. The address bar keeps a link to this build, and
          an empty build stays empty when that link is opened again.
        </p>
      </header>

      <section className="panel" aria-labelledby="build-heading">
        <div className="panel-heading">
          <h2 id="build-heading">Build</h2>
          <div className="heading-actions">
            <button type="button" className="copy-link" onClick={copyPartsList}>
              Copy parts list
            </button>
            <button
              type="button"
              className="copy-link"
              onClick={copyMarkdownPartsList}
            >
              Copy as Markdown
            </button>
            <button type="button" className="copy-link" onClick={copyLink}>
              Copy link
            </button>
            <button
              type="button"
              className="copy-link"
              onClick={exportBuildJson}
            >
              Export JSON
            </button>
            <button
              type="button"
              className="copy-link"
              onClick={() => {
                importInputRef.current?.click()
              }}
            >
              Import JSON
            </button>
            <input
              ref={importInputRef}
              className="visually-hidden"
              type="file"
              accept="application/json,.json"
              aria-label="JSON build file"
              onChange={(event) => {
                void importBuildJson(event.target.files?.[0])
              }}
            />
            <button
              type="button"
              className="copy-link undo-part"
              disabled={undoHistory.length === 0}
              title={undoShortcutTitle}
              aria-keyshortcuts={undoAriaKeyshortcuts}
              onClick={undoPartChange}
            >
              Undo last part change
            </button>
            <button
              type="button"
              className="copy-link redo-part"
              disabled={redoHistory.length === 0}
              title={redoShortcutTitle}
              aria-keyshortcuts={redoAriaKeyshortcuts}
              onClick={redoPartChange}
            >
              Redo last part change
            </button>
            <button
              type="button"
              className="copy-link reset-build"
              ref={resetButtonRef}
              aria-expanded={confirmingReset}
              aria-controls={confirmingReset ? 'reset-confirm' : undefined}
              onClick={askReset}
            >
              Reset build
            </button>
          </div>
        </div>
        {copyNote ? (
          <p className="copy-note" role="status">
            {copyNote}
          </p>
        ) : null}
        {jsonNote ? (
          <p className="copy-note" role="status">
            {jsonNote}
          </p>
        ) : null}
        {confirmingReset ? (
          <div
            id="reset-confirm"
            className="reset-confirm"
            role="group"
            aria-labelledby="reset-confirm-text"
          >
            <p id="reset-confirm-text">
              Reset this build? This clears every part and the budget.
            </p>
            <button type="button" className="confirm-reset" onClick={applyReset}>
              Reset
            </button>
            <button type="button" className="cancel-reset" onClick={cancelReset}>
              Cancel
            </button>
          </div>
        ) : null}
        <StarterBuilds build={build} onSelect={applyPreset} />
        <SavedBuilds
          builds={savedBuilds}
          name={savedBuildName}
          note={savedBuildNote}
          canSave={!isEmptyBuild(build)}
          renamingName={renamingSavedBuild}
          renameInput={renameSavedBuildInput}
          duplicatingName={duplicatingSavedBuild}
          duplicateInput={duplicateSavedBuildInput}
          onNameChange={(value) => {
            setSavedBuildName(value)
            setSavedBuildNote('')
          }}
          onSave={saveCurrentBuild}
          onLoad={applySavedBuild}
          onDelete={removeSavedBuild}
          onStartRename={startRenameSavedBuild}
          onRenameInputChange={(value) => {
            setRenameSavedBuildInput(value)
            setSavedBuildNote('')
          }}
          onRename={applyRenameSavedBuild}
          onCancelRename={cancelRenameSavedBuild}
          onStartDuplicate={startDuplicateSavedBuild}
          onDuplicateInputChange={(value) => {
            setDuplicateSavedBuildInput(value)
            setSavedBuildNote('')
          }}
          onDuplicate={applyDuplicateSavedBuild}
          onCancelDuplicate={cancelDuplicateSavedBuild}
        />
        <CompareBuilds
          savedBuilds={savedBuilds}
          target={compared ? compareTarget : null}
          comparison={comparison}
          comparisonLabel={compared?.label ?? ''}
          onTargetChange={setCompareTarget}
        />
        <BuildSummary summary={summary} />
        <label className="hide-incompatible">
          <input
            type="checkbox"
            checked={hideIncompatible}
            onChange={(event) => {
              setHideIncompatible(event.target.checked)
            }}
          />
          Hide incompatible parts
        </label>
        <div className="fields">
          <div className="field">
            <label htmlFor="cpu">CPU</label>
            <select
              id="cpu"
              value={build.cpu}
              onChange={(event) => {
                update('cpu', event.target.value)
              }}
            >
              <option value="">No CPU</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'cpu',
                  cpus,
                  selected,
                  build.cpu,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${part.socket}${generationLabel(part.generation)} · ${part.integratedGraphics ? 'integrated graphics' : 'no integrated graphics'}${memorySpeedLabel(part.maxMemorySpeedMt)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('cpu', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="motherboard">Motherboard</label>
            <select
              id="motherboard"
              value={build.motherboard}
              onChange={(event) => {
                update('motherboard', event.target.value)
              }}
            >
              <option value="">No motherboard</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'motherboard',
                  motherboards,
                  selected,
                  build.motherboard,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${part.socket}${chipsetLabel(part.chipset)} · ${part.memoryType} · ${part.formFactor}${x16PcieLabel(part.x16PcieGen)} · ${formatDimmSlots(part.dimmSlots)} · ${part.maxMemoryGb}GB${memorySpeedLabel(part.maxMemorySpeedMt)} · ${part.m2Slots} M.2${pcieGenerationLabel(part.m2PcieGen)} · ${sataPortOptionLabel(part.sataPorts, part.m2DisablesSataPorts)} · ${frontUsbCHeaderLabel(part.frontUsbCHeader)} · ${formatUsb32Gen1Headers(part.usb32Gen1Headers)} · ${formatFanHeaders(part.fanHeaders)}${cpuPowerOptionLabel(part.cpuPower)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={
                    checkPartOption('motherboard', part, selected).conflicts
                  }
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="memory">Memory</label>
            <select
              id="memory"
              value={build.memory}
              onChange={(event) => {
                update('memory', event.target.value)
              }}
            >
              <option value="">No memory</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'memory',
                  memory,
                  selected,
                  build.memory,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${part.memoryType}${memorySpeedLabel(part.speedMt)} · ${formatModuleCount(part.modules)} · ${part.capacityGb}GB${moduleHeightLabel(part.heightMm)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('memory', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gpu">Graphics card</label>
            <select
              id="gpu"
              value={build.gpu}
              onChange={(event) => {
                update('gpu', event.target.value)
              }}
            >
              {showIntegratedGraphicsOption ? (
                <option
                  value=""
                  className={
                    processorNeedsGraphicsCard ? 'incompatible' : undefined
                  }
                >
                  Integrated graphics
                  {formatIncompatibleOption(
                    processorNeedsGraphicsCard
                      ? ['processor has no integrated graphics']
                      : [],
                  )}
                </option>
              ) : null}
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'gpu',
                  gpus,
                  selected,
                  build.gpu,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${part.boardPowerWatts}W · ${formatRequiredPowerConnectors(part.powerConnectors)} · ${part.lengthMm}mm · ${formatSlotWidth(part.slotWidth)}${pcieGenerationLabel(part.pcieGen)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('gpu', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cooler">CPU cooler</label>
            <select
              id="cooler"
              value={build.cooler}
              onChange={(event) => {
                update('cooler', event.target.value)
              }}
            >
              <option value="">No CPU cooler</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'cooler',
                  coolers,
                  selected,
                  build.cooler,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${formatSocketList(part.sockets)} · ${part.heightMm}mm${ramClearanceLabel(part)}${part.cooling === 'liquid' && part.radiatorMm ? ` · ${part.radiatorMm}mm radiator` : ''}${typeof part.ratedTdpWatts === 'number' ? ` · ${part.ratedTdpWatts}W` : ''} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('cooler', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="case">Case</label>
            <select
              id="case"
              value={build.case}
              onChange={(event) => {
                update('case', event.target.value)
              }}
            >
              <option value="">No case</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'case',
                  cases,
                  selected,
                  build.case,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${formatFormFactorList(part.supportedFormFactors)} · ${formatPsuFormFactorList(part.supportedPsuFormFactors)} PSU${maxPsuLengthLabel(part.maxPsuLengthMm)} · ${formatRadiatorList(part.supportedRadiatorsMm)} radiator · ${part.maxGpuLengthMm}mm GPU · ${part.maxCoolerHeightMm}mm cooler · ${formatDriveBayCount(part.bays25, '2.5"')} · ${formatDriveBayCount(part.bays35, '3.5"')} · ${formatExpansionSlots(part.expansionSlots)} · ${frontUsbCPortLabel(part.frontUsbC)} · ${formatUsb32Gen1Headers(part.frontUsbAHeaders)} · ${formatIncludedFans(part.includedFans)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('case', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="psu">Power supply</label>
            <select
              id="psu"
              value={build.psu}
              onChange={(event) => {
                update('psu', event.target.value)
              }}
            >
              <option value="">No power supply</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'psu',
                  psus,
                  selected,
                  build.psu,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${part.wattage}W · ${part.formFactor}${psuLengthLabel(part.lengthMm)} · ${formatSuppliedPowerConnectors(part.powerConnectors)}${epsCableLabel(part.epsCables)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('psu', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="storage">Storage</label>
            <select
              id="storage"
              value={build.storage}
              onChange={(event) => {
                update('storage', event.target.value)
              }}
            >
              <option value="">No storage</option>
              {sortPartOptionsByPrice(
                filterPartOptions(
                  'storage',
                  storage,
                  selected,
                  build.storage,
                  hideIncompatible,
                ),
              ).map((part) => (
                <CatalogOption
                  key={part.id}
                  id={part.id}
                  label={`${part.name} · ${driveInterfaceLabel(part)} · ${formatUsd(part.priceUsd)}`}
                  conflicts={checkPartOption('storage', part, selected).conflicts}
                />
              ))}
            </select>
          </div>
        </div>
        <PriceBreakdown
          slots={priceSlots}
          budgetInput={budgetInput}
          onBudgetChange={updateBudget}
        />
        <CheckFilter
          mode={checkFilter}
          items={checkItems}
          onModeChange={setCheckFilter}
        />
        {checkFilter === 'attention' && visibleChecks.length === 0 ? (
          <p className="check-filter-empty" role="status">
            {emptyAttentionMessage}
          </p>
        ) : null}
        <FilteredCheck id="socket" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(
            socketPrompt,
            cpu && motherboard ? { cpu, motherboard } : null,
            (parts) => (
              <SocketStatus cpu={parts.cpu} motherboard={parts.motherboard} />
            ),
          )}
        </FilteredCheck>
        <FilteredCheck id="chipset" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(
            chipsetPrompt,
            cpu && motherboard ? { cpu, motherboard } : null,
            (parts) => (
              <ChipsetStatus cpu={parts.cpu} motherboard={parts.motherboard} />
            ),
          )}
        </FilteredCheck>
        <FilteredCheck id="coolerSocket" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(coolerSocketPrompt, cpu, (part) => (
            <CoolerSocketStatus cooler={cooler} cpu={part} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="coolerTdp" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(coolerTdpPrompt, cpu, (part) => (
            <CoolerTdpStatus cooler={cooler} cpu={part} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="memory" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(
            memoryTypePrompt,
            selectedMemory && motherboard
              ? { memory: selectedMemory, motherboard }
              : null,
            (parts) => (
              <MemoryStatus
                memory={parts.memory}
                motherboard={parts.motherboard}
              />
            ),
          )}
        </FilteredCheck>
        <FilteredCheck id="memoryCapacity" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(
            memoryCapacityPrompt,
            selectedMemory && motherboard
              ? { memory: selectedMemory, motherboard }
              : null,
            (parts) => (
              <MemoryCapacityStatus
                memory={parts.memory}
                motherboard={parts.motherboard}
              />
            ),
          )}
        </FilteredCheck>
        <FilteredCheck id="memorySpeed" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(
            memorySpeedPrompt,
            selectedMemory && motherboard && cpu
              ? { memory: selectedMemory, motherboard, cpu }
              : null,
            (parts) => (
              <MemorySpeedStatus
                memory={parts.memory}
                motherboard={parts.motherboard}
                cpu={parts.cpu}
              />
            ),
          )}
        </FilteredCheck>
        <FilteredCheck id="ramClearance" items={checkItems} mode={checkFilter}>
          <RamClearanceStatus memory={selectedMemory} cooler={cooler} />
        </FilteredCheck>
        <FilteredCheck id="power" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(powerPrompt, cpu, (part) => (
            <PowerSupplyStatus cpu={part} gpu={gpu} psu={psu} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="gpuConnectors" items={checkItems} mode={checkFilter}>
          <GpuConnectorStatus gpu={gpu} psu={psu} />
        </FilteredCheck>
        <FilteredCheck id="cpuPower" items={checkItems} mode={checkFilter}>
          <CpuPowerStatus motherboard={motherboard} psu={psu} />
        </FilteredCheck>
        <FilteredCheck id="displayOutput" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(displayPrompt, cpu, (part) => (
            <DisplayOutputStatus cpu={part} gpu={gpu} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="formFactor" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(formFactorPrompt, motherboard, (part) => (
            <FormFactorStatus motherboard={part} pcCase={pcCase} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="frontUsbC" items={checkItems} mode={checkFilter}>
          <FrontUsbCStatus motherboard={motherboard} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="frontUsbA" items={checkItems} mode={checkFilter}>
          <FrontUsbAStatus motherboard={motherboard} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="fanHeaders" items={checkItems} mode={checkFilter}>
          <FanHeaderStatus motherboard={motherboard} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="psuFormFactor" items={checkItems} mode={checkFilter}>
          <PsuFormFactorStatus psu={psu} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="psuLength" items={checkItems} mode={checkFilter}>
          <PsuLengthStatus psu={psu} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="clearance" items={checkItems} mode={checkFilter}>
          <ClearanceStatus pcCase={pcCase} gpu={gpu} cooler={cooler} />
        </FilteredCheck>
        <FilteredCheck id="gpuSlotWidth" items={checkItems} mode={checkFilter}>
          <GpuSlotWidthStatus gpu={gpu} pcCase={pcCase} />
        </FilteredCheck>
        <FilteredCheck id="gpuPcie" items={checkItems} mode={checkFilter}>
          {checkedOrMissing(gpuPciePrompt, motherboard, (part) => (
            <GpuPcieStatus gpu={gpu} motherboard={part} />
          ))}
        </FilteredCheck>
        <FilteredCheck id="radiator" items={checkItems} mode={checkFilter}>
          <RadiatorStatus cooler={cooler} pcCase={pcCase} />
        </FilteredCheck>
        {storagePrompt || !motherboard ? (
          checkFilter === 'all' ? (
            checkedOrMissing(storagePrompt, motherboard, () => null)
          ) : null
        ) : (
          <>
            <FilteredCheck id="storage" items={checkItems} mode={checkFilter}>
              <StorageStatus drive={drive} motherboard={motherboard} />
            </FilteredCheck>
            <FilteredCheck id="sataPorts" items={checkItems} mode={checkFilter}>
              <SataPortStatus drive={drive} motherboard={motherboard} />
            </FilteredCheck>
            <FilteredCheck id="nvmePcie" items={checkItems} mode={checkFilter}>
              <NvmePcieStatus drive={drive} motherboard={motherboard} />
            </FilteredCheck>
          </>
        )}
        <FilteredCheck id="driveBays" items={checkItems} mode={checkFilter}>
          <DriveBayStatus drive={drive} pcCase={pcCase} />
        </FilteredCheck>
      </section>
    </main>
  )
}
