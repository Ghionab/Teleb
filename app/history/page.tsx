"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Trophy,
  Clock,
  Loader2,
  Smartphone,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";

type FilterType = "all" | "unpaid" | "paid";
type PrizeStatus = "PROCESSING" | "UNPAID" | "PAID";

interface Win {
  id: string;
  prizeAmount: number;
  myCut: number;
  winDatetime: string;
  prizeStatus: PrizeStatus;
  simNumber: {
    id: string;
    phoneNumber: string;
    simName?: string | null;
    owner?: { name: string } | null;
  };
}

const statusConfig: Record<string, { label: string; variant: string; color: string }> = {
  PROCESSING: { label: "Processing", variant: "outline", color: "text-amber-400" },
  UNPAID: { label: "Unpaid", variant: "secondary", color: "text-rose-400" },
  PAID: { label: "Paid", variant: "default", color: "text-emerald-400" },
};

export default function WinHistoryPage() {
  const [wins, setWins] = useState<Win[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  const fetchWins = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        filter,
        limit: "100",
      });
      const res = await fetch(`/api/wins/history?${params}`);
      const data = await res.json();
      setWins(data.wins || []);
      setTotal(data.total || 0);
    } catch {
      setWins([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchWins();
  }, [fetchWins]);

  function exportToTxt() {
    if (wins.length === 0) {
      toast({ title: "No wins to export", variant: "destructive" });
      return;
    }

    // Generate export content
    const lines: string[] = [];
    lines.push("WIN HISTORY EXPORT");
    lines.push(`Filter: ${filter.toUpperCase()}`);
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push(`Total Records: ${wins.length}`);
    lines.push("=" .repeat(60));
    lines.push("");

    wins.forEach((win, index) => {
      const date = new Date(win.winDatetime);
      const dateStr = `${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getDate().toString().padStart(2, "0")}/${date.getFullYear()}`;
      const status = win.prizeStatus === "PAID" ? "Paid" : "Unpaid";
      const ownerName = win.simNumber.owner?.name || "Unassigned";

      lines.push(`${index + 1}. Number: ${win.simNumber.phoneNumber} | Date: ${dateStr} | Prize: $${win.prizeAmount.toFixed(2)} | My Cut: $${win.myCut.toFixed(2)} | Status: ${status},${ownerName}`);
    });

    lines.push("");
    lines.push("=" .repeat(60));
    lines.push(`Total Prize: $${wins.reduce((sum, w) => sum + w.prizeAmount, 0).toFixed(2)}`);
    lines.push(`Total My Cut: $${wins.reduce((sum, w) => sum + w.myCut, 0).toFixed(2)}`);

    // Create and download file
    const content = lines.join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `win-history-${filter}-${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ 
      title: "Export complete", 
      description: `${wins.length} wins exported to .txt file`,
      variant: "success"
    });
  }

  const filterTabs = [
    { label: "All", value: "all" as const, count: total },
    { label: "Unpaid", value: "unpaid" as const },
    { label: "Paid", value: "paid" as const },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">Win History</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            {total} total wins
          </p>
        </div>
      </div>

      {/* Filters + Export */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {filterTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              filter === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={`text-[10px] px-1 py-0.5 rounded-full ${
                filter === tab.value ? "bg-white/20" : "bg-secondary"
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5"
          onClick={exportToTxt}
          disabled={wins.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          Export All
        </Button>
      </div>

      {/* Win List - Compact Layout */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : wins.length === 0 ? (
        <div className="text-center py-12">
          <Trophy className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-30" />
          <p className="text-sm text-muted-foreground">No wins found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {wins.map((win) => (
            <Card
              key={win.id}
              className="border-border/50 hover:border-border transition-colors"
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  {/* Status indicator */}
                  <div className="shrink-0">
                    <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                      <Trophy className="h-4 w-4 text-amber-400" />
                    </div>
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{win.simNumber.phoneNumber}</span>
                      {win.simNumber.simName && (
                        <span className="text-[10px] text-muted-foreground truncate">
                          — {win.simNumber.simName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(win.winDatetime)}
                      </span>
                      {win.simNumber.owner && (
                        <>
                          <span>·</span>
                          <span>{win.simNumber.owner.name}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium">{formatCurrency(win.prizeAmount)}</p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <span className="text-xs text-emerald-400">
                        {formatCurrency(win.myCut)}
                      </span>
                      <Badge 
                        variant={statusConfig[win.prizeStatus]?.variant as never}
                        className={`text-[10px] px-1.5 py-0 ${statusConfig[win.prizeStatus]?.color}`}
                      >
                        {statusConfig[win.prizeStatus]?.label}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
