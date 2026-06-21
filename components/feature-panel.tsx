"use client"

import { useState } from "react"
import type { FeatureRow } from "@/lib/api"

interface FeaturePanelProps {
  features: FeatureRow[]
  shapAvailable: boolean
  analyzing: boolean
  onConfirm: (selected: string[]) => void
  onUseAll: () => void
}

export function FeaturePanel({
  features,
  shapAvailable,
  analyzing,
  onConfirm,
  onUseAll,
}: FeaturePanelProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(features.map((f) => [f.feature, f.keep])),
  )
  const toggle = (f: string) => setChecked((p) => ({ ...p, [f]: !p[f] }))
  const selected = features.map((f) => f.feature).filter((f) => checked[f])
  const mark = (on: boolean) => (on ? "var" : "—")

  return (
    <div className="mx-auto max-w-3xl rounded-lg border border-border bg-card p-6">
      <h2 className="text-base font-semibold text-foreground">Özellik Seçimi — 3 Yöntem Konsensüsü</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Her özellik SHAP, permütasyon ve Elastic Net ile değerlendirildi. Bir yöntemde
        ortalamanın üstünde çıkan özellik o yöntemce &quot;önemli&quot; sayılır. İşaretliler eğitime girecek.
        {!shapAvailable && " (SHAP kurulu değil — yalnızca permütasyon ve Elastic Net kullanıldı.)"}
      </p>

      <div className="mt-4 overflow-hidden rounded-md border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/60 text-muted-foreground">
              <th className="px-3 py-2 text-left font-medium">Tut</th>
              <th className="px-3 py-2 text-left font-medium">Özellik</th>
              <th className="px-3 py-2 text-center font-medium">SHAP</th>
              <th className="px-3 py-2 text-center font-medium">Permütasyon</th>
              <th className="px-3 py-2 text-center font-medium">Elastic Net</th>
              <th className="px-3 py-2 text-center font-medium">Konsensüs</th>
            </tr>
          </thead>
          <tbody>
            {features.map((f, i) => (
              <tr key={f.feature} className={i % 2 ? "bg-card" : "bg-muted/20"}>
                <td className="px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={!!checked[f.feature]}
                    onChange={() => toggle(f.feature)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                </td>
                <td className="px-3 py-1.5 font-medium text-foreground">{f.feature}</td>
                <td className="px-3 py-1.5 text-center text-muted-foreground">{shapAvailable ? mark(f.shap) : "—"}</td>
                <td className="px-3 py-1.5 text-center text-muted-foreground">{mark(f.perm)}</td>
                <td className="px-3 py-1.5 text-center text-muted-foreground">{mark(f.enet)}</td>
                <td className="px-3 py-1.5 text-center font-semibold text-foreground">
                  {f.consensus}/{shapAvailable ? 3 : 2}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => onConfirm(selected)}
          disabled={analyzing || selected.length === 0}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {analyzing ? "Eğitiliyor…" : `Seçili özelliklerle eğit (${selected.length})`}
        </button>
        <button
          onClick={onUseAll}
          disabled={analyzing}
          className="rounded-md border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          Hepsini kullan
        </button>
      </div>
    </div>
  )
}
