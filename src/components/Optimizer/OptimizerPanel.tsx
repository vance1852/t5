import React from 'react';
import { useConfigStore } from '@/store/useConfigStore';
import { optimizeConfig } from '@/simulation/optimizer';
import type { SimConfig, SimResult } from '@/types/simulation';

export default function OptimizerPanel() {
  const baseConfig = useConfigStore((s) => s.config);
  const setConfig = useConfigStore((s) => s.setConfig);

  const [isRunning, setIsRunning] = React.useState(false);
  const [current, setCurrent] = React.useState(0);
  const [total, setTotal] = React.useState(0);
  const [bestScore, setBestScore] = React.useState<number | null>(null);
  const [bestConfig, setBestConfig] = React.useState<SimConfig | null>(null);

  const handleStart = async () => {
    setIsRunning(true);
    setCurrent(0);
    setTotal(0);
    setBestScore(null);
    setBestConfig(null);

    try {
      const result = await optimizeConfig(baseConfig, {
        onProgress: (curr: number, tot: number, best: SimResult | null) => {
          setCurrent(curr);
          setTotal(tot);
          if (best) {
            setBestScore(best.summary.maxDensity * 0.6 + best.summary.maxQueue * 0.3 + best.summary.dnfCount * 0.1);
          }
        },
      });
      setBestConfig(result);
    } finally {
      setIsRunning(false);
    }
  };

  const handleApply = () => {
    if (!bestConfig) return;
    setConfig({
      waveCount: bestConfig.waveCount,
      waveIntervalSec: bestConfig.waveIntervalSec,
      aidStations: bestConfig.aidStations,
    });
  };

  const progress = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold mb-3">🤖 一键优化</h3>
      <p className="text-sm text-[var(--text-muted)] mb-4">
        自动搜索出发区分枪和补给站配置，最小化最大瓶颈密度
      </p>

      <div className="space-y-4">
        <button
          className="btn btn-primary w-full"
          onClick={handleStart}
          disabled={isRunning}
        >
          {isRunning ? '优化中...' : '开始优化'}
        </button>

        {isRunning && (
          <div>
            <div className="w-full h-2 rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${progress}%`,
                  background: 'var(--accent-cyan)',
                }}
              />
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2">
              已测试 {current}/{total} 方案
              {bestScore !== null && `，当前最优 score: ${bestScore.toFixed(1)}`}
            </p>
          </div>
        )}

        {bestConfig && !isRunning && (
          <div className="p-4 rounded-lg border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/10">
            <p className="text-sm font-medium mb-3" style={{ color: 'var(--accent-cyan)' }}>
              ✨ 最优参数
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[var(--text-muted)]">分枪数</p>
                <p className="font-medium">{bestConfig.waveCount}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">分枪间隔</p>
                <p className="font-medium">{bestConfig.waveIntervalSec}s</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="text-xs text-[var(--text-muted)] mb-1">补给站 capacity</p>
              <div className="flex flex-wrap gap-1.5">
                {bestConfig.aidStations.map((station, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-2 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border)]"
                  >
                    #{idx}: {station.capacityPerSec ?? '-'}
                  </span>
                ))}
              </div>
            </div>
            {bestScore !== null && (
              <p className="text-xs text-[var(--text-muted)] mt-3">
                Score: {bestScore.toFixed(1)}
              </p>
            )}
            <button
              className="btn btn-primary mt-4 w-full"
              onClick={handleApply}
            >
              应用此方案
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
