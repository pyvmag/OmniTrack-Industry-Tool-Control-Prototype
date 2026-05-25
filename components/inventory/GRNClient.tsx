"use client";

import { useState, useTransition } from "react";
import type { ToolMaster } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, X, PackagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

interface GRNItem {
  id: string;
  toolInstance: { serialNumber: string; status: string } | null;
}

interface GRN {
  id: string;
  grnNumber: string;
  receivedAt: Date | string;
  notes: string | null;
  toolMaster: { toolName: string; toolCode: string };
  receivedBy: { name: string };
  items: GRNItem[];
}

interface Props {
  grns: GRN[];
  tools: ToolMaster[];
}

export function GRNClient({ grns, tools }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState("");
  const [serials, setSerials] = useState<string[]>([""]);
  const [notes, setNotes] = useState("");

  function addSerial() {
    setSerials((s) => [...s, ""]);
  }

  function updateSerial(i: number, value: string) {
    setSerials((s) => s.map((v, idx) => (idx === i ? value : v)));
  }

  function removeSerial(i: number) {
    setSerials((s) => s.filter((_, idx) => idx !== i));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const validSerials = serials.map((s) => s.trim()).filter(Boolean);
    if (!selectedTool) { setError("Please select a tool type."); return; }
    if (validSerials.length === 0) { setError("Add at least one serial number."); return; }

    startTransition(async () => {
      const res = await fetch("/api/inventory/grn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolMasterId: selectedTool, serialNumbers: validSerials, notes: notes || undefined }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error ?? "Failed to create GRN.");
        return;
      }
      setOpen(false);
      setSelectedTool("");
      setSerials([""]);
      setNotes("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Goods Receipt Notes</h1>
          <p className="text-muted-foreground text-sm">Record incoming tool inventory with serial numbers</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><PackagePlus className="h-4 w-4 mr-2" />New GRN</DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Goods Receipt Note</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Tool Type *</Label>
                <Select value={selectedTool} onValueChange={(v) => setSelectedTool((v as string) ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select tool type" /></SelectTrigger>
                  <SelectContent>
                    {tools.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.toolCode} — {t.toolName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Serial Numbers *</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={addSerial}>
                    <Plus className="h-3 w-3 mr-1" />Add Row
                  </Button>
                </div>
                <div className="space-y-2">
                  {serials.map((s, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={s}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateSerial(i, e.target.value)}
                        placeholder={`Serial #${i + 1}`}
                        className="flex-1"
                      />
                      {serials.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeSerial(i)}>
                          <X className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
                  placeholder="Optional notes..."
                  rows={2}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Create GRN"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {grns.length === 0 && (
          <p className="text-muted-foreground text-sm text-center py-8">No GRNs recorded yet.</p>
        )}
        {grns.map((grn) => (
          <div key={grn.id} className="rounded-md border bg-background p-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold font-mono">{grn.grnNumber}</p>
                <p className="text-sm text-muted-foreground">
                  {grn.toolMaster.toolCode} — {grn.toolMaster.toolName}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Received by {grn.receivedBy.name} on{" "}
                  {format(new Date(grn.receivedAt), "dd MMM yyyy, HH:mm")}
                </p>
                {grn.notes && <p className="text-xs text-muted-foreground mt-1 italic">{grn.notes}</p>}
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge variant="secondary">{grn.items.length} unit{grn.items.length !== 1 ? "s" : ""}</Badge>
              </div>
            </div>
            {grn.items.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {grn.items.map((item) => (
                  item.toolInstance && (
                    <Badge key={item.id} variant="outline" className="text-xs font-mono">
                      {item.toolInstance.serialNumber}
                    </Badge>
                  )
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
