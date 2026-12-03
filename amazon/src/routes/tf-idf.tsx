import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/tf-idf")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(analyticsQuery(deps, "tfidf")),
  head: () => ({
    meta: [
      { title: "TF-IDF · Amazon Reviews Analytics" },
      {
        name: "description",
        content: "Discover the top TF-IDF words that define an Amazon Appliances product.",
      },
      { property: "og:title", content: "TF-IDF · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content: "Discover the top TF-IDF words that define an Amazon Appliances product.",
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
  return <DashboardPage kind="tfidf" filters={Route.useSearch()} />;
}
