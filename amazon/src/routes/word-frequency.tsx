import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/word-frequency")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(analyticsQuery(deps, "frequency")),
  head: () => ({
    meta: [
      { title: "Word Frequency · Amazon Reviews Analytics" },
      {
        name: "description",
        content: "Rank the most frequent words for an Amazon Appliances product.",
      },
      { property: "og:title", content: "Word Frequency · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content: "Rank the most frequent words for an Amazon Appliances product.",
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
  return <DashboardPage kind="frequency" filters={Route.useSearch()} />;
}
