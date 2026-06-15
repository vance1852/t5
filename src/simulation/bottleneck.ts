export interface BottleneckState {
  queue: number
  effectiveCapacity: number
  backlogPropagation: number
}

const CRITICAL_DENSITY = 500

export function updateBottleneckFlow(
  state: BottleneckState,
  inflow: number,
  baseCapacity: number,
  dt: number,
  segmentLengthKm: number,
  upstreamDensity: number,
): { newState: BottleneckState; actualOutflow: number; densityChange: number } {
  const currentDensity = Math.max(upstreamDensity, state.queue / Math.max(segmentLengthKm, 0.001))

  let effectiveCapacity: number
  if (currentDensity > CRITICAL_DENSITY) {
    effectiveCapacity = baseCapacity * Math.pow(CRITICAL_DENSITY / currentDensity, 0.5)
  } else {
    effectiveCapacity = baseCapacity
  }

  const maxPossibleOutflow = inflow + state.queue / dt
  const actualOutflow = Math.min(maxPossibleOutflow, effectiveCapacity)

  const newQueue = state.queue + (inflow - actualOutflow) * dt

  const maxQueueCapacity = segmentLengthKm * 200
  let backlogPropagation = 0
  if (newQueue > maxQueueCapacity) {
    backlogPropagation = (newQueue - maxQueueCapacity) / maxQueueCapacity
  }

  const densityChange = (inflow - actualOutflow) / segmentLengthKm

  const newState: BottleneckState = {
    queue: newQueue,
    effectiveCapacity,
    backlogPropagation,
  }

  return { newState, actualOutflow, densityChange }
}
