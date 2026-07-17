import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function ErrorState({
  title = "Falha ao carregar dados",
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-destructive/30 bg-destructive/5 p-6 text-center">
      <AlertTriangle className="h-6 w-6 text-destructive" />
      <p className="mt-2 text-sm font-medium text-destructive">{title}</p>
      {message ? (
        <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
      ) : null}
      {onRetry ? (
        <Button
          onClick={onRetry}
          variant="outline"
          size="sm"
          className="mt-3 gap-1"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Tentar novamente
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title = "Sem dados no período selecionado",
  message,
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border p-8 text-center">
      <Inbox className="h-6 w-6 text-muted-foreground" />
      <p className="mt-2 text-sm font-medium text-foreground">{title}</p>
      {message ? (
        <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
      ) : null}
    </div>
  );
}

export function LoadingBlock({ className }: { className?: string }) {
  return <Skeleton className={className ?? "h-64 w-full"} />;
}
