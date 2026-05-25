import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  value: number;
  description?: string;
  className?: string;
  alert?: boolean;
}

export function MetricCard({ title, value, description, className, alert }: Props) {
  return (
    <Card className={cn(alert && value > 0 && "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30", className)}>
      <CardHeader className="pb-2">
        <CardTitle className={cn("text-sm font-medium text-muted-foreground", alert && value > 0 && "text-red-600 dark:text-red-400")}>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={cn("text-3xl font-bold tabular-nums", alert && value > 0 && "text-red-600 dark:text-red-400")}>
          {value}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
