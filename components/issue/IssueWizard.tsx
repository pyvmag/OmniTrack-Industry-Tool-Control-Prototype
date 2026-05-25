"use client";

import { useState, useTransition, useEffect } from "react";
import type { MachineMaster, PartMaster } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, ChevronRight, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LifeBar } from "@/components/shared/LifeBar";

interface ToolAllowance {
  id: string;
  toolMasterId: string;
  isPreferred: boolean;
  toolMaster: { id: string; toolName: string; toolCode: string };
}

interface PortMapping {
  id: string;
  portNumber: string;
  allowances: ToolAllowance[];
}

interface AvailableInstance {
  id: string;
  serialNumber: string;
  status: string;
  currentLife: number;
  toolMasterId: string;
  toolMaster: { toolName: string; toolCode: string; baseLife: number };
}

interface Props {
  machines: MachineMaster[];
  parts: PartMaster[];
  instances: AvailableInstance[];
}

type Step = "machine-part" | "port" | "tool" | "confirm";

export function IssueWizard({ machines, parts, instances }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState<Step>("machine-part");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [selectedMachine, setSelectedMachine] = useState("");
  const [selectedPart, setSelectedPart] = useState("");
  const [portMappings, setPortMappings] = useState<PortMapping[]>([]);
  const [loadingPorts, setLoadingPorts] = useState(false);
  const [selectedPort, setSelectedPort] = useState("");
  const [selectedInstance, setSelectedInstance] = useState("");
  const [notes, setNotes] = useState("");

  const machine = machines.find((m) => m.id === selectedMachine);
  const part = parts.find((p) => p.id === selectedPart);
  const portMapping = portMappings.find((m) => m.portNumber === selectedPort);
  const instance = instances.find((i) => i.id === selectedInstance);

  // Fetch port mappings when machine + part selected
  useEffect(() => {
    if (!selectedMachine || !selectedPart) return;
    setLoadingPorts(true);
    setPortMappings([]);
    setSelectedPort("");
    setSelectedInstance("");
    fetch(`/api/issue?machineId=${selectedMachine}&partId=${selectedPart}`)
      .then((r) => r.json())
      .then((data) => setPortMappings(Array.isArray(data) ? data : []))
      .finally(() => setLoadingPorts(false));
  }, [selectedMachine, selectedPart]);

  // Filter available instances for the selected port
  const allowedToolMasterIds = portMapping?.allowances.map((a) => a.toolMasterId) ?? [];
  const filteredInstances = instances.filter(
    (i) =>
      allowedToolMasterIds.includes(i.toolMasterId) &&
      i.status !== "SCRAP" &&
      i.status !== "IN_MACHINE"
  );

  function handleNext() {
    setError(null);
    if (step === "machine-part") {
      if (!selectedMachine || !selectedPart) { setError("Select machine and part."); return; }
      setStep("port");
    } else if (step === "port") {
      if (!selectedPort) { setError("Select a port."); return; }
      setStep("tool");
    } else if (step === "tool") {
      if (!selectedInstance) { setError("Select a tool instance."); return; }
      setStep("confirm");
    }
  }

  function handleBack() {
    setError(null);
    if (step === "port") setStep("machine-part");
    else if (step === "tool") setStep("port");
    else if (step === "confirm") setStep("tool");
  }

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolInstanceId: selectedInstance,
          machineId: selectedMachine,
          partMasterId: selectedPart,
          portNumber: selectedPort,
          notes: notes || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error ?? "Issue failed.");
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        router.refresh();
        setSuccess(false);
        setStep("machine-part");
        setSelectedMachine(""); setSelectedPart(""); setSelectedPort(""); setSelectedInstance(""); setNotes("");
      }, 1500);
    });
  }

  const steps: { key: Step; label: string }[] = [
    { key: "machine-part", label: "Machine & Part" },
    { key: "port", label: "Port" },
    { key: "tool", label: "Tool" },
    { key: "confirm", label: "Confirm" },
  ];

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Tool Issue Wizard</h1>
        <p className="text-muted-foreground text-sm">Issue a tool to a machine port</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {steps.map((s, i) => {
          const idx = steps.findIndex((x) => x.key === step);
          const done = i < idx;
          const active = s.key === step;
          return (
            <div key={s.key} className="flex items-center gap-1">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-semibold
                ${active ? "bg-primary text-primary-foreground" : done ? "bg-green-500 text-white" : "bg-muted text-muted-foreground"}`}>
                {done ? <CheckCircle className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span className={`text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}>{s.label}</span>
              {i < steps.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
            </div>
          );
        })}
      </div>

      {success ? (
        <div className="rounded-md border border-green-500 bg-green-50 dark:bg-green-950 p-6 text-center">
          <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
          <p className="font-semibold">Tool issued successfully!</p>
        </div>
      ) : (
        <div className="rounded-md border bg-background p-5 space-y-4">
          {step === "machine-part" && (
            <>
              <div className="space-y-2">
                <Label>Machine *</Label>
                <Select value={selectedMachine} onValueChange={(v) => setSelectedMachine((v as string) ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select machine" /></SelectTrigger>
                  <SelectContent>
                    {machines.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.machineCode} — {m.machineName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Part Being Machined *</Label>
                <Select value={selectedPart} onValueChange={(v) => setSelectedPart((v as string) ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select part" /></SelectTrigger>
                  <SelectContent>
                    {parts.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.partCode} — {p.partName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {step === "port" && (
            <div className="space-y-2">
              <Label>Port *</Label>
              {loadingPorts ? (
                <p className="text-sm text-muted-foreground">Loading ports...</p>
              ) : portMappings.length === 0 ? (
                <p className="text-sm text-destructive">No port mappings configured for {machine?.machineCode} + {part?.partCode}.</p>
              ) : (
                <div className="grid gap-2">
                  {portMappings.map((pm) => (
                    <button
                      key={pm.portNumber}
                      type="button"
                      onClick={() => setSelectedPort(pm.portNumber)}
                      className={`text-left rounded-md border p-3 transition-colors
                        ${selectedPort === pm.portNumber ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
                    >
                      <p className="font-semibold">Port {pm.portNumber}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {pm.allowances.map((a) => (
                          <Badge key={a.id} variant={a.isPreferred ? "default" : "secondary"} className="text-xs gap-1">
                            {a.isPreferred && <Star className="h-2.5 w-2.5 fill-current" />}
                            {a.toolMaster.toolCode}
                          </Badge>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === "tool" && (
            <div className="space-y-2">
              <Label>Available Tool Instances *</Label>
              {filteredInstances.length === 0 ? (
                <p className="text-sm text-destructive">No available tools for the approved types on this port.</p>
              ) : (
                <div className="grid gap-2">
                  {filteredInstances.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => setSelectedInstance(i.id)}
                      className={`text-left rounded-md border p-3 transition-colors
                        ${selectedInstance === i.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold">{i.serialNumber}</span>
                        <StatusBadge status={i.status as string} />
                      </div>
                      <p className="text-xs text-muted-foreground">{i.toolMaster.toolCode} — {i.toolMaster.toolName}</p>
                      <div className="mt-2">
                        <LifeBar currentLife={i.currentLife} baseLife={i.toolMaster.baseLife} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === "confirm" && (
            <div className="space-y-4">
              <div className="rounded-md bg-muted/50 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Machine</span><span className="font-medium">{machine?.machineCode} — {machine?.machineName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Part</span><span className="font-medium">{part?.partCode} — {part?.partName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Port</span><span className="font-medium">{selectedPort}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tool Serial</span><span className="font-mono font-medium">{instance?.serialNumber}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tool Type</span><span className="font-medium">{instance?.toolMaster.toolCode}</span></div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea value={notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)} placeholder="Optional notes..." rows={2} />
              </div>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-between pt-2">
            <Button type="button" variant="outline" onClick={handleBack} disabled={step === "machine-part"}>
              Back
            </Button>
            {step === "confirm" ? (
              <Button onClick={handleSubmit} disabled={isPending}>
                {isPending ? "Issuing..." : "Confirm Issue"}
              </Button>
            ) : (
              <Button onClick={handleNext}>Next</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
