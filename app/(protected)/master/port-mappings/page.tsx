import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { PortMappingClient } from "@/components/master/PortMappingClient";

export const dynamic = "force-dynamic";

export default async function PortMappingsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/dashboard");

  const [mappings, machines, parts, tools] = await Promise.all([
    prisma.portMapping.findMany({
      include: {
        machine: { select: { machineName: true, machineCode: true } },
        partMaster: { select: { partName: true, partCode: true } },
        allowances: { include: { toolMaster: { select: { toolName: true, toolCode: true } } } },
      },
      orderBy: [{ machineId: "asc" }, { portNumber: "asc" }],
    }),
    prisma.machineMaster.findMany({ orderBy: { machineCode: "asc" } }),
    prisma.partMaster.findMany({ orderBy: { partCode: "asc" } }),
    prisma.toolMaster.findMany({ orderBy: { toolCode: "asc" } }),
  ]);

  return <PortMappingClient mappings={mappings} machines={machines} parts={parts} tools={tools} />;
}
