import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { MasterListClient } from "@/components/master/MasterListClient";

export const dynamic = "force-dynamic";

export default async function MachinesPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/dashboard");
  const machines = await prisma.machineMaster.findMany({ orderBy: { machineCode: "asc" } });
  return (
    <MasterListClient
      title="Machine Master"
      description="Configure machines on the factory floor"
      apiPath="/api/machines"
      items={machines.map((m) => ({ id: m.id, code: m.machineCode, name: m.machineName, description: m.description ?? "" }))}
      codeLabel="Machine Code"
      codePlaceholder="MCH-LATHE-01"
      namePlaceholder="CNC Lathe #1"
    />
  );
}
