import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const PortMappingSchema = z.object({
  machineId: z.string().cuid(),
  portNumber: z.string().min(1),
  partMasterId: z.string().cuid(),
  allowances: z.array(z.object({
    toolMasterId: z.string().cuid(),
    isPreferred: z.boolean().default(false),
  })).min(1),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const mappings = await prisma.portMapping.findMany({
    include: {
      machine: { select: { machineName: true, machineCode: true } },
      partMaster: { select: { partName: true, partCode: true } },
      allowances: { include: { toolMaster: { select: { toolName: true, toolCode: true } } } },
    },
    orderBy: [{ machineId: "asc" }, { portNumber: "asc" }],
  });
  return NextResponse.json(mappings);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = PortMappingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { allowances, ...mappingData } = parsed.data;

  // Enforce: at most one isPreferred per mapping
  const preferredCount = allowances.filter((a) => a.isPreferred).length;
  if (preferredCount > 1)
    return NextResponse.json({ error: "Only one tool can be marked as preferred per port" }, { status: 400 });

  const mapping = await prisma.portMapping.create({
    data: {
      ...mappingData,
      allowances: { create: allowances },
    },
    include: { allowances: true },
  });
  return NextResponse.json(mapping, { status: 201 });
}
