import type { UserRole, ToolStatus } from "@prisma/client";

export type { UserRole, ToolStatus };

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface DashboardMetrics {
  total: number;
  warehouse: number;
  mainRack: number;
  inMachine: number;
  resharpening: number;
  scrap: number;
  lowLife: number;
}

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };
