import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const toolMasterId = searchParams.get("toolMasterId") ?? undefined;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter = from && to
    ? { gte: new Date(from), lte: new Date(to) }
    : undefined;

  if (type === "movement") {
    const logs = await prisma.toolMovementLog.findMany({
      where: {
        ...(dateFilter ? { timestamp: dateFilter } : {}),
        ...(toolMasterId ? { toolInstance: { toolMasterId } } : {}),
      },
      include: {
        toolInstance: { include: { toolMaster: { select: { toolCode: true, toolName: true } } } },
        fromLocation: { select: { locationName: true } },
        toLocation: { select: { locationName: true } },
        machine: { select: { machineCode: true, machineName: true } },
        performedBy: { select: { name: true } },
      },
      orderBy: { timestamp: "desc" },
      take: 500,
    });
    return NextResponse.json(logs);
  }

  if (type === "analytics") {
    const [total, byStatus, lowLife, scrapped] = await Promise.all([
      prisma.toolInstance.count(),
      prisma.toolInstance.groupBy({ by: ["status"], _count: { id: true } }),
      prisma.toolInstance.count({
        where: {
          status: { notIn: ["SCRAP"] },
          toolMaster: { baseLife: { gt: 0 } },
        },
      }),
      prisma.toolInstance.count({ where: { status: "SCRAP" } }),
    ]);

    const toolsByMaster = await prisma.toolInstance.groupBy({
      by: ["toolMasterId"],
      _count: { id: true },
      _avg: { currentLife: true, resharpenCount: true },
    });

    const masterIds = toolsByMaster.map((t) => t.toolMasterId);
    const masters = await prisma.toolMaster.findMany({
      where: { id: { in: masterIds } },
      select: { id: true, toolCode: true, toolName: true, baseLife: true },
    });
    const masterMap = Object.fromEntries(masters.map((m) => [m.id, m]));

    const toolStats = toolsByMaster.map((t) => ({
      ...t,
      toolMaster: masterMap[t.toolMasterId],
    }));

    return NextResponse.json({ total, byStatus, lowLife, scrapped, toolStats });
  }

  if (type === "scrap") {
    const scrapped = await prisma.toolInstance.findMany({
      where: { status: "SCRAP" },
      include: {
        toolMaster: { select: { toolCode: true, toolName: true, baseLife: true, maxResharpen: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const scrappedLogs = await prisma.toolMovementLog.findMany({
      where: { action: "SCRAPPED" },
      include: {
        toolInstance: { include: { toolMaster: { select: { toolCode: true, toolName: true } } } },
        performedBy: { select: { name: true } },
      },
      orderBy: { timestamp: "desc" },
      take: 200,
    });

    return NextResponse.json({ scrapped, scrappedLogs });
  }

  if (type === "resharpen") {
    const records = await prisma.resharpenRecord.findMany({
      where: {
        ...(dateFilter ? { performedAt: dateFilter } : {}),
        ...(toolMasterId ? { toolInstance: { toolMasterId } } : {}),
      },
      include: {
        toolInstance: { include: { toolMaster: { select: { toolCode: true, toolName: true } } } },
        performedBy: { select: { name: true } },
      },
      orderBy: { performedAt: "desc" },
      take: 500,
    });

    const totalCost = records.reduce((sum, r) => sum + (r.cost ?? 0), 0);
    const avgCost = records.length > 0 ? totalCost / records.filter((r) => r.cost != null).length : 0;

    return NextResponse.json({ records, totalCost, avgCost });
  }

  return NextResponse.json({ error: "Invalid report type. Use: movement, analytics, scrap, resharpen" }, { status: 400 });
}
