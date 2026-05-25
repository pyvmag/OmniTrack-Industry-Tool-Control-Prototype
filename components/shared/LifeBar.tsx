import { cn } from "@/lib/utils";
import { lifePercent } from "@/lib/tool-life";

interface Props {
  currentLife: number;
  baseLife: number;
  showLabel?: boolean;
}

export function LifeBar({ currentLife, baseLife, showLabel = true }: Props) {
  const pct = lifePercent(currentLife, baseLife);
  const isLow = pct < 20;
  const isMid = pct >= 20 && pct < 50;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            isLow ? "bg-red-500" : isMid ? "bg-yellow-500" : "bg-green-500"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className={cn("text-xs font-medium tabular-nums w-9 text-right shrink-0", isLow && "text-red-600 dark:text-red-400")}>
          {pct.toFixed(0)}%
        </span>
      )}
    </div>
  );
}
