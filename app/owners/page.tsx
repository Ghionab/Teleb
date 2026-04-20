"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Smartphone,
  Trophy,
  Wallet,
  ChevronRight,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { OwnerDetailModal } from "@/components/owners/OwnerDetailModal";
import { SimDetailModal } from "@/components/numbers/SimDetailModal";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface Owner {
  id: string;
  name: string;
  phone: string;
  sharePercentage: number;
  simCount: number;
  totalWins: number;
  totalPrize: number;
  totalMyCut: number;
  remainingMyCut: number;
}

export default function OwnersPage() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);

  // Add dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newShare, setNewShare] = useState("20");
  const [addLoading, setAddLoading] = useState(false);

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editShare, setEditShare] = useState("");

  // Detail modals
  const [ownerDetailOpen, setOwnerDetailOpen] = useState(false);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [simDetailOpen, setSimDetailOpen] = useState(false);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  async function fetchOwners() {
    setLoading(true);
    try {
      const res = await fetch("/api/owners");
      const data = await res.json();
      setOwners(Array.isArray(data) ? data : []);
    } catch {
      setOwners([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOwners();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName || !newPhone) return;
    setAddLoading(true);
    const res = await fetch("/api/owners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        phone: newPhone,
        sharePercentage: parseFloat(newShare) || 20,
      }),
    });
    const data = await res.json();
    setAddLoading(false);
    if (!res.ok) {
      toast({ title: "Error", description: data.error, variant: "destructive" });
      return;
    }
    toast({ title: "Owner added!", description: newName });
    setAddOpen(false);
    setNewName("");
    setNewPhone("");
    setNewShare("20");
    fetchOwners();
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOwner) return;
    const res = await fetch(`/api/owners/${editingOwner.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        phone: editPhone,
        sharePercentage: parseFloat(editShare) || 20,
      }),
    });
    if (!res.ok) {
      toast({ title: "Error updating owner", variant: "destructive" });
      return;
    }
    toast({ title: "Owner updated!" });
    setEditOpen(false);
    fetchOwners();
  }

  async function handleDelete(owner: Owner) {
    if (!confirm(`Delete owner "${owner.name}"? Their SIMs will become unassigned.`)) return;
    const res = await fetch(`/api/owners/${owner.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Cannot delete", description: data.error, variant: "destructive" });
      return;
    }
    toast({ title: "Owner deleted", description: data.message });
    fetchOwners();
  }

  function openOwnerDetail(ownerId: string) {
    setSelectedOwnerId(ownerId);
    setOwnerDetailOpen(true);
  }

  function openSimDetail(simId: string) {
    setSelectedSimId(simId);
    setSimDetailOpen(true);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold gradient-text">Owners</h1>
          <p className="text-muted-foreground text-xs mt-0.5">
            {owners.length} registered owner{owners.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Owner
        </Button>
      </div>

      {/* Owners List - Compact Layout */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : owners.length === 0 ? (
        <div className="text-center py-12">
          <Users className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-30" />
          <p className="text-sm text-muted-foreground">No owners yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {owners.map((owner) => (
            <Card
              key={owner.id}
              className="border-border/50 hover:border-border transition-colors cursor-pointer"
              onClick={() => openOwnerDetail(owner.id)}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
                    <span className="text-violet-400 font-semibold text-sm">
                      {owner.name.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{owner.name}</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {owner.sharePercentage}%
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {owner.phone}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Smartphone className="h-3 w-3" />
                        {owner.simCount} SIMs
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right shrink-0 hidden sm:block">
                    <div className="flex items-center gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Prize</p>
                        <p className="font-medium">{formatCurrency(owner.totalPrize)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Cut</p>
                        <p className="font-medium text-emerald-400">{formatCurrency(owner.totalMyCut)}</p>
                      </div>
                      {owner.remainingMyCut > 0 && (
                        <div className="flex items-center gap-1 text-amber-400">
                          <AlertCircle className="h-3 w-3" />
                          <span>{formatCurrency(owner.remainingMyCut)}</span>
                        </div>
                      )}
                    </div>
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
                      onClick={() => {
                        setEditingOwner(owner);
                        setEditName(owner.name);
                        setEditPhone(owner.phone);
                        setEditShare(String(owner.sharePercentage));
                        setEditOpen(true);
                      }}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(owner)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>

                {/* Mobile stats */}
                <div className="flex items-center gap-3 mt-2 pt-2 border-t border-border/50 sm:hidden">
                  <span className="text-xs text-muted-foreground">Prize: {formatCurrency(owner.totalPrize)}</span>
                  <span className="text-xs text-emerald-400">Cut: {formatCurrency(owner.totalMyCut)}</span>
                  {owner.remainingMyCut > 0 && (
                    <span className="text-xs text-amber-400">Remaining: {formatCurrency(owner.remainingMyCut)}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Owner Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-primary" />
              Add Owner
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Name *</Label>
              <Input
                placeholder="e.g. Abiye"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone *</Label>
              <Input
                placeholder="e.g. 0911234567"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                required
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Share Percentage (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={newShare}
                onChange={(e) => setNewShare(e.target.value)}
                className="h-9 text-sm"
              />
              <p className="text-[10px] text-muted-foreground">
                My cut = Owner's amount × this percentage
              </p>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={addLoading}>
                {addLoading ? "Adding..." : "Add Owner"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Owner Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Owner</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Share Percentage (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={editShare}
                onChange={(e) => setEditShare(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Owner Detail Modal */}
      <OwnerDetailModal
        ownerId={selectedOwnerId}
        open={ownerDetailOpen}
        onOpenChange={setOwnerDetailOpen}
        onSimClick={(simId) => {
          setOwnerDetailOpen(false);
          openSimDetail(simId);
        }}
      />

      {/* SIM Detail Modal */}
      <SimDetailModal
        simId={selectedSimId}
        open={simDetailOpen}
        onOpenChange={setSimDetailOpen}
        onEdit={() => {
          setSimDetailOpen(false);
          // Refresh owners after edit
          fetchOwners();
        }}
        onDelete={() => {
          setSimDetailOpen(false);
          fetchOwners();
        }}
      />
    </div>
  );
}
