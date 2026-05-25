import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ToolMasterSchema } from "@/lib/validations/tool";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tools = await prisma.toolMaster.findMany({ orderBy: { toolCode: "asc" } });
  return NextResponse.json(tools);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = ToolMasterSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const tool = await prisma.toolMaster.create({ data: parsed.data });
  return NextResponse.json(tool, { status: 201 });
}
