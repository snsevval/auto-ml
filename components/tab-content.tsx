"use client"

import { Database, Table2, Percent, Target, Users } from "lucide-react"
import type { AnalysisResult } from "@/lib/types"
import { getReportUrl, isBackendConfigured } from "@/lib/api"
import type { TabId } from "./tabs-nav"
import { Card, CardHeader, Badge, SectionLink } from "./ui-kit"
import {
  ClassDistChart,
  DonutChart,
  HistogramChart,
  HBarChart,
  CurveChart,
  ScatterPredChart,
  ResidualChart,
  KFoldTrendChart,
  ShapBeeswarm,
} from "./charts"

export function TabContent({
  tab,
  result,
  datasetId,
}: {
  tab: TabId
  result: AnalysisResult
  datasetId: string | null
}) {
  switch (tab) {
    case "ozet":
      return <OzetTab result={result} />
    case "veri":
      return <VeriTab result={result} />
    case "kfold":
      return <KFoldTab result={result} />
    case "modeller":
      return <ModellerTab result={result} />
    case "onem":
      return <OnemTab result={result} />
    case "shap":
      return <ShapTab result={result} />
    case "tahminler":
      return <TahminlerTab result={result} />
    case "hata":
      return <HataTab result={result} />
    case "rapor":
      return <RaporTab result={result} datasetId={datasetId} />
    default:
      return null
  }
}

/* ============================ KPI MARQUEE ============================ */
function KpiMarquee({ result }: { result: AnalysisResult }) {
  const { dataset, problemType } = result
  const isClass = problemType === "classification"
  const kpis = [
    { icon: Database, label: "Toplam Satır", value: dataset.rows.toLocaleString("tr-TR") },
    { icon: Table2, label: "Toplam Sütun", value: String(dataset.cols) },
    { icon: Percent, label: "Eksik Veri Oranı", value: `%${dataset.missingRate}` },
    { icon: Target, label: "Problem Tipi", value: isClass ? "Classification" : "Regression" },
    ...(isClass ? [{ icon: Users, label: "Hedef Dağılımı", value: dataset.targetSubtype ?? "" }] : []),
    { icon: Users, label: "Grup Kolonu", value: dataset.groupColumn ?? "Yok" },
  ]

  // Render the list twice for a seamless, continuous loop.
  const Track = () => (
    <div className="flex shrink-0 items-stretch">
      {kpis.map((k, i) => (
        <div key={`${k.label}-${i}`} className="flex items-center gap-2.5 border-r border-border px-6 py-3">
          <k.icon className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{k.label}</span>
          <span className="font-mono text-sm font-bold text-foreground">{k.value}</span>
        </div>
      ))}
    </div>
  )

  return (
    <div className="marquee-paused overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex w-max animate-marquee">
        <Track />
        <Track />
      </div>
    </div>
  )
}

/* ============================ ÖZET ============================ */
function OzetTab({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  return (
    <div className="space-y-4">
      <KpiMarquee result={result} />

      {/* Target distribution row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <CardHeader
            className="px-0 pt-0"
            title={
              isClass
                ? `Hedef Sınıf Dağılımı (${result.dataset.targetColumn})`
                : `Hedef Değişken Dağılımı (${result.dataset.targetColumn})`
            }
          />
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              {isClass ? (
                <ClassDistChart data={result.classDistribution!} />
              ) : (
                <HistogramChart data={result.regressionHistogram!} />
              )}
            </div>
            <StatsTable rows={isClass ? result.classStats! : result.regressionStats!} />
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Veri Tipi Dağılımı" />
          <div className="mt-3">
            <DonutChart
              data={result.dataTypeDistribution}
              centerLabel="Toplam"
              centerValue={String(result.dataset.cols)}
            />
          </div>
        </Card>
      </div>

      {/* K-Fold + models + (confusion | trend) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <CardHeader
            className="px-0 pt-0"
            title={`K-Fold (5-Fold GroupKFold) — En İyi: ${result.kfold.bestModel}`}
          />
          <div className="mt-3">
            <KFoldMiniTable result={result} />
            <div className="mt-3">
              <SectionLink>K-Fold Detayını Gör</SectionLink>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            className="px-0 pt-0"
            title={isClass ? "Model Karşılaştırma (Ortalama AUC)" : "Model Karşılaştırma (Ortalama R²)"}
          />
          <div className="mt-3">
            <ModelMiniTable result={result} />
            <div className="mt-3">
              <SectionLink>Tüm Modelleri Gör</SectionLink>
            </div>
          </div>
        </Card>

        {isClass ? (
          <Card className="p-5">
            <CardHeader className="px-0 pt-0" title="Confusion Matrix (En İyi Model)" />
            <ConfusionMatrixView result={result} compact />
          </Card>
        ) : (
          <Card className="p-5">
            <CardHeader className="px-0 pt-0" title="K-Fold R² Dağılımı" />
            <div className="mt-3">
              <KFoldTrendChart data={result.kfoldScoreTrend!} />
            </div>
          </Card>
        )}
      </div>

      {/* bottom chart row */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {isClass ? (
          <>
            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title="ROC Curve" />
              <CurveChart data={result.rocCurve!} color="var(--primary)" diagonal xLabel="FPR" yLabel="TPR" />
            </Card>
            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title="Precision-Recall Curve" />
              <CurveChart data={result.prCurve!} color="var(--chart-3)" xLabel="Recall" yLabel="Precision" />
            </Card>
          </>
        ) : (
          <>
            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title="Tahmin vs Gerçek" />
              <ScatterPredChart data={result.predVsActual!} />
            </Card>
            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title="Artık (Residual) Analizi" />
              <ResidualChart data={result.residuals!} />
            </Card>
          </>
        )}
        <Card className="p-4">
          <CardHeader className="px-0 pt-0" title="Özellik Önemi (Top 15)" />
          <HBarChart data={result.featureImportance} dataKey="importance" labelKey="feature" height={300} />
        </Card>
        <Card className="p-4">
          <CardHeader className="px-0 pt-0" title="SHAP Summary (Top 15)" />
          <div className="mt-3">
            <ShapBeeswarm data={result.shap} />
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ============================ shared mini views ============================ */
function StatsTable({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-muted/60 text-muted-foreground">
            <th className="px-3 py-2 text-left font-medium">İstatistik</th>
            <th className="px-3 py-2 text-right font-medium">Değer</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.label} className={i % 2 ? "bg-card" : "bg-muted/20"}>
              <td className="px-3 py-1.5 text-muted-foreground">{r.label}</td>
              <td className="px-3 py-1.5 text-right font-medium text-foreground">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function KFoldMiniTable({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  const rows = [...result.kfold.folds, ...result.kfold.summary]
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-[11px]">
        <thead>
          <tr className="bg-muted/60 text-muted-foreground">
            <th className="px-2 py-2 text-left font-medium">Fold</th>
            {isClass ? (
              <>
                <th className="px-2 py-2 text-right font-medium">Val AUC</th>
                <th className="px-2 py-2 text-right font-medium">Val F1</th>
                <th className="px-2 py-2 text-right font-medium">Val Acc</th>
                <th className="px-2 py-2 text-right font-medium">LogLoss</th>
              </>
            ) : (
              <>
                <th className="px-2 py-2 text-right font-medium">Val R²</th>
                <th className="px-2 py-2 text-right font-medium">RMSE</th>
                <th className="px-2 py-2 text-right font-medium">MAE</th>
                <th className="px-2 py-2 text-right font-medium">R² Gap</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => {
            const isSummary = f.fold === "Ortalama" || f.fold === "Std"
            return (
              <tr key={f.fold} className={isSummary ? "bg-secondary/50 font-semibold" : "bg-card"}>
                <td className="px-2 py-1.5 text-foreground">{f.fold}</td>
                {isClass ? (
                  <>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.valAuc}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.valF1}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.valAccuracy}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.logLoss}</td>
                  </>
                ) : (
                  <>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.valR2}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.rmse}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.mae}</td>
                    <td className="px-2 py-1.5 text-right text-foreground">{f.r2Gap}</td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ModelMiniTable({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-[11px]">
        <thead>
          <tr className="bg-muted/60 text-muted-foreground">
            <th className="px-2 py-2 text-left font-medium">Model</th>
            {isClass ? (
              <>
                <th className="px-2 py-2 text-right font-medium">AUC</th>
                <th className="px-2 py-2 text-right font-medium">F1</th>
                <th className="px-2 py-2 text-right font-medium">Acc</th>
                <th className="px-2 py-2 text-right font-medium">LogLoss</th>
              </>
            ) : (
              <>
                <th className="px-2 py-2 text-right font-medium">R²</th>
                <th className="px-2 py-2 text-right font-medium">RMSE</th>
                <th className="px-2 py-2 text-right font-medium">MAE</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {result.models.map((m) => (
            <tr key={m.name} className={m.best ? "bg-success/10 font-semibold" : "bg-card"}>
              <td className="px-2 py-1.5 text-foreground">{m.name}</td>
              {isClass ? (
                <>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.aucMean}</td>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.f1Mean}</td>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.accuracyMean}</td>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.logLossMean}</td>
                </>
              ) : (
                <>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.r2Mean}</td>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.rmseMean}</td>
                  <td className="px-2 py-1.5 text-right text-foreground">{m.maeMean}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ConfusionHeatmap({ labels, matrix }: { labels: string[]; matrix: number[][] }) {
  const max = Math.max(1, ...matrix.flat())
  const n = labels.length
  return (
    <div>
    <div className="flex items-stretch gap-2">
      {/* Y ekseni başlığı */}
      <div className="flex items-center justify-center">
        <span className="rotate-180 text-[11px] font-medium text-muted-foreground [writing-mode:vertical-rl]">
          Gerçek
        </span>
      </div>

      {/* satır etiketleri | bitişik blok  —  altta: boş | sütun etiketleri */}
      <div className="grid flex-1" style={{ gridTemplateColumns: "max-content 1fr" }}>
        {/* satır etiketleri */}
        <div className="flex flex-col pr-2">
          {labels.map((l) => (
            <div key={l} className="flex flex-1 items-center justify-end text-right text-[10px] leading-tight text-muted-foreground">
              {l}
            </div>
          ))}
        </div>

        {/* tek parça (bitişik) ısı haritası bloğu */}
        <div
          className="grid overflow-hidden rounded-lg"
          style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
        >
          {matrix.map((row, r) => {
            const rowSum = row.reduce((a, b) => a + b, 0)
            return row.map((v, c) => {
              const t = v / max
              const pct = rowSum ? Math.round((100 * v) / rowSum) : 0
              return (
                <div
                  key={`${r}-${c}`}
                  className="flex h-24 flex-col items-center justify-center"
                  style={{
                    background: `rgba(100, 123, 75, ${0.08 + 0.92 * t})`,
                    color: t > 0.5 ? "#fff" : "var(--foreground)",
                  }}
                >
                  <span className="text-lg font-bold leading-none">{v.toLocaleString("tr-TR")}</span>
                  <span className="mt-1 text-[11px] opacity-90">%{pct}</span>
                </div>
              )
            })
          })}
        </div>

        {/* boş köşe (satır etiketi sütununun altı) */}
        <div />
        {/* sütun etiketleri — blokla hizalı */}
        <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
          {labels.map((l) => (
            <div key={l} className="pt-1 text-center text-[10px] leading-tight text-muted-foreground">
              {l}
            </div>
          ))}
        </div>
      </div>

      {/* renk skalası */}
      <div className="flex flex-col items-center justify-center gap-1 pl-1">
        <span className="text-[9px] text-muted-foreground">çok</span>
        <div
          className="h-24 w-2.5 rounded"
          style={{ background: "linear-gradient(to top, rgba(100,123,75,0.08), rgba(100,123,75,1))" }}
        />
        <span className="text-[9px] text-muted-foreground">az</span>
      </div>
    </div>
      <p className="mt-2 text-center text-[11px] font-medium text-muted-foreground">Tahmin →</p>
    </div>
  )
}

function ConfusionMatrixView({ result, compact = false }: { result: AnalysisResult; compact?: boolean }) {
  const cm = result.confusionMatrix
  if (!cm) return null
  return (
    <div className="mt-3">
      <ConfusionHeatmap labels={cm.labels} matrix={cm.matrix} />
      {!compact && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {cm.metrics.map((m) => (
            <div key={m.label} className="rounded-lg border border-border bg-muted/30 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">{m.label}</p>
              <p className="text-sm font-semibold text-foreground">{m.value}</p>
            </div>
          ))}
        </div>
      )}
      {compact && (
        <div className="mt-3">
          <SectionLink>Detaylı Metrikleri Gör</SectionLink>
        </div>
      )}
    </div>
  )
}

/* ============================ VERİ ANALİZİ ============================ */
function VeriTab({ result }: { result: AnalysisResult }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Eksik Veri Oranı (İlk 10 Sütun)" />
          <div className="mt-3">
            <HBarChart data={result.missingByColumn} dataKey="correlation" labelKey="feature" color="var(--chart-3)" height={320} />
          </div>
        </Card>
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Hedef ile Korelasyon (Top Özellik)" />
          <div className="mt-3">
            <HBarChart data={result.correlation} dataKey="correlation" labelKey="feature" diverging height={320} />
          </div>
        </Card>
      </div>
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Kolon Doluluk Tablosu (İlk 10)" />
        <div className="mt-3 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted/60 text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Kolon</th>
                <th className="px-3 py-2 text-left font-medium">Tip</th>
                <th className="px-3 py-2 text-right font-medium">Dolu (%)</th>
                <th className="px-3 py-2 text-right font-medium">Eksik (%)</th>
                <th className="px-3 py-2 text-right font-medium">Eksik Sayı</th>
              </tr>
            </thead>
            <tbody>
              {result.columns.map((c, i) => (
                <tr key={c.name} className={i % 2 ? "bg-card" : "bg-muted/20"}>
                  <td className="px-3 py-1.5 font-medium text-foreground">{c.name}</td>
                  <td className="px-3 py-1.5 text-muted-foreground">{c.type}</td>
                  <td className="px-3 py-1.5 text-right text-foreground">{c.fillPct.toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right text-foreground">{c.missingPct.toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right text-foreground">{c.missingCount.toLocaleString("tr-TR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

/* ============================ K-FOLD ============================ */
function KFoldTab({ result }: { result: AnalysisResult }) {
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title={`K-Fold (5-Fold GroupKFold) — En İyi Model: ${result.kfold.bestModel}`} />
        <div className="mt-3">
          <KFoldMiniTable result={result} />
        </div>
      </Card>
      {result.problemType === "regression" && result.kfoldScoreTrend && (
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="K-Fold R² Dağılımı (Train vs Val)" />
          <div className="mt-3">
            <KFoldTrendChart data={result.kfoldScoreTrend} />
          </div>
        </Card>
      )}
    </div>
  )
}

/* ============================ MODELLER ============================ */
function ModellerTab({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  return (
    <Card className="p-5">
      <CardHeader className="px-0 pt-0" title="Tüm Model Karşılaştırması" action={<Badge variant="success">En İyi: {result.kfold.bestModel}</Badge>} />
      <div className="mt-3 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-muted/60 text-muted-foreground">
              <th className="px-3 py-2 text-left font-medium">Model</th>
              {isClass ? (
                <>
                  <th className="px-3 py-2 text-right font-medium">AUC (Mean)</th>
                  <th className="px-3 py-2 text-right font-medium">F1 (Mean)</th>
                  <th className="px-3 py-2 text-right font-medium">Accuracy (Mean)</th>
                  <th className="px-3 py-2 text-right font-medium">LogLoss (Mean)</th>
                </>
              ) : (
                <>
                  <th className="px-3 py-2 text-right font-medium">R² (Mean)</th>
                  <th className="px-3 py-2 text-right font-medium">RMSE (Mean)</th>
                  <th className="px-3 py-2 text-right font-medium">MAE (Mean)</th>
                </>
              )}
              <th className="px-3 py-2 text-right font-medium">Std</th>
              <th className="px-3 py-2 text-right font-medium">Gap</th>
            </tr>
          </thead>
          <tbody>
            {result.models.map((m) => (
              <tr key={m.name} className={m.best ? "bg-success/10 font-semibold" : "bg-card"}>
                <td className="px-3 py-2 text-foreground">
                  {m.name} {m.best && <Badge variant="success" className="ml-1">En İyi</Badge>}
                </td>
                {isClass ? (
                  <>
                    <td className="px-3 py-2 text-right text-foreground">{m.aucMean}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.f1Mean}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.accuracyMean}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.logLossMean}</td>
                  </>
                ) : (
                  <>
                    <td className="px-3 py-2 text-right text-foreground">{m.r2Mean}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.rmseMean}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.maeMean}</td>
                  </>
                )}
                <td className="px-3 py-2 text-right text-foreground">{m.std}</td>
                <td className="px-3 py-2 text-right text-foreground">{m.gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

/* ============================ ÖZELLİK ÖNEMİ ============================ */
function OnemTab({ result }: { result: AnalysisResult }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Özellik Önemi (Gain) — Top 15" />
        <div className="mt-3">
          <HBarChart data={result.featureImportance} dataKey="importance" labelKey="feature" height={420} />
        </div>
      </Card>
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Hedef ile Korelasyon" />
        <div className="mt-3">
          <HBarChart data={result.correlation} dataKey="correlation" labelKey="feature" diverging height={420} />
        </div>
      </Card>
    </div>
  )
}

/* ============================ SHAP ============================ */
function ShapTab({ result }: { result: AnalysisResult }) {
  return (
    <Card className="p-5">
      <CardHeader
        className="px-0 pt-0"
        title="SHAP Summary (Top 15)"
        action={<span className="text-[11px] text-muted-foreground">SHAP value (impact on model output)</span>}
      />
      <div className="mt-4">
        <ShapBeeswarm data={result.shap} />
      </div>
    </Card>
  )
}

/* ============================ TAHMİNLER ============================ */
function TahminlerTab({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  return (
    <Card className="p-5">
      <CardHeader className="px-0 pt-0" title="Tahminler" />
      <p className="mt-1 text-xs text-muted-foreground">
        {isClass
          ? "Modelin yeni gözlemler için sınıf olasılıklarını tahmin ettiği arayüz. Backend /predict endpoint'i ile beslenir."
          : "Modelin yeni gözlemler için sürekli hedef değerini tahmin ettiği arayüz. Backend /predict endpoint'i ile beslenir."}
      </p>
      <div className="mt-4">
        {isClass ? (
          <CurveChart data={result.calibration!} color="var(--primary)" diagonal xLabel="Predicted Probability" yLabel="Observed" />
        ) : (
          <ScatterPredChart data={result.predVsActual!} />
        )}
      </div>
    </Card>
  )
}

/* ============================ HATA ANALİZİ ============================ */
function HataTab({ result }: { result: AnalysisResult }) {
  const isClass = result.problemType === "classification"
  if (isClass) {
    return (
      <div className="space-y-4">
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Confusion Matrix & Metrikler" />
          <ConfusionMatrixView result={result} />
        </Card>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-4">
            <CardHeader className="px-0 pt-0" title={`ROC Curve (AUC = ${result.rocAuc})`} />
            <CurveChart data={result.rocCurve!} color="var(--primary)" diagonal xLabel="FPR" yLabel="TPR" />
          </Card>
          <Card className="p-4">
            <CardHeader className="px-0 pt-0" title={`PR Curve (AUC = ${result.prAuc})`} />
            <CurveChart data={result.prCurve!} color="var(--chart-3)" xLabel="Recall" yLabel="Precision" />
          </Card>
          <Card className="p-4">
            <CardHeader className="px-0 pt-0" title="Model Calibration Curve" />
            <CurveChart data={result.calibration!} color="var(--primary)" diagonal xLabel="Predicted" yLabel="Observed" />
          </Card>
        </div>
      </div>
    )
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Tahmin vs Gerçek" />
        <ScatterPredChart data={result.predVsActual!} />
      </Card>
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Artık (Residual) Dağılımı" />
        <ResidualChart data={result.residuals!} />
      </Card>
    </div>
  )
}

/* ============================ RAPOR ============================ */
function RaporTab({ result, datasetId }: { result: AnalysisResult; datasetId: string | null }) {
  const canDownload = isBackendConfigured && !!datasetId
  return (
    <Card className="p-5">
      <CardHeader
        className="px-0 pt-0"
        title="Rapor Bölümleri"
        action={
          <a
            href={canDownload ? getReportUrl(datasetId!, "docx") : undefined}
            aria-disabled={!canDownload}
            className={
              canDownload
                ? "rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                : "cursor-not-allowed rounded-md bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground"
            }
          >
            Raporu İndir (DOCX)
          </a>
        }
      />
      <p className="mt-1 text-xs text-muted-foreground">
        {canDownload
          ? "Backend /report endpoint'i seçili bölümlerle DOCX üretir."
          : "Rapor indirmek için backend'i bağlayın (NEXT_PUBLIC_API_URL) ve bir veri seti analiz edin."}
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {result.reportSections.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
            <input type="checkbox" defaultChecked={s.enabled} className="h-4 w-4 rounded border-border accent-primary" />
            <span className="text-sm text-foreground">{s.label}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
