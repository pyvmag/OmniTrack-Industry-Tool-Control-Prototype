import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { TransferClient } from "@/components/inventory/TransferClient";

export const dynamic = "force-dynamic";

export default async function TransferPage() {
  const session = await getSession();
  if (!session || !["ADMIN", "STORE_MANAGER"].includes(session.role)) redirect("/dashboard");

  const [instances, locations] = await Promise.all([
    prisma.toolInstance.findMany({
      include: {
        toolMaster: { select: { toolName: true, toolCode: true, baseLife: true } },
        currentLocation: { select: { locationName: true, locationType: true } },
      },
      where: { status: { not: "SCRAP" } },
      orderBy: { serialNumber: "asc" },
    }),
    prisma.locationMaster.findMany({ orderBy: { locationName: "asc" } }),
  ]);

  return <TransferClient instances={instances} locations={locations} />;
}
