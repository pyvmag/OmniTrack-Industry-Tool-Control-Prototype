"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wrench, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LifeBar } from "@/components/shared/LifeBar";

interface ToolIssue {
  id: string;
  portNumber: string;
  toolInstance: {
    id: string;
    serialNumber: string;
    currentLife: number;
    toolMaster: { toolName: string; toolCode: string; baseLife: number };
  };
  machine: { machineName: string; machineCode: string };
  partMaster: { partName: string; partCode: string };
}

interface ToolInstanceBasic {
  id: string;
  serialNumber: string;
  status: string;
  currentLife: number;
  resharpenCount: number;
  toolMaster: { toolName: string; toolCode: string; baseLife: number; maxResharpen: number };
  currentMachine: { machineName: string; machineCode: string } | null;
}

interface Props {
  activeIssues: ToolIssue[];
  resharpenCandidates: ToolInstanceBasic[];
}

export function UsageClient({ activeIssues, resharpenCandidates }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [usageOpen, setUsageOpen] = useState(false);
  const [resharpenOpen, setResharpenOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedIssue, setSelectedIssue] = useState("");
  const [usageAmount, setUsageAmount] = useState("");

  const [selectedInstance, setSelectedInstance] = useState("");
  const [cost, setCost] = useState("");
  const [resharpenNotes, setResharpenNotes] = useState("");

  function handleUsageSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amount = parseFloat(usageAmount);
    if (!selectedIssue || isNaN(amount) || amount <= 0) { setError("Select an issue record and enter a valid usage amount."); return; }

    startTransition(async () => {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "usage", toolIssueId: selectedIssue, usageAmount: amount }),
      });
      if (!res.ok) { const err = await res.json(); setError(err.error ?? "Failed."); return; }
      setUsageOpen(false); setSelectedIssue(""); setUsageAmount(""); router.refresh();
    });
  }

  function handleResharpenSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selectedInstance) { setError("Select a tool instance."); return; }

    startTransition(async () => {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "resharpen",
          toolInstanceId: selectedInstance,
          cost: cost ? parseFloat(cost) : undefined,
          notes: resharpenNotes || undefined,
        }),
      });
      if (!res.ok) { const err = await res.json(); setError(err.error ?? "Failed."); return; }
      setResharpenOpen(false); setSelectedInstance(""); setCost(""); setResharpenNotes(""); router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Usage & Resharpening</h1>
          <p className="text-muted-foreground text-sm">Record tool usage and send tools for resharpening</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={usageOpen} onOpenChange={(o) => { setUsageOpen(o); setError(null); }}>
            <DialogTrigger render={<Button variant="outline" />}><Wrench className="h-4 w-4 mr-2" />Record Usage</DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Record Tool Usage</DialogTitle></DialogHeader>
              <form onSubmit={handleUsageSubmit} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Active Issue *</Label>
                  <Select value={selectedIssue} onValueChange={(v) => setSelectedIssue((v as string) ?? "")}>
                    <SelectTrigger><SelectValue placeholder="Select active tool issue" /></SelectTrigger>
                    <SelectContent>
                      {activeIssues.map((issue) => (
                        <SelectItem key={issue.id} value={issue.id}>
                          {issue.toolInstance.serialNumber} — {issue.machine.machineCode} P{issue.portNumber}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Usage Amount (life units) *</Label>
                  <Input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={usageAmount}
                    onChange={(e) => setUsageAmount(e.target.value)}
                    placeholder="e.g. 5"
                  />
                </div>
                {selectedIssue && (
                  <div className="rounded-md bg-muted/50 p-3 text-sm">
                    {(() => {
                      const issue = activeIssues.find((i) => i.id === selectedIssue);
                      if (!issue) return null;
                      return (
                        <>
                          <p className="font-medium">{issue.toolInstance.serialNumber} — {issue.toolInstance.toolMaster.toolCode}</p>
                          <div className="mt-1">
                            <LifeBar currentLife={issue.toolInstance.currentLife} baseLife={issue.toolInstance.toolMaster.baseLife} />
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
                {error && <p className="text-sm text-destructive">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setUsageOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isPending}>Save</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={resharpenOpen} onOpenChange={(o) => { setResharpenOpen(o); setError(null); }}>
            <DialogTrigger render={<Button />}><RotateCcw className="h-4 w-4 mr-2" />Send for Resharpen</DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Send Tool for Resharpening</DialogTitle></DialogHeader>
              <form onSubmit={handleResharpenSubmit} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Tool Instance *</Label>
                  <Select value={selectedInstance} onValueChange={(v) => setSelectedInstance((v as string) ?? "")}>
                    <SelectTrigger><SelectValue placeholder="Select tool" /></SelectTrigger>
                    <SelectContent>
                      {resharpenCandidates.map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.serialNumber} — {i.toolMaster.toolCode} ({i.resharpenCount}/{i.toolMaster.maxResharpen} sharpenings)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Cost (optional)</Label>
                  <Input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="e.g. 250.00" />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={resharpenNotes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setResharpenNotes(e.target.value)} placeholder="Condition notes..." rows={2} />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setResharpenOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isPending}>Confirm Resharpen</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active Issues ({activeIssues.length})</TabsTrigger>
          <TabsTrigger value="resharpen">Resharpen Queue ({resharpenCandidates.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <div className="rounded-md border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3 font-medium">Serial</th>
                  <th className="text-left p-3 font-medium">Tool Type</th>
                  <th className="text-left p-3 font-medium">Machine</th>
                  <th className="text-left p-3 font-medium">Port</th>
                  <th className="text-left p-3 font-medium">Part</th>
                  <th className="text-left p-3 font-medium">Life</th>
                </tr>
              </thead>
              <tbody>
                {activeIssues.length === 0 && (
                  <tr><td colSpan={6} className="text-center p-8 text-muted-foreground">No active tool issues.</td></tr>
                )}
                {activeIssues.map((issue) => (
                  <tr key={issue.id} className="border-t hover:bg-muted/20 transition-colors">
                    <td className="p-3 font-mono">{issue.toolInstance.serialNumber}</td>
                    <td className="p-3">{issue.toolInstance.toolMaster.toolCode}</td>
                    <td className="p-3">{issue.machine.machineCode}</td>
                    <td className="p-3">{issue.portNumber}</td>
                    <td className="p-3">{issue.partMaster.partCode}</td>
                    <td className="p-3 w-28">
                      <LifeBar currentLife={issue.toolInstance.currentLife} baseLife={issue.toolInstance.toolMaster.baseLife} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="resharpen" className="mt-4">
          <div className="rounded-md border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3 font-medium">Serial</th>
                  <th className="text-left p-3 font-medium">Tool Type</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-left p-3 font-medium">Sharpenings</th>
                  <th className="text-left p-3 font-medium">Life</th>
                </tr>
              </thead>
              <tbody>
                {resharpenCandidates.length === 0 && (
                  <tr><td colSpan={5} className="text-center p-8 text-muted-foreground">No tools in resharpening queue.</td></tr>
                )}
                {resharpenCandidates.map((i) => (
                  <tr key={i.id} className="border-t hover:bg-muted/20 transition-colors">
                    <td className="p-3 font-mono">{i.serialNumber}</td>
                    <td className="p-3">{i.toolMaster.toolCode}</td>
                    <td className="p-3"><StatusBadge status={i.status as string} /></td>
                    <td className="p-3">{i.resharpenCount} / {i.toolMaster.maxResharpen}</td>
                    <td className="p-3 w-28">
                      <LifeBar currentLife={i.currentLife} baseLife={i.toolMaster.baseLife} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
