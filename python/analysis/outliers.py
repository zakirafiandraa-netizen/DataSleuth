import pandas as pd


def analyze_outliers(df: pd.DataFrame):
    results = []

    for col in df.columns:
        numeric = pd.to_numeric(df[col], errors="coerce").dropna()

        if len(numeric) < 4:
            continue

        q1 = numeric.quantile(0.25)
        q3 = numeric.quantile(0.75)
        iqr = q3 - q1

        lower_bound = q1 - (1.5 * iqr)
        upper_bound = q3 + (1.5 * iqr)

        outliers = numeric[
            (numeric < lower_bound) |
            (numeric > upper_bound)
        ]

        results.append({
            "column": col,
            "outlier_count": int(len(outliers)),
            "percentage": round(
                len(outliers) / len(numeric) * 100, 2
            ),
            "lower_bound": float(lower_bound),
            "upper_bound": float(upper_bound),
        })

    return results