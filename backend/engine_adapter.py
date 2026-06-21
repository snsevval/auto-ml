"""
engine_adapter.py
=================

The agent (this backend) NEVER reimplements ML logic. It imports `engine.py`
as a library and calls its functions. This module is the single place where we
adapt whatever `engine.py` returns into the JSON contract the frontend expects.

------------------------------------------------------------------------------
ASSUMED engine.py CONTRACT
------------------------------------------------------------------------------
We assume `engine.py` exposes the following callables. If your real function
names differ, change ONLY the thin wrappers in this file — nothing else.

    engine.load_dataset(file_path: str) -> pandas.DataFrame
        Load an xlsx/csv into a DataFrame.

    engine.profile_dataset(df, target, group=None) -> dict
        Basic profiling: row/col counts, missing rate, dtype distribution,
        per-column fill stats, target distribution / histogram, correlations.

    engine.run_analysis(
        df,
        target: str,
        problem_type: str,            # "classification" | "regression"
        algorithms: list[str],
        mode: str = "full",           # "fast" | "full" | "research"
        positive_class: str | None = None,
        group_col: str | None = None,
    ) -> AnalysisOutput
        Runs GroupKFold CV across the selected algorithms, fits the best model,
        computes feature importance, SHAP values, and (per problem type) the
        confusion matrix / ROC / PR / calibration OR pred-vs-actual / residuals.

        The returned object (dict or dataclass) is expected to expose keys/attrs:
            best_model: str
            fold_metrics: list[dict]
            model_metrics: list[dict]
            feature_importance: list[dict]      # {feature, importance}
            shap_values: list[dict]             # {feature, points:[{shap,value}], mean_abs}
            # classification:
            confusion_matrix: dict              # {labels, matrix, metrics}
            roc_curve, pr_curve, calibration: list[dict]  # {x, y}
            roc_auc, pr_auc: float
            # regression:
            pred_vs_actual: list[dict]          # {actual, predicted}
            residuals: list[dict]               # {predicted, residual}
            kfold_trend: list[dict]             # {fold, train, val}
        auto_comments: list[str]

    engine.predict(model_artifact, records: list[dict]) -> list[float | dict]
        Predict on new rows using a fitted model artifact.

    engine.generate_report(result, sections: list[str], fmt: str) -> bytes
        Produce a PDF / DOCX / XLSX report. Returns the file bytes.

------------------------------------------------------------------------------
Helpers below normalize dict-or-attr access so the adapter works whether
engine returns dicts or dataclass-like objects.
"""

from __future__ import annotations

from typing import Any

try:
    import engine  # the user's library — imported, never reimplemented
except Exception as exc:  # pragma: no cover - surfaced clearly at runtime
    engine = None
    _IMPORT_ERROR = exc
else:
    _IMPORT_ERROR = None


def _require_engine() -> None:
    if engine is None:
        raise RuntimeError(
            "engine.py could not be imported. Place engine.py on the Python "
            f"path next to this backend. Original error: {_IMPORT_ERROR!r}"
        )


def _get(obj: Any, key: str, default: Any = None) -> Any:
    """Read `key` from a dict or an object attribute, with a default."""
    if obj is None:
        return default
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


# --------------------------------------------------------------------------- #
# Thin pass-through wrappers around engine.py
# --------------------------------------------------------------------------- #
def load_dataset(file_path: str):
    _require_engine()
    return engine.load_dataset(file_path)


def profile_dataset(df, target: str, group: str | None = None) -> dict:
    _require_engine()
    return engine.profile_dataset(df, target, group)


def run_analysis(df, *, target, problem_type, algorithms, mode, positive_class, group_col):
    _require_engine()
    return engine.run_analysis(
        df,
        target=target,
        problem_type=problem_type,
        algorithms=algorithms,
        mode=mode,
        positive_class=positive_class,
        group_col=group_col,
    )


def predict(model_artifact, records: list[dict]):
    _require_engine()
    return engine.predict(model_artifact, records)


def generate_report(result, sections: list[str], fmt: str) -> bytes:
    _require_engine()
    return engine.generate_report(result, sections, fmt)


# --------------------------------------------------------------------------- #
# Mapping engine output -> frontend JSON contract (lib/types.ts: AnalysisResult)
# --------------------------------------------------------------------------- #
def build_analysis_result(
    *,
    project_name: str,
    problem_type: str,
    profile: dict,
    analysis: Any,
    dataset_meta: dict,
) -> dict:
    """Compose the exact JSON shape the Next.js frontend consumes."""
    is_class = problem_type == "classification"

    result: dict[str, Any] = {
        "projectName": project_name,
        "problemType": problem_type,
        "dataset": dataset_meta,
        "estimatedTime": _get(profile, "estimated_time", ""),
        "estimatedMemory": _get(profile, "estimated_memory", ""),
        "cpuUsage": _get(profile, "cpu_usage", ""),
        "columns": _get(profile, "columns", []),
        "dataTypeDistribution": _get(profile, "data_type_distribution", []),
        "correlation": _get(profile, "correlation", []),
        "missingByColumn": _get(profile, "missing_by_column", []),
        "kfold": {
            "bestModel": _get(analysis, "best_model", ""),
            "folds": _get(analysis, "fold_metrics", []),
            "summary": _get(analysis, "fold_summary", []),
        },
        "models": _get(analysis, "model_metrics", []),
        "featureImportance": _get(analysis, "feature_importance", []),
        "shap": _get(analysis, "shap_values", []),
        "autoComments": _get(analysis, "auto_comments", []),
        "reportSections": _get(profile, "report_sections", []),
    }

    if is_class:
        result.update(
            {
                "classDistribution": _get(profile, "class_distribution", []),
                "classStats": _get(profile, "class_stats", []),
                "classFeatureBoxplots": _get(profile, "class_feature_boxplots", []),
                "confusionMatrix": _get(analysis, "confusion_matrix"),
                "rocCurve": _get(analysis, "roc_curve", []),
                "rocAuc": _get(analysis, "roc_auc"),
                "prCurve": _get(analysis, "pr_curve", []),
                "prAuc": _get(analysis, "pr_auc"),
                "calibration": _get(analysis, "calibration", []),
            }
        )
    else:
        result.update(
            {
                "regressionHistogram": _get(profile, "regression_histogram", []),
                "regressionStats": _get(profile, "regression_stats", []),
                "predVsActual": _get(analysis, "pred_vs_actual", []),
                "residuals": _get(analysis, "residuals", []),
                "kfoldScoreTrend": _get(analysis, "kfold_trend", []),
            }
        )

    return result
