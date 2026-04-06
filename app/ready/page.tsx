"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Trophy, Smartphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RegisterWinDialog } from "@/components/wins/RegisterWinDialog";
import { formatDate, getDaysAgo } from "@/lib/utils";
import Link from "next/link";

interface ReadySim {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  totalWins: number;
  lastWinDate?: string | null;
  owner: { id: string; name: string; sharePercentage: number };
  wins: Array<{ winDatetime: string; prizeAmount: number }>;
}

export default function ReadyPage() {
  const [numbers, setNumbers] = useState<ReadySim[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [winOpen, setWinOpen] = useState(false);
  const [winSim, setWinSim] = useState<ReadySim | null>(null);

  async function fetchReady() {
    setLoading(true);
    try {
      const res = await fetch("/api/numbers/ready");
      const data = await res.json();
      setNumbers(data.numbers || []);
      setCount(data.count || 0);
    } catch {
      setNumbers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReady();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Ready to Play</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Numbers with cooldown expired
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-slow" />
            <span className="text-sm font-semibold text-emerald-400">{count}</span>
            <span className="text-xs text-muted-foreground">ready today</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-card rounded-xl shimmer-bg" />
          ))}
        </div>
      ) : numbers.length === 0 ? (
        <div className="text-center py-16">
          <Clock className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
          <p className="text-muted-foreground font-medium">No numbers ready yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Numbers become ready 7 days after their last win
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {numbers.map((sim) => {
            const neverWon = !sim.lastWinDate;
            const lastWinStr = sim.wins[0]?.winDatetime;

            return (
              <Card
                key={sim.id}
                className="glass-card hover:-translate-y-0.5 transition-all duration-200"
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    {/* Status indicator */}
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/numbers/${sim.id}`}>
                          <span className="text-sm font-semibold hover:text-primary transition-colors cursor-pointer">
                            {sim.phoneNumber}
                          </span>
                        </Link>
                        {sim.simName && (
                          <span className="text-xs text-muted-foreground">
                            — {sim.simName}
                          </span>
                        )}
                        {neverWon ? (
                          <Badge variant="new">Never Won</Badge>
                        ) : (
                          <Badge variant="ready">Ready</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {sim.owner.name} · {sim.totalWins} win{sim.totalWins !== 1 ? "s" : ""}
                        </span>
                        {lastWinStr && (
                          <>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground">
                              Last win: {formatDate(lastWinStr)} ({getDaysAgo(lastWinStr)})
                            </span>
                          </>
                        )}
                        {neverWon && (
                          <span className="text-xs text-sky-400">First play opportunity</span>
                        )}
                      </div>
                    </div>

                    {/* Action */}
                    <Button
                      size="sm"
                      className="gap-1.5 shrink-0"
                      onClick={() => {
                        setWinSim(sim);
                        setWinOpen(true);
                      }}
                      id={`ready-win-${sim.id}`}
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      Register Win
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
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
                owner: winSim.owner,
              }
            : null
        }
        onSuccess={fetchReady}
      />
    </div>
  );
}
