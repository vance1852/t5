import React from 'react';
import { useResultStore } from '@/store/useResultStore';
import { useUIStore } from '@/store/useUIStore';
import { formatTime } from '@/utils/time';
import type { WarningSeverity } from '@/types/simulation';

const severityBadge: Record<WarningSeverity, { color: string; emoji: string; label: string }> = {
  high: { color: '#ef4444', emoji: '🔴', label: '高' },
  medium: { color: '#f59e0b', emoji: '🟠', label: '中' },
  low: { color: '#eab308', emoji: '🟡', label: '低' },
};

const severityOrder: Record<WarningSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export default function DiagnosticsPanel() {
  const currentResult = useResultStore((s) => s.currentResult);
  const setCurrentTimeIndex = useUIStore((s) => s.setCurrentTimeIndex);
  const timePoints = currentResult?.timePoints ?? [];

  const sortedDiagnostics = React.useMemo(() => {
    if (!currentResult?.diagnostics) return [];
    return [...currentResult.diagnostics].sort(
      (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
    );
  }, [currentResult]);

  const handleClick = (startTimeSec: number) => {
    const idx = timePoints.findIndex((t) => t >= startTimeSec);
    if (idx >= 0) {
      setCurrentTimeIndex(idx);
    }
  };

  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold mb-4">⚠️ 问题诊断</h3>

      {sortedDiagnostics.length > 0 ? (
        <div className="space-y-3 mb-5">
          {sortedDiagnostics.map((item, idx) => {
            const badge = severityBadge[item.severity];
            return (
              <div
                key={idx}
                className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] cursor-pointer hover:border-[var(--accent-cyan)] transition-colors"
                onClick={() => handleClick(item.startTimeSec)}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded shrink-0"
                    style={{ background: badge.color + '22', color: badge.color }}
                  >
                    {badge.emoji} {badge.label}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm mb-1">{item.message}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      时段: {formatTime(item.startTimeSec)} ~ {formatTime(item.endTimeSec)}
                      {' · '}峰值: {item.peakValue.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm mb-5" style={{ color: 'var(--accent-green)' }}>
          ✅ 当前方案未检测到严重问题
        </p>
      )}

      {currentResult?.summary.aidStationOutages && currentResult.summary.aidStationOutages.length > 0 && (
        <div className="p-3 rounded-lg border border-[var(--accent-amber)]/30 bg-[var(--accent-amber)]/10">
          <p className="text-sm font-medium mb-2" style={{ color: 'var(--accent-amber)' }}>
            🚨 补给站断供风险
          </p>
          <div className="space-y-1">
            {currentResult.summary.aidStationOutages.map((outage, idx) => (
              <p key={idx} className="text-xs text-[var(--text-secondary)]">
                补给站 #{outage.stationIndex} · 断供时长 {formatTime(outage.duration)}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
