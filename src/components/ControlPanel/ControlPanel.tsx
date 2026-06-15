import { useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useConfigStore } from "@/store/useConfigStore";
import { useResultStore } from "@/store/useResultStore";
import { runSimulation } from "@/simulation/engine";
import type { BottleneckType, AidStationConfig } from "@/types/simulation";

const BOTTLENECK_LABEL: Record<BottleneckType, string> = {
  narrow_bridge: "窄桥",
  turnaround: "折返",
  uphill: "上坡",
};

const BOTTLENECK_ICON: Record<BottleneckType, string> = {
  narrow_bridge: "🌉",
  turnaround: "🔄",
  uphill: "⛰️",
};

export default function ControlPanel() {
  const config = useConfigStore((s) => s.config);
  const setRunnerCount = useConfigStore((s) => s.setRunnerCount);
  const setWaveCount = useConfigStore((s) => s.setWaveCount);
  const setWaveInterval = useConfigStore((s) => s.setWaveInterval);
  const addBottleneck = useConfigStore((s) => s.addBottleneck);
  const removeBottleneck = useConfigStore((s) => s.removeBottleneck);
  const addAidStation = useConfigStore((s) => s.addAidStation);
  const removeAidStation = useConfigStore((s) => s.removeAidStation);

  const isSimulating = useResultStore((s) => s.isSimulating);
  const setIsSimulating = useResultStore((s) => s.setIsSimulating);
  const setCurrentResult = useResultStore((s) => s.setCurrentResult);
  const saveAsBaseline = useResultStore((s) => s.saveAsBaseline);
  const clearBaseline = useResultStore((s) => s.clearBaseline);
  const currentResult = useResultStore((s) => s.currentResult);
  const baselineResult = useResultStore((s) => s.baselineResult);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    basic: true,
    bottleneck: true,
    aidStation: true,
  });

  const [newBottleneckType, setNewBottleneckType] =
    useState<BottleneckType>("narrow_bridge");
  const [newBottleneckKm, setNewBottleneckKm] = useState<number>(10);
  const [newAidKm, setNewAidKm] = useState<number>(5);
  const [newAidCapacity, setNewAidCapacity] = useState<number>(200);

  const toggleSection = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRunSimulation = async () => {
    if (isSimulating) return;
    setIsSimulating(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    try {
      const result = runSimulation(config);
      setCurrentResult(result);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleAddBottleneck = () => {
    if (newBottleneckKm < 0 || newBottleneckKm > 42.195) return;
    addBottleneck({ km: newBottleneckKm, type: newBottleneckType });
  };

  const handleAddAidStation = () => {
    if (newAidKm < 0 || newAidKm > 42.195) return;
    const station: AidStationConfig = { km: newAidKm };
    if (newAidCapacity > 0) {
      station.capacityPerSec = newAidCapacity;
    }
    addAidStation(station);
  };

  return (
    <div className="w-[280px] h-full bg-white border-r border-gray-200 flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
          <span>🏃</span>
          马拉松仿真参数
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("basic")}
            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-semibold text-gray-700">
              基础参数
            </span>
            {expanded.basic ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </button>
          {expanded.basic && (
            <div className="px-4 pb-4 space-y-4">
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1.5">
                  <span>总人数</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {config.runnerCount.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={20000}
                  max={80000}
                  step={1000}
                  value={config.runnerCount}
                  onChange={(e) => setRunnerCount(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1.5">
                  <span>出发区数量</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {config.waveCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={15}
                  step={1}
                  value={config.waveCount}
                  onChange={(e) => setWaveCount(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1.5">
                  <span>每枪间隔(秒)</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {config.waveIntervalSec}s
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={600}
                  step={30}
                  value={config.waveIntervalSec}
                  onChange={(e) => setWaveInterval(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
            </div>
          )}
        </div>

        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("bottleneck")}
            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-semibold text-gray-700">
              瓶颈管理
            </span>
            {expanded.bottleneck ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </button>
          {expanded.bottleneck && (
            <div className="px-4 pb-4 space-y-2">
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {config.bottlenecks.length === 0 && (
                  <div className="text-xs text-gray-400 text-center py-2">
                    暂无瓶颈
                  </div>
                )}
                {config.bottlenecks.map((b, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-gray-50 rounded px-2.5 py-1.5"
                  >
                    <span className="text-xs text-gray-700 flex items-center gap-1.5">
                      <span>{BOTTLENECK_ICON[b.type]}</span>
                      <span>K{b.km}</span>
                      <span className="text-gray-500">
                        {BOTTLENECK_LABEL[b.type]}
                      </span>
                    </span>
                    <button
                      onClick={() => removeBottleneck(i)}
                      className="p-0.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5 pt-1">
                <select
                  value={newBottleneckType}
                  onChange={(e) =>
                    setNewBottleneckType(e.target.value as BottleneckType)
                  }
                  className="flex-1 text-xs px-2 py-1.5 border border-gray-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                >
                  <option value="narrow_bridge">🌉 窄桥</option>
                  <option value="turnaround">🔄 折返</option>
                  <option value="uphill">⛰️ 上坡</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={42}
                  step={1}
                  value={newBottleneckKm}
                  onChange={(e) => setNewBottleneckKm(Number(e.target.value))}
                  className="w-14 text-xs px-2 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder="km"
                />
                <button
                  onClick={handleAddBottleneck}
                  className="px-2.5 py-1.5 text-xs font-medium bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  添加
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("aidStation")}
            className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-semibold text-gray-700">
              补给站管理
            </span>
            {expanded.aidStation ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </button>
          {expanded.aidStation && (
            <div className="px-4 pb-4 space-y-2">
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {config.aidStations.length === 0 && (
                  <div className="text-xs text-gray-400 text-center py-2">
                    暂无补给站
                  </div>
                )}
                {config.aidStations.map((a, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-gray-50 rounded px-2.5 py-1.5"
                  >
                    <span className="text-xs text-gray-700 flex items-center gap-1.5">
                      <span className="text-blue-500">●</span>
                      <span>K{a.km}</span>
                      <span className="text-gray-500">
                        [{a.capacityPerSec ?? 200}]
                      </span>
                    </span>
                    <button
                      onClick={() => removeAidStation(i)}
                      className="p-0.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5 pt-1">
                <input
                  type="number"
                  min={0}
                  max={42}
                  step={1}
                  value={newAidKm}
                  onChange={(e) => setNewAidKm(Number(e.target.value))}
                  className="w-14 text-xs px-2 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder="km"
                />
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={newAidCapacity}
                  onChange={(e) => setNewAidCapacity(Number(e.target.value))}
                  className="w-20 text-xs px-2 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder="capacity"
                />
                <button
                  onClick={handleAddAidStation}
                  className="px-2.5 py-1.5 text-xs font-medium bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  添加
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-2">
        <button
          onClick={handleRunSimulation}
          disabled={isSimulating}
          className={`w-full py-2.5 rounded-lg font-semibold text-white text-sm transition-all ${
            isSimulating
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 active:scale-[0.98]"
          }`}
        >
          {isSimulating ? "计算中..." : "运行仿真"}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={saveAsBaseline}
            disabled={!currentResult}
            className={`py-2 rounded-lg text-xs font-medium transition-colors ${
              !currentResult
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-emerald-500 text-white hover:bg-emerald-600"
            }`}
          >
            {baselineResult ? "更新基准" : "保存为基准方案"}
          </button>
          <button
            onClick={clearBaseline}
            disabled={!baselineResult}
            className={`py-2 rounded-lg text-xs font-medium transition-colors ${
              !baselineResult
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-gray-500 text-white hover:bg-gray-600"
            }`}
          >
            清除基准
          </button>
        </div>
      </div>
    </div>
  );
}
