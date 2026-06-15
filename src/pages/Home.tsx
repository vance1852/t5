import ControlPanel from '@/components/ControlPanel/ControlPanel'
import CourseViz from '@/components/CourseViz/CourseViz'
import TimeController from '@/components/CourseViz/TimeController'
import TabBar from '@/components/Tabs/TabBar'
import ChartsPanel from '@/components/Charts/ChartsPanel'
import DiagnosticsPanel from '@/components/Diagnostics/DiagnosticsPanel'
import ComparisonPanel from '@/components/Comparison/ComparisonPanel'
import OptimizerPanel from '@/components/Optimizer/OptimizerPanel'
import useUIStore from '@/store/useUIStore'

export default function Home() {
  const activeTab = useUIStore((s) => s.activeTab)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary text-text-primary">
      <aside className="flex-shrink-0 w-[280px] border-r border-[var(--border)] overflow-y-auto">
        <ControlPanel />
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="flex-shrink-0 px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-gradient">
              城市马拉松拥堵仿真系统
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Marathon Crowd Simulation & Optimization Platform
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-accent-cyan" style={{ boxShadow: 'var(--glow-cyan)' }} />
              实时仿真引擎
            </span>
            <span className="text-text-muted">v1.0</span>
          </div>
        </header>

        <section className="flex-shrink-0 px-6 pt-4">
          <div className="card p-4">
            <CourseViz />
            <div className="mt-3 border-t border-[var(--border)] pt-3">
              <TimeController />
            </div>
          </div>
        </section>

        <section className="flex-1 overflow-hidden px-6 py-4 flex flex-col">
          <TabBar />
          <div className="flex-1 overflow-y-auto pt-2">
            {activeTab === 'charts' && <ChartsPanel />}
            {activeTab === 'diagnostics' && <DiagnosticsPanel />}
            {activeTab === 'comparison' && <ComparisonPanel />}
            {activeTab === 'optimizer' && <OptimizerPanel />}
          </div>
        </section>
      </main>
    </div>
  )
}
