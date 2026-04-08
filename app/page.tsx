"use client";

import { useEffect, useState } from "react";
import {
  Smartphone,
  Trophy,
  Wallet,
  AlertCircle,
  TrendingUp,
  Clock,
  CheckCircle,
  Plus,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RegisterWinDialog } from "@/components/wins/RegisterWinDialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

interface DashboardData {
  stats: {
    totalNumbers: number;
    totalWins: number;
    totalEarned: number;
    outstandingAmount: number;
    processingCount: number;
    unpaidCount: number;
    paidCount: number;
  };
  recentWins: Array<{
    id: string;
    prizeAmount: number;
    myCut: number;
    winDatetime: string;
    prizeStatus: string;
    isPaidToMe: boolean;
    isReceivedFromGame: boolean;
    simNumber: { phoneNumber: string; simName?: string | null };
  }>;
  topNumbers: Array<{
    id: string;
    phoneNumber: string;
    simName?: string | null;
    totalWins: number;
    totalPrize: number;
    totalMyCut: number;
  }>;
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  glowColor,
  trend,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  iconColor: string;
  glowColor: string;
  trend?: string;
}) {
  return (
    <Card className={`glass-card hover:${glowColor} transition-all duration-300 hover:-translate-y-0.5`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-2xl font-bold mt-1 text-foreground">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="h-3 w-3 text-emerald-400" />
                <span className="text-xs text-emerald-400">{trend}</span>
              </div>
            )}
          </div>
          <div
            className={`h-11 w-11 rounded-xl flex items-center justify-center ${iconColor} shrink-0`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [registerOpen, setRegisterOpen] = useState(false);

  async function fetchDashboard() {
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-48 bg-secondary rounded-lg shimmer-bg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-card rounded-xl shimmer-bg" />
          ))}
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your trivia operation at a glance
          </p>
        </div>
        <Button
          onClick={() => setRegisterOpen(true)}
          className="gap-2"
          id="register-win-btn"
        >
          <Plus className="h-4 w-4" />
          Register Win
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="My Numbers"
          value={stats?.totalNumbers ?? 0}
          subtitle="Active SIM cards"
          icon={Smartphone}
          iconColor="bg-violet-500/20 text-violet-400"
          glowColor="glow-purple"
        />
        <StatCard
          title="Total Wins"
          value={stats?.totalWins ?? 0}
          subtitle="All time wins"
          icon={Trophy}
          iconColor="bg-amber-500/20 text-amber-400"
          glowColor="glow-yellow"
        />
        <StatCard
          title="Total Earned"
          value={`${formatCurrency(stats?.totalEarned ?? 0)} ETB`}
          subtitle="Sum of all my cuts"
          icon={Wallet}
          iconColor="bg-emerald-500/20 text-emerald-400"
          glowColor="glow-green"
        />
        <StatCard
          title="I Owe Admin"
          value={`${formatCurrency(stats?.outstandingAmount ?? 0)} ETB`}
          subtitle="Outstanding payments"
          icon={AlertCircle}
          iconColor="bg-red-500/20 text-red-400"
          glowColor="glow-red"
        />
      </div>

      {/* Money Status + Recent Wins */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Money Status */}
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" />
              Money Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-sm text-muted-foreground">My Total Cut</span>
              </div>
              <span className="font-semibold text-emerald-400">
                {formatCurrency(stats?.totalEarned ?? 0)} ETB
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-rose-400" />
                <span className="text-sm text-muted-foreground">Outstanding</span>
              </div>
              <span className="font-semibold text-rose-400">
                {formatCurrency(stats?.outstandingAmount ?? 0)} ETB
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="text-center p-2 rounded-lg bg-amber-500/10">
                <p className="text-xs text-muted-foreground">Processing</p>
                <p className="text-sm font-semibold text-amber-400">{stats?.processingCount ?? 0}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-rose-500/10">
                <p className="text-xs text-muted-foreground">Unpaid</p>
                <p className="text-sm font-semibold text-rose-400">{stats?.unpaidCount ?? 0}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-emerald-500/10">
                <p className="text-xs text-muted-foreground">Paid</p>
                <p className="text-sm font-semibold text-emerald-400">{stats?.paidCount ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Wins */}
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              Recent Wins
            </CardTitle>
            <Link href="/unpaid">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                View All <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!data?.recentWins?.length ? (
              <div className="text-center py-8 text-muted-foreground">
                <Trophy className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No wins recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentWins.map((win) => (
                  <div
                    key={win.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-secondary/40 hover:bg-secondary/60 transition-colors"
                  >
                    <div className="h-8 w-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                      <Trophy className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {win.simNumber.phoneNumber}
                        {win.simNumber.simName && (
                          <span className="text-muted-foreground ml-1 text-xs">
                            — {win.simNumber.simName}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(win.winDatetime)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">
                        {formatCurrency(win.prizeAmount)} ETB
                      </p>
                      <p className="text-xs text-emerald-400">
                        +{formatCurrency(win.myCut)} cut
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      {win.prizeStatus === "PAID" ? (
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                      ) : win.prizeStatus === "UNPAID" ? (
                        <Clock className="h-3.5 w-3.5 text-rose-400" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Numbers */}
      {data?.topNumbers?.length ? (
        <Card className="glass-card">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Top Performing SIMs
            </CardTitle>
            <Link href="/numbers">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                All Numbers <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.topNumbers.map((num, idx) => (
                <Link key={num.id} href={`/numbers/${num.id}`}>
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/60 transition-colors cursor-pointer">
                    <div className="h-7 w-7 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {num.phoneNumber}
                        {num.simName && (
                          <span className="text-muted-foreground ml-1 text-xs">
                            — {num.simName}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {num.totalWins} win{num.totalWins !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">
                        {formatCurrency(num.totalPrize)} ETB
                      </p>
                      <p className="text-xs text-emerald-400">
                        {formatCurrency(num.totalMyCut)} cut
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <RegisterWinDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        onSuccess={fetchDashboard}
      />
    </div>
  );
}
