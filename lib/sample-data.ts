import type {
  AlgorithmOption,
  AnalysisResult,
  BoxStat,
  CurvePoint,
  HistogramBin,
  ProblemType,
  ShapFeature,
} from "./types"

// ---------------------------------------------------------------------------
// Sample data used to render the dashboard inside the v0 preview, where no
// live FastAPI backend is reachable. In production the API client replaces all
// of this with the real backend response (see lib/api.ts).
// ---------------------------------------------------------------------------

const TOP_FEATURES = [
  "Ru",
  "Re",
  "Al",
  "Cr",
  "Mo",
  "Co",
  "W",
  "TCP",
  "Cost",
  "Oxidation",
  "Grain_Size",
  "Phase",
  "Density",
  "Elongation",
  "Hardness",
]

export const ALGORITHMS: AlgorithmOption[] = [
  { id: "xgboost", label: "XGBoost", problemTypes: ["classification", "regression"] },
  { id: "random_forest", label: "Random Forest", problemTypes: ["classification", "regression"] },
  { id: "lightgbm", label: "LightGBM", problemTypes: ["classification", "regression"] },
  { id: "catboost", label: "CatBoost", problemTypes: ["classification", "regression"] },
  { id: "hist_gb", label: "HistGradientBoosting", problemTypes: ["classification", "regression"] },
  { id: "extra_trees", label: "Extra Trees", problemTypes: ["classification", "regression"] },
  { id: "svm", label: "SVM", problemTypes: ["classification"] },
  { id: "logistic", label: "Logistic Regression", problemTypes: ["classification"] },
  { id: "naive_bayes", label: "Naive Bayes", problemTypes: ["classification"] },
  { id: "ridge", label: "Ridge", problemTypes: ["regression"] },
  { id: "elasticnet", label: "ElasticNet", problemTypes: ["regression"] },
]

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function buildRoc(auc: number): CurvePoint[] {
  // generate a concave ROC curve with the given AUC-ish shape
  const pts: CurvePoint[] = []
  const k = Math.max(0.5, auc) // curvature
  for (let i = 0; i <= 20; i++) {
    const x = i / 20
    const y = Math.pow(x, 1 - k) // concave toward top-left
    pts.push({ x, y: Math.min(1, y) })
  }
  return pts
}

function buildPr(prAuc: number): CurvePoint[] {
  const pts: CurvePoint[] = []
  for (let i = 0; i <= 20; i++) {
    const x = i / 20 // recall
    const y = prAuc + (1 - prAuc) * (1 - x) * 0.9 - x * 0.15
    pts.push({ x, y: Math.max(0.4, Math.min(1, y)) })
  }
  return pts
}

function buildCalibration(): CurvePoint[] {
  const rng = seeded(7)
  return Array.from({ length: 11 }, (_, i) => {
    const x = i / 10
    return { x, y: Math.min(1, Math.max(0, x + (rng() - 0.5) * 0.12)) }
  })
}

function buildHistogram(): HistogramBin[] {
  // right-skewed distribution centered ~118 (matches regression screenshot)
  const bins: HistogramBin[] = []
  const rng = seeded(42)
  for (let i = 0; i < 26; i++) {
    const center = i * 20 + 10
    const skew = Math.exp(-Math.pow((center - 110) / 70, 2)) * 1250
    const noise = rng() * 60
    const count = Math.max(0, Math.round(skew - (center > 110 ? (center - 110) * 1.5 : 0) + noise))
    bins.push({ bin: String(center), count, kde: Math.round(count * 0.92) })
  }
  return bins
}

function buildBoxplots(): BoxStat[] {
  const rng = seeded(11)
  const features = TOP_FEATURES.slice(0, 6)
  const stats: BoxStat[] = []
  for (const f of features) {
    for (const cls of ["Standart (0)", "Hassas (1)"]) {
      const shift = cls === "Hassas (1)" ? 0.4 : -0.4
      const median = shift + (rng() - 0.5) * 0.6
      stats.push({
        feature: f,
        className: cls,
        min: median - 1.6,
        q1: median - 0.7,
        median,
        q3: median + 0.7,
        max: median + 1.6,
      })
    }
  }
  return stats
}

function buildShap(): ShapFeature[] {
  const rng = seeded(99)
  return TOP_FEATURES.map((feature, idx) => {
    const spread = (TOP_FEATURES.length - idx) / TOP_FEATURES.length
    const points = Array.from({ length: 40 }, () => {
      const value = rng()
      const shap = (rng() - 0.5) * spread * (value > 0.5 ? 1.1 : 0.9)
      return { shap, value }
    })
    return {
      feature,
      points,
      meanAbs: spread * 0.6,
    }
  })
}

function buildPredVsActual(): { actual: number; predicted: number }[] {
  const rng = seeded(123)
  return Array.from({ length: 400 }, () => {
    const actual = rng() * 500
    const predicted = actual + (rng() - 0.5) * 70
    return { actual, predicted: Math.max(0, predicted) }
  })
}

const featureImportanceClass = TOP_FEATURES.map((feature, i) => ({
  feature,
  importance: Math.round((0.2 - i * 0.011) * 1000) / 1000,
}))

const featureImportanceReg = TOP_FEATURES.map((feature, i) => ({
  feature,
  importance: Math.round((0.26 - i * 0.015) * 1000) / 1000,
}))

// ---------------------------------------------------------------------------
// CLASSIFICATION sample
// ---------------------------------------------------------------------------
const classificationResult: AnalysisResult = {
  projectName: "Alloy_Analysis",
  problemType: "classification",
  dataset: {
    fileName: "alloy_dataset.xlsx",
    rows: 12971,
    cols: 84,
    missingRate: 13.4,
    targetColumn: "Stress_Rupture_Class",
    groupColumn: "Alloy_ID",
    targetSubtype: "Binary (0/1)",
    positiveClass: "Hassas (1)",
    droppedLeakageColumns: ["oksidasyon_hizi", "Weight_Change", "Post_Test_Mass"],
  },
  estimatedTime: "~ 22 dakika",
  estimatedMemory: "~ 2.4 GB",
  cpuUsage: "Orta-Yüksek",
  columns: [
    { name: "Ru", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "Re", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "Al", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "Cr", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "Co", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "Mo", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "W", type: "float64", fillPct: 100, missingPct: 0, missingCount: 0 },
    { name: "TCP", type: "float64", fillPct: 82.36, missingPct: 17.64, missingCount: 2287 },
    { name: "Cost", type: "float64", fillPct: 73.12, missingPct: 26.88, missingCount: 3486 },
    { name: "Oxidation", type: "float64", fillPct: 91.45, missingPct: 8.55, missingCount: 1109 },
  ],
  dataTypeDistribution: [
    { label: "Numeric", count: 62, pct: 73.8 },
    { label: "Categorical", count: 19, pct: 22.6 },
    { label: "Boolean", count: 2, pct: 2.4 },
    { label: "Datetime", count: 1, pct: 1.2 },
  ],
  classDistribution: [
    { label: "Standart (0)", value: "0", count: 5484, pct: 57.6 },
    { label: "Hassas (1)", value: "1", count: 4030, pct: 42.4 },
  ],
  classStats: [
    { label: "Pozitif Sınıf", value: "Hassas (1)" },
    { label: "Negatif Sınıf", value: "Standart (0)" },
    { label: "Pozitif Oranı", value: "%42.4" },
    { label: "Negatif Oranı", value: "%57.6" },
    { label: "Dengesizlik Oranı", value: "1.36" },
    { label: "Toplam", value: "9.514" },
    { label: "Eksik Hedef", value: "0" },
  ],
  correlation: [
    { feature: "Ru", correlation: 0.71 },
    { feature: "Re", correlation: 0.64 },
    { feature: "Al", correlation: -0.58 },
    { feature: "Cr", correlation: 0.49 },
    { feature: "Mo", correlation: 0.41 },
    { feature: "Co", correlation: -0.33 },
    { feature: "W", correlation: 0.28 },
    { feature: "TCP", correlation: 0.22 },
  ],
  classFeatureBoxplots: buildBoxplots(),
  missingByColumn: [
    { feature: "Cost", correlation: 26.88 },
    { feature: "TCP", correlation: 17.64 },
    { feature: "Oxidation", correlation: 8.55 },
    { feature: "Density", correlation: 6.2 },
    { feature: "Elongation", correlation: 4.1 },
    { feature: "Yield_Strength", correlation: 3.5 },
    { feature: "Hardness", correlation: 2.7 },
    { feature: "Phase", correlation: 1.9 },
    { feature: "Grain_Size", correlation: 1.2 },
    { feature: "Conductivity", correlation: 0.6 },
  ],
  kfold: {
    bestModel: "XGBoost",
    folds: [
      { fold: "1", trainAuc: 0.947, valAuc: 0.876, trainF1: 0.889, valF1: 0.802, valAccuracy: 0.852, logLoss: 0.348 },
      { fold: "2", trainAuc: 0.949, valAuc: 0.882, trainF1: 0.896, valF1: 0.81, valAccuracy: 0.855, logLoss: 0.341 },
      { fold: "3", trainAuc: 0.945, valAuc: 0.881, trainF1: 0.892, valF1: 0.807, valAccuracy: 0.852, logLoss: 0.344 },
      { fold: "4", trainAuc: 0.948, valAuc: 0.887, trainF1: 0.898, valF1: 0.819, valAccuracy: 0.854, logLoss: 0.332 },
      { fold: "5", trainAuc: 0.946, valAuc: 0.883, trainF1: 0.895, valF1: 0.811, valAccuracy: 0.857, logLoss: 0.339 },
    ],
    summary: [
      { fold: "Ortalama", trainAuc: 0.947, valAuc: 0.882, trainF1: 0.894, valF1: 0.81, valAccuracy: 0.854, logLoss: 0.341 },
      { fold: "Std", trainAuc: 0.002, valAuc: 0.004, trainF1: 0.003, valF1: 0.006, valAccuracy: 0.002, logLoss: 0.006 },
    ],
  },
  models: [
    { name: "XGBoost", aucMean: 0.882, f1Mean: 0.81, accuracyMean: 0.856, logLossMean: 0.341, std: 0.004, gap: 0.065, best: true },
    { name: "LightGBM", aucMean: 0.874, f1Mean: 0.801, accuracyMean: 0.848, logLossMean: 0.352, std: 0.005, gap: 0.071 },
    { name: "CatBoost", aucMean: 0.871, f1Mean: 0.795, accuracyMean: 0.844, logLossMean: 0.358, std: 0.006, gap: 0.074 },
    { name: "Random Forest", aucMean: 0.861, f1Mean: 0.778, accuracyMean: 0.831, logLossMean: 0.387, std: 0.007, gap: 0.092 },
    { name: "HistGBM", aucMean: 0.856, f1Mean: 0.771, accuracyMean: 0.825, logLossMean: 0.392, std: 0.006, gap: 0.083 },
    { name: "Extra Trees", aucMean: 0.842, f1Mean: 0.753, accuracyMean: 0.809, logLossMean: 0.421, std: 0.008, gap: 0.105 },
  ],
  featureImportance: featureImportanceClass,
  shap: buildShap(),
  confusionMatrix: {
    labels: ["Standart (0)", "Hassas (1)"],
    matrix: [
      [4560, 924],
      [662, 3368],
    ],
    metrics: [
      { label: "Accuracy", value: "0.833" },
      { label: "Precision (Hassas)", value: "0.783" },
      { label: "Recall (Hassas)", value: "0.836" },
      { label: "F1 Score (Hassas)", value: "0.809" },
      { label: "ROC AUC", value: "0.882" },
      { label: "PR AUC", value: "0.846" },
    ],
  },
  rocCurve: buildRoc(0.882),
  rocAuc: 0.882,
  prCurve: buildPr(0.846),
  prAuc: 0.846,
  calibration: buildCalibration(),
  autoComments: [
    "Veri setinde toplam 12.971 gözlem ve 84 özellik bulunmaktadır.",
    "Hedef değişken dengesiz değildir (1.36 oranı).",
    "K-Fold analizinde veri sızıntısını önlemek için GroupKFold kullanılmıştır.",
    "XGBoost modeli en yüksek performansı göstermektedir.",
    "Modelin genelleme kabiliyeti yüksektir (ortalama AUC = 0.882).",
  ],
  reportSections: [
    { id: "dataset", label: "Dataset Özeti", enabled: true },
    { id: "data", label: "Veri Analizi", enabled: true },
    { id: "correlation", label: "Korelasyon Analizi", enabled: true },
    { id: "kfold", label: "K-Fold Sonuçları", enabled: true },
    { id: "models", label: "Model Karşılaştırma", enabled: true },
    { id: "confusion", label: "Confusion Matrix", enabled: true },
    { id: "roc", label: "ROC & PR Analizi", enabled: true },
    { id: "importance", label: "Özellik Önemi", enabled: true },
    { id: "shap", label: "SHAP Analizi", enabled: true },
    { id: "error", label: "Hata Analizi (Class)", enabled: true },
    { id: "comments", label: "Otomatik Yorum", enabled: true },
  ],
}

// ---------------------------------------------------------------------------
// REGRESSION sample
// ---------------------------------------------------------------------------
const regressionResult: AnalysisResult = {
  projectName: "Alloy_Analysis",
  problemType: "regression",
  dataset: {
    fileName: "alloy_dataset.xlsx",
    rows: 12971,
    cols: 84,
    missingRate: 13.4,
    targetColumn: "Stress_Rupture",
    groupColumn: "Alloy_ID",
    droppedLeakageColumns: ["oksidasyon_hizi", "Weight_Change", "Post_Test_Mass"],
  },
  estimatedTime: "~ 18 dakika",
  estimatedMemory: "~ 2.1 GB",
  cpuUsage: "Orta-Yüksek",
  columns: classificationResult.columns,
  dataTypeDistribution: classificationResult.dataTypeDistribution,
  regressionHistogram: buildHistogram(),
  regressionStats: [
    { label: "Min", value: "12.00" },
    { label: "Max", value: "452.80" },
    { label: "Mean", value: "118.47" },
    { label: "Median", value: "102.30" },
    { label: "Std", value: "42.19" },
    { label: "Q1", value: "85.10" },
    { label: "Q3", value: "134.20" },
    { label: "IQR", value: "49.10" },
  ],
  correlation: classificationResult.correlation,
  missingByColumn: classificationResult.missingByColumn,
  kfold: {
    bestModel: "XGBoost",
    folds: [
      { fold: "1", trainR2: 0.892, valR2: 0.781, rmse: 18.42, mae: 12.31, r2Gap: 0.111 },
      { fold: "2", trainR2: 0.885, valR2: 0.764, rmse: 19.15, mae: 12.89, r2Gap: 0.121 },
      { fold: "3", trainR2: 0.901, valR2: 0.792, rmse: 17.98, mae: 11.87, r2Gap: 0.109 },
      { fold: "4", trainR2: 0.887, valR2: 0.775, rmse: 18.76, mae: 12.45, r2Gap: 0.112 },
      { fold: "5", trainR2: 0.895, valR2: 0.782, rmse: 18.36, mae: 12.21, r2Gap: 0.113 },
    ],
    summary: [
      { fold: "Ortalama", trainR2: 0.892, valR2: 0.779, rmse: 18.53, mae: 12.35, r2Gap: 0.113 },
      { fold: "Std", trainR2: 0.006, valR2: 0.01, rmse: 0.42, mae: 0.36, r2Gap: 0.005 },
    ],
  },
  models: [
    { name: "XGBoost", r2Mean: 0.779, rmseMean: 18.53, maeMean: 12.35, std: 0.01, gap: 0.113, best: true },
    { name: "LightGBM", r2Mean: 0.768, rmseMean: 19.21, maeMean: 12.78, std: 0.012, gap: 0.124 },
    { name: "CatBoost", r2Mean: 0.761, rmseMean: 19.45, maeMean: 12.94, std: 0.011, gap: 0.131 },
    { name: "Random Forest", r2Mean: 0.748, rmseMean: 20.13, maeMean: 13.45, std: 0.014, gap: 0.142 },
    { name: "HistGBM", r2Mean: 0.742, rmseMean: 20.48, maeMean: 13.72, std: 0.013, gap: 0.138 },
    { name: "Extra Trees", r2Mean: 0.731, rmseMean: 21.14, maeMean: 14.11, std: 0.015, gap: 0.151 },
  ],
  featureImportance: featureImportanceReg,
  shap: buildShap(),
  predVsActual: buildPredVsActual(),
  kfoldScoreTrend: [
    { fold: "Fold 1", train: 0.9, val: 0.78 },
    { fold: "Fold 2", train: 0.885, val: 0.764 },
    { fold: "Fold 3", train: 0.901, val: 0.792 },
    { fold: "Fold 4", train: 0.887, val: 0.775 },
    { fold: "Fold 5", train: 0.895, val: 0.782 },
  ],
  residuals: buildPredVsActual().map((p) => ({
    predicted: p.predicted,
    residual: p.actual - p.predicted,
  })),
  autoComments: [
    "Veri setinde toplam 12.971 gözlem ve 84 özellik bulunmaktadır.",
    "Hedef değişken (Stress_Rupture) sağa çarpık bir dağılıma sahiptir.",
    "TCP, Cost ve Oxidation sütunlarında eksik veri oranı yüksektir.",
    "Korelasyon analizinde Ru, Re ve Al hedef değişken ile güçlü ilişki göstermektedir.",
    "XGBoost modeli en yüksek performansı göstermiştir.",
  ],
  reportSections: [
    { id: "dataset", label: "Dataset Özeti", enabled: true },
    { id: "data", label: "Veri Analizi", enabled: true },
    { id: "correlation", label: "Korelasyon Analizi", enabled: true },
    { id: "kfold", label: "K-Fold Sonuçları", enabled: true },
    { id: "models", label: "Model Karşılaştırma", enabled: true },
    { id: "importance", label: "Özellik Önemi", enabled: true },
    { id: "shap", label: "SHAP Analizi", enabled: true },
    { id: "error", label: "Hata Analizi", enabled: true },
    { id: "comments", label: "Otomatik Yorum", enabled: true },
  ],
}

export function getSampleResult(type: ProblemType): AnalysisResult {
  return type === "classification" ? classificationResult : regressionResult
}
