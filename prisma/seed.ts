import { PrismaClient, UserRole, ToolStatus, LocationType } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";
import path from "path";

const dbPath = path.resolve(process.cwd(), "dev.db").replace(/\\/g, "/");
const adapter = new PrismaLibSql({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

async function main() {
  // ── Users ──────────────────────────────────────────────────────────────────
  const adminPw = await bcrypt.hash("admin123", 10);
  const smPw = await bcrypt.hash("store123", 10);
  const opPw = await bcrypt.hash("oper123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@dtcs.local" },
    update: {},
    create: { name: "System Admin", email: "admin@dtcs.local", password: adminPw, role: UserRole.ADMIN },
  });

  const storeManager = await prisma.user.upsert({
    where: { email: "store@dtcs.local" },
    update: {},
    create: { name: "Store Manager", email: "store@dtcs.local", password: smPw, role: UserRole.STORE_MANAGER },
  });

  const operator = await prisma.user.upsert({
    where: { email: "operator@dtcs.local" },
    update: {},
    create: { name: "Floor Operator", email: "operator@dtcs.local", password: opPw, role: UserRole.OPERATOR },
  });

  // ── Locations ──────────────────────────────────────────────────────────────
  const warehouse = await prisma.locationMaster.upsert({
    where: { locationCode: "WH-01" },
    update: {},
    create: { locationCode: "WH-01", locationName: "Main Warehouse", locationType: LocationType.WAREHOUSE },
  });

  const mainRack = await prisma.locationMaster.upsert({
    where: { locationCode: "RACK-01" },
    update: {},
    create: { locationCode: "RACK-01", locationName: "Main Tool Rack", locationType: LocationType.MAIN_RACK },
  });

  const resharpenArea = await prisma.locationMaster.upsert({
    where: { locationCode: "RSH-01" },
    update: {},
    create: { locationCode: "RSH-01", locationName: "Resharpening Bay", locationType: LocationType.RESHARPENING_AREA },
  });

  await prisma.locationMaster.upsert({
    where: { locationCode: "SCRAP-01" },
    update: {},
    create: { locationCode: "SCRAP-01", locationName: "Scrap Yard", locationType: LocationType.SCRAP_AREA },
  });

  // ── Tool Masters ───────────────────────────────────────────────────────────
  const insertTool = await prisma.toolMaster.upsert({
    where: { toolCode: "INS-D10" },
    update: {},
    create: {
      toolCode: "INS-D10",
      toolName: "Insert D10 Carbide",
      description: "10mm carbide insert for steel turning",
      baseLife: 500,
      reductionPercent: 0.15,
      maxResharpen: 3,
    },
  });

  const drillBit = await prisma.toolMaster.upsert({
    where: { toolCode: "DRL-8MM" },
    update: {},
    create: {
      toolCode: "DRL-8MM",
      toolName: "Drill Bit 8mm HSS",
      description: "8mm HSS drill bit",
      baseLife: 300,
      reductionPercent: 0.20,
      maxResharpen: 2,
    },
  });

  // ── Part Masters ───────────────────────────────────────────────────────────
  const shaft = await prisma.partMaster.upsert({
    where: { partCode: "PRT-SHAFT-01" },
    update: {},
    create: { partCode: "PRT-SHAFT-01", partName: "Drive Shaft 40mm", description: "Main drive shaft component" },
  });

  const housing = await prisma.partMaster.upsert({
    where: { partCode: "PRT-HSG-02" },
    update: {},
    create: { partCode: "PRT-HSG-02", partName: "Bearing Housing", description: "Bearing housing block" },
  });

  // ── Machine Masters ────────────────────────────────────────────────────────
  const lathe = await prisma.machineMaster.upsert({
    where: { machineCode: "MCH-LATHE-01" },
    update: {},
    create: { machineCode: "MCH-LATHE-01", machineName: "CNC Lathe #1", description: "Main turning center" },
  });

  const vmc = await prisma.machineMaster.upsert({
    where: { machineCode: "MCH-VMC-01" },
    update: {},
    create: { machineCode: "MCH-VMC-01", machineName: "VMC #1", description: "Vertical machining center" },
  });

  // ── Port Mappings + Allowances ─────────────────────────────────────────────
  const portT01 = await prisma.portMapping.upsert({
    where: { machineId_portNumber_partMasterId: { machineId: lathe.id, portNumber: "T01", partMasterId: shaft.id } },
    update: {},
    create: { machineId: lathe.id, portNumber: "T01", partMasterId: shaft.id },
  });

  await prisma.portToolAllowance.upsert({
    where: { portMappingId_toolMasterId: { portMappingId: portT01.id, toolMasterId: insertTool.id } },
    update: {},
    create: { portMappingId: portT01.id, toolMasterId: insertTool.id, isPreferred: true },
  });

  await prisma.portToolAllowance.upsert({
    where: { portMappingId_toolMasterId: { portMappingId: portT01.id, toolMasterId: drillBit.id } },
    update: {},
    create: { portMappingId: portT01.id, toolMasterId: drillBit.id, isPreferred: false },
  });

  // ── Sample Tool Instances (GRN-created, sitting in warehouse) ──────────────
  const tools = [
    { serial: "INS-D10-001", toolMasterId: insertTool.id },
    { serial: "INS-D10-002", toolMasterId: insertTool.id },
    { serial: "INS-D10-003", toolMasterId: insertTool.id },
    { serial: "DRL-8MM-001", toolMasterId: drillBit.id },
    { serial: "DRL-8MM-002", toolMasterId: drillBit.id },
  ];

  const grnNumber = "GRN-2026-001";
  const existingGrn = await prisma.gRN.findUnique({ where: { grnNumber } });

  if (!existingGrn) {
    const grn = await prisma.gRN.create({
      data: {
        grnNumber,
        toolMasterId: insertTool.id,
        receivedById: storeManager.id,
        notes: "Initial stock entry",
      },
    });

    for (const t of tools) {
      const master = t.toolMasterId === insertTool.id ? insertTool : drillBit;
      const instance = await prisma.toolInstance.create({
        data: {
          serialNumber: t.serial,
          toolMasterId: t.toolMasterId,
          currentLife: master.baseLife,
          status: ToolStatus.WAREHOUSE,
          currentLocationId: warehouse.id,
        },
      });

      await prisma.gRNItem.create({ data: { grnId: grn.id, toolInstanceId: instance.id } });

      await prisma.toolMovementLog.create({
        data: {
          toolInstanceId: instance.id,
          action: "GRN_RECEIVED",
          toStatus: ToolStatus.WAREHOUSE,
          toLocationId: warehouse.id,
          performedById: storeManager.id,
          notes: `Received via ${grnNumber}`,
        },
      });
    }
  }

  console.log("✅ Seed complete");
  console.log("   admin@dtcs.local     / admin123  (ADMIN)");
  console.log("   store@dtcs.local     / store123  (STORE_MANAGER)");
  console.log("   operator@dtcs.local  / oper123   (OPERATOR)");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
