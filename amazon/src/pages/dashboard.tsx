import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  CalendarDays,
  CircleCheck,
  Database,
  Download,
  FileText,
  Filter,
  Frown,
  HardDrive,
  Info,
  Meh,
  MessageSquareText,
  Package,
  Search,
  Server,
  Smile,
  Snowflake,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatasetStrip, PageFooter } from "@/components/analytics/shell";
import {
  fmt,
  RatingChart,
  SentimentDonut,
  SentimentLegend,
  SentimentStack,
  VolumeChart,
  WordBars,
} from "@/components/analytics/charts";
import { analyticsQuery, exportCsv } from "@/services/analytics";
import { IS_DEMO } from "@/services/api";
import { DEMO_PRODUCT } from "@/services/mock";
import { sentimentPercentages } from "@/services/rules";
import type { Filters, PageKind, WordRecord } from "@/services/types";
const titles: Record<PageKind, [string, string]> = {
  overview: ["Overview", "Key metrics and trends across Amazon Appliances reviews."],
  monthly: [
    "Monthly Trends",
    "Review volume, rating and sentiment over time from Iceberg monthly_trends.",
  ],
  sentiment: ["Sentiment Analysis", "Customer sentiment using the project rating classification."],
  product: ["Product Analysis", "Search a parent ASIN to inspect frequency and TF-IDF words."],
  frequency: ["Word Frequency", "Ranked word counts from the MapReduce word_frequency table."],
  tfidf: ["TF-IDF", "Product-specific important words from the MapReduce tfidf table."],
};
function Panel({
  title,
  subtitle,
  icon,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="chart-panel">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">
            {icon}
            {title}
          </h2>
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
function Kpi({
  label,
  value,
  note,
  icon,
  tone = "accent",
}: {
  label: string;
  value: number;
  note: string;
  icon: ReactNode;
  tone?: "accent" | "positive" | "neutral" | "negative";
}) {
  const classes = {
    accent: "bg-accent text-primary",
    positive: "bg-positive-soft text-positive",
    neutral: "bg-neutral-soft text-neutral",
    negative: "bg-negative-soft text-negative",
  };
  return (
    <article className="kpi">
      <div className="kpi-top">
        <span>{label}</span>
        <span className={`kpi-icon ${classes[tone]}`}>{icon}</span>
      </div>
      <div className="kpi-value">{fmt(value)}</div>
      <div className="kpi-bottom">
        <CircleCheck className="size-3 text-positive" />
        {note}
      </div>
    </article>
  );
}
function Heading({ kind, rows }: { kind: PageKind; rows?: Record<string, unknown>[] }) {
  const [title, subtitle] = titles[kind];
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {rows && (
        <div className="heading-actions">
          <Button
            variant="outline"
            size="sm"
            className="export-button"
            onClick={() => exportCsv(rows, title.toLowerCase().replaceAll(" ", "-"))}
            disabled={!rows.length}
          >
            <Download />
            <span className="export-label">Export</span>
          </Button>
        </div>
      )}
    </div>
  );
}
function DateFilters({ filters }: { filters: Filters }) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");
  const invalid = Boolean(from && to && from > to);
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid)
          void navigate({ to: ".", search: { ...(from ? { from } : {}), ...(to ? { to } : {}) } });
      }}
    >
      <label className="filter-field">
        From
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      </label>
      <label className="filter-field">
        To
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </label>
      <Button type="submit" disabled={invalid}>
        <Filter />
        Apply
      </Button>
      {(filters.from || filters.to) && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setFrom("");
            setTo("");
            void navigate({ to: ".", search: {} });
          }}
        >
          Reset
        </Button>
      )}
      {invalid && (
        <span className="date-error" role="alert">
          “From” must be before “To”.
        </span>
      )}
    </form>
  );
}
function MonthlyTable({ rows }: { rows: ReturnType<typeof useAnalytics>["monthly"] }) {
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Month</th>
            <th className="numeric">Reviews</th>
            <th className="numeric">Avg. rating</th>
            <th className="numeric">Positive</th>
            <th className="numeric">Neutral</th>
            <th className="numeric">Negative</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .slice()
            .reverse()
            .map((r) => (
              <tr key={r.month}>
                <td>{r.month}</td>
                <td className="numeric">{fmt(r.reviewCount)}</td>
                <td className="numeric">{r.averageRating.toFixed(2)}</td>
                <td className="numeric">{fmt(r.positiveCount)}</td>
                <td className="numeric">{fmt(r.neutralCount)}</td>
                <td className="numeric">{fmt(r.negativeCount)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
function useAnalytics(filters: Filters, kind: PageKind) {
  return useSuspenseQuery(analyticsQuery(filters, kind)).data;
}
function Empty({
  title = "No results found",
  text = "No records match these filters. Try a wider date range or another product ID.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="empty-state">
      <Search className="size-8" />
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
function ProductSearch({ product }: { product: string }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(product);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = value.trim().toUpperCase();
    if (id) void navigate({ to: ".", search: { product: id, page: 1, sort: "desc" } });
  };
  return (
    <form className="product-search" onSubmit={submit}>
      <label className="filter-field">
        Amazon product ID (parent_asin)
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. B00A8O0N9U"
          maxLength={100}
          required
        />
      </label>
      <Button type="submit">
        <Search />
        Search
      </Button>
    </form>
  );
}
function WordTable({
  result,
  metric,
  filters,
}: {
  result: { items: WordRecord[]; total: number; page: number; pageSize: number };
  metric: "frequency" | "tfidf";
  filters: Filters;
}) {
  const navigate = useNavigate();
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const sort = filters.sort ?? "desc";
  return (
    <>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>productId</th>
              <th>word</th>
              <th className="numeric">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Sort by ${metric}`}
                  onClick={() =>
                    void navigate({
                      to: ".",
                      search: { ...filters, sort: sort === "desc" ? "asc" : "desc", page: 1 },
                    })
                  }
                >
                  {metric}
                  {sort === "desc" ? (
                    <ArrowDown className="size-3" />
                  ) : (
                    <ArrowUp className="size-3" />
                  )}
                </Button>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((r, i) => (
              <tr key={r.word}>
                <td className="text-muted-foreground">
                  {(result.page - 1) * result.pageSize + i + 1}
                </td>
                <td>
                  <code>{r.productId}</code>
                </td>
                <td className="font-medium">{r.word}</td>
                <td className="numeric">
                  {metric === "tfidf" ? r.tfidf.toFixed(4) : fmt(r.frequency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-bottom">
        <span>
          {fmt(result.total)} results · Page {result.page} of {pages}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={result.page <= 1}
            onClick={() =>
              void navigate({ to: ".", search: { ...filters, page: result.page - 1 } })
            }
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={result.page >= pages}
            onClick={() =>
              void navigate({ to: ".", search: { ...filters, page: result.page + 1 } })
            }
          >
            Next
          </Button>
        </div>
      </div>
    </>
  );
}
function Pipeline() {
  const steps = [
    [HardDrive, "HDFS", "Bronze · Silver · Gold"],
    [Zap, "MapReduce", "Words · TF-IDF"],
    [Sparkles, "Spark", "SQL processing"],
    [Snowflake, "Iceberg", "Analytics tables"],
    [Server, "FastAPI", "Future API"],
  ] as const;
  return (
    <Panel
      title="Project pipeline"
      subtitle="Existing Big Data architecture"
      icon={<Database className="size-4 text-primary" />}
    >
      <div className="pipeline-body">
        <div className="pipeline-track">
          {steps.map(([Icon, label, small], i) => (
            <div className="contents" key={label}>
              <div className="pipeline-step">
                <div className="pipeline-step-icon">
                  <Icon className="size-[18px]" strokeWidth={1.7} />
                </div>
                <strong>{label}</strong>
                <small>{small}</small>
              </div>
              {i < steps.length - 1 && <ArrowRight className="pipeline-arrow" />}
            </div>
          ))}
        </div>
        <p className="pipeline-description">
          2.1M Appliances reviews flow from raw HDFS layers through MapReduce and Spark into
          Iceberg. The dashboard will read only from FastAPI, never from storage engines directly.
        </p>
        <div className="pipeline-tags">
          <span>Bronze → Silver → Gold</span>
          <span>Spark SQL</span>
          <span>Iceberg</span>
        </div>
      </div>
    </Panel>
  );
}
export function DashboardPage({ kind, filters }: { kind: PageKind; filters: Filters }) {
  const data = useAnalytics(filters, kind);
  const navigate = useNavigate();
  const product = filters.product ?? DEMO_PRODUCT;
  const latest = data.monthly.at(-1);
  const previous = data.monthly.at(-2);
  const change =
    latest && previous
      ? ((latest.reviewCount - previous.reviewCount) / previous.reviewCount) * 100
      : 0;
  const footer = (text: string, to?: "/monthly-trends" | "/sentiment-analysis") => (
    <div className="chart-footer">
      <Info className="size-3" />
      {text}
      {to && (
        <Link to={to} search={{}}>
          View details <ArrowRight className="size-3" />
        </Link>
      )}
    </div>
  );
  if (kind === "overview")
    return (
      <>
        <Heading kind={kind} />
        <DatasetStrip
          {...(data.overview.lastUpdated ? { lastUpdated: data.overview.lastUpdated } : {})}
        />
        <div className="section-title-row">
          <h2>Verified project results</h2>
          <span className="section-eyebrow">
            <CircleCheck className="size-3 text-positive" />
            Pipeline totals
          </span>
        </div>
        <div className="kpi-grid">
          <Kpi
            label="Total Reviews"
            value={data.overview.totalReviews}
            note="Appliances category"
            icon={<MessageSquareText className="size-4" />}
          />
          <Kpi
            label="Total Products"
            value={data.overview.totalProducts}
            note="Unique parent ASINs"
            icon={<Package className="size-4" />}
          />
          <Kpi
            label="Monthly Records"
            value={data.overview.monthlyRecords}
            note="Iceberg monthly rows"
            icon={<CalendarDays className="size-4" />}
          />
          <Kpi
            label="Positive Reviews"
            value={data.overview.positiveReviews}
            note="Ratings 4–5"
            icon={<Smile className="size-4" />}
            tone="positive"
          />
          <Kpi
            label="Neutral Reviews"
            value={data.overview.neutralReviews}
            note="Rating 3"
            icon={<Meh className="size-4" />}
            tone="neutral"
          />
          <Kpi
            label="Negative Reviews"
            value={data.overview.negativeReviews}
            note="Ratings 1–2"
            icon={<Frown className="size-4" />}
            tone="negative"
          />
        </div>
        <div className="chart-grid">
          <Panel
            title="Monthly review volume"
            subtitle="Review count per month"
            action={
              <select
                className="period-select"
                aria-label="Chart period"
                value={filters.period ?? "all"}
                onChange={(e) =>
                  void navigate({
                    to: "/",
                    search: e.target.value === "all" ? {} : { period: e.target.value },
                  })
                }
              >
                <option value="all">All months</option>
                <option value="12m">Last 12 months</option>
                <option value="6m">Last 6 months</option>
              </select>
            }
          >
            <div className="chart-wrap">
              <VolumeChart data={data.monthly} />
            </div>
            {footer(
              `Latest month ${change >= 0 ? "+" : ""}${change.toFixed(1)}% vs previous${IS_DEMO ? " · Demo trend" : ""}`,
              "/monthly-trends",
            )}
          </Panel>
          <Panel title="Sentiment distribution" subtitle="Verified rating classes">
            <div className="donut-wrap">
              <SentimentDonut data={data.sentiment} />
              <div className="donut-center">
                <strong>{sentimentPercentages(data.sentiment).positive.toFixed(1)}%</strong>
                <span>Positive</span>
              </div>
            </div>
            <SentimentLegend data={data.sentiment} />
            {footer("Based on verified totals", "/sentiment-analysis")}
          </Panel>
        </div>
        <div className="bottom-grid">
          <Panel
            title="Average rating trend"
            subtitle={IS_DEMO ? "Monthly mean rating · Demo values" : "Monthly mean rating"}
          >
            <div className="chart-wrap rating-chart">
              <RatingChart data={data.monthly} />
            </div>
            {footer(
              data.overview.averageRating === undefined
                ? "Overall average: not provided"
                : `Overall average: ${data.overview.averageRating.toFixed(2)} / 5`,
            )}
          </Panel>
          <Pipeline />
        </div>
        <PageFooter />
      </>
    );
  if (kind === "monthly")
    return (
      <>
        <Heading kind={kind} rows={data.monthly as unknown as Record<string, unknown>[]} />
        <DatasetStrip />
        <DateFilters key={`${filters.from}-${filters.to}`} filters={filters} />
        {!data.monthly.length ? (
          <Panel title="Monthly records">
            <Empty />
          </Panel>
        ) : (
          <>
            <div className="bottom-grid">
              <Panel title="Monthly review volume" subtitle="reviewCount by month">
                <div className="chart-wrap">
                  <VolumeChart data={data.monthly} />
                </div>
              </Panel>
              <Panel title="Average rating" subtitle="averageRating by month">
                <div className="chart-wrap">
                  <RatingChart data={data.monthly} />
                </div>
              </Panel>
            </div>
            <div className="mb-5">
              <Panel title="Sentiment volume" subtitle="Positive, neutral and negative reviews">
                <div className="chart-wrap h-[310px]">
                  <SentimentStack data={data.monthly} />
                </div>
              </Panel>
            </div>
            <Panel title="Monthly data table" subtitle="iceberg.amazon_reviews.monthly_trends">
              <div className="mt-5">
                <MonthlyTable rows={data.monthly} />
              </div>
            </Panel>
          </>
        )}
        <div className="mt-5">
          <PageFooter />
        </div>
      </>
    );
  if (kind === "sentiment") {
    const p = sentimentPercentages(data.sentiment);
    return (
      <>
        <Heading kind={kind} />
        <DatasetStrip />
        <div className="kpi-grid">
          <Kpi
            label="Positive reviews"
            value={data.sentiment.positive}
            note={`${p.positive.toFixed(1)}% · Ratings 4–5`}
            icon={<Smile className="size-4" />}
            tone="positive"
          />
          <Kpi
            label="Neutral reviews"
            value={data.sentiment.neutral}
            note={`${p.neutral.toFixed(1)}% · Rating 3`}
            icon={<Meh className="size-4" />}
            tone="neutral"
          />
          <Kpi
            label="Negative reviews"
            value={data.sentiment.negative}
            note={`${p.negative.toFixed(1)}% · Ratings 1–2`}
            icon={<Frown className="size-4" />}
            tone="negative"
          />
        </div>
        <div className="chart-grid">
          <Panel
            title="Sentiment evolution"
            subtitle={IS_DEMO ? "Share by month · Demo trend" : "Share by month"}
          >
            <div className="chart-wrap h-[320px]">
              <SentimentStack data={data.monthly} percent />
            </div>
          </Panel>
          <Panel title="Percentage distribution" subtitle="Verified totals">
            <div className="donut-wrap">
              <SentimentDonut data={data.sentiment} />
              <div className="donut-center">
                <strong>{p.positive.toFixed(1)}%</strong>
                <span>Positive reviews</span>
              </div>
            </div>
            <SentimentLegend data={data.sentiment} />
          </Panel>
        </div>
        <PageFooter />
      </>
    );
  }
  const metric = kind === "frequency" ? "frequency" : "tfidf";
  const result = data[metric];
  const rows = result.items as unknown as Record<string, unknown>[];
  if (kind === "product")
    return (
      <>
        <Heading kind={kind} />
        <DatasetStrip />
        <ProductSearch key={product} product={product} />
        <div className="product-meta">
          Selected product <code>{product}</code>
          <span>Top 10 words</span>
        </div>
        {!data.tfidf.total ? (
          <Panel title="Product results">
            <Empty
              title="No product words found"
              text={
                IS_DEMO
                  ? "Demo fixtures include B00A8O0N9U, B0014CN8Y8 and B0083M3N6O."
                  : "No words were returned for this product. Try another parent ASIN."
              }
            />
          </Panel>
        ) : (
          <div className="bottom-grid">
            <Panel
              title="Most frequent words"
              subtitle="iceberg.amazon_reviews.word_frequency"
              icon={<FileText className="size-4 text-positive" />}
            >
              <div className="chart-wrap h-[360px]">
                <WordBars data={data.topFrequency} metric="frequency" />
              </div>
            </Panel>
            <Panel
              title="TF-IDF importance"
              subtitle="Sorted by TF-IDF score"
              icon={<BarChart3 className="size-4 text-primary" />}
            >
              <div className="chart-wrap h-[360px]">
                <WordBars data={data.topTfidf} metric="tfidf" />
              </div>
            </Panel>
          </div>
        )}
        <PageFooter />
      </>
    );
  return (
    <>
      <Heading kind={kind} rows={rows} />
      <DatasetStrip />
      <ProductSearch key={product} product={product} />
      {!result.total ? (
        <Panel title="Results">
          <Empty
            title="No product words found"
            text={
              IS_DEMO
                ? "Demo fixtures include B00A8O0N9U, B0014CN8Y8 and B0083M3N6O."
                : "No words were returned for this product. Try another parent ASIN."
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-5">
          <Panel
            title={kind === "tfidf" ? "Top TF-IDF words" : "Word frequency ranking"}
            subtitle={`Product ${product}`}
          >
            <div className="chart-wrap h-[360px]">
              <WordBars
                data={metric === "tfidf" ? data.topTfidf : data.topFrequency}
                metric={metric}
              />
            </div>
          </Panel>
          <Panel
            title="Data table"
            subtitle={`iceberg.amazon_reviews.${kind === "tfidf" ? "tfidf" : "word_frequency"}`}
          >
            <div className="mt-5">
              <WordTable result={result} metric={metric} filters={{ ...filters, product }} />
            </div>
          </Panel>
        </div>
      )}
      <div className="mt-5">
        <PageFooter />
      </div>
    </>
  );
}
