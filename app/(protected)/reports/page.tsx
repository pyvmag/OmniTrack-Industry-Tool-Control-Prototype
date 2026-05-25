import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ReportsClient } from "@/components/reports/ReportsClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const tools = await prisma.toolMaster.findMany({ orderBy: { toolCode: "asc" } });

  return <ReportsClient tools={tools} />;
}
