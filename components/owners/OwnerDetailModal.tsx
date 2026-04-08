"use client";

import { useEffect, useState } from "react";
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
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface SimWithWin {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  totalWins: number;
  totalPrize: number;
  totalMyCut: number;
  lastWinDate?: string | null;
  isBanned: boolean;
  lastWin?: {
    prizeAmount: number;
    myCut: number;
    winDatetime: string;
    prizeStatus: string;
  } | null;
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
  simNumbers?: SimWithWin[];
}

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
    } catch (error) {
      toast({ title: "Error", description: "Failed to load owner details", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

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

            {/* SIM List */}
            <Card className="border-border/50">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">
                  SIM Numbers ({owner.simNumbers?.length ?? 0})
                </h3>

                {!owner.simNumbers || owner.simNumbers.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No SIMs assigned to this owner
                  </div>
                ) : (
                  <div className="space-y-2">
                    {owner.simNumbers.map((sim) => (
                      <div
                        key={sim.id}
                        onClick={() => onSimClick?.(sim.id)}
                        className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border/50 hover:bg-secondary/50 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{sim.phoneNumber}</span>
                            {sim.simName && (
                              <span className="text-xs text-muted-foreground truncate">
                                — {sim.simName}
                              </span>
                            )}
                            {sim.isBanned && (
                              <Badge variant="destructive" className="text-[10px]">Banned</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Trophy className="h-3 w-3" />
                              {sim.totalWins} wins
                            </span>
                            {sim.lastWinDate && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Last: {new Date(sim.lastWinDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0 ml-3">
                          <p className="font-medium text-sm">{formatCurrency(sim.totalPrize)}</p>
                          <p className="text-xs text-emerald-400">
                            Cut: {formatCurrency(sim.totalMyCut)}
                          </p>
                        </div>
                      </div>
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
