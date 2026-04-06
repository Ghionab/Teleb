"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  CheckCheck,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface UnpaidWin {
  id: string;
  prizeAmount: number;
  ownerAmount: number;
  myCut: number;
  actualReceivedAmount?: number | null;
  winDatetime: string;
  isReceivedFromGame: boolean;
  isPaidToMe: boolean;
  simNumber: {
    id: string;
    phoneNumber: string;
    simName?: string | null;
    owner: { name: string };
  };
}

export default function UnpaidPage() {
  const [wins, setWins] = useState<UnpaidWin[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  async function fetchUnpaid() {
    setLoading(true);
    try {
      const res = await fetch("/api/wins?unpaid=true&limit=200");
      const data = await res.json();
      setWins(data.wins || []);
      setTotal(data.total || 0);
    } catch {
      setWins([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUnpaid();
  }, []);

  const totalMyCut = wins.reduce((sum, w) => sum + w.myCut, 0);
  const selectedWins = wins.filter((w) => selected.has(w.id));

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (selected.size === wins.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(wins.map((w) => w.id)));
    }
  }

  async function bulkUpdate(field: "isReceivedFromGame" | "isPaidToMe", value: boolean) {
    if (selected.size === 0) {
      toast({ title: "No wins selected", description: "Select at least one win.", variant: "destructive" });
      return;
    }
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`/api/wins/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [field]: value }),
          })
        )
      );
      toast({
        title: "Updated!",
        description: `${selected.size} wins marked as ${value ? "done" : "pending"}.`,
        variant: "success",
      });
      setSelected(new Set());
      fetchUnpaid();
    } catch {
      toast({ title: "Error", description: "Failed to update wins.", variant: "destructive" });
    } finally {
      setBulkLoading(false);
    }
  }

  async function copyNumbers() {
    const numbers = selectedWins.map((w) => w.simNumber.phoneNumber);
    if (numbers.length === 0) {
      toast({ title: "Nothing selected", variant: "destructive" });
      return;
    }
    await navigator.clipboard.writeText(numbers.join("\n"));
    toast({
      title: "Copied!",
      description: `${numbers.length} numbers copied to clipboard.`,
      variant: "success",
    });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold gradient-text">Unpaid Wins</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {total} win{total !== 1 ? "s" : ""} pending payment ·{" "}
          <span className="text-red-400 font-medium">
            {formatCurrency(totalMyCut)} ETB total
          </span>
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Unpaid Wins</p>
              <p className="text-xl font-bold">{total}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
              <Wallet className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">I Owe Admin</p>
              <p className="text-xl font-bold text-emerald-400">
                {formatCurrency(totalMyCut)} ETB
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card sm:col-span-1 col-span-2">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <CheckCheck className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Selected</p>
              <p className="text-xl font-bold">{selected.size}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={selectAll}
          id="select-all-btn"
        >
          {selected.size === wins.length && wins.length > 0 ? "Deselect All" : "Select All"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => bulkUpdate("isReceivedFromGame", true)}
          disabled={bulkLoading || selected.size === 0}
          id="bulk-received-btn"
          className="gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Mark Received ({selected.size})
        </Button>
        <Button
          size="sm"
          onClick={() => bulkUpdate("isPaidToMe", true)}
          disabled={bulkLoading || selected.size === 0}
          id="bulk-paid-btn"
          className="gap-1.5"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark Paid ({selected.size})
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={copyNumbers}
          disabled={selected.size === 0}
          id="copy-numbers-btn"
          className="gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Numbers
        </Button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 bg-card rounded-xl shimmer-bg" />
          ))}
        </div>
      ) : wins.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-emerald-400 opacity-50" />
          <p className="text-foreground font-medium">All caught up!</p>
          <p className="text-sm text-muted-foreground mt-1">
            No unpaid wins at this time.
          </p>
        </div>
      ) : (
        <Card className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={selected.size === wins.length && wins.length > 0}
                    onCheckedChange={selectAll}
                    id="select-all-checkbox"
                  />
                </TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead>Prize</TableHead>
                <TableHead>Actual Rcvd</TableHead>
                <TableHead>My Cut</TableHead>
                <TableHead>Win Date</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Paid</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wins.map((win) => (
                <TableRow
                  key={win.id}
                  className={selected.has(win.id) ? "bg-accent/30" : ""}
                >
                  <TableCell>
                    <Checkbox
                      id={`select-win-${win.id}`}
                      checked={selected.has(win.id)}
                      onCheckedChange={() => toggleSelect(win.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{win.simNumber.phoneNumber}</p>
                      {win.simNumber.simName && (
                        <p className="text-xs text-muted-foreground">
                          {win.simNumber.simName}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {win.simNumber.owner.name}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatCurrency(win.prizeAmount)} ETB
                  </TableCell>
                  <TableCell>
                    {win.actualReceivedAmount != null ? (
                      <span className={win.actualReceivedAmount < win.prizeAmount ? "text-amber-400" : ""}>
                        {formatCurrency(win.actualReceivedAmount)} ETB
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-emerald-400 font-medium">
                    {formatCurrency(win.myCut)} ETB
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(win.winDatetime)}
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={async () => {
                        await fetch(`/api/wins/${win.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            isReceivedFromGame: !win.isReceivedFromGame,
                          }),
                        });
                        fetchUnpaid();
                      }}
                    >
                      {win.isReceivedFromGame ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground hover:border-emerald-400 transition-colors" />
                      )}
                    </button>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={async () => {
                        await fetch(`/api/wins/${win.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            isPaidToMe: !win.isPaidToMe,
                          }),
                        });
                        fetchUnpaid();
                      }}
                    >
                      {win.isPaidToMe ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground hover:border-emerald-400 transition-colors" />
                      )}
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
