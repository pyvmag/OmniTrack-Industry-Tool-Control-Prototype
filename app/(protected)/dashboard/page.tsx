import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isLowLife } from "@/lib/tool-life";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { LifeAlertBanner } from "@/components/dashboard/LifeAlertBanner";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LifeBar } from "@/components/shared/LifeBar";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();

  const instances = await prisma.toolInstance.findMany({
    include: {
      toolMaster: { select: { toolName: true, baseLife: true } },
      currentLocation: { select: { locationName: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  const metrics = {
    total: instances.length,
    warehouse: instances.filter((i) => i.status === "WAREHOUSE").length,
    mainRack: instances.filter((i) => i.status === "MAIN_RACK").length,
    inMachine: instances.filter((i) => i.status === "IN_MACHINE").length,
    resharpening: instances.filter((i) => i.status === "RESHARPENING").length,
    scrap: instances.filter((i) => i.status === "SCRAP").length,
    lowLife: instances.filter((i) => i.status !== "SCRAP" && isLowLife(i.currentLife, i.toolMaster.baseLife)).length,
  };

  const lowLifeTools = instances
    .filter((i) => i.status !== "SCRAP" && isLowLife(i.currentLife, i.toolMaster.baseLife))
    .map((i) => ({ id: i.id, serialNumber: i.serialNumber, currentLife: i.currentLife, baseLife: i.toolMaster.baseLife, status: i.status }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Welcome back, {session?.name}</p>
      </div>

      <LifeAlertBanner tools={lowLifeTools} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard title="Total Tools" value={metrics.total} />
        <MetricCard title="Warehouse" value={metrics.warehouse} />
        <MetricCard title="Main Rack" value={metrics.mainRack} />
        <MetricCard title="In Machine" value={metrics.inMachine} />
        <MetricCard title="Resharpening" value={metrics.resharpening} />
        <MetricCard title="Low Life ⚠" value={metrics.lowLife} alert />
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Recent Tool Activity</h2>
        <div className="rounded-md border bg-background overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="text-left p-3 font-medium text-muted-foreground">Serial No.</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Tool Type</th>
                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Location</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left p-3 font-medium text-muted-foreground w-40 hidden md:table-cell">Life</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {instances.slice(0, 10).map((inst) => (
                <tr key={inst.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                  <td className="p-3 font-mono text-xs">{inst.serialNumber}</td>
                  <td className="p-3">{inst.toolMaster.toolName}</td>
                  <td className="p-3 hidden sm:table-cell text-muted-foreground text-xs">
                    {inst.currentLocation?.locationName ?? "—"}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={inst.status} />
                  </td>
                  <td className="p-3 hidden md:table-cell">
                    <LifeBar currentLife={inst.currentLife} baseLife={inst.toolMaster.baseLife} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
