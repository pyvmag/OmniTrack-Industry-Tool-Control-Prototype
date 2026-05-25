import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { GRNClient } from "@/components/inventory/GRNClient";

export const dynamic = "force-dynamic";

export default async function GRNPage() {
  const session = await getSession();
  if (!session || !["ADMIN", "STORE_MANAGER"].includes(session.role)) redirect("/dashboard");

  const [grns, tools] = await Promise.all([
    prisma.gRN.findMany({
      include: {
        toolMaster: { select: { toolName: true, toolCode: true } },
        receivedBy: { select: { name: true } },
        items: { include: { toolInstance: { select: { serialNumber: true, status: true } } } },
      },
      orderBy: { receivedAt: "desc" },
      take: 50,
    }),
    prisma.toolMaster.findMany({ orderBy: { toolCode: "asc" } }),
  ]);

  return <GRNClient grns={grns} tools={tools} />;
}
