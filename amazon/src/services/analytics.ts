import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { api, IS_DEMO } from "./api";
import { DEMO_PRODUCT, mockMonthly, mockOverview, mockSentiment, mockWords } from "./mock";
import type { AnalyticsData, Filters, PageKind } from "./types";
export const filterSchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  period: z.enum(["all", "12m", "6m"]).optional().catch(undefined),
  product: z.string().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  sort: z.enum(["asc", "desc"]).optional().catch(undefined),
});
export const parseFilters = (search: Record<string, unknown>): Filters => {
  const parsed = filterSchema.parse(search);
  return Object.fromEntries(Object.entries(parsed).filter(([, value]) => value !== undefined));
};
export const analyticsQuery = (filters: Filters = {}, kind: PageKind = "overview") =>
  queryOptions({
    queryKey: ["analytics", IS_DEMO ? "demo" : "api", kind, filters],
    staleTime: 60_000,
    retry: 1,
    queryFn: async (): Promise<AnalyticsData> => {
      const productFilters = { ...filters, product: filters.product ?? DEMO_PRODUCT };
      const productPage = ["product", "frequency", "tfidf"].includes(kind);
      const empty = { items: [], total: 0, page: 1, pageSize: 10 };
      const [overview, monthly, sentiment, frequency, tfidf] = await Promise.all([
        IS_DEMO ? mockOverview() : api.overview(),
        IS_DEMO ? mockMonthly(filters) : api.monthly(filters),
        IS_DEMO ? mockSentiment() : api.sentiment(filters),
        productPage
          ? IS_DEMO
            ? mockWords(productFilters, "frequency")
            : api.words(productFilters, "frequency")
          : Promise.resolve(empty),
        productPage
          ? IS_DEMO
            ? mockWords(productFilters, "tfidf")
            : api.words(productFilters, "tfidf")
          : Promise.resolve(empty),
      ]);
      const topFilters: Filters = { ...productFilters, page: 1, sort: "desc" };
      const [topFrequency, topTfidf] =
        productPage && ((filters.page ?? 1) !== 1 || filters.sort === "asc")
          ? await Promise.all([
              IS_DEMO ? mockWords(topFilters, "frequency") : api.words(topFilters, "frequency"),
              IS_DEMO ? mockWords(topFilters, "tfidf") : api.words(topFilters, "tfidf"),
            ])
          : [frequency, tfidf];
      return {
        overview,
        monthly,
        sentiment,
        frequency,
        tfidf,
        topFrequency: topFrequency.items.slice(0, 10),
        topTfidf: topTfidf.items.slice(0, 10),
      };
    },
  });
export function exportCsv(rows: Record<string, unknown>[], name: string) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0] ?? {});
  const escape = (value: unknown) => {
    const text = String(value ?? "");
    return `"${/^[=+@-]/.test(text) ? "'" : ""}${text.replaceAll('"', '""')}"`;
  };
  const csv = [
    keys.map(escape).join(","),
    ...rows.map((row) => keys.map((key) => escape(row[key])).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${IS_DEMO ? "demo-" : ""}${name}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
