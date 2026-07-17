import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2, MinusCircle } from "lucide-react";

type Level = "healthy" | "warning" | "critical" | "unknown";

interface QualityBadgeProps {
  level: Level;
  label?: string;
  className?: string;
}

const config: Record<
  Level,
  { color: string; icon: React.ComponentType<{ className?: string }>; text: string }
> = {
  healthy: {
    color: "bg-success/15 text-success border-success/30",
    icon: CheckCircle2,
    text: "Saudável",
  },
  warning: {
    color: "bg-warning/15 text-warning border-warning/30",
    icon: AlertCircle,
    text: "Atenção",
  },
  critical: {
    color: "bg-destructive/15 text-destructive border-destructive/30",
    icon: AlertCircle,
    text: "Crítico",
  },
  unknown: {
    color: "bg-muted text-muted-foreground border-border",
    icon: MinusCircle,
    text: "Indisponível",
  },
};

export function QualityBadge({ level, label, className }: QualityBadgeProps) {
  const c = config[level];
  const Icon = c.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        c.color,
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {label ?? c.text}
    </span>
  );
}
