import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { LocationMasterClient } from "@/components/master/LocationMasterClient";

export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/dashboard");
  const locations = await prisma.locationMaster.findMany({ orderBy: { locationCode: "asc" } });
  return <LocationMasterClient locations={locations} />;
}
