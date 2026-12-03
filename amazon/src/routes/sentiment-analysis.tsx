import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsError, AnalyticsLoading, AnalyticsNotFound } from "@/components/analytics/states";
import { analyticsQuery, parseFilters } from "@/services/analytics";
import { DashboardPage } from "@/pages/dashboard";
export const Route = createFileRoute("/sentiment-analysis")({
  validateSearch: parseFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(analyticsQuery(deps, "sentiment")),
  head: () => ({
    meta: [
      { title: "Sentiment Analysis · Amazon Reviews Analytics" },
      {
        name: "description",
        content: "Analyze positive, neutral and negative Amazon Appliances reviews over time.",
      },
      { property: "og:title", content: "Sentiment Analysis · Amazon Reviews Analytics" },
      {
        property: "og:description",
        content: "Analyze positive, neutral and negative Amazon Appliances reviews over time.",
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
  return <DashboardPage kind="sentiment" filters={Route.useSearch()} />;
}
