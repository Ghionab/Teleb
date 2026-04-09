"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Smartphone, 
  User, 
  Trophy, 
  Wallet, 
  Clock, 
  Calendar,
  Edit2,
  Ban,
  CheckCircle2,
  X,
  Loader2,
  Pencil,
} from "lucide-react";
import { formatCurrency, formatDate, isOnCooldown, getDaysUntilReady, calculateRevenue } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

type PrizeStatus = "PROCESSING" | "UNPAID" | "PAID";

interface Win {
  id: string;
  winDatetime: string;
  prizeAmount: number;
  myCut: number;
  prizeStatus: PrizeStatus;
}

interface SimDetail {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  totalWins: number;
  totalPrize: number;
  totalMyCut: number;
  lastWinDate?: string | null;
  isBanned: boolean;
  isOnCooldown: boolean;
  unpaidCount: number;
  registrationDate: string;
  owner?: { id: string; name: string; sharePercentage: number; phone: string } | null;
  customSharePercentage?: number | null;
  wins: Win[];
}

interface SimDetailModalProps {
  simId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (sim: SimDetail) => void;
  onDelete?: (simId: string) => void;
  onBanToggle?: (sim: SimDetail) => void;
}

const statusConfig: Record<string, { label: string; variant: string; color: string }> = {
  PROCESSING: { label: "Processing", variant: "outline", color: "text-amber-400" },
  UNPAID: { label: "Unpaid", variant: "secondary", color: "text-rose-400" },
  PAID: { label: "Paid", variant: "default", color: "text-emerald-400" },
};

export function SimDetailModal({ 
  simId, 
  open, 
  onOpenChange, 
  onEdit, 
  onDelete,
  onBanToggle,
}: SimDetailModalProps) {
  const [sim, setSim] = useState<SimDetail | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Win edit dialog state
  const [editWinOpen, setEditWinOpen] = useState(false);
  const [editingWin, setEditingWin] = useState<Win | null>(null);
  const [editWinPrize, setEditWinPrize] = useState("");
  const [editWinDate, setEditWinDate] = useState("");
  const [editWinTime, setEditWinTime] = useState("00:00");
  const [editWinStatus, setEditWinStatus] = useState<PrizeStatus>("PROCESSING");
  const [editWinLoading, setEditWinLoading] = useState(false);

  useEffect(() => {
    if (open && simId) {
      fetchSimDetail();
    }
  }, [open, simId]);

  function openEditWin(win: Win) {
    setEditingWin(win);
    setEditWinPrize(win.prizeAmount.toString());
    const winDate = new Date(win.winDatetime);
    setEditWinDate(winDate.toISOString().split("T")[0]);
    setEditWinTime(winDate.toTimeString().slice(0, 5));
    setEditWinStatus(win.prizeStatus as PrizeStatus);
    setEditWinOpen(true);
  }

  async function handleEditWinSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingWin || !sim) return;
    
    setEditWinLoading(true);
    try {
      // Determine share percentage from SIM (owner or custom)
      const sharePercent = sim.owner?.sharePercentage ?? sim.customSharePercentage ?? 20;
      const prize = parseFloat(editWinPrize) || 0;
      const { ownerAmount, myCut } = calculateRevenue(prize, sharePercent);
      
      // Build win datetime
      const datePart = new Date(editWinDate);
      const [hours, minutes] = editWinTime.split(":") as [string, string];
      datePart.setHours(parseInt(hours), parseInt(minutes));
      
      const res = await fetch(`/api/wins/${editingWin.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prizeAmount: prize,
          myCut,
          ownerAmount,
          winDatetime: datePart.toISOString(),
          prizeStatus: editWinStatus,
        }),
      });
      
      if (res.ok) {
        toast({ 
          title: "Win updated!", 
          description: `Prize: ${formatCurrency(prize)} ETB → My Cut: ${formatCurrency(myCut)} ETB`,
          variant: "success"
        });
        setEditWinOpen(false);
        fetchSimDetail(); // Refresh modal data
        // Trigger global refresh to sync across pages (Ready to Play count, etc.)
        const router = useRouter();
        router.refresh();
      } else {
        const error = await res.json();
        toast({ 
          title: "Error", 
          description: error.error || "Failed to update win", 
          variant: "destructive" 
        });
      }
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setEditWinLoading(false);
    }
  }

  async function fetchSimDetail() {
    if (!simId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/numbers/${simId}`);
      const data = await res.json();
      setSim(data);
    } catch (error) {
      toast({ title: "Error", description: "Failed to load SIM details", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  function getSimStatus() {
    if (!sim) return null;
    if (sim.isBanned) return <Badge variant="destructive">Banned</Badge>;
    if (sim.totalWins === 0) return <Badge variant="outline">Not Started</Badge>;
    if (isOnCooldown(sim.lastWinDate ? new Date(sim.lastWinDate) : null)) {
      const days = getDaysUntilReady(sim.lastWinDate || null);
      return <Badge variant="secondary">{days}d cooldown</Badge>;
    }
    return <Badge className="bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30">Ready</Badge>;
  }

  const latestWin = sim?.wins?.[0];
  const previousWins = sim?.wins?.slice(1) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              SIM Details
            </DialogTitle>
            {getSimStatus()}
          </div>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !sim ? (
          <div className="text-center py-8 text-muted-foreground">
            Failed to load SIM details
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {/* SIM Information */}
            <Card className="border-border/50">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">
                  SIM Information
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Phone Number</p>
                    <p className="font-medium text-base">{sim.phoneNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">SIM Name</p>
                    <p className="font-medium">{sim.simName || "—"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Owner</p>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      <p className="font-medium">
                        {sim.owner?.name || "Unassigned"}
                      </p>
                    </div>
                    {sim.owner && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {sim.owner.sharePercentage}% share
                      </p>
                    )}
                    {!sim.owner && sim.customSharePercentage && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Custom {sim.customSharePercentage}% share
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Wins</p>
                    <div className="flex items-center gap-1.5">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                      <p className="font-medium text-base">{sim.totalWins}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border/50">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Prize Won</p>
                    <div className="flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-violet-400" />
                      <p className="font-medium text-base">
                        {formatCurrency(sim.totalPrize)}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total My Cut</p>
                    <div className="flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                      <p className="font-medium text-base text-emerald-400">
                        {formatCurrency(sim.totalMyCut)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Latest Win */}
            {latestWin && (
              <Card className="border-border/50">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                      <Trophy className="h-3.5 w-3.5" />
                      Latest Win
                    </h3>
                    <div className="flex items-center gap-1">
                      <Badge 
                        variant={statusConfig[latestWin.prizeStatus]?.variant as never} 
                        className={`text-xs ${statusConfig[latestWin.prizeStatus]?.color}`}
                      >
                        {statusConfig[latestWin.prizeStatus]?.label || latestWin.prizeStatus}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => openEditWin(latestWin)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Prize Amount</p>
                      <p className="font-medium text-base">{formatCurrency(latestWin.prizeAmount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">My Cut</p>
                      <p className="font-medium text-base text-emerald-400">
                        {formatCurrency(latestWin.myCut)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Win Date & Time</p>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        <p className="font-medium">{formatDate(latestWin.winDatetime)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Previous Win History */}
            {previousWins.length > 0 && (
              <Card className="border-border/50">
                <CardContent className="p-4 space-y-3">
                  <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Previous Win History ({previousWins.length})
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {previousWins.map((win) => (
                      <div 
                        key={win.id} 
                        className="p-2.5 rounded-lg bg-secondary/30 border border-border/50 space-y-1.5 group relative"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">
                            {formatCurrency(win.prizeAmount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <Badge 
                              variant={statusConfig[win.prizeStatus]?.variant as never}
                              className={`text-[10px] px-1.5 py-0 ${statusConfig[win.prizeStatus]?.color}`}
                            >
                              {statusConfig[win.prizeStatus]?.label || win.prizeStatus}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => openEditWin(win)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Cut: {formatCurrency(win.myCut)}</span>
                          <span>{formatDate(win.winDatetime)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              {onEdit && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1 gap-1.5"
                  onClick={() => onEdit(sim)}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
              )}
              {onBanToggle && (
                <Button 
                  variant={sim.isBanned ? "default" : "destructive"}
                  size="sm" 
                  className="flex-1 gap-1.5"
                  onClick={() => onBanToggle(sim)}
                >
                  {sim.isBanned ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Unban
                    </>
                  ) : (
                    <>
                      <Ban className="h-3.5 w-3.5" />
                      Ban
                    </>
                  )}
                </Button>
              )}
              {onDelete && (
                <Button 
                  variant="outline" 
                  size="sm"
                  className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this SIM?")) {
                      onDelete(sim.id);
                      onOpenChange(false);
                    }
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>

      {/* Edit Win Dialog */}
      <Dialog open={editWinOpen} onOpenChange={setEditWinOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <Pencil className="h-4 w-4" />
              Edit Win Record
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditWinSave} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Prize Amount</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={editWinPrize}
                onChange={(e) => setEditWinPrize(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Win Date</Label>
                <Input
                  type="date"
                  value={editWinDate}
                  onChange={(e) => setEditWinDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Win Time</Label>
                <Input
                  type="time"
                  value={editWinTime}
                  onChange={(e) => setEditWinTime(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Prize Status</Label>
              <Select value={editWinStatus} onValueChange={(v) => setEditWinStatus(v as PrizeStatus)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PROCESSING">Processing</SelectItem>
                  <SelectItem value="UNPAID">Unpaid</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* MyCut Preview */}
            {(() => {
              const prize = parseFloat(editWinPrize) || 0;
              const sharePercent = sim?.owner?.sharePercentage ?? sim?.customSharePercentage ?? 20;
              const { myCut } = calculateRevenue(prize, sharePercent);
              return prize > 0 ? (
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">My Cut:</span>
                    <span className="font-semibold text-emerald-400">
                      {formatCurrency(myCut)} ETB ({sharePercent}%)
                    </span>
                  </div>
                </div>
              ) : null;
            })()}
            
            <div className="flex gap-2 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => setEditWinOpen(false)}
                disabled={editWinLoading}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                size="sm" 
                className="flex-1"
                disabled={editWinLoading}
              >
                {editWinLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
