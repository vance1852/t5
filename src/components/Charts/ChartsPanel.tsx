import WaveGanttChart from "./WaveGanttChart";
import DensityHeatmap from "./DensityHeatmap";
import FinishHistogram from "./FinishHistogram";
import AidStationUsageChart from "./AidStationUsageChart";

export default function ChartsPanel() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gridTemplateRows: "auto auto",
        gap: 16,
        width: "100%",
        height: "100%",
      }}
    >
      <WaveGanttChart />
      <DensityHeatmap />
      <FinishHistogram />
      <AidStationUsageChart />
    </div>
  );
}
