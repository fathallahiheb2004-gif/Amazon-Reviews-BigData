import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyRecord, SentimentData, WordRecord } from "@/services/types";
import { sentimentPercentages } from "@/services/rules";
export const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const compact = (n: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const monthLabel = (m: string) => {
  const [y, mo] = m.split("-");
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(mo) - 1]} ${y?.slice(2)}`;
};
const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 10, fill: "var(--muted-foreground)" },
};
function TooltipBox({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label?.includes("-") ? monthLabel(label) : label}</strong>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="legend-dot" style={{ background: p.color }} />
          {p.name}:{" "}
          <b>
            {typeof p.value === "number" && p.value < 10
              ? p.value.toFixed(p.value < 1 ? 4 : 2)
              : fmt(p.value)}
          </b>
        </p>
      ))}
    </div>
  );
}
export function VolumeChart({ data }: { data: MonthlyRecord[] }) {
  return (
    <ResponsiveContainer>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="volume" x1="0" x2="0" y1="0" y2="1">
            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.13} />
            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} minTickGap={22} />
        <YAxis tickFormatter={compact} {...axis} width={42} />
        <Tooltip content={<TooltipBox />} />
        <Area
          isAnimationActive={false}
          name="Reviews"
          dataKey="reviewCount"
          stroke="var(--primary)"
          strokeWidth={2}
          fill="url(#volume)"
          activeDot={{ r: 4 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function RatingChart({ data }: { data: MonthlyRecord[] }) {
  return (
    <ResponsiveContainer>
      <LineChart data={data}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} minTickGap={26} />
        <YAxis domain={[3.8, 4.6]} {...axis} width={34} />
        <Tooltip content={<TooltipBox />} />
        <Line
          isAnimationActive={false}
          name="Average rating"
          dataKey="averageRating"
          stroke="var(--positive)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
export function SentimentDonut({ data }: { data: SentimentData }) {
  const rows = [
    { name: "Positive", value: data.positive, color: "var(--positive)" },
    { name: "Neutral", value: data.neutral, color: "var(--neutral)" },
    { name: "Negative", value: data.negative, color: "var(--negative)" },
  ];
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie
          isAnimationActive={false}
          data={rows}
          dataKey="value"
          nameKey="name"
          innerRadius="68%"
          outerRadius="88%"
          paddingAngle={2}
          stroke="none"
        >
          {rows.map((r) => (
            <Cell key={r.name} fill={r.color} />
          ))}
        </Pie>
        <Tooltip content={<TooltipBox />} />
      </PieChart>
    </ResponsiveContainer>
  );
}
export function SentimentLegend({ data }: { data: SentimentData }) {
  const pct = sentimentPercentages(data);
  return (
    <div className="sentiment-legend">
      {(
        [
          ["Positive", data.positive, pct.positive, "var(--positive)"],
          ["Neutral", data.neutral, pct.neutral, "var(--neutral)"],
          ["Negative", data.negative, pct.negative, "var(--negative)"],
        ] as const
      ).map(([name, value, p, color]) => (
        <div className="sentiment-legend-row" key={name}>
          <span className="sentiment-label">
            <span className="legend-dot" style={{ background: color }} />
            {name}
          </span>
          <span className="legend-count">{fmt(value)}</span>
          <b>{p.toFixed(1)}%</b>
        </div>
      ))}
    </div>
  );
}
export function SentimentStack({
  data,
  percent = false,
}: {
  data: MonthlyRecord[];
  percent?: boolean;
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const rows = percent
    ? data.map((r) => ({
        ...r,
        positiveCount: +((r.positiveCount / r.reviewCount) * 100).toFixed(1),
        neutralCount: +((r.neutralCount / r.reviewCount) * 100).toFixed(1),
        negativeCount: +((r.negativeCount / r.reviewCount) * 100).toFixed(1),
      }))
    : data;
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <ResponsiveContainer>
          <BarChart data={rows}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} minTickGap={22} />
            <YAxis tickFormatter={(v) => (percent ? `${v}%` : compact(v))} {...axis} width={42} />
            <Tooltip content={<TooltipBox />} />
            <Bar
              isAnimationActive={false}
              hide={hidden.includes("Positive")}
              name="Positive"
              dataKey="positiveCount"
              stackId="s"
              fill="var(--positive)"
            />
            <Bar
              isAnimationActive={false}
              hide={hidden.includes("Neutral")}
              name="Neutral"
              dataKey="neutralCount"
              stackId="s"
              fill="var(--neutral)"
            />
            <Bar
              isAnimationActive={false}
              hide={hidden.includes("Negative")}
              name="Negative"
              dataKey="negativeCount"
              stackId="s"
              fill="var(--negative)"
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-1 py-1">
        {(["Positive", "Neutral", "Negative"] as const).map((name) => (
          <Button
            key={name}
            variant="ghost"
            size="sm"
            className={hidden.includes(name) ? "opacity-40" : ""}
            aria-pressed={!hidden.includes(name)}
            onClick={() =>
              setHidden((prev) =>
                prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
              )
            }
          >
            <span
              className={`legend-dot ${name === "Positive" ? "bg-positive" : name === "Neutral" ? "bg-neutral" : "bg-negative"}`}
            />
            <span className="text-[10px]">{name}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
export function WordBars({ data, metric }: { data: WordRecord[]; metric: "frequency" | "tfidf" }) {
  return (
    <ResponsiveContainer>
      <BarChart data={data} layout="vertical" margin={{ left: 18, right: 18 }}>
        <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
        <XAxis type="number" {...axis} />
        <YAxis type="category" dataKey="word" {...axis} width={86} interval={0} />
        <Tooltip content={<TooltipBox />} />
        <Bar
          isAnimationActive={false}
          name={metric === "tfidf" ? "TF-IDF" : "Frequency"}
          dataKey={metric}
          fill={metric === "tfidf" ? "var(--primary)" : "var(--positive)"}
          radius={[0, 4, 4, 0]}
          barSize={15}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
