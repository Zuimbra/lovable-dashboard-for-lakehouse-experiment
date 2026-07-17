import { cn } from "@/lib/utils";
import { Loader2, Wifi, WifiOff } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/data-source";

export function ConnectionIndicator({ className }: { className?: string }) {
  const { data, isFetching, isError } = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api.getHealth(signal),
    refetchInterval: 30_000,
  });

  const status = isError ? "down" : (data?.status ?? "unknown");
  const ok = status === "ok" || status === "healthy";
  const color = isError
    ? "text-destructive"
    : ok
      ? "text-success"
      : "text-warning";
  const Icon = isError ? WifiOff : Wifi;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs",
        className,
      )}
      title={`API: ${status}`}
    >
      {isFetching ? (
        <Loader2 className={cn("h-3.5 w-3.5 animate-spin", color)} />
      ) : (
        <Icon className={cn("h-3.5 w-3.5", color)} />
      )}
      <span className="hidden sm:inline">
        {ok ? "API online" : isError ? "API offline" : "Verificando"}
      </span>
    </div>
  );
}
