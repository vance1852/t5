export type RunnerStatus = 'waiting' | 'running' | 'finished' | 'dnf'

export type BottleneckType = 'narrow_bridge' | 'turnaround' | 'uphill'

export type WarningSeverity = 'high' | 'medium' | 'low'

export interface BottleneckConfig {
  km: number
  type: BottleneckType
  capacity?: number
}

export interface AidStationConfig {
  km: number
  capacityPerSec?: number
}

export interface SimConfig {
  runnerCount: number
  waveCount: number
  waveIntervalSec: number
  timeStepSec: number
  bottlenecks: BottleneckConfig[]
  aidStations: AidStationConfig[]
}

export interface Runner {
  id: number
  waveIndex: number
  expectedFinishTime: number
  startTime: number
  paceFactor: number
  fatigueProfile: number
  bonkPoint: number | null
  dnfChance: number
  positionKm: number
  currentPace: number
  status: RunnerStatus
  finishTime: number | null
}

export interface Segment {
  index: number
  startKm: number
  endKm: number
  lengthKm: number
  capacityPerSec: number
  widthMeters: number
  isBottleneck: boolean
  bottleneckType?: BottleneckType
}

export interface AidStation {
  index: number
  km: number
  capacityPerSec: number
  stockWater: number
  stockGel: number
}

export type WarningType = 'bottleneck_congestion' | 'aid_station_outage'

export interface WarningItem {
  type: WarningType
  segmentIndex?: number
  stationIndex?: number
  startTimeSec: number
  endTimeSec: number
  peakValue: number
  severity: WarningSeverity
  message: string
}

export interface SimResultSummary {
  maxDensity: number
  maxQueue: number
  avgFinishTime: number
  dnfCount: number
  aidStationOutages: { stationIndex: number; duration: number }[]
}

export interface SimResult {
  config: SimConfig
  timePoints: number[]
  segmentDensity: number[][]
  segmentQueue: number[][]
  runnerCountAtKm: number[][]
  finishTimes: number[]
  aidStationUsage: number[][]
  diagnostics: WarningItem[]
  summary: SimResultSummary
}
