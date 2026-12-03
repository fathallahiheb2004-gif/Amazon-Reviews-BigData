import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { AlertCircle, LoaderCircle, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
export function AnalyticsLoading() {
  return (
    <div className="loading-state" role="status">
      <div className="grid justify-items-center gap-3">
        <LoaderCircle className="size-6" />
        <span>Loading analytics…</span>
      </div>
    </div>
  );
}
export function AnalyticsError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryReset = useQueryErrorResetBoundary();
  return (
    <div className="empty-state" role="alert">
      <AlertCircle className="size-8" />
      <h2>Analytics couldn’t be loaded</h2>
      <p>{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
      <Button
        onClick={() => {
          queryReset.reset();
          reset();
          void router.invalidate();
        }}
      >
        Try again
      </Button>
    </div>
  );
}
export function AnalyticsNotFound() {
  return (
    <div className="empty-state">
      <SearchX className="size-8" />
      <h2>No analytics found</h2>
      <p>This dataset is not available.</p>
    </div>
  );
}
