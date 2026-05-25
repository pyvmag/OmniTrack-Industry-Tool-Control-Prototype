"use client";

import { useState, useTransition } from "react";
import type { LocationMaster, LocationType } from "@prisma/client";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

const LOCATION_TYPES: { value: LocationType; label: string }[] = [
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "MAIN_RACK", label: "Main Rack" },
  { value: "MACHINE_AREA", label: "Machine Area" },
  { value: "RESHARPENING_AREA", label: "Resharpening Area" },
  { value: "SCRAP_AREA", label: "Scrap Area" },
];

const columns: Column<LocationMaster>[] = [
  { key: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.locationCode}</span> },
  { key: "name", header: "Name", cell: (r) => r.locationName },
  { key: "type", header: "Type", cell: (r) => LOCATION_TYPES.find((t) => t.value === r.locationType)?.label ?? r.locationType },
];

export function LocationMasterClient({ locations }: { locations: LocationMaster[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [locType, setLocType] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const body = { locationCode: fd.get("locationCode"), locationName: fd.get("locationName"), locationType: locType, description: fd.get("description") || undefined };
    startTransition(async () => {
      const res = await fetch("/api/locations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { setError("Failed to save."); return; }
      setOpen(false); setLocType("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Location Master</h1>
          <p className="text-muted-foreground text-sm">Define physical locations in the facility</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><Plus className="h-4 w-4 mr-2" />Add Location</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Location</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Location Code *</Label>
                  <Input name="locationCode" placeholder="WH-02" required />
                </div>
                <div className="space-y-2">
                  <Label>Location Name *</Label>
                  <Input name="locationName" placeholder="Warehouse B" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Location Type *</Label>
                <Select value={locType} onValueChange={(v) => setLocType((v as string) ?? "")} required>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>{LOCATION_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input name="description" placeholder="Optional" />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending || !locType}>Save</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <DataTable columns={columns} data={locations} getRowKey={(r) => r.id} />
    </div>
  );
}
