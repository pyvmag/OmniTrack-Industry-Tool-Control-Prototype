"use client";

import { useState, useTransition } from "react";
import type { ToolMaster } from "@prisma/client";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

const columns: Column<ToolMaster>[] = [
  { key: "toolCode", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.toolCode}</span> },
  { key: "toolName", header: "Name", cell: (r) => r.toolName },
  { key: "baseLife", header: "Base Life", cell: (r) => <span className="tabular-nums">{r.baseLife}</span> },
  { key: "reductionPercent", header: "Reduction %", cell: (r) => `${(r.reductionPercent * 100).toFixed(0)}%` },
  { key: "maxResharpen", header: "Max Resharpen", cell: (r) => r.maxResharpen },
];

export function ToolMasterClient({ tools: initial }: { tools: ToolMaster[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const body = {
      toolCode: fd.get("toolCode"),
      toolName: fd.get("toolName"),
      description: fd.get("description") || undefined,
      baseLife: Number(fd.get("baseLife")),
      reductionPercent: Number(fd.get("reductionPercent")) / 100,
      maxResharpen: Number(fd.get("maxResharpen")),
    };
    startTransition(async () => {
      const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { setError("Failed to save. Check for duplicate code."); return; }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tool Master</h1>
          <p className="text-muted-foreground text-sm">Define tool types, life values, and resharpen limits</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><Plus className="h-4 w-4 mr-2" />Add Tool Type</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Tool Type</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tool Code *</Label>
                  <Input name="toolCode" placeholder="INS-D10" required />
                </div>
                <div className="space-y-2">
                  <Label>Tool Name *</Label>
                  <Input name="toolName" placeholder="Insert D10 Carbide" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input name="description" placeholder="Optional description" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Life *</Label>
                  <Input name="baseLife" type="number" min="1" placeholder="500" required />
                </div>
                <div className="space-y-2">
                  <Label>Reduction % *</Label>
                  <Input name="reductionPercent" type="number" min="0" max="100" step="0.1" placeholder="15" required />
                </div>
                <div className="space-y-2">
                  <Label>Max Resharpen *</Label>
                  <Input name="maxResharpen" type="number" min="1" placeholder="3" required />
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending}>Save</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <DataTable columns={columns} data={initial} getRowKey={(r) => r.id} emptyMessage="No tool types defined yet." />
    </div>
  );
}
