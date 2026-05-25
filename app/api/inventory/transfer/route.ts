import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const TransferSchema = z.object({
  toolInstanceId: z.string().cuid(),
  toLocationId: z.string().cuid(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !["ADMIN", "STORE_MANAGER"].includes(session.role))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = TransferSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { toolInstanceId, toLocationId, notes } = parsed.data;

  const instance = await prisma.toolInstance.findUnique({ where: { id: toolInstanceId } });
  if (!instance) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  if (instance.status === "SCRAP") return NextResponse.json({ error: "Cannot transfer a scrapped tool" }, { status: 400 });
  if (instance.status === "IN_MACHINE") return NextResponse.json({ error: "Cannot transfer a tool that is in a machine" }, { status: 400 });

  const toLocation = await prisma.locationMaster.findUnique({ where: { id: toLocationId } });
  if (!toLocation) return NextResponse.json({ error: "Location not found" }, { status: 404 });

  const toStatus = toLocation.locationType === "MAIN_RACK" ? "MAIN_RACK" as const
    : toLocation.locationType === "RESHARPENING_AREA" ? "RESHARPENING" as const
    : toLocation.locationType === "SCRAP_AREA" ? "SCRAP" as const
    : "WAREHOUSE" as const;

  const updated = await prisma.$transaction(async (tx) => {
    const updated = await tx.toolInstance.update({
      where: { id: toolInstanceId },
      data: { status: toStatus, currentLocationId: toLocationId, currentMachineId: null },
    });
    await tx.toolMovementLog.create({
      data: {
        toolInstanceId,
        action: "TRANSFERRED",
        fromStatus: instance.status,
        toStatus,
        fromLocationId: instance.currentLocationId,
        toLocationId,
        performedById: session.userId,
        notes,
      },
    });
    return updated;
  });

  return NextResponse.json(updated);
}
