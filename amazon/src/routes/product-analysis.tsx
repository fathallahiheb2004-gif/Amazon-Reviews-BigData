import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/product-analysis")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(analyticsQuery(deps, "product")),
  head: () => ({
    meta: [
      { title: "Product Analysis · Amazon Reviews Analytics" },
      {
        name: "description",
        content: "Search Amazon products and compare frequent words with TF-IDF scores.",
      },
      { property: "og:title", content: "Product Analysis · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content: "Search Amazon products and compare frequent words with TF-IDF scores.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  pendingComponent: AnalyticsLoading,
  errorComponent: AnalyticsError,
  notFoundComponent: AnalyticsNotFound,
  component: Page,
});
function Page() {
  return <DashboardPage kind="product" filters={Route.useSearch()} />;
}
