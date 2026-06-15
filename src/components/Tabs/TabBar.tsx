import React from 'react';
import { useUIStore } from '@/store/useUIStore';

const tabs = [
  { key: 'charts', label: '📊 数据图表' },
  { key: 'diagnostics', label: '⚠️ 问题诊断' },
  { key: 'comparison', label: '⚖️ 方案对比' },
  { key: 'optimizer', label: '🤖 自动优化' },
] as const;

export default function TabBar() {
  const activeTab = useUIStore((s) => s.activeTab);
  const setActiveTab = useUIStore((s) => s.setActiveTab);

  return (
    <div className="flex border-b border-[var(--border)]">
      {tabs.map((tab) => (
        <div
          key={tab.key}
          className={activeTab === tab.key ? 'tab tab-active' : 'tab'}
          onClick={() => setActiveTab(tab.key)}
        >
          {tab.label}
        </div>
      ))}
    </div>
  );
}
