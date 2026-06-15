import React from 'react';
import { useResultStore } from '@/store/useResultStore';
import { formatTime } from '@/utils/time';

interface DiffItem {
  label: string;
  baselineValue: string;
  currentValue: string;
  rawBaseline: number;
  rawCurrent: number;
  lowerIsBetter: boolean;
}

function calcDiff(base: number, curr: number, lowerIsBetter: boolean) {
  if (base === 0) return { pct: 0, improved: true, neutral: true };
  const pct = ((curr - base) / base) * 100;
  const improved = lowerIsBetter ? pct < 0 : pct > 0;
  return { pct, improved, neutral: pct === 0 };
}

export default function ComparisonPanel() {
  const baselineResult = useResultStore((s) => s.baselineResult);
  const currentResult = useResultStore((s) => s.currentResult);

  if (!baselineResult) {
    return (
      <div className="card p-5">
        <h3 className="text-lg font-semibold mb-4">方案对比</h3>
        <p className="text-sm text-[var(--text-muted)]">
          请先运行仿真并点击「保存为基准方案」
        </p>
      </div>
    );
  }

  const baselineSummary = baselineResult.summary;
  const currentSummary = currentResult?.summary;

  const items: DiffItem[] = [
    {
      label: '最大密度',
      baselineValue: baselineSummary.maxDensity.toFixed(2),
      currentValue: currentSummary ? currentSummary.maxDensity.toFixed(2) : '-',
      rawBaseline: baselineSummary.maxDensity,
      rawCurrent: currentSummary?.maxDensity ?? 0,
      lowerIsBetter: true,
    },
    {
      label: '最长排队',
      baselineValue: baselineSummary.maxQueue.toFixed(0),
      currentValue: currentSummary ? currentSummary.maxQueue.toFixed(0) : '-',
      rawBaseline: baselineSummary.maxQueue,
      rawCurrent: currentSummary?.maxQueue ?? 0,
      lowerIsBetter: true,
    },
    {
      label: '平均完赛',
      baselineValue: formatTime(baselineSummary.avgFinishTime),
      currentValue: currentSummary ? formatTime(currentSummary.avgFinishTime) : '-',
      rawBaseline: baselineSummary.avgFinishTime,
      rawCurrent: currentSummary?.avgFinishTime ?? 0,
      lowerIsBetter: true,
    },
    {
      label: 'DNF 人数',
      baselineValue: baselineSummary.dnfCount.toString(),
      currentValue: currentSummary ? currentSummary.dnfCount.toString() : '-',
      rawBaseline: baselineSummary.dnfCount,
      rawCurrent: currentSummary?.dnfCount ?? 0,
      lowerIsBetter: true,
    },
    {
      label: '断供次数',
      baselineValue: baselineSummary.aidStationOutages.length.toString(),
      currentValue: currentSummary ? currentSummary.aidStationOutages.length.toString() : '-',
      rawBaseline: baselineSummary.aidStationOutages.length,
      rawCurrent: currentSummary?.aidStationOutages.length ?? 0,
      lowerIsBetter: true,
    },
  ];

  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold mb-4">方案对比</h3>

      <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-start">
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)] mb-3">
            基准方案
          </p>
          <div className="text-xs text-[var(--text-muted)] space-y-1">
            <p>分枪数: {baselineResult.config.waveCount}</p>
            <p>间隔: {baselineResult.config.waveIntervalSec}s</p>
            <p>跑者: {baselineResult.config.runnerCount}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7">
          {items.map((item, idx) => {
            if (!currentSummary) {
              return (
                <div key={idx} className="text-center text-xs text-[var(--text-muted)] px-3">
                  —
                </div>
              );
            }
            const { pct, improved, neutral } = calcDiff(
              item.rawBaseline,
              item.rawCurrent,
              item.lowerIsBetter
            );
            if (neutral) {
              return (
                <div key={idx} className="text-center text-xs text-[var(--text-muted)] px-3">
                  —
                </div>
              );
            }
            const color = improved ? 'var(--accent-green)' : 'var(--accent-red)';
            const arrow = improved ? '↓' : '↑';
            return (
              <div
                key={idx}
                className="text-center text-xs font-medium px-3"
                style={{ color }}
              >
                {arrow} {Math.abs(pct).toFixed(1)}%
              </div>
            );
          })}
        </div>

        <div>
          <p className="text-sm font-medium text-[var(--accent-cyan)] mb-3">
            当前方案
          </p>
          <div className="text-xs text-[var(--text-muted)] space-y-1">
            {currentResult ? (
              <>
                <p>分枪数: {currentResult.config.waveCount}</p>
                <p>间隔: {currentResult.config.waveIntervalSec}s</p>
                <p>跑者: {currentResult.config.runnerCount}</p>
              </>
            ) : (
              <p>未运行</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--border)] pt-4">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center py-2 text-sm"
          >
            <div>
              <p className="text-[var(--text-secondary)] text-xs">{item.label}</p>
              <p className="font-medium">{item.baselineValue}</p>
            </div>
            <div className="flex flex-col items-center">
              {currentSummary && !((() => {
                const { neutral } = calcDiff(item.rawBaseline, item.rawCurrent, item.lowerIsBetter);
                return neutral;
              })()) && (() => {
                const { pct, improved } = calcDiff(item.rawBaseline, item.rawCurrent, item.lowerIsBetter);
                const color = improved ? 'var(--accent-green)' : 'var(--accent-red)';
                const arrow = improved ? '↓' : '↑';
                return (
                  <span className="text-xs font-medium" style={{ color }}>
                    {arrow} {Math.abs(pct).toFixed(1)}%
                  </span>
                );
              })()}
            </div>
            <div>
              <p className="text-[var(--text-secondary)] text-xs">{item.label}</p>
              <p className="font-medium">{item.currentValue}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
