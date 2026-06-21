"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts"
import type { CurvePoint, HistogramBin, ShapFeature } from "@/lib/types"

// NOTE: reference base tokens defined on :root (not the @theme inline
// --color-* aliases, which are not emitted as standalone custom properties).
const PRIMARY = "var(--primary)"
const POS = "var(--chart-2)" // green
const NEG = "var(--chart-3)" // red
const WARN = "var(--chart-4)"
const AXIS = "var(--muted-foreground)"
const GRID = "var(--border)"

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--popover-foreground)",
}

/* ---------------- Class distribution bar ---------------- */
export function ClassDistChart({
  data,
}: {
  data: { label: string; count: number; pct: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={{ fill: AXIS, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]} label={{ position: "top", fill: AXIS, fontSize: 11 }}>
          {data.map((d, i) => (
            <Cell key={i} fill={i === 0 ? "var(--chart-3)" : "var(--chart-2)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Donut (data type distribution) ---------------- */
const DONUT_COLORS = [
  "var(--primary)",
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--chart-3)",
]
export function DonutChart({
  data,
  centerLabel,
  centerValue,
}: {
  data: { label: string; count: number; pct: number }[]
  centerLabel: string
  centerValue: string
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs text-muted-foreground">{centerLabel}</span>
        <span className="text-2xl font-bold text-foreground">{centerValue}</span>
      </div>
      <ul className="mt-2 space-y-1">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}
              />
              {d.label}
            </span>
            <span className="font-medium text-foreground">
              {d.count} (%{d.pct})
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------- Histogram + KDE (regression target) ---------------- */
export function HistogramChart({ data }: { data: HistogramBin[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="bin" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
        <YAxis tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey="count" fill="var(--primary)" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
        <Line type="monotone" dataKey="kde" stroke="var(--primary)" strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Horizontal bar (feature importance / correlation / missing) ---------------- */
export function HBarChart({
  data,
  dataKey,
  labelKey,
  color = "var(--primary)",
  height = 360,
  diverging = false,
}: {
  // generic row data; chart only reads dataKey + labelKey
  data: { [key: string]: number | string }[]
  dataKey: string
  labelKey: string
  color?: string
  height?: number
  diverging?: boolean
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart layout="vertical" data={data} margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey={labelKey}
          tick={{ fill: AXIS, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={70}
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey={dataKey} radius={[0, 4, 4, 0]}>
          {data.map((d, i) => {
            const v = Number(d[dataKey])
            return (
              <Cell
                key={i}
                fill={diverging ? (v < 0 ? "var(--chart-3)" : "var(--chart-2)") : color}
              />
            )
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------------- ROC / PR / Calibration curve ---------------- */
export function CurveChart({
  data,
  color,
  diagonal = false,
  xLabel,
  yLabel,
  refLabel,
}: {
  data: CurvePoint[]
  color: string
  diagonal?: boolean
  xLabel: string
  yLabel: string
  refLabel?: string
}) {
  const withDiag = data.map((p) => ({ ...p, diag: p.x }))
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={withDiag} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis
          dataKey="x"
          type="number"
          domain={[0, 1]}
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: xLabel, position: "insideBottom", offset: -8, fill: AXIS, fontSize: 11 }}
        />
        <YAxis
          domain={[0, 1]}
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: yLabel, angle: -90, position: "insideLeft", fill: AXIS, fontSize: 11 }}
        />
        <Tooltip contentStyle={tooltipStyle} />
        {diagonal && (
          <Line
            type="monotone"
            dataKey="diag"
            stroke={AXIS}
            strokeDasharray="5 5"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        )}
        <Line
          type="monotone"
          dataKey="y"
          stroke={color}
          strokeWidth={2.5}
          dot={false}
          name={refLabel}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Pred vs Actual scatter ---------------- */
export function ScatterPredChart({
  data,
}: {
  data: { actual: number; predicted: number }[]
}) {
  const max = Math.max(...data.map((d) => Math.max(d.actual, d.predicted)))
  const diag = [
    { actual: 0, predicted: 0 },
    { actual: max, predicted: max },
  ]
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ScatterChart margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis
          type="number"
          dataKey="actual"
          name="Gerçek"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: "Gerçek Değer", position: "insideBottom", offset: -8, fill: AXIS, fontSize: 11 }}
        />
        <YAxis
          type="number"
          dataKey="predicted"
          name="Tahmin"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: "Tahmin", angle: -90, position: "insideLeft", fill: AXIS, fontSize: 11 }}
        />
        <ZAxis range={[12, 12]} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
        <Scatter data={data} fill="var(--primary)" fillOpacity={0.35} />
        <Scatter data={diag} line={{ stroke: "var(--chart-3)", strokeWidth: 1.5 }} shape={() => <></>} />
      </ScatterChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Residuals scatter ---------------- */
export function ResidualChart({
  data,
}: {
  data: { predicted: number; residual: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ScatterChart margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis
          type="number"
          dataKey="predicted"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: "Tahmin", position: "insideBottom", offset: -8, fill: AXIS, fontSize: 11 }}
        />
        <YAxis
          type="number"
          dataKey="residual"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          label={{ value: "Artık (Residual)", angle: -90, position: "insideLeft", fill: AXIS, fontSize: 11 }}
        />
        <ZAxis range={[12, 12]} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
        <ReferenceLine y={0} stroke="var(--chart-3)" strokeWidth={1.5} />
        <Scatter data={data} fill="var(--primary)" fillOpacity={0.35} />
      </ScatterChart>
    </ResponsiveContainer>
  )
}

/* ---------------- K-Fold trend (train vs val) ---------------- */
export function KFoldTrendChart({
  data,
}: {
  data: { fold: string; train: number; val: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis dataKey="fold" tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis domain={[0.6, 1]} tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="train" stroke="var(--primary)" strokeWidth={2} name="Train" dot={{ r: 3 }} />
        <Line type="monotone" dataKey="val" stroke="var(--chart-2)" strokeWidth={2} name="Val" dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/* ---------------- SHAP beeswarm (approximation) ---------------- */
export function ShapBeeswarm({ data }: { data: ShapFeature[] }) {
  const rowH = 22
  const features = data.slice(0, 15)
  const allShap = features.flatMap((f) => f.points.map((p) => p.shap))
  const maxAbs = Math.max(...allShap.map(Math.abs), 0.001)

  return (
    <div className="flex">
      {/* feature labels */}
      <div className="flex flex-col justify-between pr-2 pt-1" style={{ height: features.length * rowH }}>
        {features.map((f) => (
          <span key={f.feature} className="text-[10px] leading-none text-muted-foreground" style={{ height: rowH }}>
            {f.feature}
          </span>
        ))}
      </div>
      {/* swarm */}
      <div className="relative flex-1">
        <div className="absolute left-1/2 top-0 h-full w-px bg-border" />
        {features.map((f, fi) => (
          <div key={f.feature} className="relative" style={{ height: rowH }}>
            {f.points.map((p, pi) => {
              const xPct = 50 + (p.shap / maxAbs) * 48
              // color: low feature value -> blue, high -> red
              const r = Math.round(59 + p.value * (239 - 59))
              const g = Math.round(130 - p.value * (130 - 68))
              const b = Math.round(246 - p.value * (246 - 68))
              return (
                <span
                  key={pi}
                  className="absolute h-1.5 w-1.5 rounded-full"
                  style={{
                    left: `${xPct}%`,
                    top: rowH / 2 - 3 + (pi % 5) - 2,
                    background: `rgb(${r},${g},${b})`,
                    opacity: 0.7,
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>
      {/* legend */}
      <div className="ml-2 flex flex-col items-center justify-between text-[9px] text-muted-foreground">
        <span>High</span>
        <div
          className="my-1 w-1.5 flex-1 rounded-full"
          style={{ background: "linear-gradient(to bottom, rgb(239,68,68), rgb(59,130,246))" }}
        />
        <span>Low</span>
      </div>
    </div>
  )
}
