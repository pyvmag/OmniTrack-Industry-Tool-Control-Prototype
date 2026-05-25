import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { MasterListClient } from "@/components/master/MasterListClient";

export const dynamic = "force-dynamic";

export default async function PartsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/dashboard");
  const parts = await prisma.partMaster.findMany({ orderBy: { partCode: "asc" } });
  return (
    <MasterListClient
      title="Part Master"
      description="Define parts that are manufactured on the floor"
      apiPath="/api/parts"
      items={parts.map((p) => ({ id: p.id, code: p.partCode, name: p.partName, description: p.description ?? "" }))}
      codeLabel="Part Code"
      namePlaceholder="Drive Shaft 40mm"
      codePlaceholder="PRT-SHAFT-01"
    />
  );
}
