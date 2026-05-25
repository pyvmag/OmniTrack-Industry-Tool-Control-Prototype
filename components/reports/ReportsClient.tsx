"use client";

import { useState, useEffect, useCallback } from "react";
import type { ToolMaster } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LifeBar } from "@/components/shared/LifeBar";

interface Props {
  tools: ToolMaster[];
}

function useReport(type: string, params: Record<string, string>) {
  const [data, setData] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch_ = useCallback(() => {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams({ type, ...params }).toString();
    fetch(`/api/reports?${qs}`)
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [type, JSON.stringify(params)]);

  useEffect(() => { fetch_(); }, [fetch_]);
  return { data, loading, error, refresh: fetch_ };
}

export function ReportsClient({ tools }: Props) {
  const [activeTab, setActiveTab] = useState("analytics");
  const [toolFilter, setToolFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const params = {
    ...(toolFilter ? { toolMasterId: toolFilter } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
  };

  const analyticsReport = useReport("analytics", {});
  const movementReport = useReport("movement", params);
  const scrapReport = useReport("scrap", {});
  const resharpenReport = useReport("resharpen", params);

  const activeReport =
    activeTab === "analytics" ? analyticsReport :
    activeTab === "movement" ? movementReport :
    activeTab === "scrap" ? scrapReport :
    resharpenReport;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground text-sm">Operational analytics and audit trail</p>
        </div>
        <Button variant="outline" size="sm" onClick={activeReport.refresh} disabled={activeReport.loading}>
          <RefreshCw className={`h-3.5 w-3.5 mr-1 ${activeReport.loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filters (shown for relevant tabs) */}
      {(activeTab === "movement" || activeTab === "resharpen") && (
        <div className="flex flex-wrap gap-4 items-end rounded-md border bg-background p-4">
          <div className="space-y-1 min-w-[180px]">
            <Label className="text-xs">Tool Type</Label>
            <Select value={toolFilter} onValueChange={(v) => setToolFilter((v as string) ?? "")}>
              <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="All tools" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All tools</SelectItem>
                {tools.map((t) => <SelectItem key={t.id} value={t.id}>{t.toolCode} — {t.toolName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" className="h-8 text-sm w-36" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" className="h-8 text-sm w-36" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="movement">Movement Log</TabsTrigger>
          <TabsTrigger value="scrap">Scrap Analysis</TabsTrigger>
          <TabsTrigger value="resharpen">Resharpen Costs</TabsTrigger>
        </TabsList>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-4 space-y-4">
          {analyticsReport.loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!!analyticsReport.data && (() => {
            const d = analyticsReport.data as {
              total: number;
              scrapped: number;
              byStatus: { status: string; _count: { id: number } }[];
              toolStats: {
                toolMasterId: string;
                _count: { id: number };
                _avg: { currentLife: number | null; resharpenCount: number | null };
                toolMaster: { toolCode: string; toolName: string; baseLife: number };
              }[];
            };
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="rounded-md border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Total Instances</p>
                    <p className="text-2xl font-bold mt-1">{d.total}</p>
                  </div>
                  <div className="rounded-md border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Scrapped</p>
                    <p className="text-2xl font-bold mt-1 text-destructive">{d.scrapped}</p>
                  </div>
                  {d.byStatus.map((s) => (
                    <div key={s.status} className="rounded-md border bg-background p-4">
                      <p className="text-xs text-muted-foreground">{s.status.replace("_", " ")}</p>
                      <p className="text-2xl font-bold mt-1">{s._count.id}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-medium">Tool Type</th>
                        <th className="text-left p-3 font-medium">Instances</th>
                        <th className="text-left p-3 font-medium">Avg Life</th>
                        <th className="text-left p-3 font-medium">Avg Sharpenings</th>
                        <th className="text-left p-3 font-medium">Life%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.toolStats.map((t) => (
                        <tr key={t.toolMasterId} className="border-t">
                          <td className="p-3 font-medium">{t.toolMaster?.toolCode} — {t.toolMaster?.toolName}</td>
                          <td className="p-3">{t._count.id}</td>
                          <td className="p-3">{t._avg.currentLife?.toFixed(1) ?? "—"}</td>
                          <td className="p-3">{t._avg.resharpenCount?.toFixed(1) ?? "—"}</td>
                          <td className="p-3 w-28">
                            {t.toolMaster && t._avg.currentLife != null && (
                              <LifeBar currentLife={t._avg.currentLife} baseLife={t.toolMaster.baseLife} />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </TabsContent>

        {/* Movement Log Tab */}
        <TabsContent value="movement" className="mt-4">
          {movementReport.loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!!movementReport.data && (() => {
            const logs = movementReport.data as {
              id: string;
              action: string;
              timestamp: string;
              fromStatus: string | null;
              toStatus: string;
              notes: string | null;
              toolInstance: { serialNumber: string; toolMaster: { toolCode: string } };
              fromLocation: { locationName: string } | null;
              toLocation: { locationName: string } | null;
              machine: { machineCode: string } | null;
              performedBy: { name: string };
            }[];
            return (
              <div className="rounded-md border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-3 font-medium">Time</th>
                      <th className="text-left p-3 font-medium">Serial</th>
                      <th className="text-left p-3 font-medium">Action</th>
                      <th className="text-left p-3 font-medium">From</th>
                      <th className="text-left p-3 font-medium">To</th>
                      <th className="text-left p-3 font-medium">By</th>
                      <th className="text-left p-3 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.length === 0 && (
                      <tr><td colSpan={7} className="text-center p-8 text-muted-foreground">No movement logs.</td></tr>
                    )}
                    {logs.map((log) => (
                      <tr key={log.id} className="border-t hover:bg-muted/20">
                        <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(log.timestamp), "dd/MM HH:mm")}
                        </td>
                        <td className="p-3 font-mono text-xs">{log.toolInstance.serialNumber}</td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-xs">{log.action.replace(/_/g, " ")}</Badge>
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {log.fromLocation?.locationName ?? log.fromStatus ?? "—"}
                        </td>
                        <td className="p-3 text-xs">
                          <StatusBadge status={log.toStatus as string} />
                          {log.machine && <span className="ml-1 text-muted-foreground">{log.machine.machineCode}</span>}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{log.performedBy.name}</td>
                        <td className="p-3 text-xs text-muted-foreground max-w-[150px] truncate">{log.notes ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </TabsContent>

        {/* Scrap Analysis Tab */}
        <TabsContent value="scrap" className="mt-4 space-y-4">
          {scrapReport.loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!!scrapReport.data && (() => {
            const d = scrapReport.data as {
              scrapped: {
                id: string;
                serialNumber: string;
                resharpenCount: number;
                currentLife: number;
                toolMaster: { toolCode: string; toolName: string; baseLife: number; maxResharpen: number };
              }[];
              scrappedLogs: {
                id: string;
                timestamp: string;
                notes: string | null;
                toolInstance: { serialNumber: string; toolMaster: { toolCode: string } };
                performedBy: { name: string };
              }[];
            };
            return (
              <div className="space-y-4">
                <div className="rounded-md border bg-background p-4 flex items-center gap-3">
                  <TrendingDown className="h-8 w-8 text-destructive" />
                  <div>
                    <p className="text-2xl font-bold">{d.scrapped.length}</p>
                    <p className="text-sm text-muted-foreground">Total scrapped tools</p>
                  </div>
                </div>
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-medium">Serial</th>
                        <th className="text-left p-3 font-medium">Type</th>
                        <th className="text-left p-3 font-medium">Sharpenings Used</th>
                        <th className="text-left p-3 font-medium">Life at Scrap</th>
                        <th className="text-left p-3 font-medium">Scrapped By</th>
                        <th className="text-left p-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.scrappedLogs.length === 0 && (
                        <tr><td colSpan={6} className="text-center p-8 text-muted-foreground">No scrapped tools.</td></tr>
                      )}
                      {d.scrappedLogs.map((log) => {
                        const inst = d.scrapped.find((s) => s.serialNumber === log.toolInstance.serialNumber);
                        return (
                          <tr key={log.id} className="border-t">
                            <td className="p-3 font-mono">{log.toolInstance.serialNumber}</td>
                            <td className="p-3">{log.toolInstance.toolMaster.toolCode}</td>
                            <td className="p-3">{inst?.resharpenCount ?? "—"} / {inst?.toolMaster.maxResharpen ?? "—"}</td>
                            <td className="p-3 w-28">
                              {inst && <LifeBar currentLife={inst.currentLife} baseLife={inst.toolMaster.baseLife} />}
                            </td>
                            <td className="p-3 text-muted-foreground">{log.performedBy.name}</td>
                            <td className="p-3 text-muted-foreground text-xs">{format(new Date(log.timestamp), "dd MMM yyyy")}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </TabsContent>

        {/* Resharpen Costs Tab */}
        <TabsContent value="resharpen" className="mt-4 space-y-4">
          {resharpenReport.loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!!resharpenReport.data && (() => {
            const d = resharpenReport.data as {
              records: {
                id: string;
                resharpenNumber: number;
                previousLife: number;
                newLife: number;
                cost: number | null;
                notes: string | null;
                performedAt: string;
                toolInstance: { serialNumber: string; toolMaster: { toolCode: string; toolName: string } };
                performedBy: { name: string };
              }[];
              totalCost: number;
              avgCost: number;
            };
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-md border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Total Resharpen Cost</p>
                    <p className="text-2xl font-bold mt-1">₹{d.totalCost.toFixed(2)}</p>
                  </div>
                  <div className="rounded-md border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Avg Cost per Resharpen</p>
                    <p className="text-2xl font-bold mt-1">₹{isNaN(d.avgCost) ? "0.00" : d.avgCost.toFixed(2)}</p>
                  </div>
                </div>
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-medium">Date</th>
                        <th className="text-left p-3 font-medium">Serial</th>
                        <th className="text-left p-3 font-medium">Type</th>
                        <th className="text-left p-3 font-medium">#</th>
                        <th className="text-left p-3 font-medium">Life Before</th>
                        <th className="text-left p-3 font-medium">Life After</th>
                        <th className="text-left p-3 font-medium">Cost</th>
                        <th className="text-left p-3 font-medium">By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.records.length === 0 && (
                        <tr><td colSpan={8} className="text-center p-8 text-muted-foreground">No resharpen records.</td></tr>
                      )}
                      {d.records.map((r) => (
                        <tr key={r.id} className="border-t hover:bg-muted/20">
                          <td className="p-3 text-xs text-muted-foreground">{format(new Date(r.performedAt), "dd MMM yyyy")}</td>
                          <td className="p-3 font-mono text-xs">{r.toolInstance.serialNumber}</td>
                          <td className="p-3 text-xs">{r.toolInstance.toolMaster.toolCode}</td>
                          <td className="p-3">{r.resharpenNumber}</td>
                          <td className="p-3">{r.previousLife.toFixed(1)}</td>
                          <td className="p-3">{r.newLife.toFixed(1)}</td>
                          <td className="p-3 font-medium">{r.cost != null ? `₹${r.cost.toFixed(2)}` : "—"}</td>
                          <td className="p-3 text-xs text-muted-foreground">{r.performedBy.name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </TabsContent>
      </Tabs>
    </div>
  );
}
