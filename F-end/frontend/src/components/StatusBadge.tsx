import { cn } from "@/lib/utils";

type Tone = "good" | "warn" | "bad" | "neutral";

interface StatusBadgeProps {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}

const styles: Record<Tone, string> = {
  good: "bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.3)]",
  warn: "bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.3)]",
  bad: "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.3)]",
  neutral: "bg-secondary text-secondary-foreground border-border",
};

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border",
        styles[tone],
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", {
        "bg-[hsl(var(--success))]": tone === "good",
        "bg-[hsl(var(--warning))]": tone === "warn",
        "bg-[hsl(var(--destructive))]": tone === "bad",
        "bg-muted-foreground": tone === "neutral",
      })} />
      {children}
    </span>
  );
}

// Helper to map a skin score to a tone + label.
export function scoreTone(score: number): { tone: Tone; label: string } {
  if (score >= 75) return { tone: "good", label: "Healthy" };
  if (score >= 50) return { tone: "warn", label: "Needs care" };
  return { tone: "bad", label: "Attention" };
}
