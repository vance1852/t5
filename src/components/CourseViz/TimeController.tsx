import { useEffect } from "react";
import { Play, Pause } from "lucide-react";
import { useResultStore } from "@/store/useResultStore";
import { useUIStore } from "@/store/useUIStore";
import { formatTime } from "@/utils/time";

const SPEED_OPTIONS = [1, 2, 4, 8];

export default function TimeController() {
  const currentResult = useResultStore((s) => s.currentResult);
  const currentTimeIndex = useUIStore((s) => s.currentTimeIndex);
  const isPlaying = useUIStore((s) => s.isPlaying);
  const playbackSpeed = useUIStore((s) => s.playbackSpeed);
  const setCurrentTimeIndex = useUIStore((s) => s.setCurrentTimeIndex);
  const setIsPlaying = useUIStore((s) => s.setIsPlaying);
  const setPlaybackSpeed = useUIStore((s) => s.setPlaybackSpeed);

  const timePoints = currentResult?.timePoints || [];
  const maxIndex = Math.max(0, timePoints.length - 1);

  useEffect(() => {
    if (!isPlaying || !currentResult) return;
    const interval = setInterval(() => {
      setCurrentTimeIndex(Math.min(maxIndex, currentTimeIndex + 1));
    }, 300 / playbackSpeed);
    return () => clearInterval(interval);
  }, [
    isPlaying,
    playbackSpeed,
    currentTimeIndex,
    maxIndex,
    currentResult,
    setCurrentTimeIndex,
  ]);

  useEffect(() => {
    if (currentTimeIndex >= maxIndex && isPlaying) {
      setIsPlaying(false);
    }
  }, [currentTimeIndex, maxIndex, isPlaying, setIsPlaying]);

  const togglePlay = () => {
    if (!currentResult) return;
    if (currentTimeIndex >= maxIndex) {
      setCurrentTimeIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  if (!currentResult) {
    return null;
  }

  return (
    <div className="w-full flex items-center gap-4 px-2 py-3 bg-white border-t border-gray-200">
      <button
        onClick={togglePlay}
        className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white transition-colors shadow-md"
      >
        {isPlaying ? (
          <Pause size={20} />
        ) : (
          <Play size={20} className="ml-0.5" />
        )}
      </button>

      <div className="flex-1 flex items-center gap-3">
        <span className="text-sm font-mono text-gray-700 min-w-[70px]">
          {formatTime(timePoints[currentTimeIndex] || 0)}
        </span>
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={currentTimeIndex}
          onChange={(e) => {
            setIsPlaying(false);
            setCurrentTimeIndex(Number(e.target.value));
          }}
          className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
        <span className="text-sm font-mono text-gray-500 min-w-[70px] text-right">
          {formatTime(timePoints[maxIndex] || 0)}
        </span>
      </div>

      <div className="flex items-center gap-1">
        {SPEED_OPTIONS.map((speed) => (
          <button
            key={speed}
            onClick={() => setPlaybackSpeed(speed)}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
              playbackSpeed === speed
                ? "bg-blue-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {speed}x
          </button>
        ))}
      </div>
    </div>
  );
}
