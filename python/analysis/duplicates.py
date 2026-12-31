
import pandas as pd


def analyze_duplicates(df: pd.DataFrame):
    if df.empty:
        return {
            "total_duplicates": 0,
            "duplicate_percentage": 0,
        }

    # Match the existing TypeScript logic by excluding customerID.
    comparison_columns = [
        column for column in df.columns
        if column.lower() != "customerid"
    ]

    if not comparison_columns:
        return {
            "total_duplicates": 0,
            "duplicate_percentage": 0,
        }

    duplicate_count = int(
        df.duplicated(subset=comparison_columns).sum()
    )

    return {
        "total_duplicates": duplicate_count,
        "duplicate_percentage": round(
            duplicate_count / len(df) * 100, 2
        ),
    }
