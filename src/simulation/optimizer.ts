import { SimConfig, SimResult, AidStationConfig } from '@/types/simulation'
import { rand } from '@/utils/math'
import { runSimulation } from './engine'

export interface OptimizeConfig {
  iterations?: number
  onProgress?: (current: number, total: number, best: SimResult | null) => void
}

const WAVE_COUNTS = [5, 6, 7, 8, 10]
const WAVE_INTERVALS = [120, 180, 240, 300, 360]
const AID_CAPACITIES = [150, 200, 250, 300]

function score(result: SimResult): number {
  return result.summary.maxDensity * 0.6 + result.summary.maxQueue * 0.3 + result.summary.dnfCount * 0.1
}

function deepCloneConfig(config: SimConfig): SimConfig {
  return {
    ...config,
    bottlenecks: config.bottlenecks.map((b) => ({ ...b })),
    aidStations: config.aidStations.map((a) => ({ ...a })),
  }
}

function randomAidStations(base: AidStationConfig[]): AidStationConfig[] {
  return base.map((a) => ({
    ...a,
    capacityPerSec: AID_CAPACITIES[Math.floor(rand() * AID_CAPACITIES.length)],
  }))
}

export async function optimizeConfig(baseConfig: SimConfig, options?: OptimizeConfig): Promise<SimConfig> {
  const maxIterations = Math.min(options?.iterations ?? 500, 2000)
  const onProgress = options?.onProgress

  let bestConfig: SimConfig = deepCloneConfig(baseConfig)
  let bestScore = Infinity
  let bestResult: SimResult | null = null
  let currentIter = 0

  const gridConfigs: SimConfig[] = []
  for (const waveCount of WAVE_COUNTS) {
    for (const waveIntervalSec of WAVE_INTERVALS) {
      const cfg = deepCloneConfig(baseConfig)
      cfg.waveCount = waveCount
      cfg.waveIntervalSec = waveIntervalSec
      gridConfigs.push(cfg)
    }
  }

  const aidRandomConfigs: SimConfig[] = []
  for (let i = 0; i < 20; i++) {
    const cfg = deepCloneConfig(baseConfig)
    cfg.aidStations = randomAidStations(baseConfig.aidStations)
    aidRandomConfigs.push(cfg)
  }

  const allConfigs = [...gridConfigs, ...aidRandomConfigs]
  while (allConfigs.length < maxIterations) {
    const cfg = deepCloneConfig(baseConfig)
    cfg.waveCount = WAVE_COUNTS[Math.floor(rand() * WAVE_COUNTS.length)]
    cfg.waveIntervalSec = WAVE_INTERVALS[Math.floor(rand() * WAVE_INTERVALS.length)]
    cfg.aidStations = randomAidStations(baseConfig.aidStations)
    allConfigs.push(cfg)
  }

  const totalIterations = Math.min(allConfigs.length, maxIterations)
  for (let i = 0; i < totalIterations; i++) {
    const config = allConfigs[i]
    const result = await runSimulation(config)
    const s = score(result)

    if (s < bestScore) {
      bestScore = s
      bestConfig = deepCloneConfig(config)
      bestResult = result
    }

    currentIter++
    if (onProgress) {
      onProgress(currentIter, totalIterations, bestResult)
    }

    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  return bestConfig
}
