import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LifeBar } from "@/components/shared/LifeBar";

interface LowLifeTool {
  id: string;
  serialNumber: string;
  currentLife: number;
  baseLife: number;
  status: string;
}

export function LifeAlertBanner({ tools }: { tools: LowLifeTool[] }) {
  if (tools.length === 0) return null;

  return (
    <Alert variant="destructive" className="mb-6">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>⚠ {tools.length} tool{tools.length > 1 ? "s" : ""} below 20% life</AlertTitle>
      <AlertDescription>
        <div className="mt-2 space-y-2">
          {tools.map((t) => (
            <div key={t.id} className="flex items-center gap-3 text-sm">
              <span className="font-mono font-medium w-36 shrink-0">{t.serialNumber}</span>
              <div className="flex-1 max-w-48">
                <LifeBar currentLife={t.currentLife} baseLife={t.baseLife} />
              </div>
              <span className="text-xs text-muted-foreground shrink-0">{t.status.replace("_", " ")}</span>
            </div>
          ))}
        </div>
      </AlertDescription>
    </Alert>
  );
}
