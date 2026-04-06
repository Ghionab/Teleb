"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Plus,
  Smartphone,
  Edit2,
  Ban,
  CheckCircle2,
  Trophy,
  Clock,
  Filter,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RegisterWinDialog } from "@/components/wins/RegisterWinDialog";
import { formatCurrency, formatDate, isOnCooldown, getDaysUntilReady } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import Link from "next/link";
import { useDebounce } from "@/hooks/use-debounce";

type FilterType = "all" | "unpaid" | "won" | "not_started" | "banned";

interface SimNumber {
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
  owner: { id: string; name: string; sharePercentage: number };
}

interface Owner {
  id: string;
  name: string;
  sharePercentage: number;
}

function getStatusBadge(sim: SimNumber) {
  if (sim.isBanned) return <Badge variant="banned">Banned</Badge>;
  if (sim.totalWins === 0) return <Badge variant="new">Not Started</Badge>;
  if (sim.isOnCooldown) {
    const days = getDaysUntilReady(sim.lastWinDate ?? null);
    return <Badge variant="cooldown">{days}d cooldown</Badge>;
  }
  return <Badge variant="ready">Ready</Badge>;
}

export default function NumbersPage() {
  const [numbers, setNumbers] = useState<SimNumber[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const debouncedSearch = useDebounce(search, 300);

  // Add number dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newSimName, setNewSimName] = useState("");
  const [newOwnerId, setNewOwnerId] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Edit name dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");

  // Register win
  const [winOpen, setWinOpen] = useState(false);
  const [winSim, setWinSim] = useState<SimNumber | null>(null);

  const fetchNumbers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        filter,
        limit: "100",
      });
      const res = await fetch(`/api/numbers?${params}`);
      const data = await res.json();
      setNumbers(data.numbers || []);
      setTotal(data.total || 0);
    } catch {
      setNumbers([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filter]);

  useEffect(() => {
    fetchNumbers();
  }, [fetchNumbers]);

  useEffect(() => {
    fetch("/api/owners")
      .then((r) => r.json())
      .then((o) => setOwners(o))
      .catch(() => {});
  }, []);

  async function handleAddNumber(e: React.FormEvent) {
    e.preventDefault();
    if (!newPhone || !newOwnerId) return;
    setAddLoading(true);
    const res = await fetch("/api/numbers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phoneNumber: newPhone,
        simName: newSimName || undefined,
        ownerId: newOwnerId,
      }),
    });
    const data = await res.json();
    setAddLoading(false);
    if (!res.ok) {
      toast({ title: "Error", description: data.error, variant: "destructive" });
      return;
    }
    toast({ title: "SIM added!", description: newPhone, variant: "success" });
    setAddOpen(false);
    setNewPhone("");
    setNewSimName("");
    setNewOwnerId("");
    fetchNumbers();
  }

  async function handleEditName(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/numbers/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simName: editName || null }),
    });
    setEditOpen(false);
    fetchNumbers();
  }

  async function handleToggleBan(sim: SimNumber) {
    await fetch(`/api/numbers/${sim.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBanned: !sim.isBanned }),
    });
    toast({
      title: sim.isBanned ? "SIM unbanned" : "SIM banned",
      description: sim.phoneNumber,
    });
    fetchNumbers();
  }

  const filterTabs: { label: string; value: FilterType; count?: number }[] = [
    { label: "All", value: "all", count: total },
    { label: "Unpaid", value: "unpaid" },
    { label: "Won", value: "won" },
    { label: "Not Started", value: "not_started" },
    { label: "Banned", value: "banned" },
  ];

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold gradient-text">SIM Numbers</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {total} total numbers
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2" id="add-sim-btn">
          <Plus className="h-4 w-4" />
          Add SIM
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="sim-search"
            placeholder="Search by number, name, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              id={`filter-${tab.value}`}
              onClick={() => setFilter(tab.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                filter === tab.value
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    filter === tab.value
                      ? "bg-white/20"
                      : "bg-secondary"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Numbers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 bg-card rounded-xl shimmer-bg" />
          ))}
        </div>
      ) : numbers.length === 0 ? (
        <div className="text-center py-16">
          <Smartphone className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
          <p className="text-muted-foreground">No SIM numbers found</p>
          <Button onClick={() => setAddOpen(true)} variant="ghost" className="mt-3 gap-2">
            <Plus className="h-4 w-4" /> Add first SIM
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {numbers.map((sim) => {
            const progressPct =
              sim.totalPrize > 0
                ? Math.min((sim.totalMyCut / sim.totalPrize) * 100, 100)
                : 0;
            const isSelected = selected.has(sim.id);

            return (
              <Card
                key={sim.id}
                className={`glass-card hover:-translate-y-0.5 transition-all duration-200 ${
                  sim.isBanned ? "opacity-60" : ""
                } ${isSelected ? "border-primary/50" : ""}`}
              >
                <CardContent className="p-4 space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`select-${sim.id}`}
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(sim.id)}
                      />
                      <div>
                        <Link href={`/numbers/${sim.id}`}>
                          <p className="text-sm font-semibold hover:text-primary transition-colors cursor-pointer">
                            {sim.phoneNumber}
                          </p>
                        </Link>
                        {sim.simName && (
                          <p className="text-xs text-muted-foreground">{sim.simName}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {sim.owner.name} · {sim.owner.sharePercentage}%
                        </p>
                      </div>
                    </div>
                    {getStatusBadge(sim)}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-secondary/40 rounded-lg p-2">
                      <p className="text-xs text-muted-foreground">Wins</p>
                      <p className="text-sm font-bold">{sim.totalWins}</p>
                    </div>
                    <div className="bg-secondary/40 rounded-lg p-2">
                      <p className="text-xs text-muted-foreground">Prize</p>
                      <p className="text-sm font-bold">
                        {formatCurrency(sim.totalPrize)}
                      </p>
                    </div>
                    <div className="bg-secondary/40 rounded-lg p-2">
                      <p className="text-xs text-muted-foreground">My Cut</p>
                      <p className="text-sm font-bold text-emerald-400">
                        {formatCurrency(sim.totalMyCut)}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>My cut ratio</span>
                      <span>{progressPct.toFixed(1)}%</span>
                    </div>
                    <Progress value={progressPct} className="h-1.5" />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 pt-1">
                    {!sim.isBanned && !sim.isOnCooldown && (
                      <Button
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        onClick={() => {
                          setWinSim(sim);
                          setWinOpen(true);
                        }}
                        id={`register-win-${sim.id}`}
                      >
                        <Trophy className="h-3 w-3 mr-1" />
                        Win
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 w-7 p-0"
                      onClick={() => {
                        setEditingId(sim.id);
                        setEditName(sim.simName || "");
                        setEditOpen(true);
                      }}
                      id={`edit-name-${sim.id}`}
                      title="Edit name"
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant={sim.isBanned ? "success" : "destructive"}
                      className="h-7 w-7 p-0"
                      onClick={() => handleToggleBan(sim)}
                      id={`toggle-ban-${sim.id}`}
                      title={sim.isBanned ? "Unban" : "Ban"}
                    >
                      {sim.isBanned ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Ban className="h-3 w-3" />
                      )}
                    </Button>
                  </div>

                  {sim.unpaidCount > 0 && (
                    <p className="text-xs text-amber-400">
                      ⚠ {sim.unpaidCount} unpaid win{sim.unpaidCount !== 1 ? "s" : ""}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add SIM Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              Add SIM Number
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddNumber} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-phone">Phone Number *</Label>
              <Input
                id="new-phone"
                placeholder="e.g. 0972328454"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-simname">SIM Name (optional)</Label>
              <Input
                id="new-simname"
                placeholder="e.g. Fast One, Backup..."
                value={newSimName}
                onChange={(e) => setNewSimName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-owner">Owner *</Label>
              <Select value={newOwnerId} onValueChange={setNewOwnerId}>
                <SelectTrigger id="new-owner">
                  <SelectValue placeholder="Select owner..." />
                </SelectTrigger>
                <SelectContent>
                  {owners.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name} ({o.sharePercentage}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addLoading || !newPhone || !newOwnerId}>
                {addLoading ? "Adding..." : "Add SIM"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Name Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit SIM Name</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditName} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-simname">SIM Name</Label>
              <Input
                id="edit-simname"
                placeholder="Enter a nickname for this SIM..."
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
        onSuccess={fetchNumbers}
      />
    </div>
  );
}
