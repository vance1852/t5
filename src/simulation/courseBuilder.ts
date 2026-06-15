import { SimConfig, Segment, AidStation, BottleneckType } from '@/types/simulation'

const TOTAL_DISTANCE_KM = 42.195
const SEGMENT_COUNT = 42
const DEFAULT_CAPACITY_PER_SEC = 10000
const DEFAULT_WIDTH_METERS = 8

const BOTTLENECK_PARAMS: Record<BottleneckType, { capacityPerSec: number; widthMeters: number }> = {
  narrow_bridge: { capacityPerSec: 800, widthMeters: 3 },
  turnaround: { capacityPerSec: 600, widthMeters: 4 },
  uphill: { capacityPerSec: 700, widthMeters: 6 },
}

const DEFAULT_AID_CAPACITY = 200

export function buildCourse(config: SimConfig): { segments: Segment[]; aidStations: AidStation[] } {
  const segments: Segment[] = []

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const startKm = i
    const endKm = i < SEGMENT_COUNT - 1 ? i + 1 : TOTAL_DISTANCE_KM
    const lengthKm = endKm - startKm

    segments.push({
      index: i,
      startKm,
      endKm,
      lengthKm,
      capacityPerSec: DEFAULT_CAPACITY_PER_SEC,
      widthMeters: DEFAULT_WIDTH_METERS,
      isBottleneck: false,
    })
  }

  for (const bottleneck of config.bottlenecks) {
    const params = BOTTLENECK_PARAMS[bottleneck.type]
    const index = Math.floor(bottleneck.km)
    const indices = [index - 1, index, index + 1].filter((i) => i >= 0 && i < segments.length)

    for (const idx of indices) {
      segments[idx].isBottleneck = true
      segments[idx].bottleneckType = bottleneck.type
      segments[idx].capacityPerSec = bottleneck.capacity ?? params.capacityPerSec
      segments[idx].widthMeters = params.widthMeters
    }
  }

  const aidStations: AidStation[] = config.aidStations.map((a, index) => ({
    index,
    km: a.km,
    capacityPerSec: a.capacityPerSec ?? DEFAULT_AID_CAPACITY,
    stockWater: 50000,
    stockGel: 10000,
  }))

  return { segments, aidStations }
}
