"use client"

import { ChevronRight } from "lucide-react"
import type { ProblemType } from "@/lib/types"
import { cn } from "@/lib/utils"

export type TabId =
  | "ozet"
  | "veri"
  | "kfold"
  | "modeller"
  | "onem"
  | "shap"
  | "tahminler"
  | "hata"
  | "rapor"

interface TabsNavProps {
  active: TabId
  onChange: (t: TabId) => void
  problemType: ProblemType
}

export function getTabs(problemType: ProblemType): { id: TabId; label: string }[] {
  const errorLabel = problemType === "classification" ? "Hata Analizi (Class)" : "Hata Analizi"
  return [
    { id: "ozet", label: "Özet" },
    { id: "veri", label: "Veri Analizi" },
    { id: "kfold", label: "K-Fold Analizi" },
    { id: "modeller", label: "Modeller" },
    { id: "onem", label: "Özellik Önemi" },
    { id: "shap", label: "SHAP Analizi" },
    { id: "tahminler", label: "Tahminler" },
    { id: "hata", label: errorLabel },
    { id: "rapor", label: "Rapor" },
  ]
}

export function TabsNav({ active, onChange, problemType }: TabsNavProps) {
  const tabs = getTabs(problemType)
  return (
    <nav className="flex items-center gap-1 overflow-x-auto border-b border-border bg-card px-4">
      {tabs.map((t, i) => (
        <div key={t.id} className="flex items-center">
          <button
            onClick={() => onChange(t.id)}
            className={cn(
              "whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition",
              active === t.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
          {i < tabs.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-border" />}
        </div>
      ))}
    </nav>
  )
}
