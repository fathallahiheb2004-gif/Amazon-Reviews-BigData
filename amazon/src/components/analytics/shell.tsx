import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Smile,
  PackageSearch,
  WholeWord,
  ChartBarDecreasing,
  PanelLeft,
  ChevronRight,
  GraduationCap,
  Database,
  Info,
  Layers,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { API_BASE_URL, IS_DEMO } from "@/services/api";
import type { ReactNode } from "react";
const navigation = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Monthly Trends", to: "/monthly-trends", icon: ChartNoAxesCombined },
  { label: "Sentiment Analysis", to: "/sentiment-analysis", icon: Smile },
  { label: "Product Analysis", to: "/product-analysis", icon: PackageSearch },
  { label: "Word Frequency", to: "/word-frequency", icon: WholeWord },
  { label: "TF-IDF", to: "/tf-idf", icon: ChartBarDecreasing },
] as const;
export function SourceDetails() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Data source details"
          title="Data source details"
        >
          <Info className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dataset & data source</DialogTitle>
          <DialogDescription>Amazon Reviews · Appliances</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm leading-6">
          <div className="flex items-center gap-2">
            <Database className="size-4 text-primary" />
            <strong>{IS_DEMO ? "Demo preview — not connected" : "FastAPI data source"}</strong>
          </div>
          <p className="text-muted-foreground">
            {IS_DEMO
              ? "The six overview totals and sentiment distribution are verified project results. Monthly trends, ratings and product words are illustrative demo fixtures, not results from the pipeline."
              : "Results are requested from your configured FastAPI service. No fallback to demo data is used when a request fails."}
          </p>
          <p className="text-muted-foreground">
            Last updated:{" "}
            {IS_DEMO
              ? "not available for preview fixtures."
              : "provided by the backend when available."}
          </p>
          <div className="rounded-md border border-border bg-muted p-3">
            <p className="font-medium">FastAPI address</p>
            <code className="break-all text-xs">{API_BASE_URL}</code>
          </div>
          <p className="text-muted-foreground">
            The existing HDFS → MapReduce / Spark → Iceberg pipeline remains unchanged.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = navigation.find((item) => item.to === pathname)?.label ?? "Analytics";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggle = () => {
    if (window.matchMedia("(max-width: 850px)").matches) setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  };
  return (
    <div className={`app-shell${collapsed ? " collapsed" : ""}${mobileOpen ? " mobile-open" : ""}`}>
      <div className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      <aside className="sidebar" aria-label="Main navigation">
        <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
          <div className="brand-symbol">
            a
            <svg viewBox="0 0 28 9" fill="none" aria-hidden="true">
              <path
                d="M2 2c7 6 17 6 24 0M21 1l5 1-1 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="brand-name">
            amazon<span className="font-normal"> reviews</span>
            <small>Big data. Clear insights.</small>
          </div>
        </Link>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              title={item.label}
              className={`nav-link${pathname === item.to ? " active" : ""}`}
              aria-current={pathname === item.to ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <item.icon className="size-[17px] shrink-0" strokeWidth={1.7} />
              <span className="nav-text">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="project-note">
            <div className="flex items-center gap-3">
              <div className="project-icon">
                <GraduationCap className="size-[17px]" />
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">
                ACADEMIC PROJECT
              </span>
            </div>
            <p>
              From millions of reviews
              <br />
              to meaningful insights.
            </p>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground">
              <Layers className="size-3" /> Big Data Analytics <span className="ml-auto">v1.0</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggle}
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
            >
              <PanelLeft />
            </Button>
            <div className="breadcrumb">
              <span>Workspace</span>
              <ChevronRight className="size-3 text-muted-foreground" />
              <strong className="font-medium">{current}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <span className="workspace-label">Amazon Reviews Analytics</span>
            <SourceDetails />
            <div className="avatar" title="Academic research workspace">
              AR
            </div>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
export function DatasetStrip({ lastUpdated }: { lastUpdated?: string }) {
  return (
    <div className="dataset-strip">
      <div className="dataset-left">
        <Database className="size-4" />
        <strong className="font-medium">Amazon Reviews</strong>
        <span className="dataset-divider" />
        <span className="text-muted-foreground">Appliances</span>
        <span className="demo-badge">{IS_DEMO ? "DEMO DATA" : "FASTAPI"}</span>
      </div>
      <div className="dataset-right">
        <span className="source-dot" />
        <span className="text-muted-foreground">
          {IS_DEMO ? "Preview data · Backend not connected" : "FastAPI data source"}
        </span>
        <span className="dataset-divider" />
        <span className="updated-label text-muted-foreground">
          Last updated: {lastUpdated ?? "Not available"}
        </span>
      </div>
    </div>
  );
}
export function PageFooter() {
  return (
    <footer className="page-footer">
      <span>
        Amazon Reviews Analytics <span className="mx-2">·</span> Appliances dataset
      </span>
      <span className="flex items-center gap-1.5">
        <GraduationCap className="size-3" /> Built for discovery. Powered by big data.
        <ArrowUpRight className="size-3" />
      </span>
    </footer>
  );
}
