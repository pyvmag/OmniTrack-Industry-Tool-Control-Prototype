import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { UsageClient } from "@/components/usage/UsageClient";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [activeIssues, resharpenCandidates] = await Promise.all([
    prisma.toolIssue.findMany({
      where: { returnedAt: null },
      include: {
        toolInstance: {
          include: { toolMaster: { select: { toolName: true, toolCode: true, baseLife: true } } },
        },
        machine: { select: { machineName: true, machineCode: true } },
        partMaster: { select: { partName: true, partCode: true } },
      },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.toolInstance.findMany({
      where: { status: { in: ["RESHARPENING", "MAIN_RACK", "WAREHOUSE"] } },
      include: {
        toolMaster: { select: { toolName: true, toolCode: true, baseLife: true, maxResharpen: true } },
        currentMachine: { select: { machineName: true, machineCode: true } },
      },
      orderBy: { serialNumber: "asc" },
    }),
  ]);

  return <UsageClient activeIssues={activeIssues} resharpenCandidates={resharpenCandidates} />;
}
