import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useResultStore } from "@/store/useResultStore";

export default function FinishHistogram() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(600);
  const currentResult = useResultStore((s) => s.currentResult);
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
    const margin = { top: 20, right: 16, bottom: 36, left: 56 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const finishTimes = currentResult.finishTimes.filter(
      (t) => t >= 2 * 3600 && t <= 7 * 3600,
    );
    const avgFinishTime = currentResult.summary.avgFinishTime;

    const xDomain: [number, number] = [2 * 3600, 7 * 3600];
    const x = d3.scaleLinear().domain(xDomain).range([0, innerW]);

    const binGenerator = d3.bin().domain(xDomain).thresholds(30);
    const bins = binGenerator(finishTimes);

    const yMax = d3.max(bins, (b) => b.length) || 1;
    const y = d3.scaleLinear().domain([0, yMax]).range([innerH, 0]).nice();

    const xAxis = d3
      .axisBottom(x)
      .ticks(6)
      .tickFormat((d) => `${(+d / 3600).toFixed(0)}h`);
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

    bins.forEach((bin) => {
      if (bin.length === 0) return;
      const barX = x(bin.x0!);
      const barW = Math.max(1, x(bin.x1!) - x(bin.x0!) - 1);
      const barY = y(bin.length);
      const barH = innerH - barY;
      const gradId = `bar-grad-${Math.random().toString(36).slice(2, 9)}`;
      const defs = svg.append("defs");
      const grad = defs
        .append("linearGradient")
        .attr("id", gradId)
        .attr("x1", "0%")
        .attr("y1", "100%")
        .attr("x2", "0%")
        .attr("y2", "0%");
      grad.append("stop").attr("offset", "0%").attr("stop-color", "#ec4899");
      grad.append("stop").attr("offset", "100%").attr("stop-color", "#8b5cf6");
      g.append("rect")
        .attr("x", barX)
        .attr("y", barY)
        .attr("width", barW)
        .attr("height", barH)
        .attr("fill", `url(#${gradId})`)
        .attr("rx", 2);
    });

    if (avgFinishTime >= xDomain[0] && avgFinishTime <= xDomain[1]) {
      g.append("line")
        .attr("x1", x(avgFinishTime))
        .attr("x2", x(avgFinishTime))
        .attr("y1", 0)
        .attr("y2", innerH)
        .attr("stroke", "#10b981")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "4,4");
      g.append("text")
        .attr("x", x(avgFinishTime) + 6)
        .attr("y", 14)
        .attr("fill", "#10b981")
        .style("font-size", "11px")
        .style("font-family", "var(--font-mono)")
        .text(`avg ${(avgFinishTime / 3600).toFixed(2)}h`);
    }
  }, [currentResult, width]);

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
          完赛时间分布
        </div>
        <div style={{ fontSize: 12, color: "#64748b" }}>
          绿线 = 平均完赛时间
        </div>
      </div>
      <div ref={containerRef} style={{ width: "100%" }}>
        <svg ref={svgRef} width={width} height={240} />
      </div>
    </div>
  );
}
