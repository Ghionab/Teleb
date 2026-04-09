"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  CheckCheck,
  Wallet,
  Loader2,
  Smartphone,
  ChevronRight,
  Download,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { SimDetailModal } from "@/components/numbers/SimDetailModal";

type PrizeStatus = "PROCESSING" | "UNPAID" | "PAID";

interface UnpaidWin {
  id: string;
  prizeAmount: number;
  ownerAmount: number;
  myCut: number;
  actualReceivedAmount?: number | null;
  winDatetime: string;
  prizeStatus: PrizeStatus;
  isReceivedFromGame: boolean;
  isPaidToMe: boolean;
  simNumber: {
    id: string;
    phoneNumber: string;
    simName?: string | null;
    owner?: { name: string } | null;
  };
}

const statusConfig: Record<PrizeStatus, { label: string; variant: string; color: string }> = {
  PROCESSING: { label: "Processing", variant: "outline", color: "text-amber-400" },
  UNPAID: { label: "Unpaid", variant: "secondary", color: "text-rose-400" },
  PAID: { label: "Paid", variant: "default", color: "text-emerald-400" },
};

export default function UnpaidPage() {
  const [wins, setWins] = useState<UnpaidWin[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<PrizeStatus | "all">("all");

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  async function fetchUnpaid() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      const res = await fetch(`/api/wins?${params}`);
      const data = await res.json();
      // Filter to only show PROCESSING and UNPAID by default
      const filteredWins = (data.wins || []).filter((w: UnpaidWin) => 
        statusFilter === "all" ? w.prizeStatus !== "PAID" : true
      );
      setWins(filteredWins);
      setTotal(filteredWins.length);
    } catch {
      setWins([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUnpaid();
  }, [statusFilter]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === wins.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(wins.map((w) => w.id)));
    }
  };

  async function bulkUpdateStatus(newStatus: PrizeStatus) {
    if (selected.size === 0) return;
    setBulkLoading(true);

    const promises = Array.from(selected).map((id) =>
      fetch(`/api/wins/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prizeStatus: newStatus }),
      })
    );

    await Promise.all(promises);
    setBulkLoading(false);
    setSelected(new Set());
    fetchUnpaid();
    toast({ title: `Updated ${promises.length} wins to ${newStatus}` });
  }

  async function updateWinStatus(winId: string, newStatus: PrizeStatus) {
    const res = await fetch(`/api/wins/${winId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prizeStatus: newStatus }),
    });

    if (res.ok) {
      fetchUnpaid();
      toast({ title: "Status updated" });
    }
  }

  function copyNumbers() {
    const numbers = wins
      .filter((w) => selected.has(w.id))
      .map((w) => w.simNumber.phoneNumber)
      .join(", ");
    navigator.clipboard.writeText(numbers);
    toast({ title: "Copied to clipboard!" });
  }

  function exportToTxt() {
    const winsToExport = selected.size > 0 
      ? wins.filter((w) => selected.has(w.id))
      : wins;

    if (winsToExport.length === 0) {
      toast({ title: "No wins to export", variant: "destructive" });
      return;
    }

    // Generate export content
    const lines: string[] = [];
    lines.push("UNPAID WINS EXPORT");
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push(`Total Records: ${winsToExport.length}`);
    lines.push("=" .repeat(60));
    lines.push("");

    winsToExport.forEach((win, index) => {
      const date = new Date(win.winDatetime);
      const dateStr = `${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getDate().toString().padStart(2, "0")}/${date.getFullYear()}`;
      const status = win.prizeStatus === "PAID" ? "Paid" : "Unpaid";
      const ownerName = win.simNumber.owner?.name || "Unassigned";

      lines.push(`${index + 1}. Number: ${win.simNumber.phoneNumber} | Date: ${dateStr} | Prize: $${win.prizeAmount.toFixed(2)} | My Cut: $${win.myCut.toFixed(2)} | Status: ${status},${ownerName}`);
    });

    lines.push("");
    lines.push("=" .repeat(60));
    lines.push(`Total Prize: $${winsToExport.reduce((sum, w) => sum + w.prizeAmount, 0).toFixed(2)}`);
    lines.push(`Total My Cut: $${winsToExport.reduce((sum, w) => sum + w.myCut, 0).toFixed(2)}`);

    // Create and download file
    const content = lines.join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `unpaid-wins-export-${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ 
      title: "Export complete", 
      description: `${winsToExport.length} wins exported to .txt file`,
      variant: "success"
    });
  }

  function openDetail(simId: string) {
    setSelectedSimId(simId);
    setDetailOpen(true);
  }

  const totalMyCut = wins.reduce((sum, w) => sum + w.myCut, 0);
  const totalUnpaid = wins.filter(w => w.prizeStatus !== "PAID").reduce((sum, w) => sum + w.myCut, 0);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">Unpaid Wins</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            {wins.length} wins · {formatCurrency(totalMyCut)} total · {formatCurrency(totalUnpaid)} outstanding
          </p>
        </div>
      </div>

      {/* Filters + Bulk Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as PrizeStatus | "all")}>
          <SelectTrigger className="h-8 text-xs w-32">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Unpaid</SelectItem>
            <SelectItem value="PROCESSING">Processing</SelectItem>
            <SelectItem value="UNPAID">Unpaid</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5"
          onClick={exportToTxt}
          disabled={wins.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          Export {selected.size > 0 ? `(${selected.size})` : "All"}
        </Button>

        {selected.size > 0 && (
          <>
            <div className="h-4 w-px bg-border mx-1" />
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => bulkUpdateStatus("PAID")}
              disabled={bulkLoading}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark Paid ({selected.size})
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={copyNumbers}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Numbers
            </Button>
          </>
        )}
      </div>

      {/* Wins List - Compact Layout */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : wins.length === 0 ? (
        <div className="text-center py-12">
          <AlertCircle className="h-10 w-10 mx-auto mb-2 text-emerald-400 opacity-50" />
          <p className="text-sm text-muted-foreground">No unpaid wins!</p>
          <p className="text-xs text-muted-foreground mt-1">All wins are paid</p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Select All */}
          <div className="flex items-center gap-2 px-1">
            <Checkbox
              checked={selected.size === wins.length && wins.length > 0}
              onCheckedChange={toggleSelectAll}
            />
            <span className="text-xs text-muted-foreground">
              Select all ({wins.length})
            </span>
          </div>

          {wins.map((win) => (
            <Card
              key={win.id}
              className={`border-border/50 hover:border-border transition-colors ${
                selected.has(win.id) ? "border-primary/50" : ""
              }`}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={selected.has(win.id)}
                    onCheckedChange={() => toggleSelect(win.id)}
                    className="shrink-0"
                  />

                  {/* Info */}
                  <div 
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => openDetail(win.simNumber.id)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{win.simNumber.phoneNumber}</span>
                      {win.simNumber.simName && (
                        <span className="text-xs text-muted-foreground">
                          — {win.simNumber.simName}
                        </span>
                      )}
                      <Badge 
                        variant={statusConfig[win.prizeStatus].variant as never}
                        className={`text-[10px] px-1.5 py-0 ${statusConfig[win.prizeStatus].color}`}
                      >
                        {statusConfig[win.prizeStatus].label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span>{win.simNumber.owner?.name || "Unassigned"}</span>
                      <span>·</span>
                      <span>{formatDate(win.winDatetime)}</span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium">{formatCurrency(win.prizeAmount)}</p>
                    <p className="text-xs text-emerald-400">
                      Cut: {formatCurrency(win.myCut)}
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    {win.prizeStatus === "PROCESSING" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] px-2"
                        onClick={() => updateWinStatus(win.id, "UNPAID")}
                      >
                        Mark Received
                      </Button>
                    )}
                    {win.prizeStatus !== "PAID" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] px-2 text-emerald-400"
                        onClick={() => updateWinStatus(win.id, "PAID")}
                      >
                        Mark Paid
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* SIM Detail Modal */}
      <SimDetailModal
        simId={selectedSimId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
