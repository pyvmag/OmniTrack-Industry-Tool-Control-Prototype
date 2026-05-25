"use client";

import { useState, useTransition } from "react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

interface Item { id: string; code: string; name: string; description?: string; }

interface Props {
  title: string;
  description: string;
  apiPath: string;
  items: Item[];
  codeLabel?: string;
  codePlaceholder?: string;
  namePlaceholder?: string;
}

const columns: Column<Item>[] = [
  { key: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.code}</span> },
  { key: "name", header: "Name", cell: (r) => r.name },
  { key: "description", header: "Description", cell: (r) => <span className="text-muted-foreground">{r.description || "—"}</span> },
];

export function MasterListClient({ title, description, apiPath, items, codeLabel = "Code", codePlaceholder = "CODE-01", namePlaceholder = "Name" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const entries = Object.fromEntries(fd.entries());
    const body: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(entries)) {
      body[k] = v as string || undefined;
    }

    startTransition(async () => {
      const res = await fetch(apiPath, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { setError("Failed to save. Check for duplicate code."); return; }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}><Plus className="h-4 w-4 mr-2" />Add</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New {title.replace(" Master", "")}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{codeLabel} *</Label>
                  <Input name="partCode" placeholder={codePlaceholder} required />
                </div>
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input name="partName" placeholder={namePlaceholder} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input name="description" placeholder="Optional" />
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
      <DataTable columns={columns} data={items} getRowKey={(r) => r.id} emptyMessage={`No ${title.toLowerCase()} defined yet.`} />
    </div>
  );
}
