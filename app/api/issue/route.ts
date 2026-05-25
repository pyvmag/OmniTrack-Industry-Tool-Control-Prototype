import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { IssueSchema } from "@/lib/validations/issue";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const machineId = searchParams.get("machineId");
  const partId = searchParams.get("partId");

  // Return port mappings with allowances for the given machine + part
  if (machineId && partId) {
    const mappings = await prisma.portMapping.findMany({
      where: { machineId, partMasterId: partId },
      include: {
        allowances: {
          include: {
            toolMaster: {
              select: { id: true, toolName: true, toolCode: true },
            },
          },
        },
      },
      orderBy: { portNumber: "asc" },
    });
    return NextResponse.json(mappings);
  }

  const issues = await prisma.toolIssue.findMany({
    include: {
      toolInstance: { include: { toolMaster: { select: { toolName: true, toolCode: true } } } },
      machine: { select: { machineName: true, machineCode: true } },
      partMaster: { select: { partName: true, partCode: true } },
      issuedBy: { select: { name: true } },
    },
    orderBy: { issuedAt: "desc" },
    take: 100,
  });
  return NextResponse.json(issues);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = IssueSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { toolInstanceId, machineId, partMasterId, portNumber, notes } = parsed.data;

  // Validate tool instance
  const instance = await prisma.toolInstance.findUnique({ where: { id: toolInstanceId } });
  if (!instance) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  if (instance.status === "SCRAP") return NextResponse.json({ error: "Cannot issue a scrapped tool" }, { status: 400 });
  if (instance.status === "IN_MACHINE") return NextResponse.json({ error: "Tool is already in a machine" }, { status: 400 });

  // Validate the tool is approved for this port mapping
  const portMapping = await prisma.portMapping.findUnique({
    where: { machineId_portNumber_partMasterId: { machineId, portNumber, partMasterId } },
    include: { allowances: true },
  });
  if (!portMapping) return NextResponse.json({ error: "No port mapping found for this machine/port/part combination" }, { status: 400 });

  const isAllowed = portMapping.allowances.some((a) => a.toolMasterId === instance.toolMasterId);
  if (!isAllowed) return NextResponse.json({ error: "This tool type is not approved for this port" }, { status: 400 });

  const machine = await prisma.machineMaster.findUnique({ where: { id: machineId } });
  if (!machine) return NextResponse.json({ error: "Machine not found" }, { status: 404 });

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.toolInstance.update({
      where: { id: toolInstanceId },
      data: { status: "IN_MACHINE", currentMachineId: machineId, currentLocationId: null },
    });
    const issue = await tx.toolIssue.create({
      data: {
        toolInstanceId,
        machineId,
        partMasterId,
        portNumber,
        issuedById: session.userId,
        notes,
      },
    });
    await tx.toolMovementLog.create({
      data: {
        toolInstanceId,
        action: "ISSUED_TO_MACHINE",
        fromStatus: instance.status,
        toStatus: "IN_MACHINE",
        fromLocationId: instance.currentLocationId,
        machineId,
        performedById: session.userId,
        notes: `Issued to ${machine.machineCode} port ${portNumber}`,
      },
    });
    return issue;
  });

  return NextResponse.json(result, { status: 201 });
}
