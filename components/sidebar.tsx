"use client"

import { useRef } from "react"
import { Database, ChevronDown } from "lucide-react"
import type { AlgorithmOption, ProblemType, RunMode } from "@/lib/types"
import { cn } from "@/lib/utils"

interface SidebarProps {
  problemType: ProblemType
  onProblemTypeChange: (t: ProblemType) => void
  algorithms: AlgorithmOption[]
  selectedAlgorithms: string[]
  onToggleAlgorithm: (id: string) => void
  onSelectAllAlgorithms: () => void
  runMode: RunMode
  onRunModeChange: (m: RunMode) => void
  // dataset + form state (lifted to Dashboard, wired to lib/api.ts)
  datasetName: string
  datasetRows: number
  datasetCols: number
  columns: string[]
  target: string
  onTargetChange: (v: string) => void
  group: string
  onGroupChange: (v: string) => void
  positiveClass: string
  onPositiveClassChange: (v: string) => void
  onPickFile: (file: File) => void
  onAnalyze: () => void
  analyzing: boolean
}

const MODES: { id: RunMode; title: string; desc: string }[] = [
  { id: "fast", title: "Fast Mode", desc: "Hızlı sonuçlar, temel analiz" },
  { id: "full", title: "Full Analysis Mode", desc: "K-Fold, tüm analizler, rapor" },
  { id: "research", title: "Research Mode", desc: "Optimizasyon dahil, en detaylı" },
]

function SectionTitle({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-sidebar-foreground/60">
      <span className="mr-1.5 text-sidebar-foreground/40">{index}.</span>
      {children}
    </h2>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-sidebar-foreground/70">
        {label}
      </label>
      {children}
    </div>
  )
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
}) {
  return (
    <div className="relative">
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-md border border-sidebar-border bg-sidebar-accent px-3 py-2 text-sm text-sidebar-foreground outline-none focus:border-primary"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-sidebar-foreground/40" />
    </div>
  )
}

export function Sidebar({
  problemType,
  onProblemTypeChange,
  algorithms,
  selectedAlgorithms,
  onToggleAlgorithm,
  onSelectAllAlgorithms,
  runMode,
  onRunModeChange,
  datasetName,
  datasetRows,
  datasetCols,
  columns,
  target,
  onTargetChange,
  group,
  onGroupChange,
  positiveClass,
  onPositiveClassChange,
  onPickFile,
  onAnalyze,
  analyzing,
}: SidebarProps) {
  const isClass = problemType === "classification"
  const fileRef = useRef<HTMLInputElement>(null)
  // Use uploaded columns when available, otherwise representative sample options.
  const sampleTargets = isClass
    ? ["Stress_Rupture_Class", "Failure_Mode", "Quality_Grade"]
    : ["Stress_Rupture", "Hardness", "Elongation"]
  const targetOptions = columns.length ? columns : sampleTargets
  const groupOptions = columns.length ? [...columns, "Yok"] : ["Alloy_ID", "Yok"]

  return (
    <aside className="no-scrollbar flex h-full w-72 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-4">
        <img
          src="/alloy_ml_analyzer_logo.svg"
          alt="ML Analyzer"
          className="h-12 w-12 shrink-0 object-contain"
        />
        <div className="flex flex-col leading-none">
          <span className="text-lg font-bold tracking-tight">
            ML Analyzer
          </span>
          <span className="text-[11px] text-sidebar-foreground/50">
            AI Research Platform
          </span>
        </div>
      </div>

      <div className="flex-1 px-4 py-4">
        {/* 1. Dataset */}
        <div className="mb-6">
          <SectionTitle index="1">Veri Seti</SectionTitle>
          <div className="rounded-lg border border-sidebar-border bg-sidebar-accent p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium">{datasetName}</p>
                  <p className="text-[11px] text-sidebar-foreground/50">
                    {datasetRows.toLocaleString("tr-TR")} satır, {datasetCols} sütun
                  </p>
                </div>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onPickFile(f)
                e.target.value = ""
              }}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="mt-3 w-full rounded-md border border-sidebar-border bg-transparent py-1.5 text-xs font-medium text-sidebar-foreground/80 transition hover:bg-sidebar-border/40"
            >
              Veri Yükle / Değiştir
            </button>
          </div>
        </div>

        {/* 2. Problem definition */}
        <div className="mb-6">
          <SectionTitle index="2">Problem Tanımı</SectionTitle>
          <Field label="Hedef Değişken">
            <Select value={target} options={targetOptions} onChange={onTargetChange} />
          </Field>

          <Field label="Problem Tipi">
            <div className="grid grid-cols-2 gap-1.5 rounded-md border border-sidebar-border bg-sidebar-accent p-1">
              {(["classification", "regression"] as ProblemType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => onProblemTypeChange(t)}
                  className={cn(
                    "rounded px-2 py-1.5 text-xs font-medium capitalize transition",
                    problemType === t
                      ? "bg-primary text-primary-foreground"
                      : "text-sidebar-foreground/60 hover:text-sidebar-foreground",
                  )}
                >
                  {t === "classification" ? "Classification" : "Regression"}
                </button>
              ))}
            </div>
          </Field>

          {isClass && (
            <Field label="Pozitif Sınıf (Hedef)">
              <Select
                value={positiveClass}
                options={["Hassas (1)", "Standart (0)"]}
                onChange={onPositiveClassChange}
              />
            </Field>
          )}

          <Field label="Grup (Group) Kolonu (İsteğe Bağlı)">
            <Select value={group} options={groupOptions} onChange={onGroupChange} />
          </Field>
        </div>

        {/* 3. Run mode */}
        <div className="mb-6">
          <SectionTitle index="3">Çalıştırma Modu</SectionTitle>
          <div className="space-y-2">
            {MODES.map((m) => {
              const active = runMode === m.id
              return (
                <button
                  key={m.id}
                  onClick={() => onRunModeChange(m.id)}
                  className={cn(
                    "flex w-full flex-col items-start rounded-lg border p-3 text-left transition",
                    active
                      ? "border-primary bg-primary/10"
                      : "border-sidebar-border bg-sidebar-accent hover:border-sidebar-foreground/30",
                  )}
                >
                  <p className={cn("text-sm font-medium", active && "text-primary")}>{m.title}</p>
                  <p className="text-[11px] text-sidebar-foreground/50">{m.desc}</p>
                </button>
              )
            })}
          </div>
        </div>

        {/* 4. Algorithm selection */}
        <div className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle index="4">Algoritma Seçimi</SectionTitle>
            <button
              onClick={onSelectAllAlgorithms}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Tümünü Seç
            </button>
          </div>
          <div className="space-y-1">
            {algorithms.map((a) => {
              const checked = selectedAlgorithms.includes(a.id)
              return (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-sidebar-accent"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleAlgorithm(a.id)}
                    className="h-4 w-4 rounded border-sidebar-border accent-primary"
                  />
                  <span className={cn(checked ? "text-sidebar-foreground" : "text-sidebar-foreground/60")}>
                    {a.label}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 border-t border-sidebar-border px-4 py-4">
        <button
          onClick={onAnalyze}
          disabled={analyzing}
          className="flex w-full items-center justify-center rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {analyzing ? "Analiz ediliyor…" : "Analizi Başlat"}
        </button>
        <button className="flex w-full items-center justify-center rounded-md border border-sidebar-border bg-transparent py-2.5 text-sm font-medium text-sidebar-foreground/80 transition hover:bg-sidebar-accent">
          Ayarlar
        </button>
      </div>
    </aside>
  )
}
