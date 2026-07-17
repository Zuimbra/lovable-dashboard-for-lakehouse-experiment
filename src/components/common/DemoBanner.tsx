import { config } from "@/config/env";
import { FlaskConical } from "lucide-react";

export function DemoBanner() {
  if (!config.useMockData) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-warning/40 bg-warning/10 px-4 py-1.5 text-xs font-medium text-warning-foreground"
    >
      <FlaskConical className="h-3.5 w-3.5 text-warning" />
      <span className="text-warning">
        Modo demonstração — dados sintéticos. Defina{" "}
        <code className="rounded bg-warning/20 px-1">VITE_USE_MOCK_DATA=false</code>{" "}
        para consumir a API real.
      </span>
    </div>
  );
}
