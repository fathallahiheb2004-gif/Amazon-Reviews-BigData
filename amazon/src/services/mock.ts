// Illustrative preview fixtures only. They are not extracted from Iceberg.
import { VERIFIED_OVERVIEW } from "./rules";
import type { Filters, MonthlyRecord, PaginatedResponse, WordRecord } from "./types";
export const DEMO_PRODUCT = "B00A8O0N9U";
const volumes = [
  32480, 30120, 35670, 33520, 38740, 42100, 39620, 44310, 46150, 42560, 52420, 58980, 49120, 46400,
  52910, 48740, 54180, 57840, 52430, 60120, 63480, 58960, 72540, 81920,
];
const ratings = [
  4.12, 4.15, 4.09, 4.18, 4.16, 4.23, 4.2, 4.25, 4.22, 4.27, 4.31, 4.29, 4.24, 4.28, 4.26, 4.32,
  4.3, 4.36, 4.33, 4.38, 4.35, 4.39, 4.42, 4.4,
];
export async function mockMonthly(filters: Filters): Promise<MonthlyRecord[]> {
  const records = volumes.map((reviewCount, index) => {
    const month = `${2023 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
    const positiveCount = Math.round(reviewCount * (0.77 + index * 0.002));
    const neutralCount = Math.round(reviewCount * 0.049);
    return {
      month,
      reviewCount,
      averageRating: ratings[index] ?? 4.2,
      positiveCount,
      neutralCount,
      negativeCount: reviewCount - positiveCount - neutralCount,
    };
  });
  const windowed =
    filters.period === "12m"
      ? records.slice(-12)
      : filters.period === "6m"
        ? records.slice(-6)
        : records;
  return windowed.filter(
    (row) =>
      (!filters.from || row.month >= filters.from.slice(0, 7)) &&
      (!filters.to || row.month <= filters.to.slice(0, 7)),
  );
}
export async function mockOverview() {
  return { ...VERIFIED_OVERVIEW };
}
export async function mockSentiment() {
  return {
    positive: VERIFIED_OVERVIEW.positiveReviews,
    neutral: VERIFIED_OVERVIEW.neutralReviews,
    negative: VERIFIED_OVERVIEW.negativeReviews,
  };
}
const wordFixtures = [
  ["filter", 1842, 0.8241],
  ["water", 1526, 0.7812],
  ["replacement", 1248, 0.6925],
  ["refrigerator", 1123, 0.6548],
  ["quality", 986, 0.5823],
  ["install", 874, 0.5317],
  ["taste", 765, 0.4892],
  ["works", 698, 0.4236],
  ["price", 621, 0.3874],
  ["original", 542, 0.3519],
  ["delivery", 487, 0.3128],
  ["easy", 426, 0.2845],
  ["fit", 381, 0.2536],
  ["clean", 326, 0.2198],
  ["purchase", 284, 0.1872],
  ["recommend", 243, 0.1546],
] as const;
export async function mockWords(
  filters: Filters,
  metric: "frequency" | "tfidf",
): Promise<PaginatedResponse<WordRecord>> {
  const productId = filters.product ?? DEMO_PRODUCT;
  const page = filters.page ?? 1;
  // Only these products have preview fixtures; do not manufacture results for arbitrary IDs.
  const rows: WordRecord[] = [DEMO_PRODUCT, "B0014CN8Y8", "B0083M3N6O"].includes(
    productId.toUpperCase(),
  )
    ? wordFixtures.map(([word, frequency, tfidf]) => ({
        productId: productId.toUpperCase(),
        word,
        frequency,
        tfidf,
      }))
    : [];
  rows.sort((a, b) => (filters.sort === "asc" ? a[metric] - b[metric] : b[metric] - a[metric]));
  return { items: rows.slice((page - 1) * 10, page * 10), total: rows.length, page, pageSize: 10 };
}
