"use client"

import { useMemo, useState } from "react"
import type { LeakageSuspect } from "@/lib/api"

interface LeakagePanelProps {
  suspects: LeakageSuspect[]
  columns: string[]
  target: string
  group: string
  analyzing: boolean
  onConfirm: (exclude: string[]) => void
  onSkip: () => void
}

const SEVERITY_LABEL: Record<string, string> = {
  kesin: "kesin",
  gri: "gri bölge",
}

export function LeakagePanel({
  suspects,
  columns,
  target,
  group,
  analyzing,
  onConfirm,
  onSkip,
}: LeakagePanelProps) {
  // checked state for suspects (pre-checked when the backend marks it suspected)
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(suspects.map((s) => [s.column, s.suspected])),
  )
  // columns the user added manually (not in the suspect list)
  const [manual, setManual] = useState<string[]>([])
  const [pick, setPick] = useState("")

  const listed = useMemo(
    () => new Set([...suspects.map((s) => s.column), ...manual]),
    [suspects, manual],
  )
  const addable = columns.filter((c) => c !== target && c !== group && !listed.has(c))

  const toggle = (col: string) => setChecked((p) => ({ ...p, [col]: !p[col] }))

  const addManual = (col: string) => {
    if (!col) return
    setManual((p) => [...p, col])
    setChecked((p) => ({ ...p, [col]: true }))
    setPick("")
  }

  const selected = Object.keys(checked).filter((c) => checked[c])

  return (
    <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-6">
      <h2 className="text-base font-semibold text-foreground">Olası Veri Sızıntısı</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Bu sütunlar hedefi tek başına şüpheli derecede iyi biliyor. Eğitime girerse sonuç
        sahte yüksek çıkar. Çıkarmak istediklerini işaretle, sonra devam et.
      </p>

      <div className="mt-4 divide-y divide-border rounded-md border border-border">
        {suspects.map((s) => (
          <label key={s.column} className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
            <input
              type="checkbox"
              checked={!!checked[s.column]}
              onChange={() => toggle(s.column)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{s.column}</span>
              <span className="block text-xs text-muted-foreground">{s.reason}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{SEVERITY_LABEL[s.severity]}</span>
          </label>
        ))}

        {manual.map((col) => (
          <label key={col} className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
            <input
              type="checkbox"
              checked={!!checked[col]}
              onChange={() => toggle(col)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{col}</span>
              <span className="block text-xs text-muted-foreground">elle eklendi</span>
            </span>
          </label>
        ))}
      </div>

      {addable.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Başka sütun ekle:</span>
          <select
            value={pick}
            onChange={(e) => addManual(e.target.value)}
            className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">kolon adı seç…</option>
            {addable.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => onConfirm(selected)}
          disabled={analyzing}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {analyzing ? "Çalışıyor…" : `Seçili sütunları çıkar ve devam et (${selected.length})`}
        </button>
        <button
          onClick={onSkip}
          disabled={analyzing}
          className="rounded-md border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          Hiçbirini çıkarma
        </button>
      </div>
    </div>
  )
}
