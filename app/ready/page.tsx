"use client";

import { useEffect, useState } from "react";
import { 
  CheckCircle2, 
  Clock, 
  Trophy, 
  Smartphone,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RegisterWinDialog } from "@/components/wins/RegisterWinDialog";
import { SimDetailModal } from "@/components/numbers/SimDetailModal";
import { formatDate, getDaysAgo, getDaysUntilReady, isReadyTomorrow } from "@/lib/utils";

interface ReadySim {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  totalWins: number;
  lastWinDate?: string | null;
  isOnCooldown: boolean;
  owner?: { id: string; name: string; sharePercentage: number } | null;
  customSharePercentage?: number | null;
  wins: Array<{ winDatetime: string; prizeAmount: number; myCut: number }>;
}

export default function ReadyPage() {
  const [numbers, setNumbers] = useState<ReadySim[]>([]);
  const [readyTomorrow, setReadyTomorrow] = useState<ReadySim[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [winOpen, setWinOpen] = useState(false);
  const [winSim, setWinSim] = useState<ReadySim | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  async function fetchReady() {
    setLoading(true);
    try {
      // Fetch ready SIMs
      const readyRes = await fetch("/api/numbers/ready");
      const readyData = await readyRes.json();
      setNumbers(readyData.numbers || []);
      setCount(readyData.count || 0);
      
      // Fetch all SIMs to calculate ready tomorrow
      const allRes = await fetch("/api/numbers?includeReadyTomorrow=true");
      const allData = await allRes.json();
      
      // Filter SIMs that will be ready tomorrow (exactly 6 days) - calculate from actual wins
      const tomorrowSims = (allData.numbers || []).filter((sim: ReadySim) => {
        const latestWin = sim.wins?.[0];
        if (!latestWin) return false; // Never won, already ready (not tomorrow)
        return isReadyTomorrow(new Date(latestWin.winDatetime));
      });
      
      setReadyTomorrow(tomorrowSims);
    } catch {
      setNumbers([]);
      setReadyTomorrow([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReady();
  }, []);

  function openDetail(simId: string) {
    setSelectedSimId(simId);
    setDetailOpen(true);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">Ready to Play</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            Numbers with cooldown expired
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass-card rounded-lg px-3 py-1.5 flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-semibold text-emerald-400">{count}</span>
            <span className="text-xs text-muted-foreground">ready</span>
          </div>
        </div>
      </div>

      {/* Ready List - Compact Layout */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : numbers.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-30" />
          <p className="text-sm text-muted-foreground font-medium">No numbers ready yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Numbers become ready 7 days after their last win
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {numbers.map((sim) => {
            const neverWon = !sim.lastWinDate;
            const lastWinStr = sim.wins[0]?.winDatetime;

            return (
              <Card
                key={sim.id}
                className="border-border/50 hover:border-border transition-colors"
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    {/* Status indicator */}
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </div>

                    {/* Info */}
                    <div 
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => openDetail(sim.id)}
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{sim.phoneNumber}</span>
                        {sim.simName && (
                          <span className="text-xs text-muted-foreground">
                            — {sim.simName}
                          </span>
                        )}
                        {neverWon ? (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">Never Won</Badge>
                        ) : (
                          <Badge className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0 hover:bg-emerald-500/30">Ready</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>{sim.owner?.name || "Unassigned"}</span>
                        {sim.owner && <span>· {sim.owner.sharePercentage}%</span>}
                        {!sim.owner && sim.customSharePercentage && (
                          <span>· Custom {sim.customSharePercentage}%</span>
                        )}
                        <span>·</span>
                        <span>{sim.totalWins} win{sim.totalWins !== 1 ? "s" : ""}</span>
                        {lastWinStr && (
                          <>
                            <span>·</span>
                            <span>Last win: {formatDate(lastWinStr)} ({getDaysAgo(lastWinStr)})</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action */}
                    <Button
                      size="sm"
                      className="gap-1.5 shrink-0 text-xs h-8"
                      onClick={() => {
                        setWinSim(sim);
                        setWinOpen(true);
                      }}
                    >
                      <Trophy className="h-3 w-3" />
                      Win
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Ready Tomorrow Preview Section */}
      {readyTomorrow.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Ready Tomorrow
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {readyTomorrow.length} SIM{readyTomorrow.length !== 1 ? "s" : ""} will be ready at midnight
              </p>
            </div>
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 text-amber-400 border-amber-400/30">
              Coming Soon
            </Badge>
          </div>
          
          <div className="space-y-2 opacity-75">
            {readyTomorrow.map((sim) => {
              const lastWinStr = sim.wins[0]?.winDatetime;
              
              return (
                <Card
                  key={sim.id}
                  className="border-border/30 hover:border-border/50 transition-colors"
                >
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      {/* Status indicator */}
                      <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                        <Clock className="h-4 w-4 text-amber-400" />
                      </div>

                      {/* Info */}
                      <div 
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => openDetail(sim.id)}
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{sim.phoneNumber}</span>
                          {sim.simName && (
                            <span className="text-xs text-muted-foreground">
                              — {sim.simName}
                            </span>
                          )}
                          <Badge className="bg-amber-500/20 text-amber-400 text-[10px] px-1.5 py-0">
                            Ready Tomorrow
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{sim.owner?.name || "Unassigned"}</span>
                          {sim.owner && <span>· {sim.owner.sharePercentage}%</span>}
                          {!sim.owner && sim.customSharePercentage && (
                            <span>· Custom {sim.customSharePercentage}%</span>
                          )}
                          <span>·</span>
                          <span>{sim.totalWins} win{sim.totalWins !== 1 ? "s" : ""}</span>
                          {lastWinStr && (
                            <>
                              <span>·</span>
                              <span>Last win: {formatDate(lastWinStr)} ({getDaysAgo(lastWinStr)})</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* No Action Button - Coming Soon */}
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 shrink-0 text-xs h-8 opacity-50 cursor-not-allowed"
                        disabled
                      >
                        <Clock className="h-3 w-3" />
                        Wait
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Register Win Dialog */}
      <RegisterWinDialog
        open={winOpen}
        onOpenChange={setWinOpen}
        preselectedSim={
          winSim
            ? {
                id: winSim.id,
                phoneNumber: winSim.phoneNumber,
                simName: winSim.simName,
                owner: winSim.owner ? {
                  name: winSim.owner.name,
                  sharePercentage: winSim.owner.sharePercentage,
                } : null,
              }
            : null
        }
        onSuccess={fetchReady}
      />

      {/* SIM Detail Modal */}
      <SimDetailModal
        simId={selectedSimId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
