// ---------------------------------------------------------------------------
// Shared types — these describe the JSON contract returned by the FastAPI
// backend (which imports engine.py). The frontend NEVER computes ML values;
// every number/chart below is filled at runtime from the backend response.
// ---------------------------------------------------------------------------

export type ProblemType = "classification" | "regression"

export type RunMode = "fast" | "full" | "research"

export interface ColumnInfo {
  name: string
  type: string
  fillPct: number
  missingPct: number
  missingCount: number
}

export interface DataTypeBucket {
  label: string
  count: number
  pct: number
}

export interface DatasetMeta {
  fileName: string
  rows: number
  cols: number
  missingRate: number
  targetColumn: string
  groupColumn: string | null
  /** classification only */
  targetSubtype?: string
  positiveClass?: string
  droppedLeakageColumns: string[]
}

export interface KeyValue {
  label: string
  value: string
}

export interface ClassDistItem {
  label: string
  value: string
  count: number
  pct: number
}

export interface HistogramBin {
  bin: string
  count: number
  /** smoothed density overlay value */
  kde?: number
}

export interface BoxStat {
  feature: string
  className: string
  min: number
  q1: number
  median: number
  q3: number
  max: number
}

export interface FoldRow {
  fold: string
  // classification
  trainAuc?: number
  valAuc?: number
  trainF1?: number
  valF1?: number
  valAccuracy?: number
  logLoss?: number
  // regression
  trainR2?: number
  valR2?: number
  rmse?: number
  mae?: number
  r2Gap?: number
}

export interface ModelRow {
  name: string
  // classification
  aucMean?: number
  f1Mean?: number
  accuracyMean?: number
  logLossMean?: number
  // regression
  r2Mean?: number
  rmseMean?: number
  maeMean?: number
  // shared
  std?: number
  gap?: number
  best?: boolean
}

export interface FeatureImportance {
  feature: string
  importance: number
  [key: string]: number | string
}

export interface ShapFeature {
  feature: string
  // beeswarm points: each point has a shap value and a normalized feature value (0..1)
  points: { shap: number; value: number }[]
  meanAbs: number
}

export interface ConfusionMatrix {
  labels: string[]
  // matrix[actual][predicted]
  matrix: number[][]
  metrics: KeyValue[]
}

export interface CurvePoint {
  x: number
  y: number
}

export interface ReportSection {
  id: string
  label: string
  enabled: boolean
}

export interface CorrelationItem {
  feature: string
  correlation: number
  [key: string]: number | string
}

export interface AnalysisResult {
  projectName: string
  problemType: ProblemType
  dataset: DatasetMeta
  estimatedTime: string
  estimatedMemory: string
  cpuUsage: string

  columns: ColumnInfo[]
  dataTypeDistribution: DataTypeBucket[]

  // ---- Target distribution (shape differs by problem type) ----
  classDistribution?: ClassDistItem[]
  classStats?: KeyValue[]
  regressionHistogram?: HistogramBin[]
  regressionStats?: KeyValue[]

  // ---- Data analysis ----
  correlation: CorrelationItem[]
  classFeatureBoxplots?: BoxStat[]
  missingByColumn: CorrelationItem[] // reuse {feature, value as correlation=pct}

  // ---- K-Fold ----
  kfold: {
    bestModel: string
    folds: FoldRow[]
    summary: FoldRow[] // ortalama + std rows
  }

  // ---- Models ----
  models: ModelRow[]

  // ---- Feature importance + SHAP ----
  featureImportance: FeatureImportance[]
  shap: ShapFeature[]

  // ---- Error analysis (classification) ----
  confusionMatrix?: ConfusionMatrix
  rocCurve?: CurvePoint[]
  rocAuc?: number
  prCurve?: CurvePoint[]
  prAuc?: number
  calibration?: CurvePoint[]

  // ---- Error analysis (regression) ----
  predVsActual?: { actual: number; predicted: number }[]
  kfoldScoreTrend?: { fold: string; train: number; val: number }[]
  residuals?: { predicted: number; residual: number }[]

  autoComments: string[]
  reportSections: ReportSection[]
}

export interface AlgorithmOption {
  id: string
  label: string
  problemTypes: ProblemType[]
}
