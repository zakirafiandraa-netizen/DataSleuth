import pandas as pd

MISSING_MARKERS = [
    "NA",
    "N/A",
    "NULL",
    "NAN",
    "UNKOWN",
    "NOT_UNAVAILABLE",
]

def analyze_missing(df: pd.DataFrame):
    results = []
    
    for column in df.columns:
        series = df[column]

        actual_missing = int(series.isna().sum())
        marker_counts = {}
        
        if series.dtype == "object" or pd.api.types.is_string_dtype(series):
            normalized = series.astype("string").str.strip().string.upper()

            for marker in MISSING_MARKERS:
                count = int((normalized == marker).sum())

                if count:
                    marker_counts[marker] = count

        results.append({
            "column": str(column),
            "actual_missing": actual_missing,
            "missing_percentage": round(
                actual_missing / len(df) * 100, 2
            ) if len(df) else 0,
            "potential_markers": marker_counts,
            "total_potential_markers": sum(marker_counts.values()),
        })

    return {
        "total_missing": int(df.isna().sum().sum()),
        "columns_with_missing": sum(
            item["actual_missing"] > 0 for item in results
        ),
        "columns_with_potential_markers": sum(
            item["total_potential_markers"] > 0 for item in results
        ),
        "details": results,
    }
