import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ToolMasterClient } from "@/components/master/ToolMasterClient";

export const dynamic = "force-dynamic";

export default async function ToolMasterPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/dashboard");

  const tools = await prisma.toolMaster.findMany({ orderBy: { toolCode: "asc" } });
  return <ToolMasterClient tools={tools} />;
}
