
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from spark_client import run_spark_sql


# ==========================================
# APPLICATION FASTAPI
# ==========================================

app = FastAPI(
    title="Amazon Reviews Big Data API",
    description="API pour le dashboard Amazon Reviews",
    version="1.0.0"
)


# ==========================================
# CONFIGURATION CORS
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Amazon Reviews API fonctionne !",
        "status": "success"
    }


# ==========================================
# 1. OVERVIEW
# ==========================================

@app.get("/api/overview")
def overview():
    try:
        trends_query = """
        SELECT
            SUM(reviewCount),
            COUNT(*),
            SUM(positiveCount),
            SUM(neutralCount),
            SUM(negativeCount),
            SUM(averageRating * reviewCount) / SUM(reviewCount)
        FROM iceberg.amazon_reviews.monthly_trends
        """

        trends_result = run_spark_sql(trends_query)

        products_query = """
        SELECT COUNT(DISTINCT productId)
        FROM iceberg.amazon_reviews.word_frequency_filtered
        """

        products_result = run_spark_sql(products_query)

        trends_lines = [
            line.strip()
            for line in trends_result.splitlines()
            if line.strip() and not line.startswith("::")
        ]

        products_lines = [
            line.strip()
            for line in products_result.splitlines()
            if line.strip() and not line.startswith("::")
        ]

        values = trends_lines[-1].split()
        total_products = int(products_lines[-1])

        return {
            "status": "success",
            "totalReviews": int(values[0]),
            "totalProducts": total_products,
            "monthlyRecords": int(values[1]),
            "positiveReviews": int(values[2]),
            "neutralReviews": int(values[3]),
            "negativeReviews": int(values[4]),
            "averageRating": round(float(values[5]), 2)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 2. MONTHLY TRENDS
# ==========================================

@app.get("/api/monthly-trends")
def monthly_trends(
    from_date: str | None = Query(default=None, alias="from"),
    to_date: str | None = Query(default=None, alias="to"),
    period: str | None = None
):
    try:
        query = """
        SELECT
            month,
            reviewCount,
            averageRating,
            positiveCount,
            neutralCount,
            negativeCount
        FROM iceberg.amazon_reviews.monthly_trends
        ORDER BY month ASC
        """

        result = run_spark_sql(query)

        lines = [
            line.strip()
            for line in result.splitlines()
            if line.strip() and not line.startswith("::")
        ]

        records = []

        for line in lines:
            values = line.split()

            if len(values) >= 6:
                records.append({
                    "month": values[0],
                    "reviewCount": int(values[1]),
                    "averageRating": float(values[2]),
                    "positiveCount": int(values[3]),
                    "neutralCount": int(values[4]),
                    "negativeCount": int(values[5])
                })

        if from_date:
            records = [
                r for r in records
                if r["month"] >= from_date[:7]
            ]

        if to_date:
            records = [
                r for r in records
                if r["month"] <= to_date[:7]
            ]

        if period == "12m":
            records = records[-12:]

        elif period == "6m":
            records = records[-6:]

        elif period not in (None, "all"):
            raise HTTPException(
                status_code=400,
                detail="Période invalide : all, 12m ou 6m."
            )

        return records

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 3. SENTIMENT ANALYSIS
# ==========================================

@app.get("/api/sentiment")
def sentiment(
    from_date: str | None = Query(default=None, alias="from"),
    to_date: str | None = Query(default=None, alias="to"),
    period: str | None = None
):
    try:
        query = """
        SELECT
            month,
            positiveCount,
            neutralCount,
            negativeCount
        FROM iceberg.amazon_reviews.monthly_trends
        ORDER BY month ASC
        """

        result = run_spark_sql(query)

        lines = [
            line.strip()
            for line in result.splitlines()
            if line.strip() and not line.startswith("::")
        ]

        records = []

        for line in lines:
            values = line.split()

            if len(values) >= 4:
                records.append({
                    "month": values[0],
                    "positive": int(values[1]),
                    "neutral": int(values[2]),
                    "negative": int(values[3])
                })

        if from_date:
            records = [
                r for r in records
                if r["month"] >= from_date[:7]
            ]

        if to_date:
            records = [
                r for r in records
                if r["month"] <= to_date[:7]
            ]

        if period == "12m":
            records = records[-12:]

        elif period == "6m":
            records = records[-6:]

        elif period not in (None, "all"):
            raise HTTPException(
                status_code=400,
                detail="Période invalide : all, 12m ou 6m."
            )

        return {
            "positive": sum(r["positive"] for r in records),
            "neutral": sum(r["neutral"] for r in records),
            "negative": sum(r["negative"] for r in records)
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 4. PRODUCT WORD ANALYTICS
# ==========================================

def get_product_words(
    product_id: str,
    sort_column: str,
    sort_direction: str,
    page: int,
    page_size: int
):
    try:
        # Échapper les apostrophes pour sécuriser la valeur SQL
        safe_product_id = product_id.replace("'", "''")

        query = f"""
        SELECT
            w.productId,
            w.word,
            w.frequency,
            t.tfidf
        FROM iceberg.amazon_reviews.word_frequency_filtered w
        INNER JOIN iceberg.amazon_reviews.tfidf_filtered t
            ON w.productId = t.productId
            AND w.word = t.word
        WHERE w.productId = '{safe_product_id}'
        ORDER BY {sort_column} {sort_direction}, w.word ASC
        """

        result = run_spark_sql(query)

        lines = [
            line.strip()
            for line in result.splitlines()
            if line.strip()
            and not line.startswith("::")
            and not line.startswith("|")
            and not line.startswith("Time taken:")
        ]

        records = []

        for line in lines:
            values = line.split()

            if len(values) >= 4:
                records.append({
                    "productId": values[0],
                    "word": values[1],
                    "frequency": int(values[2]),
                    "tfidf": float(values[3])
                })

        total = len(records)

        start = (page - 1) * page_size
        end = start + page_size

        return {
            "items": records[start:end],
            "total": total,
            "page": page,
            "pageSize": page_size
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 4.1 WORD FREQUENCY
# ==========================================

@app.get("/api/products/{product_id}/word-frequency")
def product_word_frequency(
    product_id: str,
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=10, ge=1, le=100),
    sort: str = Query(default="desc", pattern="^(asc|desc)$")
):
    return get_product_words(
        product_id=product_id,
        sort_column="w.frequency",
        sort_direction=sort,
        page=page,
        page_size=pageSize
    )


# ==========================================
# 4.2 TF-IDF
# ==========================================

@app.get("/api/products/{product_id}/tfidf")
def product_tfidf(
    product_id: str,
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=10, ge=1, le=100),
    sort: str = Query(default="desc", pattern="^(asc|desc)$")
):
    return get_product_words(
        product_id=product_id,
        sort_column="t.tfidf",
        sort_direction=sort,
        page=page,
        page_size=pageSize
    )


# ==========================================
# 5. TEST SPARK
# ==========================================

@app.get("/api/test-spark")
def test_spark():
    try:
        result = run_spark_sql(
            "SELECT COUNT(*) FROM iceberg.amazon_reviews.monthly_trends"
        )

        return {
            "status": "success",
            "table": "monthly_trends",
            "result": result.strip()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
