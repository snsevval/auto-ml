"use client"

import { useMemo, useState } from "react"
import type { ProblemType, RunMode, AnalysisResult } from "@/lib/types"
import { ALGORITHMS } from "@/lib/sample-data"
import {
  uploadDataset,
  runAnalysis,
  scanLeakage,
  scanFeatures,
  isBackendConfigured,
  type UploadResponse,
  type LeakageSuspect,
  type FeatureRow,
} from "@/lib/api"
import { Sidebar } from "./sidebar"
import { Topbar } from "./topbar"
import { TabsNav, type TabId } from "./tabs-nav"
import { TabContent } from "./tab-content"
import { RightRail } from "./right-rail"
import { LeakagePanel } from "./leakage-panel"
import { FeaturePanel } from "./feature-panel"

const SAMPLE_TARGET: Record<ProblemType, string> = {
  classification: "Stress_Rupture_Class",
  regression: "Stress_Rupture",
}

export function Dashboard() {
  const [problemType, setProblemType] = useState<ProblemType>("classification")
  const [runMode, setRunMode] = useState<RunMode>("full")
  const [activeTab, setActiveTab] = useState<TabId>("ozet")

  const availableAlgos = useMemo(
    () => ALGORITHMS.filter((a) => a.problemTypes.includes(problemType)),
    [problemType],
  )
  const [selected, setSelected] = useState<string[]>(
    () => ["xgboost", "random_forest", "lightgbm", "catboost", "hist_gb"],
  )

  // No result until the user uploads a dataset and runs an analysis.
  const [result, setResult] = useState<AnalysisResult | null>(null)

  // Upload + problem-definition form state (wired to lib/api.ts).
  const [upload, setUpload] = useState<UploadResponse | null>(null)
  const [localName, setLocalName] = useState<string | null>(null)
  const [target, setTarget] = useState<string>(SAMPLE_TARGET.classification)
  const [group, setGroup] = useState<string>("Alloy_ID")
  const [positiveClass, setPositiveClass] = useState<string>("Hassas (1)")
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leakageSuspects, setLeakageSuspects] = useState<LeakageSuspect[] | null>(null)
  const [featureRows, setFeatureRows] = useState<FeatureRow[] | null>(null)
  const [shapAvailable, setShapAvailable] = useState(false)
  const [pendingExclude, setPendingExclude] = useState<string[]>([])

  const toggleAlgo = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const selectAll = () => setSelected(availableAlgos.map((a) => a.id))

  const handleProblemTypeChange = (t: ProblemType) => {
    setProblemType(t)
    setActiveTab("ozet")
    // Keep the target valid when there is no uploaded dataset to pick columns from.
    if (!upload) setTarget(SAMPLE_TARGET[t])
  }

  const handlePickFile = async (file: File) => {
    setError(null)
    setLocalName(file.name)
    if (!isBackendConfigured) {
      // Preview mode: no backend to upload to — keep sample data, just show the name.
      setUpload(null)
      return
    }
    try {
      const res = await uploadDataset(file)
      setUpload(res)
      setProblemType(res.suggestedProblemType)
      // hedef sezilemezse ilk kolona düş (null select uyarısını önler)
      setTarget(res.suggestedTarget ?? res.columns[0] ?? "")
      setGroup(res.suggestedGroup ?? "Yok")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yükleme başarısız.")
    }
  }

  // Final step: train with the chosen exclusions + (optional) selected features.
  const runTraining = async (exclude: string[], keepFeatures: string[] | null) => {
    setAnalyzing(true)
    setError(null)
    try {
      const res = await runAnalysis({
        datasetId: upload?.datasetId ?? "",
        target,
        groupColumn: group === "Yok" ? null : group,
        problemType,
        positiveClass,
        algorithms: selected.filter((id) => availableAlgos.some((a) => a.id === id)),
        mode: runMode,
        excludeColumns: exclude,
        selectedFeatures: keepFeatures ?? undefined,
      })
      setResult(res)
      setLeakageSuspects(null)
      setFeatureRows(null)
      setActiveTab("ozet")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analiz başarısız.")
    } finally {
      setAnalyzing(false)
    }
  }

  // Step 2: feature selection (after leakage). Show the panel if features come back.
  const proceedToFeatureScan = async (exclude: string[]) => {
    setLeakageSuspects(null)
    setPendingExclude(exclude)
    setAnalyzing(true)
    try {
      const fs = await scanFeatures({
        datasetId: upload?.datasetId ?? "",
        target,
        groupColumn: group === "Yok" ? null : group,
        problemType,
        excludeColumns: exclude,
      })
      if (fs.features.length > 0) {
        setFeatureRows(fs.features)
        setShapAvailable(fs.shapAvailable)
        setAnalyzing(false)
        return
      }
    } catch {
      // Feature scan failed — fall back to training with all features.
    }
    await runTraining(exclude, null)
  }

  const handleAnalyze = async () => {
    setError(null)
    if (isBackendConfigured && !upload?.datasetId) {
      setError("Önce bir veri seti yükleyin.")
      return
    }
    // Step 1: leakage scan. If suspects exist, show that panel first; otherwise
    // continue straight to the feature-selection step.
    setAnalyzing(true)
    try {
      const scan = await scanLeakage({
        datasetId: upload?.datasetId ?? "",
        target,
        groupColumn: group === "Yok" ? null : group,
        problemType,
      })
      if (scan.suspects.length > 0) {
        setLeakageSuspects(scan.suspects)
        setAnalyzing(false)
        return
      }
    } catch {
      // Scan failed — don't block; proceed to feature scan.
    }
    await proceedToFeatureScan([])
  }

  const datasetName = upload?.fileName ?? localName ?? result?.dataset.fileName ?? "Veri seti seçilmedi"
  const datasetRows = upload?.rows ?? result?.dataset.rows ?? 0
  const datasetCols = upload?.cols ?? result?.dataset.cols ?? 0

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <Sidebar
        problemType={problemType}
        onProblemTypeChange={handleProblemTypeChange}
        algorithms={availableAlgos}
        selectedAlgorithms={selected.filter((id) => availableAlgos.some((a) => a.id === id))}
        onToggleAlgorithm={toggleAlgo}
        onSelectAllAlgorithms={selectAll}
        runMode={runMode}
        onRunModeChange={setRunMode}
        datasetName={datasetName}
        datasetRows={datasetRows}
        datasetCols={datasetCols}
        columns={upload?.columns ?? []}
        target={target}
        onTargetChange={setTarget}
        group={group}
        onGroupChange={setGroup}
        positiveClass={positiveClass}
        onPositiveClassChange={setPositiveClass}
        onPickFile={handlePickFile}
        onAnalyze={handleAnalyze}
        analyzing={analyzing}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar projectName={result?.projectName ?? "ML Analyzer"} problemType={problemType} />
        {result && !leakageSuspects && !featureRows && (
          <TabsNav active={activeTab} onChange={setActiveTab} problemType={problemType} />
        )}
        {error && (
          <div className="border-b border-destructive/30 bg-destructive/10 px-5 py-2 text-xs font-medium text-destructive">
            {error}
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-y-auto p-5">
            {leakageSuspects ? (
              <LeakagePanel
                suspects={leakageSuspects}
                columns={upload?.columns ?? []}
                target={target}
                group={group}
                analyzing={analyzing}
                onConfirm={(ex) => proceedToFeatureScan(ex)}
                onSkip={() => proceedToFeatureScan([])}
              />
            ) : featureRows ? (
              <FeaturePanel
                features={featureRows}
                shapAvailable={shapAvailable}
                analyzing={analyzing}
                onConfirm={(sel) => runTraining(pendingExclude, sel)}
                onUseAll={() => runTraining(pendingExclude, null)}
              />
            ) : result ? (
              <TabContent tab={activeTab} result={result} datasetId={upload?.datasetId ?? null} />
            ) : (
              <EmptyState analyzing={analyzing} />
            )}
          </main>
          {result && !leakageSuspects && !featureRows && <RightRail result={result} />}
        </div>
      </div>
    </div>
  )
}

function EmptyState({ analyzing }: { analyzing: boolean }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="max-w-md text-center">
        {analyzing ? (
          <>
            <p className="text-lg font-semibold text-foreground">Analiz çalışıyor…</p>
            <p className="mt-2 text-sm text-muted-foreground">Model eğitiliyor, lütfen bekleyin.</p>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold text-foreground">Henüz veri yok</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Başlamak için soldaki panelden bir veri seti yükleyin, hedef değişkeni seçin ve
              &quot;Analizi Başlat&quot;a basın.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
