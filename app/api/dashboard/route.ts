import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isLowLife } from "@/lib/tool-life";
import type { DashboardMetrics } from "@/types";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const instances = await prisma.toolInstance.findMany({
    include: { toolMaster: { select: { baseLife: true } } },
  });

  const metrics: DashboardMetrics = {
    total: instances.length,
    warehouse: 0,
    mainRack: 0,
    inMachine: 0,
    resharpening: 0,
    scrap: 0,
    lowLife: 0,
  };

  for (const inst of instances) {
    if (inst.status === "WAREHOUSE") metrics.warehouse++;
    else if (inst.status === "MAIN_RACK") metrics.mainRack++;
    else if (inst.status === "IN_MACHINE") metrics.inMachine++;
    else if (inst.status === "RESHARPENING") metrics.resharpening++;
    else if (inst.status === "SCRAP") metrics.scrap++;

    if (inst.status !== "SCRAP" && isLowLife(inst.currentLife, inst.toolMaster.baseLife)) {
      metrics.lowLife++;
    }
  }

  const lowLifeTools = instances
    .filter((i) => i.status !== "SCRAP" && isLowLife(i.currentLife, i.toolMaster.baseLife))
    .map((i) => ({
      id: i.id,
      serialNumber: i.serialNumber,
      currentLife: i.currentLife,
      baseLife: i.toolMaster.baseLife,
      status: i.status,
    }));

  return NextResponse.json({ metrics, lowLifeTools });
}
