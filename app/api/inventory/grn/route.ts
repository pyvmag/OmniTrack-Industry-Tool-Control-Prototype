import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { GRNSchema } from "@/lib/validations/grn";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const grns = await prisma.gRN.findMany({
    include: {
      toolMaster: { select: { toolName: true, toolCode: true } },
      receivedBy: { select: { name: true } },
      items: { include: { toolInstance: { select: { serialNumber: true, status: true } } } },
    },
    orderBy: { receivedAt: "desc" },
  });
  return NextResponse.json(grns);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !["ADMIN", "STORE_MANAGER"].includes(session.role))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = GRNSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { toolMasterId, notes, serialNumbers } = parsed.data;

  const toolMaster = await prisma.toolMaster.findUnique({ where: { id: toolMasterId } });
  if (!toolMaster) return NextResponse.json({ error: "Tool master not found" }, { status: 404 });

  const warehouse = await prisma.locationMaster.findFirst({ where: { locationType: "WAREHOUSE" } });

  const grnNumber = `GRN-${Date.now()}`;

  const grn = await prisma.$transaction(async (tx) => {
    const grn = await tx.gRN.create({
      data: { grnNumber, toolMasterId, receivedById: session.userId, notes },
    });

    for (const serial of serialNumbers) {
      const instance = await tx.toolInstance.create({
        data: {
          serialNumber: serial.trim(),
          toolMasterId,
          currentLife: toolMaster.baseLife,
          status: "WAREHOUSE",
          currentLocationId: warehouse?.id,
        },
      });
      await tx.gRNItem.create({ data: { grnId: grn.id, toolInstanceId: instance.id } });
      await tx.toolMovementLog.create({
        data: {
          toolInstanceId: instance.id,
          action: "GRN_RECEIVED",
          toStatus: "WAREHOUSE",
          toLocationId: warehouse?.id,
          performedById: session.userId,
          notes: `Received via ${grnNumber}`,
        },
      });
    }
    return grn;
  });

  return NextResponse.json(grn, { status: 201 });
}
