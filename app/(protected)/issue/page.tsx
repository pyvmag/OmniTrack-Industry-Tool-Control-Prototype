import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { IssueWizard } from "@/components/issue/IssueWizard";

export const dynamic = "force-dynamic";

export default async function IssuePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [machines, parts, instances] = await Promise.all([
    prisma.machineMaster.findMany({ orderBy: { machineCode: "asc" } }),
    prisma.partMaster.findMany({ orderBy: { partCode: "asc" } }),
    prisma.toolInstance.findMany({
      where: { status: { notIn: ["SCRAP", "IN_MACHINE"] } },
      include: { toolMaster: { select: { toolName: true, toolCode: true, baseLife: true } } },
      orderBy: { serialNumber: "asc" },
    }),
  ]);

  return <IssueWizard machines={machines} parts={parts} instances={instances} />;
}
