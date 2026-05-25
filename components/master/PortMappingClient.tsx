"use client";

import { useState, useTransition } from "react";
import type { MachineMaster, PartMaster, ToolMaster } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Star } from "lucide-react";
import { useRouter } from "next/navigation";

interface Allowance {
  id: string;
  toolMasterId: string;
  isPreferred: boolean;
  toolMaster: { toolName: string; toolCode: string };
}
interface Mapping {
  id: string;
  portNumber: string;
  machine: { machineName: string; machineCode: string };
  partMaster: { partName: string; partCode: string };
  allowances: Allowance[];
}

interface Props {
  mappings: Mapping[];
  machines: MachineMaster[];
  parts: PartMaster[];
  tools: ToolMaster[];
}

export function PortMappingClient({ mappings, machines, parts, tools }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedMachine, setSelectedMachine] = useState("");
  const [selectedPart, setSelectedPart] = useState("");
  const [allowances, setAllowances] = useState<{ toolMasterId: string; isPreferred: boolean }[]>([]);

  function addAllowance() {
    setAllowances((a) => [...a, { toolMasterId: "", isPreferred: false }]);
  }
  function updateAllowance(i: number, field: "toolMasterId" | "isPreferred", value: string | boolean) {
    setAllowances((a) => a.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  }
  function setPreferred(i: number) {
    // Only one can be preferred
    setAllowances((a) => a.map((item, idx) => ({ ...item, isPreferred: idx === i })));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const body = {
      machineId: selectedMachine,
      portNumber: fd.get("portNumber"),
      partMasterId: selectedPart,
      allowances: allowances.filter((a) => a.toolMasterId),
    };
    startTransition(async () => {
      const res = await fetch("/api/port-mappings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const err = await res.json(); setError(err.error ?? "Failed to save."); return; }
      setOpen(false); setSelectedMachine(""); setSelectedPart(""); setAllowances([]);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Port-Tool Mappings</h1>
          <p className="text-muted-foreground text-sm">Define which tool types are approved per machine port and part</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><Plus className="h-4 w-4 mr-2" />Add Mapping</DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>New Port Mapping</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Machine *</Label>
                  <Select value={selectedMachine} onValueChange={(v) => setSelectedMachine((v as string) ?? "")} required>
                    <SelectTrigger><SelectValue placeholder="Select machine" /></SelectTrigger>
                    <SelectContent>{machines.map((m) => <SelectItem key={m.id} value={m.id}>{m.machineCode} — {m.machineName}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Port Number *</Label>
                  <Input name="portNumber" placeholder="T01" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Part *</Label>
                <Select value={selectedPart} onValueChange={(v) => setSelectedPart((v as string) ?? "")} required>
                  <SelectTrigger><SelectValue placeholder="Select part" /></SelectTrigger>
                  <SelectContent>{parts.map((p) => <SelectItem key={p.id} value={p.id}>{p.partCode} — {p.partName}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Approved Tools *</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={addAllowance}><Plus className="h-3 w-3 mr-1" />Add Tool</Button>
                </div>
                {allowances.map((a, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Select value={a.toolMasterId} onValueChange={(v) => updateAllowance(i, "toolMasterId", (v as string) ?? "")}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select tool type" /></SelectTrigger>
                      <SelectContent>{tools.map((t) => <SelectItem key={t.id} value={t.id}>{t.toolCode} — {t.toolName}</SelectItem>)}</SelectContent>
                    </Select>
                    <Button type="button" variant={a.isPreferred ? "default" : "outline"} size="icon" onClick={() => setPreferred(i)} title="Mark as preferred">
                      <Star className={`h-3 w-3 ${a.isPreferred ? "fill-current" : ""}`} />
                    </Button>
                  </div>
                ))}
                {allowances.length === 0 && <p className="text-xs text-muted-foreground">No tools added yet.</p>}
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending || allowances.length === 0}>Save</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {mappings.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No port mappings defined yet.</p>}
        {mappings.map((m) => (
          <div key={m.id} className="rounded-md border bg-background p-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold">{m.machine.machineCode} — Port {m.portNumber}</p>
                <p className="text-sm text-muted-foreground">{m.partMaster.partCode} / {m.partMaster.partName}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {m.allowances.map((a) => (
                  <Badge key={a.id} variant={a.isPreferred ? "default" : "secondary"} className="gap-1">
                    {a.isPreferred && <Star className="h-2.5 w-2.5 fill-current" />}
                    {a.toolMaster.toolCode}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
