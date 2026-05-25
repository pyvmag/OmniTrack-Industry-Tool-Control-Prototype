import { z } from "zod";

export const GRNSchema = z.object({
  toolMasterId: z.string().cuid(),
  notes: z.string().optional(),
  serialNumbers: z.array(z.string().min(1)).min(1, "At least one tool serial number required"),
});

export type GRNInput = z.infer<typeof GRNSchema>;
