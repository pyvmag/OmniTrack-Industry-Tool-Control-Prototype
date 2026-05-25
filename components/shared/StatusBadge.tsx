import { Badge } from "@/components/ui/badge";
import type { ToolStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const CONFIG: Record<ToolStatus, { label: string; className: string }> = {
  WAREHOUSE:    { label: "Warehouse",    className: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300" },
  MAIN_RACK:    { label: "Main Rack",    className: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300" },
  IN_MACHINE:   { label: "In Machine",   className: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300" },
  RESHARPENING: { label: "Resharpening", className: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300" },
  SCRAP:        { label: "Scrap",        className: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300" },
};

export function StatusBadge({ status }: { status: ToolStatus | string }) {
  const config = CONFIG[status as ToolStatus] ?? { label: String(status), className: "bg-muted text-muted-foreground border-muted" };
  return (
    <Badge variant="outline" className={cn("font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}
