import { z } from "zod";

export const IssueSchema = z.object({
  toolInstanceId: z.string().cuid(),
  machineId: z.string().cuid(),
  portNumber: z.string().min(1),
  partMasterId: z.string().cuid(),
  notes: z.string().optional(),
});

export const UsageSchema = z.object({
  toolIssueId: z.string().cuid(),
  usageAmount: z.number().positive(),
});

export const ResharpenSchema = z.object({
  toolInstanceId: z.string().cuid(),
  cost: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export type IssueInput = z.infer<typeof IssueSchema>;
export type UsageInput = z.infer<typeof UsageSchema>;
export type ResharpenInput = z.infer<typeof ResharpenSchema>;
