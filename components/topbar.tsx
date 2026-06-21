"use client"

import { Pencil, Bell, HelpCircle } from "lucide-react"
import type { ProblemType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface TopbarProps {
  projectName: string
  problemType: ProblemType
}

export function Topbar({ projectName, problemType }: TopbarProps) {
  const isClass = problemType === "classification"
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Proje:</span>
        <h1 className="text-base font-semibold text-foreground">{projectName}</h1>
        <span
          className={cn(
            "text-xs font-semibold",
            isClass ? "text-primary" : "text-success",
          )}
        >
          {isClass ? "Classification" : "Regression"}
        </span>
        <button className="text-muted-foreground hover:text-foreground" aria-label="Proje adını düzenle">
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button className="rounded-md p-2 text-muted-foreground hover:bg-muted" aria-label="Bildirimler">
          <Bell className="h-4 w-4" />
        </button>
        <button className="rounded-md p-2 text-muted-foreground hover:bg-muted" aria-label="Yardım">
          <HelpCircle className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 rounded-md border border-border px-2 py-1">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
            U
          </div>
          <span className="text-xs font-medium text-foreground">User</span>
        </div>
      </div>
    </header>
  )
}
