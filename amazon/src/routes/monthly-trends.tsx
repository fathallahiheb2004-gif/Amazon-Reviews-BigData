import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/monthly-trends")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(analyticsQuery(deps, "monthly")),
  head: () => ({
    meta: [
      { title: "Monthly Trends · Amazon Reviews Analytics" },
      {
        name: "description",
        content:
          "Explore monthly review volume, ratings and sentiment from the Iceberg trends table.",
      },
      { property: "og:title", content: "Monthly Trends · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content:
          "Explore monthly review volume, ratings and sentiment from the Iceberg trends table.",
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
  return <DashboardPage kind="monthly" filters={Route.useSearch()} />;
}
