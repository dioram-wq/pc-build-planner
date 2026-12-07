import { emptyBuild, type BuildSelection } from './share/buildUrl.ts'

export type ResetBuild = {
  selection: BuildSelection
  budgetInput: string
}

// Every slot empty, and no budget. The share link records this separately
// from "no link", which still opens the starter build.
export function resetBuild(): ResetBuild {
  return {
    selection: emptyBuild(),
    budgetInput: '',
  }
}

export type MissingPartPrompt = {
  heading: string
  detail: string
}

// One line for a check whose parts are not selected yet. Names stay in the
// order they are given, so the sentence matches the form.
export function missingPartPrompt(
  parts: readonly { name: string; selected: boolean }[],
  check: string,
): MissingPartPrompt | null {
  const names = parts.filter((part) => !part.selected).map((part) => part.name)
  if (names.length === 0) return null

  if (names.length === 1) {
    const name = names[0]
    return {
      heading: `No ${name} selected.`,
      detail: `Select a ${name} to check ${check}.`,
    }
  }

  const headingNames =
    names.length === 2
      ? `${names[0]} or ${names[1]}`
      : `${names.slice(0, -1).join(', ')}, or ${names[names.length - 1]}`

  return {
    heading: `No ${headingNames} selected.`,
    detail: `Select a ${names.join(' and a ')} to check ${check}.`,
  }
}
