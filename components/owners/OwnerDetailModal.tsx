"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  User, 
  Smartphone, 
  Trophy, 
  Wallet, 
  AlertCircle,
  Loader2,
  Copy,
  FileText,
  CheckSquare,
  Square,
  CheckCircle,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface WinDetail {
  id: string;
  prizeAmount: number;
  myCut: number;
  ownerAmount: number;
  prizeStatus: string;
  winDatetime: string;
  simPhone: string;
  simName?: string | null;
}

interface SimWithWins {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  totalWins: number;
  totalPrize: number;
  totalMyCut: number;
  lastWinDate?: string | null;
  isBanned: boolean;
  wins: WinDetail[];
}

interface OwnerDetail {
  id: string;
  name: string;
  phone: string;
  sharePercentage: number;
  simCount: number;
  totalPrize: number;
  totalMyCut: number;
  remainingMyCut: number;
  simNumbers?: SimWithWins[];
  allWins?: WinDetail[];
}

type FilterType = "all" | "unpaid" | "paid";

interface OwnerDetailModalProps {
  ownerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSimClick?: (simId: string) => void;
}

export function OwnerDetailModal({ 
  ownerId, 
  open, 
  onOpenChange,
  onSimClick,
}: OwnerDetailModalProps) {
  const [owner, setOwner] = useState<OwnerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedWins, setSelectedWins] = useState<Set<string>>(new Set());
  const [bulkPayLoading, setBulkPayLoading] = useState(false);

  useEffect(() => {
    if (open && ownerId) {
      fetchOwnerDetail();
    }
  }, [open, ownerId]);

  async function fetchOwnerDetail() {
    if (!ownerId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/owners/${ownerId}`);
      const data = await res.json();
      setOwner(data);
      // Clear selection when data refreshes
      setSelectedWins(new Set());
    } catch (error) {
      toast({ title: "Error", description: "Failed to load owner details", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  // Toggle individual win selection
  const toggleWinSelection = (winId: string) => {
    setSelectedWins(prev => {
      const next = new Set(prev);
      if (next.has(winId)) {
        next.delete(winId);
      } else {
        next.add(winId);
      }
      return next;
    });
  };

  // Select/deselect all unpaid wins
  const toggleSelectAllUnpaid = () => {
    const unpaidWinIds = filteredWins
      .filter(w => w.prizeStatus !== "PAID")
      .map(w => w.id);
    
    const allUnpaidSelected = unpaidWinIds.every(id => selectedWins.has(id));
    
    if (allUnpaidSelected) {
      // Deselect all unpaid
      setSelectedWins(prev => {
        const next = new Set(prev);
        unpaidWinIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      // Select all unpaid
      setSelectedWins(prev => {
        const next = new Set(prev);
        unpaidWinIds.forEach(id => next.add(id));
        return next;
      });
    }
  };

  // Bulk mark as paid
  async function bulkMarkAsPaid() {
    if (selectedWins.size === 0) return;
    
    setBulkPayLoading(true);
    try {
      const res = await fetch("/api/wins/bulk-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ winIds: Array.from(selectedWins) }),
      });

      if (res.ok) {
        const result = await res.json();
        toast({ 
          title: "Success", 
          description: `Marked ${result.updatedCount} wins as paid`,
          variant: "success"
        });
        setSelectedWins(new Set());
        fetchOwnerDetail(); // Refresh modal data
        // Trigger global refresh to sync across pages
        const router = useRouter();
        router.refresh();
      } else {
        const error = await res.json();
        toast({ title: "Error", description: error.error || "Failed to update", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setBulkPayLoading(false);
    }
  }

  // Filter wins based on selected filter
  const filteredWins = useMemo(() => {
    if (!owner?.allWins) return [];
    
    switch (filter) {
      case "unpaid":
        return owner.allWins.filter(w => w.prizeStatus !== "PAID");
      case "paid":
        return owner.allWins.filter(w => w.prizeStatus === "PAID");
      default:
        return owner.allWins;
    }
  }, [owner?.allWins, filter]);

  // Calculate totals for filtered wins
  const reportTotals = useMemo(() => {
    const uniqueSims = new Set(filteredWins.map(w => w.simPhone));
    const totalGross = filteredWins.reduce((sum, w) => sum + w.prizeAmount, 0);
    const totalActual = filteredWins.reduce((sum, w) => sum + w.ownerAmount, 0);
    const totalShare = filteredWins.reduce((sum, w) => sum + w.myCut, 0);
    
    return {
      uniqueSimCount: uniqueSims.size,
      totalGross,
      totalActual,
      totalShare,
    };
  }, [filteredWins]);

  // Generate and copy report text
  async function copyReport() {
    if (!owner || filteredWins.length === 0) {
      toast({ title: "No data to copy", variant: "destructive" });
      return;
    }

    const sharePercent = owner.sharePercentage;
    
    // Build report lines
    const lines: string[] = [];
    
    filteredWins.forEach(win => {
      const actual75 = win.prizeAmount * 0.75;
      const share = actual75 * (sharePercent / 100);
      
      lines.push(`${win.simPhone}`);
      lines.push(`Prize: ${formatCurrency(win.prizeAmount)}`);
      lines.push(`Actual (75%): ${formatCurrency(actual75)}`);
      lines.push(`Won: ${formatDate(win.winDatetime)}`);
      lines.push(`Share: ${formatCurrency(share)}`);
      lines.push(""); // Empty line between entries
    });
    
    // Summary section
    lines.push("────────────────────");
    lines.push("Summary");
    lines.push("");
    lines.push(`Total Numbers: ${reportTotals.uniqueSimCount}`);
    lines.push(`Total Gross Prize: ${formatCurrency(reportTotals.totalGross)}`);
    lines.push(`Total Actual (75%): ${formatCurrency(reportTotals.totalActual)}`);
    lines.push(`Your Cut (Total Share): ${formatCurrency(reportTotals.totalShare)}`);
    
    const reportText = lines.join("\n");
    
    try {
      await navigator.clipboard.writeText(reportText);
      toast({ 
        title: "Report copied!", 
        description: `${filteredWins.length} win(s) copied to clipboard`,
        variant: "success"
      });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  }

  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    PROCESSING: { label: "Processing", color: "text-amber-400", bg: "bg-amber-500/10" },
    UNPAID: { label: "Unpaid", color: "text-rose-400", bg: "bg-rose-500/10" },
    PAID: { label: "Paid", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Owner Details
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !owner ? (
          <div className="text-center py-8 text-muted-foreground">
            Failed to load owner details
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {/* Owner Summary */}
            <Card className="border-border/50">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">{owner.name}</h2>
                    <p className="text-xs text-muted-foreground">{owner.phone}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {owner.sharePercentage}% Share
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/50">
                  <div className="p-2.5 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Smartphone className="h-3.5 w-3.5" />
                      <span className="text-xs">SIMs</span>
                    </div>
                    <p className="font-semibold text-base">{owner.simCount}</p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Trophy className="h-3.5 w-3.5" />
                      <span className="text-xs">Total Prize</span>
                    </div>
                    <p className="font-semibold text-base">{formatCurrency(owner.totalPrize)}</p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Wallet className="h-3.5 w-3.5" />
                      <span className="text-xs">Total Cut</span>
                    </div>
                    <p className="font-semibold text-base text-emerald-400">
                      {formatCurrency(owner.totalMyCut)}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <div className="flex items-center gap-1.5 text-amber-400 mb-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span className="text-xs">Remaining</span>
                    </div>
                    <p className="font-semibold text-base text-amber-400">
                      {formatCurrency(owner.remainingMyCut)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Win History with Filters */}
            <Card className="border-border/50">
              <CardContent className="p-4 space-y-4">
                {/* Header with Filter Tabs, Select All, and Bulk Actions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      Win History ({filteredWins.length})
                    </h3>
                    
                    <div className="flex items-center gap-2">
                      {/* Filter Buttons */}
                      <div className="flex items-center bg-secondary rounded-lg p-0.5 h-8">
                        <Button
                          variant={filter === "all" ? "secondary" : "ghost"}
                          size="sm"
                          className="h-7 text-xs px-3"
                          onClick={() => setFilter("all")}
                        >
                          All
                        </Button>
                        <Button
                          variant={filter === "unpaid" ? "secondary" : "ghost"}
                          size="sm"
                          className="h-7 text-xs px-3"
                          onClick={() => setFilter("unpaid")}
                        >
                          Unpaid
                        </Button>
                        <Button
                          variant={filter === "paid" ? "secondary" : "ghost"}
                          size="sm"
                          className="h-7 text-xs px-3"
                          onClick={() => setFilter("paid")}
                        >
                          Paid
                        </Button>
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        onClick={copyReport}
                        disabled={filteredWins.length === 0}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy Report
                      </Button>
                    </div>
                  </div>

                  {/* Bulk Actions Bar */}
                  {filteredWins.some(w => w.prizeStatus !== "PAID") && (
                    <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border/50">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={filteredWins.filter(w => w.prizeStatus !== "PAID").every(w => selectedWins.has(w.id))}
                          onCheckedChange={toggleSelectAllUnpaid}
                          className="h-4 w-4"
                        />
                        <span className="text-xs text-muted-foreground">
                          Select All Unpaid ({filteredWins.filter(w => w.prizeStatus !== "PAID").length})
                        </span>
                      </div>
                      
                      {selectedWins.size > 0 && (
                        <Button
                          variant="default"
                          size="sm"
                          className="h-7 text-xs gap-1.5 bg-emerald-500 hover:bg-emerald-600"
                          onClick={bulkMarkAsPaid}
                          disabled={bulkPayLoading}
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          {bulkPayLoading ? "Processing..." : `Mark ${selectedWins.size} as Paid`}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* Win List */}
                {!owner.allWins || owner.allWins.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No wins recorded for this owner
                  </div>
                ) : filteredWins.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No {filter} wins found
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredWins.map((win) => {
                      const actual75 = win.prizeAmount * 0.75;
                      const share = actual75 * (owner.sharePercentage / 100);
                      const status = statusConfig[win.prizeStatus];
                      
                      const isPaid = win.prizeStatus === "PAID";
                      
                      return (
                        <div
                          key={win.id}
                          className={`p-3 rounded-lg border space-y-2 transition-colors ${
                            selectedWins.has(win.id) 
                              ? "bg-emerald-500/5 border-emerald-500/30" 
                              : "bg-secondary/30 border-border/50"
                          }`}
                        >
                          {/* Header: Checkbox, Phone & Status */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {!isPaid && (
                                <Checkbox
                                  checked={selectedWins.has(win.id)}
                                  onCheckedChange={() => toggleWinSelection(win.id)}
                                  className="h-4 w-4"
                                />
                              )}
                              <Smartphone className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="font-medium text-sm">{win.simPhone}</span>
                              {win.simName && (
                                <span className="text-xs text-muted-foreground">
                                  — {win.simName}
                                </span>
                              )}
                            </div>
                            <Badge 
                              className={`text-[10px] px-1.5 py-0 ${status?.bg} ${status?.color} border-0`}
                            >
                              {status?.label || win.prizeStatus}
                            </Badge>
                          </div>
                          
                          {/* Details Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <div className="p-2 rounded bg-background/50">
                              <p className="text-muted-foreground">Prize</p>
                              <p className="font-medium">{formatCurrency(win.prizeAmount)}</p>
                            </div>
                            <div className="p-2 rounded bg-background/50">
                              <p className="text-muted-foreground">Actual (75%)</p>
                              <p className="font-medium">{formatCurrency(actual75)}</p>
                            </div>
                            <div className="p-2 rounded bg-background/50">
                              <p className="text-muted-foreground">Won</p>
                              <p className="font-medium">{formatDate(win.winDatetime)}</p>
                            </div>
                            <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                              <p className="text-emerald-400">Your Share ({owner.sharePercentage}%)</p>
                              <p className="font-semibold text-emerald-400">{formatCurrency(share)}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Summary Footer */}
                {filteredWins.length > 0 && (
                  <div className="pt-3 border-t border-border/50">
                    <div className="p-3 rounded-lg bg-secondary/50 space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Summary ({filter === "all" ? "All" : filter === "unpaid" ? "Unpaid" : "Paid"})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <p className="text-muted-foreground">Unique SIMs</p>
                          <p className="font-semibold text-base">{reportTotals.uniqueSimCount}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Gross</p>
                          <p className="font-semibold text-base">{formatCurrency(reportTotals.totalGross)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Actual (75%)</p>
                          <p className="font-semibold text-base">{formatCurrency(reportTotals.totalActual)}</p>
                        </div>
                        <div>
                          <p className="text-emerald-400">Your Cut (Total)</p>
                          <p className="font-semibold text-base text-emerald-400">
                            {formatCurrency(reportTotals.totalShare)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* SIM Numbers Reference */}
            <Card className="border-border/50">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">
                  Assigned SIM Numbers ({owner.simNumbers?.length ?? 0})
                </h3>
                
                {!owner.simNumbers || owner.simNumbers.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    No SIMs assigned
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {owner.simNumbers.map((sim) => (
                      <Badge
                        key={sim.id}
                        variant="secondary"
                        className="cursor-pointer hover:bg-secondary/80"
                        onClick={() => onSimClick?.(sim.id)}
                      >
                        <Smartphone className="h-3 w-3 mr-1" />
                        {sim.phoneNumber}
                        {sim.isBanned && (
                          <span className="ml-1 text-destructive">(Banned)</span>
                        )}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
