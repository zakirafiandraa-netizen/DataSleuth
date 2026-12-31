
import pandas as pd


def analyze_data_types(df: pd.DataFrame):
    results = []

    for column in df.columns:
        series = df[column]
        non_missing = series.dropna()

        stored_type = str(series.dtype)

        numeric_conversion = pd.to_numeric(
            non_missing,
            errors="coerce"
        )

        numeric_as_text = (
            len(non_missing) > 0
            and numeric_conversion.notna().all()
            and not pd.api.types.is_numeric_dtype(series)
        )

        results.append({
            "column": str(column),
            "stored_type": stored_type,
            "numeric_as_text": bool(numeric_as_text),
            "unique_values": int(series.nunique(dropna=True)),
            "constant": bool(
                series.nunique(dropna=True) == 1
                and len(non_missing) > 0
            ),
        })

    return results
