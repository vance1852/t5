import { mixtureNormalRandom, clamp, rand, betaRandom } from '@/utils/math'
import { SimConfig, Runner } from '@/types/simulation'

const FINISH_TIME_COMPONENTS = [
  { mean: 9000, std: 720, weight: 0.05 },
  { mean: 12600, std: 1440, weight: 0.25 },
  { mean: 16200, std: 2160, weight: 0.55 },
  { mean: 19800, std: 2880, weight: 0.15 },
]

const MIN_FINISH_TIME = 5400
const MAX_FINISH_TIME = 25200
const TOTAL_DISTANCE_KM = 42.195

export function generateRunners(config: SimConfig): Runner[] {
  const runners: Runner[] = []

  for (let i = 0; i < config.runnerCount; i++) {
    let expectedFinishTime = mixtureNormalRandom(FINISH_TIME_COMPONENTS)
    expectedFinishTime = clamp(expectedFinishTime, MIN_FINISH_TIME, MAX_FINISH_TIME)

    runners.push({
      id: i,
      waveIndex: 0,
      expectedFinishTime,
      startTime: 0,
      paceFactor: 0,
      fatigueProfile: 0,
      bonkPoint: null,
      dnfChance: 0,
      positionKm: 0,
      currentPace: 0,
      status: 'waiting',
      finishTime: null,
    })
  }

  runners.sort((a, b) => a.expectedFinishTime - b.expectedFinishTime)

  const N = runners.length
  for (let waveIndex = 0; waveIndex < config.waveCount; waveIndex++) {
    const start = Math.floor((waveIndex * N) / config.waveCount)
    const end = Math.floor(((waveIndex + 1) * N) / config.waveCount)
    for (let j = start; j < end; j++) {
      runners[j].waveIndex = waveIndex
      runners[j].startTime = waveIndex * config.waveIntervalSec
      runners[j].paceFactor = (TOTAL_DISTANCE_KM / runners[j].expectedFinishTime) * 3600 * (0.92 + rand() * 0.16)
      runners[j].fatigueProfile = betaRandom(4, 4)
      runners[j].bonkPoint = rand() < 0.1 ? 30 + rand() * 8 : null
      runners[j].dnfChance = 0.005 + rand() * 0.025
    }
  }

  return runners
}
