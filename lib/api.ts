import type { AnalysisResult, ProblemType, RunMode } from "./types"
import { getSampleResult } from "./sample-data"

// Base URL of the FastAPI backend (which imports engine.py).
// Set NEXT_PUBLIC_API_URL in your environment to point at the running backend,
// e.g. http://localhost:8000
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? ""

export interface UploadResponse {
  datasetId: string
  fileName: string
  rows: number
  cols: number
  suggestedTarget: string | null
  suggestedGroup: string | null
  suggestedProblemType: ProblemType
  columns: string[]
}

export interface RunConfig {
  datasetId: string
  target: string
  groupColumn: string | null
  problemType: ProblemType
  positiveClass?: string
  algorithms: string[]
  mode: RunMode
  excludeColumns?: string[]
  selectedFeatures?: string[]
}

export interface FeatureRow {
  feature: string
  shap: boolean
  perm: boolean
  enet: boolean
  consensus: number
  keep: boolean
}

export interface FeatureScan {
  features: FeatureRow[]
  shapAvailable: boolean
  methods?: number
}

export interface LeakageSuspect {
  column: string
  score: number
  severity: "kesin" | "gri"
  reason: string
  suspected: boolean
}

export interface LeakageScan {
  suspects: LeakageSuspect[]
  metric: string
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init)
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`API ${path} failed: ${res.status} ${text}`)
  }
  return res.json() as Promise<T>
}

/** POST /upload — sends the CSV/XLSX, returns dataset preview + suggestions. */
export async function uploadDataset(file: File): Promise<UploadResponse> {
  const form = new FormData()
  form.append("file", file)
  return api<UploadResponse>("/upload", { method: "POST", body: form })
}

/**
 * POST /analyze — runs engine.py via FastAPI and returns the full result.
 * Falls back to bundled sample data when no backend URL is configured (preview).
 */
export async function runAnalysis(config: RunConfig): Promise<AnalysisResult> {
  if (!API_BASE) {
    // Preview mode: no backend reachable, use representative sample data.
    await new Promise((r) => setTimeout(r, 600))
    return getSampleResult(config.problemType)
  }
  return api<AnalysisResult>("/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  })
}

/**
 * POST /scan-leakage — checks each column for target leakage before training.
 * Returns no suspects in preview mode (no backend), so the flow proceeds directly.
 */
export async function scanLeakage(req: {
  datasetId: string
  target: string
  groupColumn: string | null
  problemType: ProblemType
}): Promise<LeakageScan> {
  if (!API_BASE) return { suspects: [], metric: "AUC" }
  return api<LeakageScan>("/scan-leakage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  })
}

/**
 * POST /feature-scan — ranks features via SHAP + permutation + Elastic Net (after
 * leakage removal). Returns no features in preview mode so the flow proceeds directly.
 */
export async function scanFeatures(req: {
  datasetId: string
  target: string
  groupColumn: string | null
  problemType: ProblemType
  excludeColumns: string[]
}): Promise<FeatureScan> {
  if (!API_BASE) return { features: [], shapAvailable: false }
  return api<FeatureScan>("/feature-scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  })
}

/** GET /report?dataset_id=…&format=docx — returns the report download URL. */
export function getReportUrl(datasetId: string, format: "pdf" | "docx" | "xlsx" = "docx"): string {
  const q = new URLSearchParams({ dataset_id: datasetId, format })
  return `${API_BASE}/report?${q.toString()}`
}

export const isBackendConfigured = Boolean(API_BASE)
