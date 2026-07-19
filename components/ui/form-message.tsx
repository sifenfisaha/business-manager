import { AlertCircle, CheckCircle2 } from "lucide-react";

export function FormMessage({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (error) {
    return (
      <div className="flex items-start gap-2 rounded-md border border-negative/25 bg-negative/10 px-3 py-2 text-sm text-negative">
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }
  if (success) {
    return (
      <div className="flex items-start gap-2 rounded-md border border-positive/25 bg-positive/10 px-3 py-2 text-sm text-positive">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        <span>{success}</span>
      </div>
    );
  }
  return null;
}
