import type { BuildSelection } from './share/buildUrl.ts'

// A curated parts list. `budgetUsd` is a whole-dollar suggestion the share
// link can store. Null clears the budget field, the same empty value
// `resetBuild` writes.
export type StarterBuild = {
  id: string
  label: string
  description: string
  selection: BuildSelection
  budgetUsd: number | null
}

export const starterBuilds: readonly StarterBuild[] = [
  {
    id: 'budget-1080p',
    label: 'Budget 1080p',
    description:
      'Ryzen 7 5800X, RTX 4060, and DDR4-3200 in an NZXT H510.',
    selection: {
      cpu: 'cpu-5800x',
      motherboard: 'board-b550',
      memory: 'mem-ddr4-3200',
      gpu: 'gpu-4060',
      cooler: 'cooler-pa120',
      case: 'case-h510',
      psu: 'psu-550',
      storage: 'drive-sn770',
    },
    budgetUsd: 1000,
  },
  {
    id: 'midrange-1440p',
    label: 'Mid-Range 1440p',
    description:
      'Ryzen 7 5800X, RTX 4070, and a 2TB SSD in a Lancool 216.',
    selection: {
      cpu: 'cpu-5800x',
      motherboard: 'board-b550',
      memory: 'mem-ddr4-3200',
      gpu: 'gpu-4070',
      cooler: 'cooler-pa120',
      case: 'case-lancool',
      psu: 'psu-650',
      storage: 'drive-990pro',
    },
    budgetUsd: 1500,
  },
  {
    id: 'compact-1440p',
    label: 'Compact 1440p',
    description:
      'Core Ultra 7 265K and an RTX 5070 in an NZXT H510 with a 240mm liquid cooler.',
    selection: {
      cpu: 'cpu-265k',
      motherboard: 'board-z890',
      memory: 'mem-ddr5-6000',
      gpu: 'gpu-5070',
      cooler: 'cooler-lf240',
      case: 'case-h510',
      psu: 'psu-750',
      storage: 'drive-990pro',
    },
    budgetUsd: 2000,
  },
  {
    id: 'high-end-4k',
    label: 'High-End 4K',
    description:
      'Core Ultra 7 265K, RTX 4090, and a 360mm liquid cooler in a North.',
    selection: {
      cpu: 'cpu-265k',
      motherboard: 'board-z890',
      memory: 'mem-ddr5-6000',
      gpu: 'gpu-4090',
      cooler: 'cooler-lf360',
      case: 'case-north',
      psu: 'psu-1000',
      storage: 'drive-t705',
    },
    budgetUsd: 3500,
  },
]
