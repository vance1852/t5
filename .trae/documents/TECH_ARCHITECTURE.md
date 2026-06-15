## 1. 架构设计

```mermaid
graph TB
    subgraph "UI 层"
        A["控制面板 React 组件"]
        B["赛道可视化 D3 + SVG"]
        C["联动图表 D3 + SVG"]
        D["诊断面板 React 组件"]
        E["方案对比 React 组件"]
    end
    subgraph "状态管理层"
        F["Zustand Store: 仿真参数"]
        G["Zustand Store: 仿真结果时序数据"]
        H["Zustand Store: UI 状态(播放/时间点)"]
    end
    subgraph "仿真内核层 (纯 TypeScript)"
        I["选手生成器: 正态分布成绩+配速衰减参数"]
        J["赛道建模: 路段+瓶颈+补给站"]
        K["逐时间步仿真引擎: 位置更新+瓶颈排队+拥堵回堵"]
        L["统计聚合器: 密度/排队/完赛/补给数据"]
        M["优化搜索器: 网格搜索+随机搜索"]
    end
    subgraph "工具层"
        N["TypeScript 类型定义"]
        O["数学工具(分布采样/插值)"]
    end
    A --> F
    F --> K
    I --> K
    J --> K
    K --> L
    L --> G
    G --> B
    G --> C
    G --> D
    G --> E
    H --> B
    H --> C
    M --> F
    O --> I
    O --> K
    N --> F
    N --> G
```

## 2. 技术选型说明

- **前端框架**: React@18 + TypeScript@5
- **构建工具**: Vite@5（配置端口 6627）
- **状态管理**: Zustand@4（轻量、支持订阅切片）
- **可视化**: D3@7（路径生成、比例尺、颜色插值、轴、直方图、热力图）
- **样式**: TailwindCSS@3 + CSS 变量（深色赛博仪表盘主题）
- **数学/统计**: 手写 Box-Muller 正态采样、无外部依赖
- **纯前端无后端**: 所有计算在浏览器主线程+Web Worker 中完成

## 3. 模块划分与文件结构

```
src/
├── types/                 # 全局类型定义
│   └── simulation.ts      # Runner/Segment/Bottleneck/SimConfig/SimResult
├── simulation/            # 仿真内核（纯 TS，无 React 依赖）
│   ├── runnerGenerator.ts # 生成符合真实分布的选手数据
│   ├── courseBuilder.ts   # 构建赛道: 标准 42.195km 含预设瓶颈
│   ├── engine.ts          # 核心仿真循环: step() 函数
│   ├── bottleneck.ts      # 瓶颈排队与拥堵回堵算法
│   ├── stats.ts           # 结果统计聚合
│   └── optimizer.ts       # 参数搜索优化
├── utils/
│   ├── math.ts            # 正态采样、clamp、lerp
│   └── time.ts            # 时间格式化
├── store/
│   ├── useConfigStore.ts  # 仿真参数
│   ├── useResultStore.ts  # 仿真结果
│   └── useUIStore.ts      # 播放/时间/选中方案
├── components/
│   ├── ControlPanel/      # 左侧参数面板
│   ├── CourseViz/         # D3 赛道可视化
│   ├── Charts/            # 4 张联动图
│   ├── Diagnostics/       # 问题诊断
│   ├── Comparison/        # 方案对比
│   └── Optimizer/         # 自动优化 UI
├── styles/
│   └── theme.css          # CSS 变量、全局样式
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 核心数据模型

```typescript
// 选手
interface Runner {
  id: number;
  waveIndex: number;          // 所属出发区
  startTime: number;          // 实际出发时间(秒)
  expectedFinishTime: number; // 预估完赛时间(秒)
  paceFactor: number;         // 配速因子 0.8~1.2
  fatigueProfile: number;     // 疲劳系数(后半程掉速率)
  bonkPoint: number | null;   // 撞墙位置(km)，null 表示不撞墙
  dnfChance: number;          // 退赛概率
  status: 'waiting' | 'running' | 'finished' | 'dnf';
  positionKm: number;         // 当前里程位置
  currentPace: number;        // 当前配速(秒/km)
  finishTime: number | null;
}

// 赛道段
interface Segment {
  id: number;
  startKm: number;
  endKm: number;
  lengthKm: number;
  capacityPerSec: number;     // 每秒通行人数(非瓶颈=∞)
  isBottleneck: boolean;
  bottleneckType?: 'narrow_bridge' | 'turnaround' | 'uphill';
  widthMeters: number;
}

// 补给站
interface AidStation {
  id: number;
  positionKm: number;
  capacityPerSec: number;     // 每秒可服务人数
  stockWater: number;         // 水杯存量
  stockGel: number;           // 能量胶存量
  served: number[];           // 每秒服务人数记录
}

// 仿真配置
interface SimConfig {
  totalRunners: number;
  waveCount: number;
  waveIntervalSec: number;
  timeStepSec: number;
  aidStations: { positionKm: number; capacity: number }[];
  bottlenecks: { km: number; type: string; capacity: number }[];
}

// 仿真结果
interface SimResult {
  config: SimConfig;
  timePoints: number[];       // 所有采样时间点
  segmentDensity: number[][]; // [segmentId][timeIndex] = 人/km
  segmentQueue: number[][];   // [segmentId][timeIndex] = 排队人数
  runnerCountAtKm: number[][];// [kmIndex][timeIndex]
  finishTimes: number[];      // 所有完赛选手时间
  aidStationUsage: number[][];// [stationId][timeIndex]
  diagnostics: WarningItem[];
  summary: {
    maxDensity: number;
    maxQueue: number;
    avgFinishTime: number;
    dnfCount: number;
    aidStationOutages: { stationId: number; duration: number }[];
  };
}
```

## 5. 仿真核心算法说明

### 5.1 瓶颈排队与拥堵回堵（最易错点）

采用**路段密度波传播模型**：
1. 每段有容量 `C`（人/秒），当该段人数密度 `D > D_critical` 时，实际流出速率降至 `C`
2. 上游流入量 > 下游流出量时，排队人数 `Q` 累积
3. 排队向后传播：当上游段出口排队长度超过段长时，排队起点向上游段延伸，上游段密度同步升高，形成回堵波
4. 每个时间步更新：`newDensity = (prevDensity * length + inflow - outflow) / length`

### 5.2 配速衰减模型

```
pace(t, km) = basePace * (1 + fatigueProfile * max(0, km-30)/12 * 0.6)
            * (bonkPoint && km > bonkPoint ? 2.0 : 1.0)
```
后半程 30km 后配速线性下降 0~60%，撞墙选手配速翻倍

### 5.3 选手成绩分布

采用**混合正态分布**拟合真实马拉松完赛时间：
- 精英组 μ=2.5h σ=0.2h (占 5%)
- 进阶组 μ=3.5h σ=0.4h (占 25%)
- 大众组 μ=4.5h σ=0.6h (占 55%)
- 慢跑组 μ=5.5h σ=0.8h (占 15%)

### 5.4 自动优化策略

网格化搜索空间：
- 出发区数量：{5, 6, 7, 8, 10}
- 每枪间隔：{120s, 180s, 240s, 300s, 360s}
- 每区人数按预估成绩从快到慢非均匀分配
目标函数：最小化 `maxDensity * 0.6 + maxQueue * 0.3 + dnfCount * 0.1`

## 6. 性能策略

- 仿真在 Web Worker 中执行，避免阻塞 UI
- 结果数据降采样存储（每 30 秒一个采样点而非每 10 秒）
- D3 渲染使用 requestAnimationFrame 节流
- 赛道 SVG 线段预先生成，仅更新 fill 属性
