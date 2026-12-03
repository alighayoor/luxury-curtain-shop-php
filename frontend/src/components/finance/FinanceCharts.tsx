import { Price } from "../common/Price";
import {
  calculateAgingBuckets,
  type FinanceMetrics,
  type MonthlyFinancePoint,
} from "../../lib/finance-metrics";

interface FinanceChartsProps {
  metrics: FinanceMetrics;
  monthly: MonthlyFinancePoint[];
}

function MonthlyCashFlowChart({ points }: { points: MonthlyFinancePoint[] }) {
  const width = 720;
  const height = 260;
  const padding = { top: 24, right: 28, bottom: 48, left: 28 };
  const maxValue = Math.max(...points.map((point) => point.value_toman), 1);
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const coordinates = points.map((point, index) => ({
    ...point,
    x: padding.left + (chartWidth / Math.max(points.length - 1, 1)) * index,
    y: padding.top + chartHeight - (point.value_toman / maxValue) * chartHeight,
  }));
  const linePath = coordinates
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${coordinates.at(-1)?.x ?? padding.left} ${
    padding.top + chartHeight
  } L ${coordinates[0]?.x ?? padding.left} ${padding.top + chartHeight} Z`;

  return (
    <div className="finance-chart finance-chart--cashflow">
      <div className="finance-chart__head">
        <div>
          <span>جریان نقدینگی</span>
          <strong>دریافتی‌های ۶ ماه اخیر</strong>
        </div>
        <small>مبالغ به تومان</small>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="نمودار جریان نقدینگی">
        <defs>
          <linearGradient id="cashflow-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#d7b56d" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#d7b56d" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + chartHeight * ratio}
            y2={padding.top + chartHeight * ratio}
            stroke="rgba(244,239,231,0.10)"
          />
        ))}
        <path d={areaPath} fill="url(#cashflow-area)" />
        <path
          d={linePath}
          fill="none"
          stroke="#d7b56d"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coordinates.map((point) => (
          <g key={point.key}>
            <circle cx={point.x} cy={point.y} r="6" fill="#18130f" stroke="#e7a28d" strokeWidth="3" />
            <text
              x={point.x}
              y={height - 16}
              textAnchor="middle"
              fill="rgba(244,239,231,0.62)"
              fontSize="13"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function ReceivablesDonut({ metrics }: { metrics: FinanceMetrics }) {
  const segments = [
    { label: "وصول‌شده", value: metrics.total_collected_toman, color: "#77b89b" },
    { label: "سررسید گذشته", value: metrics.overdue_toman, color: "#e17b6c" },
    { label: "نزدیک سررسید", value: metrics.due_soon_toman, color: "#e3b866" },
    { label: "جاری", value: metrics.current_toman, color: "#7197c8" },
  ];
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  let cursor = 0;
  const gradient = segments
    .map((segment) => {
      const start = total > 0 ? (cursor / total) * 100 : 0;
      cursor += segment.value;
      const end = total > 0 ? (cursor / total) * 100 : 0;
      return `${segment.color} ${start}% ${end}%`;
    })
    .join(", ");

  return (
    <div className="finance-chart finance-chart--donut">
      <div className="finance-chart__head">
        <div>
          <span>ترکیب مطالبات</span>
          <strong>وضعیت وصول مالی</strong>
        </div>
      </div>
      <div className="finance-donut">
        <div
          className="finance-donut__ring"
          style={{ background: `conic-gradient(${gradient || "#3b342e 0 100%"})` }}
        >
          <div>
            <b>{metrics.collection_rate.toLocaleString("fa-IR")}٪</b>
            <span>نرخ وصول</span>
          </div>
        </div>
        <div className="finance-donut__legend">
          {segments.map((segment) => (
            <div key={segment.label}>
              <i style={{ background: segment.color }} />
              <span>{segment.label}</span>
              <Price value={segment.value} includeSuffix={false} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AgingBars({ metrics }: { metrics: FinanceMetrics }) {
  const buckets = calculateAgingBuckets(metrics);
  const maxValue = Math.max(...buckets.map((bucket) => bucket.value_toman), 1);
  return (
    <div className="finance-chart finance-chart--aging">
      <div className="finance-chart__head">
        <div>
          <span>مانده مطالبات</span>
          <strong>گزارش سن مطالبات</strong>
        </div>
      </div>
      <div className="finance-aging">
        {buckets.map((bucket) => (
          <div key={bucket.key}>
            <div>
              <span>{bucket.label}</span>
              <Price value={bucket.value_toman} />
            </div>
            <div className={`finance-aging__track finance-aging__track--${bucket.key}`}>
              <span style={{ width: `${(bucket.value_toman / maxValue) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FinanceCharts({ metrics, monthly }: FinanceChartsProps) {
  return (
    <div className="finance-charts">
      <MonthlyCashFlowChart points={monthly} />
      <ReceivablesDonut metrics={metrics} />
      <AgingBars metrics={metrics} />
    </div>
  );
}
