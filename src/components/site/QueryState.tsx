import { Loader2, RefreshCw } from "lucide-react";

export function QueryState({
  loading,
  error,
  empty,
  onRetry,
}: {
  loading?: boolean;
  error?: Error | null;
  empty?: string;
  onRetry?: () => void;
}) {
  if (loading) {
    return (
      <div className="flex min-h-24 items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin text-primary" /> Loading…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm text-muted-foreground">This content could not be loaded right now.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full border border-glass-border px-4 py-2 text-xs hover:text-primary"
          >
            <RefreshCw className="size-3.5" /> Try again
          </button>
        )}
      </div>
    );
  }

  return empty ? (
    <div className="py-12 text-center text-sm text-muted-foreground">{empty}</div>
  ) : null;
}
