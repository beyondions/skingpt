import { useEffect, useState } from "react";
import { Loader2, ImageOff, History as HistoryIcon } from "lucide-react";
import { getHistory, PredictionData, resolveImageUrl } from "@/services/api";
import { getUserId } from "@/lib/user";
import { StatusBadge, scoreTone } from "@/components/StatusBadge";

export default function HistoryPage() {
  const [items, setItems] = useState<PredictionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    getHistory(getUserId())
      .then(setItems)
      .catch((e) => setError(e?.message || "Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CenterState icon={<Loader2 className="w-6 h-6 animate-spin" />} text="Loading history…" />;
  if (error) return <CenterState icon={<ImageOff className="w-6 h-6" />} text={error} />;
  if (!items.length)
    return (
      <CenterState
        icon={<HistoryIcon className="w-6 h-6" />}
        text="No analyses yet. Upload your first photo to start tracking your skin."
      />
    );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Your history</h1>
        <p className="text-muted-foreground text-sm">All past skin analyses, newest first.</p>
      </header>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items
          .slice()
          .reverse()
          .map((it, i) => {
            const tone = scoreTone(it.skin_score);
            const conf = it.confidence > 1 ? it.confidence : it.confidence * 100;
            return (
              <article
                key={i}
                className="bg-card rounded-2xl border border-border overflow-hidden shadow-[var(--shadow-card)] hover:-translate-y-0.5 transition-transform"
              >
                <div className="aspect-square bg-muted overflow-hidden">
                  {it.image_path ? (
                    <img
                      src={resolveImageUrl(it.image_path)}
                      alt={it.prediction}
                      className="w-full h-full object-cover"
                      onError={(e) => ((e.currentTarget.style.display = "none"))}
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-muted-foreground">
                      <ImageOff className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold capitalize">{it.prediction}</h3>
                    <StatusBadge tone={tone.tone}>{Math.round(it.skin_score)}</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Confidence {conf.toFixed(1)}%</span>
                    <span>{formatDate(it.timestamp)}</span>
                  </div>
                </div>
              </article>
            );
          })}
      </div>
    </div>
  );
}

function CenterState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="min-h-[40vh] grid place-items-center text-center">
      <div className="space-y-3 max-w-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-secondary text-muted-foreground grid place-items-center">
          {icon}
        </div>
        <p className="text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function formatDate(ts: string) {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return ts;
  }
}
