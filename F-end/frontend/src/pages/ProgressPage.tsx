import { useEffect, useState } from "react";
import { Loader2, TrendingUp, TrendingDown, Minus, AlertCircle } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getProgress, ProgressData } from "@/services/api";
import { getUserId } from "@/lib/user";
import { StatusBadge } from "@/components/StatusBadge";

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    getProgress(getUserId())
      .then(setData)
      .catch((e) => setError(e?.message || "Failed to load progress"))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="min-h-[40vh] grid place-items-center text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );

  if (error || !data)
    return (
      <div className="min-h-[40vh] grid place-items-center text-center">
        <div className="space-y-3 max-w-sm">
          <AlertCircle className="w-8 h-8 mx-auto text-muted-foreground" />
          <p className="text-muted-foreground">{error || "No progress data yet."}</p>
        </div>
      </div>
    );

  const series = (data.confidence_series || []).map((v, i) => ({
    name: `#${i + 1}`,
    value: v > 1 ? v : v * 100,
  }));

  const statusMeta = {
    improving: { tone: "good" as const, icon: TrendingUp, label: "Improving" },
    worsening: { tone: "bad" as const, icon: TrendingDown, label: "Worsening" },
    stable: { tone: "neutral" as const, icon: Minus, label: "Stable" },
  }[data.status] || { tone: "neutral" as const, icon: Minus, label: data.status };

  const StatusIcon = statusMeta.icon;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Your progress</h1>
        <p className="text-muted-foreground text-sm">Trend across your most recent analyses.</p>
      </header>

      {/* Summary card */}
      <section className="bg-card rounded-3xl border border-border p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Tracked condition</div>
            <div className="text-2xl font-bold capitalize mt-1">{data.condition}</div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge tone={statusMeta.tone}>
              <StatusIcon className="w-3.5 h-3.5" /> {statusMeta.label}
            </StatusBadge>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Avg trend</div>
              <div className="text-lg font-semibold tabular-nums">
                {data.avg_trend > 0 ? "+" : ""}
                {data.avg_trend.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chart */}
      <section className="bg-card rounded-3xl border border-border p-4 sm:p-6 shadow-[var(--shadow-card)]">
        <h2 className="font-semibold mb-4">Confidence over time</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="lineColor" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--primary-glow))" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(v: number) => [`${v.toFixed(1)}%`, "Confidence"]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="url(#lineColor)"
                strokeWidth={3}
                dot={{ r: 4, fill: "hsl(var(--primary))" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
