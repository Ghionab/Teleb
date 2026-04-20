"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Plus,
  Smartphone,
  Edit2,
  Trash2,
  Ban,
  CheckCircle2,
  Trophy,
  Wallet,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { SimDetailModal } from "@/components/numbers/SimDetailModal";
import { formatCurrency, isOnCooldown, getDaysUntilReady } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

type FilterType = "all" | "unpaid" | "won" | "not_started" | "banned";
type PrizeStatus = "PROCESSING" | "UNPAID" | "PAID";

interface WinInfo {
  id: string;
  prizeAmount: number;
  myCut: number;
  winDatetime: string;
  prizeStatus: PrizeStatus;
}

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
  owner?: { id: string; name: string; sharePercentage: number } | null;
  customSharePercentage?: number | null;
  lastWin?: WinInfo | null;
  wins?: WinInfo[];
}

interface Owner {
  id: string;
  name: string;
  sharePercentage: number;
}
const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  PROCESSING: { label: "Processing", color: "text-amber-400", bg: "bg-amber-500/10" },
  UNPAID: { label: "Unpaid", color: "text-rose-400", bg: "bg-rose-500/10" },
  PAID: { label: "Paid", color: "text-emerald-400", bg: "bg-emerald-500/10" },
};

export default function NumbersPage() {
  const [numbers, setNumbers] = useState<SimNumber[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const debouncedSearch = useDebounce(search, 300);

  // Add SIM dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newSimName, setNewSimName] = useState("");
  const [newOwnerId, setNewOwnerId] = useState<string>("none");
  const [customShare, setCustomShare] = useState("20");
  const [hasWin, setHasWin] = useState(false);
  const [winPrizeAmount, setWinPrizeAmount] = useState("");
  const [winDate, setWinDate] = useState("");
  const [winTime, setWinTime] = useState("00:00");
  const [prizeStatus, setPrizeStatus] = useState<PrizeStatus>("PROCESSING");
  const [addLoading, setAddLoading] = useState(false);

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editingSim, setEditingSim] = useState<SimNumber | null>(null);
  const [editPhone, setEditPhone] = useState("");
  const [editName, setEditName] = useState("");
  const [editOwnerId, setEditOwnerId] = useState<string>("__none__");
  const [editCustomShare, setEditCustomShare] = useState("");
  const [editIsBanned, setEditIsBanned] = useState(false);
  const [editWinAction, setEditWinAction] = useState<"edit" | "create" | null>(null);
  const [editWinId, setEditWinId] = useState<string | null>(null);
  const [editWinPrizeAmount, setEditWinPrizeAmount] = useState("");
  const [editWinDate, setEditWinDate] = useState("");
  const [editWinTime, setEditWinTime] = useState("00:00");
  const [editPrizeStatus, setEditPrizeStatus] = useState<PrizeStatus>("PROCESSING");

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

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
      .then((o) => setOwners(Array.isArray(o) ? o : []))
      .catch(() => setOwners([]));
  }, []);

  async function handleAddNumber(e: React.FormEvent) {
    e.preventDefault();
    if (!newPhone) return;
    setAddLoading(true);

    const res = await fetch("/api/numbers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phoneNumber: newPhone,
        simName: newSimName || undefined,
        ownerId: newOwnerId === "none" ? null : newOwnerId,
        customSharePercentage: newOwnerId === "none" ? customShare : undefined,
        hasWin,
        winPrizeAmount: hasWin ? winPrizeAmount : undefined,
        winDate: hasWin ? winDate : undefined,
        winTime: hasWin ? winTime : undefined,
        prizeStatus: hasWin ? prizeStatus : undefined,
      }),
    });
    const data = await res.json();
    setAddLoading(false);

    if (!res.ok) {
      toast({ title: "Error", description: data.error + (data.details ? `: ${data.details}` : ""), variant: "destructive" });
      return;
    }

    toast({ title: "SIM added!", description: newPhone });
    setAddOpen(false);
    resetAddForm();
    fetchNumbers();
  }

  function resetAddForm() {
    setNewPhone("");
    setNewSimName("");
    setNewOwnerId("none");
    setCustomShare("20");
    setHasWin(false);
    setWinPrizeAmount("");
    setWinDate("");
    setWinTime("00:00");
    setPrizeStatus("PROCESSING");
  }

  // Helper function to calculate MyCut
  function calculateMyCut(prize: number, sharePercent: number): number {
    return prize * 0.75 * (sharePercent / 100);
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSim) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/numbers/${editingSim.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: editPhone,
          simName: editName || null,
          ownerId: editOwnerId === "__none__" ? null : editOwnerId,
          customSharePercentage: editOwnerId === "__none__" ? editCustomShare : undefined,
          isBanned: editIsBanned,
          // Include win data if editing or creating win
          ...(editWinAction && editWinPrizeAmount ? {
            winAction: editWinAction,
            winId: editWinId,
            winPrizeAmount: editWinPrizeAmount,
            winDate: editWinDate,
            winTime: editWinTime,
            prizeStatus: editPrizeStatus,
          } : {}),
        }),
      });

      if (res.ok) {
        toast({ 
          title: "SIM updated!", 
          description: editWinAction === "edit" ? "Win details updated" : editWinAction === "create" ? "New win registered" : undefined,
          variant: "success"
        });
        setEditOpen(false);
        fetchNumbers(); // Refresh list immediately
      } else {
        const errorData = await res.json();
        toast({ 
          title: "Error", 
          description: errorData.error || "Failed to update SIM", 
          variant: "destructive" 
        });
      }
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleBan(sim: SimNumber) {
    const res = await fetch(`/api/numbers/${sim.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBanned: !sim.isBanned }),
    });

    if (res.ok) {
      toast({
        title: sim.isBanned ? "SIM unbanned" : "SIM banned",
        description: sim.phoneNumber,
      });
      fetchNumbers();
    }
  }

  async function handleDelete(simId: string) {
    const res = await fetch(`/api/numbers/${simId}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "SIM deleted" });
      fetchNumbers();
    } else {
      toast({ title: "Error", description: "Failed to delete SIM", variant: "destructive" });
    }
  }

  function openEdit(sim: SimNumber) {
    setEditingSim(sim);
    setEditPhone(sim.phoneNumber);
    setEditName(sim.simName || "");
    setEditOwnerId(sim.owner?.id || "__none__");
    setEditCustomShare(sim.customSharePercentage?.toString() || "20");
    setEditIsBanned(sim.isBanned);
    // If SIM has wins, pre-fill win data for editing
    const latestWin = sim.wins?.[0];
    if (latestWin) {
      setEditWinAction("edit");
      setEditWinId(latestWin.id);
      setEditWinPrizeAmount(latestWin.prizeAmount.toString());
      setEditWinDate(new Date(latestWin.winDatetime).toISOString().split("T")[0]);
      setEditWinTime(new Date(latestWin.winDatetime).toTimeString().slice(0, 5));
      setEditPrizeStatus(latestWin.prizeStatus as PrizeStatus);
    } else {
      setEditWinAction(null);
      setEditWinId(null);
      setEditWinPrizeAmount("");
      setEditWinDate("");
      setEditWinTime("00:00");
      setEditPrizeStatus("PROCESSING");
    }
    setEditOpen(true);
  }

  function openDetail(simId: string) {
    setSelectedSimId(simId);
    setDetailOpen(true);
  }

  const filterTabs = [
    { label: "All", value: "all" as const, count: total },
    { label: "Unpaid", value: "unpaid" as const },
    { label: "Won", value: "won" as const },
    { label: "Not Started", value: "not_started" as const },
    { label: "Banned", value: "banned" as const },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">SIM Numbers</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            {total} total numbers
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add SIM
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by number, name, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                filter === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1 py-0.5 rounded-full ${
                  filter === tab.value ? "bg-white/20" : "bg-secondary"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Numbers List - Compact Layout */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : numbers.length === 0 ? (
        <div className="text-center py-12">
          <Smartphone className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-30" />
          <p className="text-sm text-muted-foreground">No SIM numbers found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {numbers.map((sim) => (
            <Card
              key={sim.id}
              className={`border-border/50 hover:border-border transition-colors cursor-pointer ${
                sim.isBanned ? "opacity-60" : ""
              }`}
              onClick={() => openDetail(sim.id)}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  {/* Status indicator */}
                  <div className="shrink-0">
                    {sim.isBanned ? (
                      <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
                        <Ban className="h-4 w-4 text-rose-400" />
                      </div>
                    ) : sim.totalWins === 0 ? (
                      <div className="h-8 w-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
                        <Smartphone className="h-4 w-4 text-sky-400" />
                      </div>
                    ) : sim.isOnCooldown ? (
                      <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                        <Trophy className="h-4 w-4 text-amber-400" />
                      </div>
                    ) : (
                      <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      </div>
                    )}
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{sim.phoneNumber}</span>
                      {sim.simName && (
                        <span className="text-xs text-muted-foreground truncate">
                          — {sim.simName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span>{sim.owner?.name || "Unassigned"}</span>
                      {sim.owner && <span>· {sim.owner.sharePercentage}%</span>}
                      {!sim.owner && sim.customSharePercentage && (
                        <span>· Custom {sim.customSharePercentage}%</span>
                      )}
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Trophy className="h-3 w-3" />
                        {sim.totalWins}
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right shrink-0">
                    {sim.lastWin ? (
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">{formatCurrency(sim.lastWin.prizeAmount)}</p>
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-xs text-emerald-400">
                            {formatCurrency(sim.lastWin.myCut)}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${statusConfig[sim.lastWin.prizeStatus]?.bg} ${statusConfig[sim.lastWin.prizeStatus]?.color}`}>
                            {statusConfig[sim.lastWin.prizeStatus]?.label}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">No wins</span>
                    )}
                  </div>

                  {/* Actions - stop propagation */}
                  <div 
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(sim)}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("Delete this SIM?")) handleDelete(sim.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add SIM Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Smartphone className="h-4 w-4 text-primary" />
              Add SIM Number
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddNumber} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-phone" className="text-xs">Phone Number *</Label>
              <Input
                id="new-phone"
                placeholder="e.g. 0972328454"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                required
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-simname" className="text-xs">SIM Name (optional)</Label>
              <Input
                id="new-simname"
                placeholder="e.g. Fast One..."
                value={newSimName}
                onChange={(e) => setNewSimName(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Owner</Label>
              <Select value={newOwnerId} onValueChange={setNewOwnerId}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Select owner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (Unassigned)</SelectItem>
                  {owners.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name} ({o.sharePercentage}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!newOwnerId || newOwnerId === "none" ? (
              <div className="space-y-1.5">
                <Label htmlFor="custom-share" className="text-xs">Custom Share %</Label>
                <Input
                  id="custom-share"
                  type="number"
                  min="0"
                  max="100"
                  value={customShare}
                  onChange={(e) => setCustomShare(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            ) : null}

            {/* Win Registration */}
            <div className="pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="has-win"
                  checked={hasWin}
                  onCheckedChange={(checked) => setHasWin(!!checked)}
                />
                <Label htmlFor="has-win" className="text-xs font-medium cursor-pointer">
                  Register a win for this SIM
                </Label>
              </div>
            </div>

            {hasWin && (
              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="win-prize" className="text-xs">Prize Amount</Label>
                  <Input
                    id="win-prize"
                    type="number"
                    placeholder="0"
                    value={winPrizeAmount}
                    onChange={(e) => setWinPrizeAmount(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="win-date" className="text-xs">Win Date</Label>
                    <Input
                      id="win-date"
                      type="date"
                      value={winDate}
                      onChange={(e) => setWinDate(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="win-time" className="text-xs">Win Time</Label>
                    <Input
                      id="win-time"
                      type="time"
                      value={winTime}
                      onChange={(e) => setWinTime(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Prize Status</Label>
                  <Select value={prizeStatus} onValueChange={(v) => setPrizeStatus(v as PrizeStatus)}>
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
              </div>
            )}

            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={addLoading || !newPhone}>
                {addLoading ? "Adding..." : "Add SIM"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit SIM Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">Edit SIM</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSave} className="space-y-3">
            {/* Phone Number - Now Editable */}
            <div className="space-y-1.5">
              <Label className="text-xs">Phone Number</Label>
              <Input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Phone number..."
                className="h-9 text-sm"
              />
            </div>

            {/* SIM Name */}
            <div className="space-y-1.5">
              <Label className="text-xs">SIM Name</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="SIM nickname..."
                className="h-9 text-sm"
              />
            </div>

            {/* Owner */}
            <div className="space-y-1.5">
              <Label className="text-xs">Owner</Label>
              <Select value={editOwnerId} onValueChange={setEditOwnerId}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Select owner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None (Unassigned)</SelectItem>
                  {owners.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name} ({o.sharePercentage}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom Share % - Only when no owner */}
            {editOwnerId === "__none__" && (
              <div className="space-y-1.5">
                <Label className="text-xs">Custom Share % *</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={editCustomShare}
                  onChange={(e) => setEditCustomShare(e.target.value)}
                  className="h-9 text-sm"
                />
                <p className="text-[10px] text-muted-foreground">Required for calculating My Cut</p>
              </div>
            )}

            {/* Ban Status */}
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="edit-is-banned"
                checked={editIsBanned}
                onCheckedChange={(checked) => setEditIsBanned(!!checked)}
              />
              <Label htmlFor="edit-is-banned" className="text-xs font-medium cursor-pointer">
                Banned (cannot play)
              </Label>
            </div>

            {/* Win Toggle - Dynamic */}
            <div className="pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="edit-has-win"
                    checked={editWinAction !== null}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        // Determine if we're editing existing or creating new
                        const latestWin = editingSim?.wins?.[0];
                        if (latestWin) {
                          setEditWinAction("edit");
                          setEditWinId(latestWin.id);
                          setEditWinPrizeAmount(latestWin.prizeAmount.toString());
                          setEditWinDate(new Date(latestWin.winDatetime).toISOString().split("T")[0]);
                          setEditWinTime(new Date(latestWin.winDatetime).toTimeString().slice(0, 5));
                          setEditPrizeStatus(latestWin.prizeStatus as PrizeStatus);
                        } else {
                          setEditWinAction("create");
                          setEditWinId(null);
                          setEditWinPrizeAmount("");
                          setEditWinDate(new Date().toISOString().split("T")[0]);
                          setEditWinTime(new Date().toTimeString().slice(0, 5));
                          setEditPrizeStatus("PROCESSING");
                        }
                      } else {
                        setEditWinAction(null);
                        setEditWinId(null);
                      }
                    }}
                  />
                  <Label htmlFor="edit-has-win" className="text-xs font-medium cursor-pointer">
                    {editingSim?.wins?.[0] ? "Edit Current Win" : "Register New Win"}
                  </Label>
                </div>
                {editWinAction === "edit" && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">
                    Editing
                  </span>
                )}
                {editWinAction === "create" && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                    New
                  </span>
                )}
              </div>
            </div>

            {/* Win Fields - Only shown when toggle is ON */}
            {editWinAction !== null && (
              <div className="space-y-3 pt-2 border-t border-border/50">
                <div className="space-y-1.5">
                  <Label className="text-xs">Prize Amount</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={editWinPrizeAmount}
                    onChange={(e) => setEditWinPrizeAmount(e.target.value)}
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
                  <Select value={editPrizeStatus} onValueChange={(v) => setEditPrizeStatus(v as PrizeStatus)}>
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

                {/* Real-time MyCut Preview */}
                {(() => {
                  const prize = parseFloat(editWinPrizeAmount) || 0;
                  const sharePercent = editOwnerId === "__none__" 
                    ? (parseFloat(editCustomShare) || 20)
                    : (owners.find(o => o.id === editOwnerId)?.sharePercentage ?? 20);
                  const myCut = calculateMyCut(prize, sharePercent);
                  
                  return prize > 0 ? (
                    <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">My Cut Preview:</span>
                        <span className="font-semibold text-emerald-400">
                          {formatCurrency(myCut)} ETB ({sharePercent}%)
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Calculation: {formatCurrency(prize)} × 0.75 × {sharePercent}%
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>
            )}

            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SIM Detail Modal */}
      <SimDetailModal
        simId={selectedSimId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(sim) => {
          setDetailOpen(false);
          openEdit(sim);
        }}
        onDelete={(id) => {
          handleDelete(id);
          setDetailOpen(false);
        }}
        onBanToggle={(sim) => {
          handleToggleBan(sim);
        }}
      />
    </div>
  );
}
