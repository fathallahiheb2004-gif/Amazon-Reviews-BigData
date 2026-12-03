import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(analyticsQuery(deps, "overview")),
  head: () => ({
    meta: [
      { title: "Overview · Amazon Reviews Analytics" },
      {
        name: "description",
        content: "Verified KPIs, monthly trends and sentiment for 2.1M Amazon Appliances reviews.",
      },
      { property: "og:title", content: "Overview · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content: "Verified KPIs, monthly trends and sentiment for 2.1M Amazon Appliances reviews.",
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
  return <DashboardPage kind="overview" filters={Route.useSearch()} />;
}
