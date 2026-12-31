import pandas as pd


def analyze_categories(df: pd.DataFrame):
    results = []

    for col in df.columns:
        series = df[col].dropna()

        # Only inspect columns with text values
        if not (
            pd.api.types.is_object_dtype(series) or
            pd.api.types.is_string_dtype(series)
        ):
            continue

        values = series.astype(str)
        stripped = values.str.strip()
        normalized = stripped.str.lower()

        # Find values that differ only by case or whitespace
        groups = {}

        for original, normalized_value in zip(values, normalized):
            groups.setdefault(normalized_value, set()).add(original)

        inconsistent = [
            {
                "normalized_value": key,
                "variants": sorted(variants),
            }
            for key, variants in groups.items()
            if len(variants) > 1
        ]

        if inconsistent:
            results.append({
                "column": col,
                "inconsistent_groups": inconsistent,
                "group_count": len(inconsistent),
            })

    return results