import pandas as pd


def analyze_profile(df: pd.DataFrame):
    column_profiles = {}

    for col in df.columns:
        series = df[col]

        column_profiles[col] = {
            "data_type": str(series.dtype),
            "missing": int(series.isna().sum()),
            "missing_percentage": round(
                series.isna().mean() * 100, 2
            ),
            "unique_values": int(series.nunique()),
        }

    numeric_stats = {}

    numeric_df = df.select_dtypes(include="number")

    for col in numeric_df.columns:
        stats = numeric_df[col].describe()

        numeric_stats[col] = {
            key: float(value)
            for key, value in stats.items()
            if pd.notna(value)
        }

    return {
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "columns": column_profiles,
        "numeric_statistics": numeric_stats,
    }