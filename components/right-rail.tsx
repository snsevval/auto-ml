"use client"

import { CheckCircle2, FileText, File, FileSpreadsheet } from "lucide-react"
import type { AnalysisResult } from "@/lib/types"

export function RightRail({ result }: { result: AnalysisResult }) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-5 overflow-y-auto border-l border-border bg-card px-4 py-5 xl:flex">
      {/* Auto comments */}
      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Otomatik Yorumlar
        </h3>
        <ul className="space-y-3">
          {result.autoComments.map((c, i) => (
            <li key={i} className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span className="text-xs leading-relaxed text-muted-foreground">{c}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Speed & performance */}
      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">
          Hız &amp; Performans
        </h3>
        <dl className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Analiz Süresi</dt>
            <dd className="font-medium text-foreground">{result.estimatedTime}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Bellek (RSS)</dt>
            <dd className="font-medium text-foreground">{result.estimatedMemory}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">CPU Kullanımı</dt>
            <dd className="font-medium text-foreground">{result.cpuUsage}</dd>
          </div>
        </dl>
      </section>

      {/* Report settings */}
      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">
          Rapor Ayarları
        </h3>
        <p className="mb-2 text-xs font-medium text-foreground">Rapora Eklenecek Bölümler</p>
        <ul className="space-y-2">
          {result.reportSections.map((s) => (
            <li key={s.id}>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  defaultChecked={s.enabled}
                  className="h-3.5 w-3.5 rounded border-border accent-primary"
                />
                {s.label}
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Generate report */}
      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">Raporu Oluştur</h3>
        <div className="grid grid-cols-3 gap-2">
          <ReportBtn icon={<FileText className="h-4 w-4" />} label="PDF" />
          <ReportBtn icon={<File className="h-4 w-4" />} label="DOCX" />
          <ReportBtn icon={<FileSpreadsheet className="h-4 w-4" />} label="Excel" />
        </div>
      </section>
    </aside>
  )
}

function ReportBtn({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="flex flex-col items-center gap-1 rounded-lg border border-border bg-secondary/50 py-2.5 text-[11px] font-medium text-foreground transition hover:bg-secondary">
      <span className="text-primary">{icon}</span>
      {label}
    </button>
  )
}
