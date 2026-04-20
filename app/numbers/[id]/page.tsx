"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trophy,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  Edit2,
  Ban,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RegisterWinDialog } from "@/components/wins/RegisterWinDialog";
import { formatCurrency, formatDate, isOnCooldown, getDaysUntilReady } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface Win {
  id: string;
  winDatetime: string;
  prizeAmount: number;
  ownerAmount: number;
  myCut: number;
  actualReceivedAmount?: number | null;
  isReceivedFromGame: boolean;
  isPaidToMe: boolean;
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
  registrationDate: string;
  owner: { id: string; name: string; sharePercentage: number; phone: string };
  wins: Win[];
}

export default function NumberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);

  const [sim, setSim] = useState<SimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [winOpen, setWinOpen] = useState(false);

  async function fetchSim() {
    setLoading(true);
    try {
      const res = await fetch(`/api/numbers/${id}`);
      const data = await res.json();
      setSim(data);
    } catch {
      setSim(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSim();
  }, [id]);

  async function handleEditName(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/numbers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simName: editName || null }),
    });
    setEditOpen(false);
    fetchSim();
  }

  async function handleToggleBan() {
    if (!sim) return;
    await fetch(`/api/numbers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBanned: !sim.isBanned }),
    });
    fetchSim();
  }

  async function toggleWinStatus(
    winId: string,
    field: "isReceivedFromGame" | "isPaidToMe",
    value: boolean
  ) {
    await fetch(`/api/wins/${winId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    fetchSim();
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-32 bg-secondary rounded-lg shimmer-bg" />
        <div className="h-32 bg-card rounded-xl shimmer-bg" />
      </div>
    );
  }

  if (!sim) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">SIM number not found.</p>
        <Button onClick={() => router.back()} variant="ghost" className="mt-3">
          Go Back
        </Button>
      </div>
    );
  }

  const onCooldown = isOnCooldown(sim.lastWinDate ? new Date(sim.lastWinDate) : null);
  const daysLeft = getDaysUntilReady(sim.lastWinDate || null);
  const wins = sim.wins || [];
  const latestWin = wins[0];

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Back Button + Header */}
      <div className="flex items-start gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.back()}
          className="shrink-0 mt-1"
          id="back-btn"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold">{sim.phoneNumber}</h1>
            {sim.simName && (
              <span className="text-muted-foreground text-sm">— {sim.simName}</span>
            )}
            {sim.isBanned ? (
              <Badge variant="banned">Banned</Badge>
            ) : onCooldown ? (
              <Badge variant="cooldown">{daysLeft}d cooldown</Badge>
            ) : (
              <Badge variant="ready">Ready to Play</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Owner: <span className="text-foreground">{sim.owner.name}</span> · {sim.owner.sharePercentage}% share · Registered {formatDate(sim.registrationDate)}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditName(sim.simName || "");
              setEditOpen(true);
            }}
            id="edit-name-btn"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Rename
          </Button>
          <Button
            variant={sim.isBanned ? "success" : "destructive"}
            size="sm"
            className="gap-1.5"
            onClick={handleToggleBan}
            id="toggle-ban-btn"
          >
            <Ban className="h-3.5 w-3.5" />
            {sim.isBanned ? "Unban" : "Ban"}
          </Button>
          {!sim.isBanned && !onCooldown && (
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => setWinOpen(true)}
              id="register-win-detail-btn"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Win
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: "Total Wins",
            value: sim.totalWins,
            icon: Trophy,
            color: "text-amber-400",
            bg: "bg-amber-500/20",
          },
          {
            label: "Total Prize",
            value: `${formatCurrency(sim.totalPrize)} ETB`,
            icon: Wallet,
            color: "text-violet-400",
            bg: "bg-violet-500/20",
          },
          {
            label: "Total My Cut",
            value: `${formatCurrency(sim.totalMyCut)} ETB`,
            icon: Wallet,
            color: "text-emerald-400",
            bg: "bg-emerald-500/20",
          },
        ].map((stat) => (
          <Card key={stat.label} className="glass-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-10 w-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-lg font-bold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Latest Win */}
      {latestWin && (
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              Latest Win
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{formatCurrency(latestWin.prizeAmount)} ETB</p>
                <p className="text-sm text-muted-foreground">{formatDate(latestWin.winDatetime)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">My Cut</p>
                <p className="text-lg font-semibold text-emerald-400">
                  {formatCurrency(latestWin.myCut)} ETB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="latest-received"
                  checked={latestWin.isReceivedFromGame}
                  onCheckedChange={(checked) =>
                    toggleWinStatus(latestWin.id, "isReceivedFromGame", !!checked)
                  }
                />
                <Label htmlFor="latest-received" className="cursor-pointer">
                  Received from Game
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="latest-paid"
                  checked={latestWin.isPaidToMe}
                  onCheckedChange={(checked) =>
                    toggleWinStatus(latestWin.id, "isPaidToMe", !!checked)
                  }
                />
                <Label htmlFor="latest-paid" className="cursor-pointer">
                  Paid to Me
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Win History */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Win History ({wins.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {wins.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-30" />
              <p className="text-sm text-muted-foreground">No wins yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Prize</TableHead>
                  <TableHead>My Cut</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wins.map((win) => (
                  <TableRow key={win.id}>
                    <TableCell className="text-sm">{formatDate(win.winDatetime)}</TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(win.prizeAmount)} ETB
                    </TableCell>
                    <TableCell className="text-emerald-400 font-medium">
                      {formatCurrency(win.myCut)} ETB
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() =>
                          toggleWinStatus(win.id, "isReceivedFromGame", !win.isReceivedFromGame)
                        }
                        className="flex items-center gap-1"
                      >
                        {win.isReceivedFromGame ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground hover:text-amber-400 transition-colors" />
                        )}
                      </button>
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() =>
                          toggleWinStatus(win.id, "isPaidToMe", !win.isPaidToMe)
                        }
                        className="flex items-center gap-1"
                      >
                        {win.isPaidToMe ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground hover:text-amber-400 transition-colors" />
                        )}
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Name Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename SIM</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditName} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">SIM Name</Label>
              <Input
                id="edit-name"
                placeholder="e.g. Fast One, Backup..."
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Register Win */}
      <RegisterWinDialog
        open={winOpen}
        onOpenChange={setWinOpen}
        preselectedSim={
          sim
            ? {
                id: sim.id,
                phoneNumber: sim.phoneNumber,
                simName: sim.simName,
                owner: sim.owner,
              }
            : null
        }
        onSuccess={fetchSim}
      />
    </div>
  );
}
