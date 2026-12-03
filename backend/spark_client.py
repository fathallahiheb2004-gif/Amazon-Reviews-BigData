import os
import subprocess
import threading
import time
import uuid

ICEBERG_CONFIG = [
    "--packages",
    "org.apache.iceberg:iceberg-spark-runtime-3.5_2.12:1.12.0",
    "--conf",
    "spark.jars.ivy=/tmp/ivy",
    "--conf",
    "spark.sql.extensions=org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions",
    "--conf",
    "spark.sql.catalog.iceberg=org.apache.iceberg.spark.SparkCatalog",
    "--conf",
    "spark.sql.catalog.iceberg.type=hadoop",
    "--conf",
    "spark.sql.catalog.iceberg.warehouse=hdfs://namenode:9000/amazon-reviews/iceberg_warehouse",
]

CACHE_TTL_SECONDS = 3600
CACHE_MAX_ENTRIES = 500

_cache: dict[str, tuple[float, str]] = {}
_cache_lock = threading.Lock()
_spark_lock = threading.Lock()


def _make_key(query: str) -> str:
    return " ".join(query.split())


def _get_cached(key: str) -> str | None:
    with _cache_lock:
        entry = _cache.get(key)
    if entry and (time.time() - entry[0]) < CACHE_TTL_SECONDS:
        return entry[1]
    return None


def _store(key: str, value: str) -> None:
    with _cache_lock:
        if len(_cache) >= CACHE_MAX_ENTRIES:
            oldest = min(_cache, key=lambda k: _cache[k][0])
            del _cache[oldest]
        _cache[key] = (time.time(), value)


def _short_error(stderr: str) -> str:
    lines = [l for l in stderr.splitlines() if l.strip()]
    return "\n".join(lines[-15:])


def _execute_spark_sql(query: str) -> str:
    run_dir = f"/tmp/run_{uuid.uuid4().hex}"

    # Un dossier de travail unique => un metastore_db Derby unique et jetable.
    # Les tables Iceberg sont dans HDFS : ce metastore local ne contient rien d'utile.
    shell = (
        f'mkdir -p {run_dir} && cd {run_dir} && '
        f'/opt/spark/bin/spark-sql -S "$@"; code=$?; '
        f'rm -rf {run_dir}; exit $code'
    )

    command = [
        "docker", "exec", "p05-spark",
        "bash", "-c", shell, "spark-sql-wrapper",
        *ICEBERG_CONFIG,
        "-e", query,
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=120,
        )
    except subprocess.TimeoutExpired:
        raise RuntimeError("Spark SQL a dépassé 120 secondes.")

    if result.returncode != 0:
        raise RuntimeError(_short_error(result.stderr))

    return result.stdout.strip()


def run_spark_sql(query: str) -> str:
    key = _make_key(query)

    cached = _get_cached(key)
    if cached is not None:
        return cached

    with _spark_lock:
        cached = _get_cached(key)
        if cached is not None:
            return cached

        result = _execute_spark_sql(query)
        _store(key, result)
        return result


WARMUP_QUERIES = [
    """
        SELECT
            SUM(reviewCount),
            COUNT(*),
            SUM(positiveCount),
            SUM(neutralCount),
            SUM(negativeCount),
            SUM(averageRating * reviewCount) / SUM(reviewCount)
        FROM iceberg.amazon_reviews.monthly_trends
    """,
    """
        SELECT COUNT(DISTINCT productId)
        FROM iceberg.amazon_reviews.word_frequency
    """,
    """
        SELECT
            month,
            reviewCount,
            averageRating,
            positiveCount,
            neutralCount,
            negativeCount
        FROM iceberg.amazon_reviews.monthly_trends
        ORDER BY month ASC
    """,
    """
        SELECT
            month,
            positiveCount,
            neutralCount,
            negativeCount
        FROM iceberg.amazon_reviews.monthly_trends
        ORDER BY month ASC
    """,
]


def _warm_up() -> None:
    print("[spark] préchauffage du cache...", flush=True)
    ok = 0
    for query in WARMUP_QUERIES:
        try:
            run_spark_sql(query)
            ok += 1
        except Exception as error:
            print(f"[spark] préchauffage échoué : {error}", flush=True)
    print(f"[spark] préchauffage terminé : {ok}/{len(WARMUP_QUERIES)} réussies.", flush=True)


if os.environ.get("SPARK_WARMUP", "1") == "1":
    threading.Thread(target=_warm_up, daemon=True).start()