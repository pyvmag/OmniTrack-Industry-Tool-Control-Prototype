import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const LocationSchema = z.object({
  locationCode: z.string().min(1).max(50),
  locationName: z.string().min(1).max(100),
  locationType: z.enum(["WAREHOUSE", "MAIN_RACK", "MACHINE_AREA", "RESHARPENING_AREA", "SCRAP_AREA"]),
  description: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const locations = await prisma.locationMaster.findMany({ orderBy: { locationCode: "asc" } });
  return NextResponse.json(locations);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = LocationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const location = await prisma.locationMaster.create({ data: parsed.data });
  return NextResponse.json(location, { status: 201 });
}
