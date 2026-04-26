import { useRef, useState, useEffect } from "react";
import { Camera, Upload, Loader2, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkinScore } from "@/components/SkinScore";
import { StatusBadge, scoreTone } from "@/components/StatusBadge";
import { predictSkin, PredictionData } from "@/services/api";
import { getUserId } from "@/lib/user";
import { toast } from "sonner";
import { HeroScene } from "@/components/HeroScene";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionData | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  function pickFile(f: File | null) {
  if (!f) return;

  if (!f.type.startsWith("image/")) {
    toast.error("Only image files allowed");
    return;
  }

  if (f.size > 10 * 1024 * 1024) {
    toast.error("Max size is 10MB");
    return;
  }

  setFile(f);
  setResult(null);
  setPreview(URL.createObjectURL(f));
}

function getAdvice(prediction: string) {
  switch (prediction) {
    case "acne":
      return "Avoid oily food, wash face twice daily.";
    case "dark spots":
      return "Use sunscreen and vitamin C serum.";
    case "wrinkles":
      return "Hydrate and consider retinol-based care.";
    default:
      return "Maintain a healthy skincare routine.";
  }
}
  

  function reset() {
    setFile(null);
    setPreview("");
    setResult(null);
  }

  async function onAnalyze() {
    if (!file) return;
    setLoading(true);
    try {
      const data = await predictSkin(file, getUserId());
      setResult(data);
      toast.success("Analysis complete");
    } catch (e: any) {
      toast.error(e?.message || "Prediction failed. Is the API running?");
    } finally {
      setLoading(false);
    }
  }
const confidencePercent = result
  ? (result.confidence <= 1
      ? result.confidence * 100
      : result.confidence)
  : 0;

  const tone = result ? scoreTone(result.skin_score) : null;

  return (
    <div className="space-y-6">
      {/* Hero with 3D orb */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-[image:var(--gradient-soft)] border border-border shadow-[var(--shadow-card)]">
        <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-center">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-primary text-sm font-medium">
              <Sparkles className="w-4 h-4" /> AI Skin Analysis
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              Get a clear read on your skin
            </h1>
            <p className="mt-2 text-muted-foreground max-w-lg">
              Upload a well-lit selfie and our model will detect common conditions and score your skin health in seconds.
            </p>
          </div>
          {/* 3D orb canvas — drei/fiber. Pointer-events disabled so it never blocks UI. */}
          <div className="h-40 sm:h-44 w-full sm:w-44 pointer-events-none [mask-image:radial-gradient(circle_at_center,black_55%,transparent_75%)]">
            <HeroScene />
          </div>
        </div>
      </section>

      {/* Upload card */}
      <section className="bg-card rounded-3xl border border-border p-5 sm:p-6 shadow-[var(--shadow-card)]">
        {!preview ? (
          <div className="grid sm:grid-cols-2 gap-3">
            <UploadTile
              icon={<Upload className="w-6 h-6" />}
              title="Upload photo"
              hint="JPG or PNG, up to 10MB"
              onClick={() => fileRef.current?.click()}
            />
            <UploadTile
              icon={<Camera className="w-6 h-6" />}
              title="Take a photo"
              hint="Use your device camera"
              onClick={() => cameraRef.current?.click()}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="user"
              hidden
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-muted aspect-[4/3] sm:aspect-video">
              <img src={preview} alt="Selected skin" className="w-full h-full object-cover" />
              <button
                onClick={reset}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-background/90 border border-border grid place-items-center hover:bg-background"
                aria-label="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                size="lg"
                onClick={onAnalyze}
                disabled={loading}
                className="flex-1 rounded-full bg-[image:var(--gradient-primary)] hover:opacity-95 text-primary-foreground border-0 shadow-[var(--shadow-soft)]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" /> Analyze skin
                  </>
                )}
              </Button>
              <Button variant="outline" size="lg" className="rounded-full" onClick={reset} disabled={loading}>
                Choose another
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Result card */}
      {result && tone && (
        
        <section className="bg-card rounded-3xl border border-border p-6 shadow-[var(--shadow-card)] animate-in fade-in slide-in-from-bottom-2">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {preview && (
              <img
                src={preview}
                className="w-24 h-24 rounded-xl object-cover border"
                alt="Analyzed"
              />
            )}
            <SkinScore score={result.skin_score} />
            <div className="flex-1 w-full text-center sm:text-left">
              <StatusBadge tone={tone.tone}>{tone.label}</StatusBadge>
              <h2 className="mt-3 text-2xl font-bold capitalize">
              {result.prediction === "Uncertain"
                ? "Low confidence result"
                : result.prediction}
            </h2>

            <p className="text-muted-foreground text-sm mt-1">
              {result.prediction === "Uncertain"
                ? "Try taking a clearer image in better lighting"
                : "Detected condition"}
            </p>

              <div className="mt-4 grid grid-cols-2 gap-3 max-w-sm mx-auto sm:mx-0">
                <Stat label="Confidence" value={`${confidencePercent.toFixed(1)}%`} />
                <Stat label="Skin score" value={`${Math.round(result.skin_score)}/100`} />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {getAdvice(result.prediction)}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function UploadTile({
  icon,
  title,
  hint,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
}) {
  // 3D tilt on pointer move — uses CSS perspective + transform.
  function handleMove(e: React.PointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateZ(0)`;
  }
  function handleLeave(e: React.PointerEvent<HTMLButtonElement>) {
    e.currentTarget.style.transform = "perspective(800px) rotateX(0) rotateY(0)";
  }
  return (
    <button
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ transformStyle: "preserve-3d", transition: "transform 0.25s ease, border-color 0.2s, background-color 0.2s, box-shadow 0.25s" }}
      className="group flex flex-col items-center justify-center gap-2 py-10 px-6 rounded-2xl border-2 border-dashed border-border hover:border-primary hover:bg-secondary/50 hover:shadow-[var(--shadow-soft)]"
    >
      <div
        style={{ transform: "translateZ(30px)" }}
        className="w-12 h-12 rounded-xl bg-secondary text-primary grid place-items-center group-hover:bg-[image:var(--gradient-primary)] group-hover:text-primary-foreground transition-colors shadow-sm"
      >
        {icon}
      </div>
      <div style={{ transform: "translateZ(20px)" }} className="font-semibold">{title}</div>
      <div style={{ transform: "translateZ(10px)" }} className="text-xs text-muted-foreground">{hint}</div>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
