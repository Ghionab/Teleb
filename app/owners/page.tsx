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
  createdAt: string;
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

  async function fetchOwners() {
    setLoading(true);
    try {
      const res = await fetch("/api/owners");
      const data = await res.json();
      setOwners(data);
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
    toast({ title: "Owner added!", description: newName, variant: "success" });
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
    toast({ title: "Owner updated!", variant: "success" });
    setEditOpen(false);
    fetchOwners();
  }

  async function handleDelete(owner: Owner) {
    if (!confirm(`Delete owner "${owner.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/owners/${owner.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Cannot delete", description: data.error, variant: "destructive" });
      return;
    }
    toast({ title: "Owner deleted", variant: "success" });
    fetchOwners();
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Owners</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {owners.length} registered owner{owners.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2" id="add-owner-btn">
          <Plus className="h-4 w-4" />
          Add Owner
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-card rounded-xl shimmer-bg" />
          ))}
        </div>
      ) : owners.length === 0 ? (
        <div className="text-center py-16">
          <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
          <p className="text-muted-foreground">No owners yet</p>
          <Button onClick={() => setAddOpen(true)} variant="ghost" className="mt-3 gap-2">
            <Plus className="h-4 w-4" /> Add first owner
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {owners.map((owner) => (
            <Card key={owner.id} className="glass-card hover:-translate-y-0.5 transition-all duration-200">
              <CardContent className="p-5 space-y-4">
                {/* Owner header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-400 font-bold text-sm shrink-0">
                      {owner.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold">{owner.name}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{owner.phone}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditingOwner(owner);
                        setEditName(owner.name);
                        setEditPhone(owner.phone);
                        setEditShare(String(owner.sharePercentage));
                        setEditOpen(true);
                      }}
                      id={`edit-owner-${owner.id}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 hover:text-red-400"
                      onClick={() => handleDelete(owner)}
                      id={`delete-owner-${owner.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Share badge */}
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs font-medium border border-primary/30">
                    {owner.sharePercentage}% share
                  </span>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-secondary/40 rounded-lg p-2">
                    <Smartphone className="h-3.5 w-3.5 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">SIMs</p>
                    <p className="text-sm font-bold">{owner.simCount}</p>
                  </div>
                  <div className="bg-secondary/40 rounded-lg p-2">
                    <Trophy className="h-3.5 w-3.5 mx-auto mb-1 text-amber-400" />
                    <p className="text-xs text-muted-foreground">Wins</p>
                    <p className="text-sm font-bold">{owner.totalWins}</p>
                  </div>
                  <div className="bg-secondary/40 rounded-lg p-2">
                    <Wallet className="h-3.5 w-3.5 mx-auto mb-1 text-emerald-400" />
                    <p className="text-xs text-muted-foreground">My Cut</p>
                    <p className="text-sm font-bold text-emerald-400">
                      {formatCurrency(owner.totalMyCut)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Owner Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Add Owner
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="owner-name">Name *</Label>
              <Input
                id="owner-name"
                placeholder="e.g. Abiye"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="owner-phone">Phone *</Label>
              <Input
                id="owner-phone"
                placeholder="e.g. 0911234567"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="owner-share">Share Percentage (%)</Label>
              <Input
                id="owner-share"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={newShare}
                onChange={(e) => setNewShare(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                My cut = Owner's amount × this percentage
              </p>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addLoading}>
                {addLoading ? "Adding..." : "Add Owner"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Owner Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Owner</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-owner-name">Name</Label>
              <Input
                id="edit-owner-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-owner-phone">Phone</Label>
              <Input
                id="edit-owner-phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-owner-share">Share Percentage (%)</Label>
              <Input
                id="edit-owner-share"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={editShare}
                onChange={(e) => setEditShare(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
