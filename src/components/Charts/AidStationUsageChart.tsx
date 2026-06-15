import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useResultStore } from "@/store/useResultStore";
import { useUIStore } from "@/store/useUIStore";

const DEFAULT_AID_CAPACITY = 200;

export default function AidStationUsageChart() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(600);
  const currentResult = useResultStore((s) => s.currentResult);
  const currentTimeIndex = useUIStore((s) => s.currentTimeIndex);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width);
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!svgRef.current || !currentResult) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const height = 240;
    const margin = { top: 28, right: 16, bottom: 36, left: 56 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const timePoints = currentResult.timePoints;
    const xDomain: [number, number] = [
      0,
      Math.min(7 * 3600, timePoints[timePoints.length - 1] ?? 7 * 3600),
    ];
    const x = d3.scaleLinear().domain(xDomain).range([0, innerW]);

    const config = currentResult.config;
    const stationCount = config.aidStations.length;
    const capacities = config.aidStations.map(
      (a) => a.capacityPerSec ?? DEFAULT_AID_CAPACITY,
    );

    let yMax = 0;
    for (let s = 0; s < stationCount; s++) {
      const usage = currentResult.aidStationUsage[s] || [];
      for (let i = 0; i < usage.length; i++) {
        if (usage[i] > yMax) yMax = usage[i];
      }
      if (capacities[s] > yMax) yMax = capacities[s];
    }
    yMax = Math.max(yMax * 1.1, 10);

    const y = d3.scaleLinear().domain([0, yMax]).range([innerH, 0]).nice();

    const colorScale = d3
      .scaleOrdinal<string>()
      .domain(d3.range(stationCount).map(String))
      .range(d3.schemeTableau10);

    const xAxis = d3
      .axisBottom(x)
      .ticks(6)
      .tickFormat((d) => `${(+d / 3600).toFixed(1)}h`);
    const yAxis = d3.axisLeft(y).ticks(5);

    g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(xAxis)
      .selectAll("text")
      .attr("fill", "#94a3b8")
      .style("font-size", "11px");
    g.append("g")
      .call(yAxis)
      .selectAll("text")
      .attr("fill", "#94a3b8")
      .style("font-size", "11px");
    g.selectAll(".domain, .tick line").attr(
      "stroke",
      "rgba(148, 163, 184, 0.2)",
    );

    const line = d3
      .line<number>()
      .x((_, i) => x(timePoints[i] ?? 0))
      .y((d) => y(d))
      .curve(d3.curveMonotoneX);

    for (let s = 0; s < stationCount; s++) {
      const usage = currentResult.aidStationUsage[s] || [];
      const validIndices: number[] = [];
      for (let i = 0; i < usage.length && i < timePoints.length; i++) {
        if (timePoints[i] >= xDomain[0] && timePoints[i] <= xDomain[1]) {
          validIndices.push(i);
        }
      }
      const validUsage = validIndices.map((i) => usage[i]);
      const validTimes = validIndices.map((i) => timePoints[i]);

      const cap = capacities[s];
      const exceedData: { x: number; y0: number; y1: number }[] = [];
      for (let i = 0; i < validUsage.length; i++) {
        if (validUsage[i] > cap) {
          exceedData.push({
            x: validTimes[i],
            y0: cap,
            y1: validUsage[i],
          });
        }
      }

      if (exceedData.length > 1) {
        const area = d3
          .area<{ x: number; y0: number; y1: number }>()
          .x((d) => x(d.x))
          .y0((d) => y(d.y0))
          .y1((d) => y(d.y1))
          .curve(d3.curveMonotoneX);
        g.append("path")
          .datum(exceedData)
          .attr("d", area)
          .attr("fill", "#ef4444")
          .attr("opacity", 0.25);
      }

      g.append("path")
        .datum(validUsage)
        .attr("d", line)
        .attr("fill", "none")
        .attr("stroke", colorScale(String(s)))
        .attr("stroke-width", 1.8);
    }

    for (let s = 0; s < stationCount; s++) {
      const cap = capacities[s];
      g.append("line")
        .attr("x1", 0)
        .attr("x2", innerW)
        .attr("y1", y(cap))
        .attr("y2", y(cap))
        .attr("stroke", colorScale(String(s)))
        .attr("stroke-width", 1)
        .attr("stroke-dasharray", "3,3")
        .attr("opacity", 0.5);
    }

    const legendG = g.append("g").attr("transform", `translate(0, -18)`);
    for (let s = 0; s < stationCount; s++) {
      const label = `K${config.aidStations[s].km}`;
      const lg = legendG
        .append("g")
        .attr("transform", `translate(${s * 56}, 0)`);
      lg.append("line")
        .attr("x1", 0)
        .attr("x2", 16)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", colorScale(String(s)))
        .attr("stroke-width", 2);
      lg.append("text")
        .attr("x", 20)
        .attr("y", 4)
        .attr("fill", "#94a3b8")
        .style("font-size", "11px")
        .style("font-family", "var(--font-mono)")
        .text(label);
    }

    if (currentTimeIndex >= 0 && currentTimeIndex < timePoints.length) {
      const currentTime = timePoints[currentTimeIndex];
      if (currentTime >= xDomain[0] && currentTime <= xDomain[1]) {
        g.append("line")
          .attr("x1", x(currentTime))
          .attr("x2", x(currentTime))
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "#06b6d4")
          .attr("stroke-width", 2)
          .attr("stroke-dasharray", "4,4");
      }
    }
  }, [currentResult, currentTimeIndex, width]);

  return (
    <div className="card" style={{ padding: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 12,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600, color: "#f1f5f9" }}>
          补给站瞬时取用人数
        </div>
        <div style={{ fontSize: 12, color: "#64748b" }}>
          虚线 = 容量警戒线，红区 = 断供风险
        </div>
      </div>
      <div ref={containerRef} style={{ width: "100%" }}>
        <svg ref={svgRef} width={width} height={240} />
      </div>
    </div>
  );
}
