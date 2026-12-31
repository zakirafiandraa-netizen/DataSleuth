import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Any

from analysis.missing import analyze_missing
from analysis.duplicates import analyze_duplicates
from analysis.outliers import analyze_outliers
from analysis.data_types import analyze_data_types
from analysis.categories import analyze_categories
from analysis.profiler import analyze_profile


app = FastAPI(title="DataSleuth Cleaning Service")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8443",
        "http://127.0.0.1:8443",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalysisRequest(BaseModel):
    rows: list[dict[str, Any]]
    cols: list[str]


@app.get("/health")
def health_check():
    return {
        "status": "online",
        "service": "DataSleuth Cleaning Service"
    }


@app.post("/analyze")
def analyze_dataset(request: AnalysisRequest):
    try:
        df = pd.DataFrame(
            request.rows,
            columns=request.cols
        )

        return {
            "rows": len(df),
            "columns": len(df.columns),
            "profile": analyze_profile(df),
            "missing": analyze_missing(df),
            "duplicates": analyze_duplicates(df),
            "outliers": analyze_outliers(df),
            "data_types": analyze_data_types(df),
            "categories": analyze_categories(df),
        }

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )