import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useResultStore } from "@/store/useResultStore";
import { useUIStore } from "@/store/useUIStore";

export default function DensityHeatmap() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(600);
  const currentResult = useResultStore((s) => s.currentResult);
  const currentTimeIndex = useUIStore((s) => s.currentTimeIndex);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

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
    const margin = { top: 20, right: 16, bottom: 36, left: 80 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const config = currentResult.config;
    const timePoints = currentResult.timePoints;
    const bottleneckLabels = config.bottlenecks.map(
      (b) => `K${b.km}-${b.type}`,
    );
    const bottleneckSegmentIndices = config.bottlenecks.map((b) =>
      Math.floor(b.km),
    );

    const xDomain: [number, number] = [
      0,
      Math.min(7 * 3600, timePoints[timePoints.length - 1] ?? 7 * 3600),
    ];
    const x = d3.scaleLinear().domain(xDomain).range([0, innerW]);
    const y = d3
      .scaleBand()
      .domain(bottleneckLabels)
      .range([0, innerH])
      .padding(0.1);

    const colorScale = d3
      .scaleSequential(d3.interpolateYlOrRd)
      .domain([0, 1500])
      .clamp(true);

    const binCount = Math.min(84, timePoints.length);
    const binEdges = d3
      .range(binCount + 1)
      .map((i) => xDomain[0] + (i * (xDomain[1] - xDomain[0])) / binCount);

    const xAxis = d3
      .axisBottom(x)
      .ticks(6)
      .tickFormat((d) => `${(+d / 3600).toFixed(1)}h`);
    const yAxis = d3.axisLeft(y);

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

    const cellW = innerW / binCount;
    const cellH = y.bandwidth();

    bottleneckLabels.forEach((label, bIdx) => {
      const segIdx = bottleneckSegmentIndices[bIdx];
      for (let bin = 0; bin < binCount; bin++) {
        const tStart = binEdges[bin];
        const tEnd = binEdges[bin + 1];
        const iStart = d3.bisectLeft(timePoints, tStart);
        const iEnd = d3.bisectRight(timePoints, tEnd);
        let sum = 0;
        let cnt = 0;
        for (
          let i = iStart;
          i < iEnd && i < currentResult.segmentDensity[segIdx]?.length;
          i++
        ) {
          sum += currentResult.segmentDensity[segIdx][i] || 0;
          cnt++;
        }
        const avg = cnt > 0 ? sum / cnt : 0;
        g.append("rect")
          .attr("x", bin * cellW)
          .attr("y", y(label)!)
          .attr("width", cellW)
          .attr("height", cellH)
          .attr("fill", colorScale(avg))
          .attr("rx", 1)
          .on("mouseenter", function (event) {
            if (tooltipRef.current) {
              tooltipRef.current.style.display = "block";
              tooltipRef.current.innerHTML = `<div style="font-family:var(--font-mono);font-size:12px"><div style="color:#f1f5f9">${label}</div><div style="color:#94a3b8">时段: ${(tStart / 3600).toFixed(2)}h - ${(tEnd / 3600).toFixed(2)}h</div><div style="color:#f59e0b">密度: ${avg.toFixed(1)}</div></div>`;
              const rect = containerRef.current?.getBoundingClientRect();
              if (rect) {
                tooltipRef.current.style.left = `${event.clientX - rect.left + 10}px`;
                tooltipRef.current.style.top = `${event.clientY - rect.top - 10}px`;
              }
            }
          })
          .on("mouseleave", function () {
            if (tooltipRef.current) tooltipRef.current.style.display = "none";
          });
      }
    });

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
          .attr("stroke-dasharray", "4,4")
          .attr("pointer-events", "none");
      }
    }
  }, [currentResult, currentTimeIndex, width]);

  return (
    <div className="card" style={{ padding: 16, position: "relative" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 12,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600, color: "#f1f5f9" }}>
          各瓶颈段密度热力图
        </div>
        <div style={{ fontSize: 12, color: "#64748b" }}>
          密度 0 ~ 1500 (黄→橙→红)
        </div>
      </div>
      <div ref={containerRef} style={{ width: "100%", position: "relative" }}>
        <svg ref={svgRef} width={width} height={240} />
        <div
          ref={tooltipRef}
          style={{
            display: "none",
            position: "absolute",
            pointerEvents: "none",
            background: "rgba(15, 23, 42, 0.95)",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            borderRadius: 6,
            padding: 8,
            zIndex: 10,
          }}
        />
      </div>
    </div>
  );
}
