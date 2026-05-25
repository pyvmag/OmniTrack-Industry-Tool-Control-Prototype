import { z } from "zod";

export const ToolMasterSchema = z.object({
  toolCode: z.string().min(1).max(50),
  toolName: z.string().min(1).max(100),
  description: z.string().optional(),
  baseLife: z.number().positive(),
  reductionPercent: z.number().min(0).max(1),
  maxResharpen: z.number().int().min(1),
});

export const ToolInstanceSchema = z.object({
  serialNumber: z.string().min(1).max(100),
  toolMasterId: z.string().cuid(),
});

export type ToolMasterInput = z.infer<typeof ToolMasterSchema>;
export type ToolInstanceInput = z.infer<typeof ToolInstanceSchema>;
