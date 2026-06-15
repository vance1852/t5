import {
  SimConfig,
  SimResult,
  Runner,
  Segment,
  AidStation,
} from "@/types/simulation";
import { generateRunners } from "@/simulation/runnerGenerator";
import { buildCourse } from "@/simulation/courseBuilder";
import { updateBottleneckFlow, BottleneckState } from "@/simulation/bottleneck";
import { computeStats } from "@/simulation/stats";
import { rand } from "@/utils/math";

const TOTAL_DISTANCE_KM = 42.195;
const MAX_TIME = 7 * 3600;
const SAMPLE_INTERVAL = 3;

export function runSimulation(config: SimConfig): SimResult {
  const runners = generateRunners(config);
  const { segments, aidStations } = buildCourse(config);

  const dt = config.timeStepSec || 10;
  const segmentCount = segments.length;
  const stationCount = aidStations.length;
  const runnerCount = runners.length;

  const positionKmArr = new Float64Array(runnerCount);
  const currentPaceArr = new Float64Array(runnerCount);
  const statusArr = new Uint8Array(runnerCount);
  const startTimeArr = new Float64Array(runnerCount);
  const expectedFinishTimeArr = new Float64Array(runnerCount);
  const fatigueProfileArr = new Float64Array(runnerCount);
  const bonkPointArr = new Float64Array(runnerCount);
  const dnfChanceArr = new Float64Array(runnerCount);
  const finishTimeArr = new Float64Array(runnerCount);

  const STATUS_WAITING = 0;
  const STATUS_RUNNING = 1;
  const STATUS_FINISHED = 2;
  const STATUS_DNF = 3;

  for (let i = 0; i < runnerCount; i++) {
    const r = runners[i];
    positionKmArr[i] = r.positionKm;
    currentPaceArr[i] = r.currentPace;
    statusArr[i] = STATUS_WAITING;
    startTimeArr[i] = r.startTime;
    expectedFinishTimeArr[i] = r.expectedFinishTime;
    fatigueProfileArr[i] = r.fatigueProfile;
    bonkPointArr[i] = r.bonkPoint ?? -1;
    dnfChanceArr[i] = r.dnfChance;
    finishTimeArr[i] = -1;
  }

  const bottleneckStates: BottleneckState[] = [];
  for (let i = 0; i < segmentCount; i++) {
    bottleneckStates.push({
      queue: 0,
      effectiveCapacity: segments[i].capacityPerSec,
      backlogPropagation: 0,
    });
  }

  const timePoints: number[] = [];
  const segmentDensitySamples: number[][] = [];
  const segmentQueueSamples: number[][] = [];
  const runnerCountAtKmSamples: number[][] = [];
  const aidStationUsageSamples: number[][] = [];

  const segmentSpeedMultipliers = new Float64Array(segmentCount);
  for (let i = 0; i < segmentCount; i++) {
    segmentSpeedMultipliers[i] = 1.0;
  }

  const stationCurrentUsage = new Int32Array(stationCount);
  let stepCounter = 0;

  for (let currentTime = 0; currentTime <= MAX_TIME; currentTime += dt) {
    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] === STATUS_WAITING && currentTime >= startTimeArr[i]) {
        statusArr[i] = STATUS_RUNNING;
        const basePace = expectedFinishTimeArr[i] / TOTAL_DISTANCE_KM;
        currentPaceArr[i] = basePace;
      }
    }

    const runnersInSegment = new Int32Array(segmentCount);
    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] !== STATUS_RUNNING) continue;
      let segIdx = Math.floor(positionKmArr[i]);
      if (segIdx >= segmentCount) segIdx = segmentCount - 1;
      if (segIdx < 0) segIdx = 0;
      runnersInSegment[segIdx]++;
    }

    const segmentDensity = new Float64Array(segmentCount);
    for (let s = 0; s < segmentCount; s++) {
      segmentDensity[s] = runnersInSegment[s] / segments[s].lengthKm;
    }

    const inflowPerSegment = new Float64Array(segmentCount);
    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] !== STATUS_RUNNING) continue;
      const pace = currentPaceArr[i];
      if (pace <= 0) continue;
      const deltaKm = dt / pace;
      let segIdx = Math.floor(positionKmArr[i]);
      if (segIdx >= segmentCount) segIdx = segmentCount - 1;
      if (segIdx < 0) segIdx = 0;
      inflowPerSegment[segIdx] += deltaKm > 0 ? 1 : 0;
    }

    for (let s = 0; s < segmentCount; s++) {
      segmentSpeedMultipliers[s] = 1.0;
    }

    for (let s = 0; s < segmentCount; s++) {
      if (!segments[s].isBottleneck) continue;

      let upstreamDensity = 0;
      if (s > 0) {
        upstreamDensity = segmentDensity[s - 1];
      }

      const result = updateBottleneckFlow(
        bottleneckStates[s],
        inflowPerSegment[s],
        segments[s].capacityPerSec,
        dt,
        segments[s].lengthKm,
        upstreamDensity,
      );

      bottleneckStates[s] = result.newState;

      const inflow = inflowPerSegment[s];
      const outflow = result.actualOutflow;
      if (inflow > 0) {
        segmentSpeedMultipliers[s] = Math.min(1, outflow / inflow);
      }

      if (result.newState.backlogPropagation > 0 && s > 0) {
        const upstreamIdx = s - 1;
        const backlogFactor = 1 + result.newState.backlogPropagation;
        segmentSpeedMultipliers[upstreamIdx] = Math.min(
          segmentSpeedMultipliers[upstreamIdx],
          1 / backlogFactor,
        );
      }
    }

    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] !== STATUS_RUNNING) continue;

      const basePaceSecPerKm = expectedFinishTimeArr[i] / TOTAL_DISTANCE_KM;
      const pos = positionKmArr[i];
      const fatigueMultiplier =
        1 + ((fatigueProfileArr[i] * Math.max(0, pos - 30)) / 12) * 0.6;
      const bonkMultiplier =
        bonkPointArr[i] > 0 && pos > bonkPointArr[i] ? 2.0 : 1.0;
      currentPaceArr[i] = basePaceSecPerKm * fatigueMultiplier * bonkMultiplier;

      if (rand() < (dnfChanceArr[i] * dt) / 3600) {
        statusArr[i] = STATUS_DNF;
        continue;
      }

      let segIdx = Math.floor(pos);
      if (segIdx >= segmentCount) segIdx = segmentCount - 1;
      if (segIdx < 0) segIdx = 0;

      let deltaKm = dt / currentPaceArr[i];
      deltaKm *= segmentSpeedMultipliers[segIdx];

      positionKmArr[i] += deltaKm;

      if (positionKmArr[i] >= TOTAL_DISTANCE_KM) {
        statusArr[i] = STATUS_FINISHED;
        finishTimeArr[i] = currentTime;
      }
    }

    for (let st = 0; st < stationCount; st++) {
      stationCurrentUsage[st] = 0;
    }

    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] !== STATUS_RUNNING) continue;
      const pos = positionKmArr[i];
      for (let st = 0; st < stationCount; st++) {
        if (Math.abs(pos - aidStations[st].km) <= 0.05) {
          stationCurrentUsage[st]++;
          break;
        }
      }
    }

    const stationServed = new Int32Array(stationCount);
    for (let st = 0; st < stationCount; st++) {
      const maxServed = Math.floor(aidStations[st].capacityPerSec * dt);
      stationServed[st] = Math.min(stationCurrentUsage[st], maxServed);
    }

    stepCounter++;
    if (stepCounter % SAMPLE_INTERVAL === 0 || currentTime === 0) {
      timePoints.push(currentTime);

      const densitySnapshot: number[] = new Array(segmentCount);
      const queueSnapshot: number[] = new Array(segmentCount);
      for (let s = 0; s < segmentCount; s++) {
        densitySnapshot[s] = segmentDensity[s];
        queueSnapshot[s] = bottleneckStates[s].queue;
      }
      segmentDensitySamples.push(densitySnapshot);
      segmentQueueSamples.push(queueSnapshot);

      const kmBuckets: number[] = new Array(Math.ceil(TOTAL_DISTANCE_KM)).fill(
        0,
      );
      for (let i = 0; i < runnerCount; i++) {
        if (statusArr[i] !== STATUS_RUNNING) continue;
        const km = Math.floor(positionKmArr[i]);
        if (km >= 0 && km < kmBuckets.length) {
          kmBuckets[km]++;
        }
      }
      runnerCountAtKmSamples.push(kmBuckets);

      const usageSnapshot: number[] = new Array(stationCount);
      for (let st = 0; st < stationCount; st++) {
        usageSnapshot[st] = stationServed[st];
      }
      aidStationUsageSamples.push(usageSnapshot);
    }

    let allDone = true;
    for (let i = 0; i < runnerCount; i++) {
      if (statusArr[i] === STATUS_RUNNING || statusArr[i] === STATUS_WAITING) {
        allDone = false;
        break;
      }
    }
    if (allDone && currentTime > 0) break;
  }

  for (let i = 0; i < runnerCount; i++) {
    runners[i].positionKm = positionKmArr[i];
    runners[i].currentPace = currentPaceArr[i];
    runners[i].finishTime = finishTimeArr[i] >= 0 ? finishTimeArr[i] : null;
    if (statusArr[i] === STATUS_WAITING) runners[i].status = "waiting";
    else if (statusArr[i] === STATUS_RUNNING) runners[i].status = "running";
    else if (statusArr[i] === STATUS_FINISHED) runners[i].status = "finished";
    else if (statusArr[i] === STATUS_DNF) runners[i].status = "dnf";
  }

  const finishTimes: number[] = [];
  for (let i = 0; i < runnerCount; i++) {
    if (finishTimeArr[i] >= 0) {
      finishTimes.push(finishTimeArr[i]);
    }
  }

  const { summary, diagnostics } = computeStats(
    config,
    segments,
    aidStations,
    timePoints,
    segmentDensitySamples,
    segmentQueueSamples,
    runnerCountAtKmSamples,
    aidStationUsageSamples,
    runners,
  );

  return {
    config,
    timePoints,
    segmentDensity: segmentDensitySamples,
    segmentQueue: segmentQueueSamples,
    runnerCountAtKm: runnerCountAtKmSamples,
    finishTimes,
    aidStationUsage: aidStationUsageSamples,
    diagnostics,
    summary,
  };
}
