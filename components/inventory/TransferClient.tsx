"use client";

import { useState, useTransition } from "react";
import type { LocationMaster, ToolInstance, ToolMaster } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowRightLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LifeBar } from "@/components/shared/LifeBar";

type ToolInstanceWithMaster = ToolInstance & {
  toolMaster: Pick<ToolMaster, "toolName" | "toolCode" | "baseLife">;
  currentLocation: Pick<LocationMaster, "locationName" | "locationType"> | null;
};

interface Props {
  instances: ToolInstanceWithMaster[];
  locations: LocationMaster[];
}

export function TransferClient({ instances, locations }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedInstance, setSelectedInstance] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [notes, setNotes] = useState("");

  const transferableInstances = instances.filter(
    (i) => i.status !== "SCRAP" && i.status !== "IN_MACHINE"
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selectedInstance || !selectedLocation) {
      setError("Please select a tool and destination.");
      return;
    }
    startTransition(async () => {
      const res = await fetch("/api/inventory/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolInstanceId: selectedInstance,
          toLocationId: selectedLocation,
          notes: notes || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error ?? "Transfer failed.");
        return;
      }
      setOpen(false);
      setSelectedInstance("");
      setSelectedLocation("");
      setNotes("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tool Transfer</h1>
          <p className="text-muted-foreground text-sm">Move tools between warehouse, rack, and resharpening areas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><ArrowRightLeft className="h-4 w-4 mr-2" />Transfer Tool</DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Transfer Tool</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Tool Instance *</Label>
                <Select value={selectedInstance} onValueChange={(v) => setSelectedInstance((v as string) ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select tool" /></SelectTrigger>
                  <SelectContent>
                    {transferableInstances.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.serialNumber} — {i.toolMaster.toolCode} ({i.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Destination *</Label>
                <Select value={selectedLocation} onValueChange={(v) => setSelectedLocation((v as string) ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                  <SelectContent>
                    {locations.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.locationName} ({l.locationType})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
                  placeholder="Reason for transfer..."
                  rows={2}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Transferring..." : "Transfer"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left p-3 font-medium">Serial</th>
              <th className="text-left p-3 font-medium">Tool Type</th>
              <th className="text-left p-3 font-medium">Status</th>
              <th className="text-left p-3 font-medium">Location</th>
              <th className="text-left p-3 font-medium">Life</th>
            </tr>
          </thead>
          <tbody>
            {instances.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center p-8 text-muted-foreground">
                  No tool instances found.
                </td>
              </tr>
            )}
            {instances.map((i) => (
              <tr key={i.id} className="border-t hover:bg-muted/20 transition-colors">
                <td className="p-3 font-mono">{i.serialNumber}</td>
                <td className="p-3">{i.toolMaster.toolCode}</td>
                <td className="p-3"><StatusBadge status={i.status} /></td>
                <td className="p-3 text-muted-foreground">
                  {i.currentLocation?.locationName ?? "—"}
                </td>
                <td className="p-3 w-32">
                  <LifeBar currentLife={i.currentLife} baseLife={i.toolMaster.baseLife} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
