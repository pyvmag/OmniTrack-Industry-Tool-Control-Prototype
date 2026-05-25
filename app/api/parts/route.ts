import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const PartSchema = z.object({
  partCode: z.string().min(1).max(50),
  partName: z.string().min(1).max(100),
  description: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parts = await prisma.partMaster.findMany({ orderBy: { partCode: "asc" } });
  return NextResponse.json(parts);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = PartSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const part = await prisma.partMaster.create({ data: parsed.data });
  return NextResponse.json(part, { status: 201 });
}
