import { useEffect, useRef, useState, useMemo } from 'react'
import * as d3 from 'd3'
import { useResultStore } from '@/store/useResultStore'
import { useUIStore } from '@/store/useUIStore'
import { buildCourse } from '@/simulation/courseBuilder'
import type { BottleneckType } from '@/types/simulation'

const TOTAL_KM = 42.195
const HEIGHT = 220
const MARGIN_TOP = 40
const MARGIN_BOTTOM = 60
const TRACK_HEIGHT = 30
const QUEUE_MAX_HEIGHT = 40

const BOTTLENECK_ICON: Record<BottleneckType, string> = {
  narrow_bridge: '🌉',
  turnaround: '🔄',
  uphill: '⛰️',
}

interface TooltipData {
  x: number
  y: number
  segmentIndex: number
  startKm: number
  endKm: number
  density: number
  queue: number
}

export default function CourseViz() {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(800)
  const [tooltip, setTooltip] = useState<TooltipData | null>(null)

  const currentResult = useResultStore((s) => s.currentResult)
  const currentTimeIndex = useUIStore((s) => s.currentTimeIndex)

  const { segments, aidStations } = useMemo(() => {
    if (!currentResult) return { segments: [], aidStations: [] }
    return buildCourse(currentResult.config)
  }, [currentResult])

  const colorScale = useMemo(
    () => d3.scaleSequential(d3.interpolateViridis).domain([0, 2000]),
    [],
  )

  const currentDensity = useMemo(() => {
    if (!currentResult) return []
    return currentResult.segmentDensity[currentTimeIndex] || []
  }, [currentResult, currentTimeIndex])

  const currentQueue = useMemo(() => {
    if (!currentResult) return []
    return currentResult.segmentQueue[currentTimeIndex] || []
  }, [currentResult, currentTimeIndex])

  const maxQueue = useMemo(() => {
    if (!currentResult) return 1
    return Math.max(1, currentResult.summary.maxQueue)
  }, [currentResult])

  useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(Math.max(400, entry.contentRect.width))
      }
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  const trackPoints = useMemo(() => {
    const pts: [number, number][] = []
    const n = 42
    const baseY = MARGIN_TOP + TRACK_HEIGHT / 2
    const amplitude = 20
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * width
      const wave = Math.sin((i / n) * Math.PI * 4) * amplitude
      pts.push([x, baseY + wave])
    }
    return pts
  }, [width])

  const lineGenerator = useMemo(() => {
    return d3.line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(d3.curveBasis)
  }, [])

  const getPointAtKm = (km: number): { x: number; y: number } => {
    const ratio = km / TOTAL_KM
    const n = 42
    const idx = ratio * n
    const i0 = Math.floor(idx)
    const i1 = Math.min(n, i0 + 1)
    const t = idx - i0
    const p0 = trackPoints[i0] || trackPoints[0]
    const p1 = trackPoints[i1] || trackPoints[trackPoints.length - 1]
    return {
      x: p0[0] + (p1[0] - p0[0]) * t,
      y: p0[1] + (p1[1] - p0[1]) * t,
    }
  }

  if (!currentResult) {
    return (
      <div
        ref={containerRef}
        className="w-full flex items-center justify-center text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-300"
        style={{ height: HEIGHT }}
      >
        运行仿真后显示赛道状态
      </div>
    )
  }

  const trackPath = lineGenerator(trackPoints)

  return (
    <div ref={containerRef} className="w-full relative" style={{ height: HEIGHT }}>
      <svg ref={svgRef} width={width} height={HEIGHT}>
        <path
          d={trackPath || ''}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={TRACK_HEIGHT}
          strokeLinecap="round"
        />
        {segments.map((seg, i) => {
          const start = getPointAtKm(seg.startKm)
          const end = getPointAtKm(seg.endKm)
          const density = currentDensity[i] || 0
          const fill = colorScale(density)
          const midX = (start.x + end.x) / 2
          const midY = (start.y + end.y) / 2
          const segWidth = Math.max(4, Math.abs(end.x - start.x))
          return (
            <g key={i}>
              <rect
                x={midX - segWidth / 2}
                y={midY - TRACK_HEIGHT / 2 + 4}
                width={segWidth}
                height={TRACK_HEIGHT - 8}
                rx={4}
                fill={fill}
                opacity={0.85}
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGElement).getBoundingClientRect()
                  const containerRect = containerRef.current?.getBoundingClientRect()
                  setTooltip({
                    x: rect.left + rect.width / 2 - (containerRect?.left || 0),
                    y: rect.top - (containerRect?.top || 0),
                    segmentIndex: i,
                    startKm: seg.startKm,
                    endKm: seg.endKm,
                    density,
                    queue: currentQueue[i] || 0,
                  })
                }}
                onMouseLeave={() => setTooltip(null)}
              />
              {seg.isBottleneck && (
                <text
                  x={midX}
                  y={midY - TRACK_HEIGHT / 2 - 6}
                  textAnchor="middle"
                  fontSize={14}
                  style={{ pointerEvents: 'none' }}
                >
                  {BOTTLENECK_ICON[seg.bottleneckType as BottleneckType]}
                </text>
              )}
              {seg.isBottleneck && (currentQueue[i] || 0) > 0 && (
                <rect
                  x={midX - segWidth / 2}
                  y={midY + TRACK_HEIGHT / 2 + 2}
                  width={segWidth}
                  height={Math.min(QUEUE_MAX_HEIGHT, ((currentQueue[i] || 0) / maxQueue) * QUEUE_MAX_HEIGHT)}
                  fill="rgba(239, 68, 68, 0.5)"
                  rx={2}
                  style={{ pointerEvents: 'none' }}
                />
              )}
            </g>
          )
        })}
        {aidStations.map((station) => {
          const pt = getPointAtKm(station.km)
          return (
            <circle
              key={station.index}
              cx={pt.x}
              cy={pt.y}
              r={5}
              fill="#3b82f6"
              stroke="#fff"
              strokeWidth={2}
              style={{ pointerEvents: 'none' }}
            />
          )
        })}
        <g>
          {[0, 10, 20, 30, 40].map((km) => {
            const pt = getPointAtKm(km)
            return (
              <g key={km}>
                <line
                  x1={pt.x}
                  y1={HEIGHT - MARGIN_BOTTOM + 10}
                  x2={pt.x}
                  y2={HEIGHT - MARGIN_BOTTOM + 18}
                  stroke="#9ca3af"
                  strokeWidth={1}
                />
                <text
                  x={pt.x}
                  y={HEIGHT - MARGIN_BOTTOM + 30}
                  textAnchor="middle"
                  fontSize={11}
                  fill="#6b7280"
                >
                  {km}K
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      {tooltip && (
        <div
          className="absolute z-50 pointer-events-none bg-gray-900 text-white text-xs rounded-md px-3 py-2 shadow-lg"
          style={{
            left: tooltip.x,
            top: tooltip.y - 8,
            transform: 'translate(-50%, -100%)',
            whiteSpace: 'nowrap',
          }}
        >
          <div className="font-semibold">段 {tooltip.segmentIndex + 1}</div>
          <div>
            里程: {tooltip.startKm.toFixed(1)}K ~ {tooltip.endKm.toFixed(1)}K
          </div>
          <div>密度: {tooltip.density.toFixed(0)} 人/km</div>
          <div>排队: {tooltip.queue} 人</div>
        </div>
      )}
    </div>
  )
}
