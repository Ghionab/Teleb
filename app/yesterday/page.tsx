"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Smartphone,
  Trophy,
  Wallet,
  Calendar,
  Edit3,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDate, calculateRevenue } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { SimDetailModal } from "@/components/numbers/SimDetailModal";

type PrizeStatus = "PROCESSING" | "UNPAID" | "PAID";

interface YesterdayWin {
  id: string;
  winId: string;
  prizeAmount: number;
  ownerAmount: number;
  myCut: number;
  winDatetime: string;
  prizeStatus: PrizeStatus;
  simNumber: {
    id: string;
    phoneNumber: string;
    simName?: string | null;
    owner?: { 
      id: string;
      name: string; 
      sharePercentage: number;
    } | null;
    customSharePercentage?: number | null;
  };
}

const statusConfig: Record<PrizeStatus, { label: string; variant: string; color: string }> = {
  PROCESSING: { label: "Processing", variant: "outline", color: "text-amber-400" },
  UNPAID: { label: "Unpaid", variant: "secondary", color: "text-rose-400" },
  PAID: { label: "Paid", variant: "default", color: "text-emerald-400" },
};

export default function YesterdayPage() {
  const [wins, setWins] = useState<YesterdayWin[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set()); // win IDs
  const [bulkLoading, setBulkLoading] = useState(false);

  // Bulk prize modal
  const [bulkPrizeModalOpen, setBulkPrizeModalOpen] = useState(false);
  const [bulkPrizeAmount, setBulkPrizeAmount] = useState("");

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  async function fetchYesterdayWins() {
    setLoading(true);
    try {
      const res = await fetch("/api/wins/yesterday");
      const data = await res.json();
      setWins(data.wins || []);
    } catch {
      setWins([]);
      toast({ title: "Error", description: "Failed to fetch yesterday's wins", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchYesterdayWins();
  }, []);

  const toggleSelect = (winId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(winId) ? next.delete(winId) : next.add(winId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === wins.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(wins.map((w) => w.winId)));
    }
  };

  async function handleBulkPrizeUpdate() {
    if (selected.size === 0 || !bulkPrizeAmount) return;
    
    const prizeValue = parseFloat(bulkPrizeAmount);
    if (isNaN(prizeValue) || prizeValue <= 0) {
      toast({ title: "Error", description: "Please enter a valid prize amount", variant: "destructive" });
      return;
    }

    setBulkLoading(true);
    try {
      const res = await fetch("/api/wins/bulk-update-prize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          winIds: Array.from(selected),
          prizeAmount: prizeValue,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        toast({ 
          title: "Success", 
          description: `Updated ${result.updatedCount} wins with prize ${formatCurrency(prizeValue)}`,
          variant: "success"
        });
        setBulkPrizeModalOpen(false);
        setBulkPrizeAmount("");
        setSelected(new Set());
        fetchYesterdayWins(); // Refresh data
      } else {
        const error = await res.json();
        toast({ title: "Error", description: error.error || "Failed to update prizes", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setBulkLoading(false);
    }
  }

  async function updateWinStatus(winId: string, newStatus: PrizeStatus) {
    const res = await fetch(`/api/wins/${winId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prizeStatus: newStatus }),
    });

    if (res.ok) {
      fetchYesterdayWins();
      toast({ title: "Status updated" });
    }
  }

  function openDetail(simId: string) {
    setSelectedSimId(simId);
    setDetailOpen(true);
  }

  // Calculate totals
  const totalPrize = wins.reduce((sum, w) => sum + w.prizeAmount, 0);
  const totalMyCut = wins.reduce((sum, w) => sum + w.myCut, 0);
  const uniqueSims = new Set(wins.map(w => w.simNumber.id)).size;

  // Get yesterday's date for display
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString("en-US", { 
    weekday: "long", 
    month: "short", 
    day: "numeric" 
  });

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">Yesterday&apos;s Wins</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            {yesterdayStr} · {wins.length} wins · {uniqueSims} SIMs · {formatCurrency(totalMyCut)} total cut
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="text-xs text-muted-foreground">Total Wins</span>
            </div>
            <p className="text-lg font-semibold mt-1">{wins.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-violet-400" />
              <span className="text-xs text-muted-foreground">Unique SIMs</span>
            </div>
            <p className="text-lg font-semibold mt-1">{uniqueSims}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-violet-400" />
              <span className="text-xs text-muted-foreground">Total Prize</span>
            </div>
            <p className="text-lg font-semibold mt-1">{formatCurrency(totalPrize)}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span className="text-xs text-muted-foreground">Total My Cut</span>
            </div>
            <p className="text-lg font-semibold mt-1 text-emerald-400">{formatCurrency(totalMyCut)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {selected.size > 0 && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => setBulkPrizeModalOpen(true)}
              disabled={bulkLoading}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Set Prize ({selected.size})
            </Button>
            <div className="h-4 w-px bg-border mx-1" />
          </>
        )}
      </div>

      {/* Wins List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : wins.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-50" />
          <p className="text-sm text-muted-foreground">No wins yesterday</p>
          <p className="text-xs text-muted-foreground mt-1">
            {yesterdayStr} had no recorded wins
          </p>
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
              key={win.winId}
              className={`border-border/50 hover:border-border transition-colors ${
                selected.has(win.winId) ? "border-primary/50" : ""
              }`}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={selected.has(win.winId)}
                    onCheckedChange={() => toggleSelect(win.winId)}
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
                      <span>{win.simNumber.owner?.sharePercentage ?? win.simNumber.customSharePercentage ?? 20}% share</span>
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
                        onClick={() => updateWinStatus(win.winId, "UNPAID")}
                      >
                        Mark Received
                      </Button>
                    )}
                    {win.prizeStatus !== "PAID" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] px-2 text-emerald-400"
                        onClick={() => updateWinStatus(win.winId, "PAID")}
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

      {/* Bulk Prize Modal */}
      <Dialog open={bulkPrizeModalOpen} onOpenChange={setBulkPrizeModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <Edit3 className="h-4 w-4" />
              Bulk Set Prize Amount
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-secondary/50 text-sm">
              <p className="text-muted-foreground">
                Selected: <span className="font-medium text-foreground">{selected.size} wins</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                All selected wins will be updated with the same prize amount. My Cut will be recalculated based on each SIM&apos;s owner percentage.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Prize Amount (ETB)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 412"
                value={bulkPrizeAmount}
                onChange={(e) => setBulkPrizeAmount(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {/* Preview calculation for first selected item */}
            {bulkPrizeAmount && selected.size > 0 && (() => {
              const prize = parseFloat(bulkPrizeAmount) || 0;
              const firstWin = wins.find(w => selected.has(w.winId));
              if (!firstWin) return null;
              const sharePercent = firstWin.simNumber.owner?.sharePercentage ?? firstWin.simNumber.customSharePercentage ?? 20;
              const { myCut } = calculateRevenue(prize, sharePercent);
              return (
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <p className="text-muted-foreground">Preview (based on first selected):</p>
                  <p className="mt-1">
                    Prize: {formatCurrency(prize)} → My Cut: {formatCurrency(myCut)} ({sharePercent}%)
                  </p>
                </div>
              );
            })()}

            <div className="flex gap-2 pt-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => setBulkPrizeModalOpen(false)}
                disabled={bulkLoading}
              >
                Cancel
              </Button>
              <Button 
                size="sm" 
                className="flex-1"
                onClick={handleBulkPrizeUpdate}
                disabled={bulkLoading || !bulkPrizeAmount}
              >
                {bulkLoading ? "Updating..." : `Update ${selected.size} Wins`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* SIM Detail Modal */}
      <SimDetailModal
        simId={selectedSimId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
