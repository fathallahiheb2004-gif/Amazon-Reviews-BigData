import type {
  Filters,
  MonthlyRecord,
  OverviewData,
  PaginatedResponse,
  SentimentData,
  WordRecord,
} from "./types";

export const API_BASE_URL =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "http://127.0.0.1:8000";
export const IS_DEMO = import.meta.env["VITE_DATA_SOURCE"] !== "api";

// Spark SQL via "docker exec" peut prendre plusieurs dizaines de secondes.
const REQUEST_TIMEOUT_MS = 90_000;

function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = (error as Error & { cause?: { code?: string; message?: string } }).cause;
  const causeText = cause ? ` | cause: ${cause.code ?? ""} ${cause.message ?? ""}` : "";
  return `${error.name}: ${error.message}${causeText}`;
}

async function request<T>(path: string, filters: Filters = {}): Promise<T> {
  const url = new URL(path, API_BASE_URL);
  for (const [key, value] of Object.entries(filters))
    if (value !== undefined && key !== "product") url.searchParams.set(key, String(value));
  url.searchParams.set("pageSize", "10");

  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    // La vraie cause apparaît dans le terminal de Vite (SSR) ou dans la console Chrome.
    console.error(`[api] Echec de ${url.toString()} -> ${describeError(error)}`);
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(
        `The FastAPI service took longer than ${REQUEST_TIMEOUT_MS / 1000}s to answer (${url.pathname}).`,
      );
    }
    throw new Error(
      `Unable to reach the FastAPI service at ${API_BASE_URL}. Details: ${describeError(error)}`,
    );
  }

  if (!response.ok)
    throw new Error(
      `The API returned ${response.status} for ${url.pathname}. Please try again or check the backend service.`,
    );
  return response.json() as Promise<T>;
}

export const api = {
  overview: () => request<OverviewData>("/api/overview"),
  monthly: (filters: Filters) => request<MonthlyRecord[]>("/api/monthly-trends", filters),
  sentiment: (filters: Filters) => request<SentimentData>("/api/sentiment", filters),
  words: (filters: Filters, metric: "frequency" | "tfidf") =>
    request<PaginatedResponse<WordRecord>>(
      `/api/products/${encodeURIComponent(filters.product ?? "")}/${metric === "frequency" ? "word-frequency" : "tfidf"}`,
      filters,
    ),
};