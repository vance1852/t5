import {
  SimConfig,
  Segment,
  AidStation,
  Runner,
  WarningItem,
  WarningSeverity,
  SimResultSummary,
  BottleneckType,
} from '@/types/simulation'
import { formatTime } from '@/utils/time'

const BOTTLENECK_NAMES: Record<BottleneckType, string> = {
  narrow_bridge: '窄桥',
  turnaround: '折返点',
  uphill: '上坡',
}

function getSeverity(density: number): WarningSeverity {
  if (density > 1500) return 'high'
  if (density > 1000) return 'medium'
  return 'low'
}

function severityRank(severity: WarningSeverity): number {
  if (severity === 'high') return 3
  if (severity === 'medium') return 2
  return 1
}

export function computeStats(
  config: SimConfig,
  segments: Segment[],
  aidStations: AidStation[],
  timePoints: number[],
  segmentDensity: number[][],
  segmentQueue: number[][],
  runnerCountAtKm: number[][],
  aidStationUsage: number[][],
  runners: Runner[],
): { summary: SimResultSummary; diagnostics: WarningItem[] } {
  let maxDensity = 0
  let maxQueue = 0

  for (let t = 0; t < timePoints.length; t++) {
    for (let s = 0; s < segments.length; s++) {
      if (segmentDensity[t][s] > maxDensity) {
        maxDensity = segmentDensity[t][s]
      }
      if (segmentQueue[t][s] > maxQueue) {
        maxQueue = segmentQueue[t][s]
      }
    }
  }

  const finishTimes: number[] = []
  let dnfCount = 0
  for (const runner of runners) {
    if (runner.status === 'finished' && runner.finishTime !== null) {
      finishTimes.push(runner.finishTime)
    } else if (runner.status === 'dnf') {
      dnfCount++
    }
  }

  const avgFinishTime =
    finishTimes.length > 0 ? finishTimes.reduce((a, b) => a + b, 0) / finishTimes.length : 0

  const dt = config.timeStepSec
  const sampleInterval = 3 * dt
  const diagnostics: WarningItem[] = []

  for (let s = 0; s < segments.length; s++) {
    const segment = segments[s]
    if (!segment.isBottleneck) continue

    let periodStart = -1
    let periodPeak = 0
    let consecutiveCount = 0

    for (let t = 0; t < timePoints.length; t++) {
      const density = segmentDensity[t][s]
      if (density > 800) {
        if (periodStart === -1) {
          periodStart = t
        }
        consecutiveCount++
        if (density > periodPeak) {
          periodPeak = density
        }
      } else {
        if (periodStart !== -1) {
          const durationSec = consecutiveCount * sampleInterval
          if (durationSec >= 120) {
            const startTimeSec = timePoints[periodStart]
            const endTimeSec = timePoints[t - 1]
            const severity = getSeverity(periodPeak)
            const typeName = segment.bottleneckType
              ? BOTTLENECK_NAMES[segment.bottleneckType]
              : '瓶颈'
            diagnostics.push({
              type: 'bottleneck_congestion',
              segmentIndex: s,
              startTimeSec,
              endTimeSec,
              peakValue: periodPeak,
              severity,
              message: `K${segment.startKm}-K${segment.endKm}${typeName} ${formatTime(startTimeSec)}-${formatTime(endTimeSec)} 峰值密度 ${Math.round(periodPeak)}人/km`,
            })
          }
          periodStart = -1
          periodPeak = 0
          consecutiveCount = 0
        }
      }
    }

    if (periodStart !== -1) {
      const durationSec = consecutiveCount * sampleInterval
      if (durationSec >= 120) {
        const startTimeSec = timePoints[periodStart]
        const endTimeSec = timePoints[timePoints.length - 1]
        const severity = getSeverity(periodPeak)
        const typeName = segment.bottleneckType
          ? BOTTLENECK_NAMES[segment.bottleneckType]
          : '瓶颈'
        diagnostics.push({
          type: 'bottleneck_congestion',
          segmentIndex: s,
          startTimeSec,
          endTimeSec,
          peakValue: periodPeak,
          severity,
          message: `K${segment.startKm}-K${segment.endKm}${typeName} ${formatTime(startTimeSec)}-${formatTime(endTimeSec)} 峰值密度 ${Math.round(periodPeak)}人/km`,
        })
      }
    }
  }

  const aidStationOutages: { stationIndex: number; duration: number }[] = []

  for (let st = 0; st < aidStations.length; st++) {
    const station = aidStations[st]
    let periodStart = -1
    let periodPeak = 0
    let consecutiveCount = 0
    let totalOutageDuration = 0

    for (let t = 0; t < timePoints.length; t++) {
      const usage = aidStationUsage[t][st]
      const capacityPerSample = station.capacityPerSec * sampleInterval
      if (usage > capacityPerSample) {
        if (periodStart === -1) {
          periodStart = t
        }
        consecutiveCount++
        if (usage > periodPeak) {
          periodPeak = usage
        }
      } else {
        if (periodStart !== -1) {
          const durationSec = consecutiveCount * sampleInterval
          totalOutageDuration += durationSec
          if (durationSec >= 60) {
            const startTimeSec = timePoints[periodStart]
            const endTimeSec = timePoints[t - 1]
            diagnostics.push({
              type: 'aid_station_outage',
              stationIndex: st,
              startTimeSec,
              endTimeSec,
              peakValue: periodPeak,
              severity: 'medium',
              message: `K${station.km}补给站 ${formatTime(startTimeSec)}-${formatTime(endTimeSec)} 超出容量`,
            })
          }
          periodStart = -1
          periodPeak = 0
          consecutiveCount = 0
        }
      }
    }

    if (periodStart !== -1) {
      const durationSec = consecutiveCount * sampleInterval
      totalOutageDuration += durationSec
      if (durationSec >= 60) {
        const startTimeSec = timePoints[periodStart]
        const endTimeSec = timePoints[timePoints.length - 1]
        diagnostics.push({
          type: 'aid_station_outage',
          stationIndex: st,
          startTimeSec,
          endTimeSec,
          peakValue: periodPeak,
          severity: 'medium',
          message: `K${station.km}补给站 ${formatTime(startTimeSec)}-${formatTime(endTimeSec)} 超出容量`,
        })
      }
    }

    if (totalOutageDuration > 0) {
      aidStationOutages.push({ stationIndex: st, duration: totalOutageDuration })
    }
  }

  diagnostics.sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
  const topDiagnostics = diagnostics.slice(0, 10)

  const summary: SimResultSummary = {
    maxDensity,
    maxQueue,
    avgFinishTime,
    dnfCount,
    aidStationOutages,
  }

  return { summary, diagnostics: topDiagnostics }
}
