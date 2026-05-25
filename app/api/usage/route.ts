import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { UsageSchema, ResharpenSchema } from "@/lib/validations/issue";
import { calcResharpenLife, isScrap } from "@/lib/tool-life";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Return tools currently IN_MACHINE
  const tools = await prisma.toolInstance.findMany({
    where: { status: "IN_MACHINE" },
    include: {
      toolMaster: { select: { toolName: true, toolCode: true, baseLife: true } },
      currentMachine: { select: { machineName: true, machineCode: true } },
    },
    orderBy: { serialNumber: "asc" },
  });
  return NextResponse.json(tools);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  // Usage recording: decrements currentLife
  if (body.type === "usage") {
    const parsed = UsageSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { toolIssueId, usageAmount } = parsed.data;
    const issue = await prisma.toolIssue.findUnique({
      where: { id: toolIssueId },
      include: { toolInstance: { include: { toolMaster: true } } },
    });
    if (!issue) return NextResponse.json({ error: "Issue record not found" }, { status: 404 });

    const instance = issue.toolInstance;
    const newLife = Math.max(0, instance.currentLife - usageAmount);
    const willScrap = newLife <= 0;

    const updated = await prisma.$transaction(async (tx) => {
      const updated = await tx.toolInstance.update({
        where: { id: instance.id },
        data: {
          currentLife: newLife,
          ...(willScrap ? { status: "SCRAP", currentMachineId: null, currentLocationId: null } : {}),
        },
      });
      await tx.toolMovementLog.create({
        data: {
          toolInstanceId: instance.id,
          action: willScrap ? "SCRAPPED" : "USAGE_RECORDED",
          fromStatus: instance.status,
          toStatus: willScrap ? "SCRAP" : instance.status,
          machineId: willScrap ? null : instance.currentMachineId,
          performedById: session.userId,
          notes: `Usage: -${usageAmount}. Life: ${instance.currentLife} → ${newLife}`,
        },
      });
      if (willScrap) {
        await tx.toolIssue.update({ where: { id: toolIssueId }, data: { returnedAt: new Date() } });
      }
      return updated;
    });
    return NextResponse.json(updated);
  }

  // Resharpen
  if (body.type === "resharpen") {
    const parsed = ResharpenSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { toolInstanceId, cost, notes } = parsed.data;
    const instance = await prisma.toolInstance.findUnique({
      where: { id: toolInstanceId },
      include: { toolMaster: true },
    });
    if (!instance) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    if (instance.status === "SCRAP") return NextResponse.json({ error: "Cannot resharpen a scrapped tool" }, { status: 400 });

    const newCount = instance.resharpenCount + 1;
    const willScrap = isScrap(newCount, instance.toolMaster.maxResharpen);
    const newLife = willScrap
      ? 0
      : calcResharpenLife(instance.toolMaster.baseLife, instance.toolMaster.reductionPercent, newCount);

    const resharpening = await prisma.locationMaster.findFirst({ where: { locationType: "RESHARPENING_AREA" } });

    const updated = await prisma.$transaction(async (tx) => {
      const updated = await tx.toolInstance.update({
        where: { id: toolInstanceId },
        data: {
          resharpenCount: newCount,
          currentLife: newLife,
          status: willScrap ? "SCRAP" : "RESHARPENING",
          currentMachineId: null,
          currentLocationId: willScrap ? null : resharpening?.id ?? null,
        },
      });
      await tx.resharpenRecord.create({
        data: {
          toolInstanceId,
          resharpenNumber: newCount,
          previousLife: instance.currentLife,
          newLife,
          cost,
          performedById: session.userId,
          notes,
        },
      });
      await tx.toolMovementLog.create({
        data: {
          toolInstanceId,
          action: willScrap ? "SCRAPPED" : "RESHARPENED",
          fromStatus: instance.status,
          toStatus: willScrap ? "SCRAP" : "RESHARPENING",
          fromLocationId: instance.currentLocationId,
          toLocationId: willScrap ? null : resharpening?.id,
          performedById: session.userId,
          notes: `Resharpen #${newCount}. Life: ${instance.currentLife} → ${newLife}${willScrap ? " (SCRAP)" : ""}`,
        },
      });
      return updated;
    });
    return NextResponse.json(updated);
  }

  return NextResponse.json({ error: "Invalid type. Use 'usage' or 'resharpen'." }, { status: 400 });
}
