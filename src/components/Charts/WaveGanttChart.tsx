import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { useResultStore } from '@/store/useResultStore'
import { useUIStore } from '@/store/useUIStore'

export default function WaveGanttChart() {
  const svgRef = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(600)
  const currentResult = useResultStore((s) => s.currentResult)
  const currentTimeIndex = useUIStore((s) => s.currentTimeIndex)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width)
      }
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!svgRef.current || !currentResult) return
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const height = 240
    const margin = { top: 20, right: 16, bottom: 36, left: 64 }
    const innerW = width - margin.left - margin.right
    const innerH = height - margin.top - margin.bottom

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

    const config = currentResult.config
    const waveCount = config.waveCount
    const waveIntervalSec = config.waveIntervalSec
    const totalStartTime = (waveCount - 1) * waveIntervalSec
    const xMax = Math.max(3600, totalStartTime + 600)

    const x = d3.scaleLinear().domain([0, xMax]).range([0, innerW])
    const y = d3.scaleBand().domain(d3.range(waveCount).map((i) => `Wave ${i + 1}`)).range([0, innerH]).padding(0.25)

    const colorScale = d3.scaleSequential(d3.interpolateViridis).domain([0, waveCount])

    const xAxis = d3.axisBottom(x).ticks(6).tickFormat((d) => `${(+d / 3600).toFixed(1)}h`)
    const yAxis = d3.axisLeft(y)

    g.append('g').attr('transform', `translate(0,${innerH})`).call(xAxis).selectAll('text').attr('fill', '#94a3b8').style('font-size', '11px')
    g.append('g').call(yAxis).selectAll('text').attr('fill', '#94a3b8').style('font-size', '11px')
    g.selectAll('.domain, .tick line').attr('stroke', 'rgba(148, 163, 184, 0.2)')

    const windowDuration = 60
    for (let i = 0; i < waveCount; i++) {
      const startX = x(i * waveIntervalSec)
      const barW = Math.max(2, x(windowDuration) - x(0))
      g.append('rect')
        .attr('x', startX)
        .attr('y', y(`Wave ${i + 1}`)!)
        .attr('width', barW)
        .attr('height', y.bandwidth())
        .attr('fill', colorScale(i))
        .attr('rx', 3)
        .attr('opacity', 0.9)
    }

    if (currentTimeIndex >= 0 && currentTimeIndex < currentResult.timePoints.length) {
      const currentTime = currentResult.timePoints[currentTimeIndex]
      if (currentTime <= xMax) {
        g.append('line')
          .attr('x1', x(currentTime))
          .attr('x2', x(currentTime))
          .attr('y1', 0)
          .attr('y2', innerH)
          .attr('stroke', '#06b6d4')
          .attr('stroke-width', 2)
          .attr('stroke-dasharray', '4,4')
      }
    }
  }, [currentResult, currentTimeIndex, width])

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#f1f5f9' }}>起点放行节奏</div>
        <div style={{ fontSize: 12, color: '#64748b' }}>各 Wave 放行时段</div>
      </div>
      <div ref={containerRef} style={{ width: '100%' }}>
        <svg ref={svgRef} width={width} height={240} />
      </div>
    </div>
  )
}
