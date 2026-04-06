"use client";

import { useState, useEffect } from "react";
import { Trophy, Calculator, Clock, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

interface SimOption {
  id: string;
  phoneNumber: string;
  simName?: string | null;
  owner: { name: string; sharePercentage: number };
}

interface RegisterWinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedSim?: SimOption | null;
  onSuccess?: () => void;
}

export function RegisterWinDialog({
  open,
  onOpenChange,
  preselectedSim,
  onSuccess,
}: RegisterWinDialogProps) {
  const [sims, setSims] = useState<SimOption[]>([]);
  const [selectedSimId, setSelectedSimId] = useState<string>("");
  const [prizeAmount, setPrizeAmount] = useState("");
  const [actualReceived, setActualReceived] = useState("");
  const [winDatetime, setWinDatetime] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSims, setLoadingSims] = useState(false);
  const [error, setError] = useState("");

  // Calculated values
  const selectedSim = preselectedSim || sims.find((s) => s.id === selectedSimId);
  const prize = parseFloat(prizeAmount) || 0;
  const ownerAmount = prize * 0.75;
  const myCut = selectedSim
    ? ownerAmount * (selectedSim.owner.sharePercentage / 100)
    : 0;

  useEffect(() => {
    if (open) {
      setError("");
      // Set default win datetime to now
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      setWinDatetime(now.toISOString().slice(0, 16));

      if (!preselectedSim) {
        fetchReadySims();
      } else {
        setSelectedSimId(preselectedSim.id);
      }
    }
  }, [open, preselectedSim]);

  async function fetchReadySims() {
    setLoadingSims(true);
    try {
      const res = await fetch("/api/numbers/ready");
      const data = await res.json();
      setSims(data.numbers || []);
    } catch {
      setSims([]);
    } finally {
      setLoadingSims(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const simId = preselectedSim ? preselectedSim.id : selectedSimId;
    if (!simId || !prizeAmount) {
      setError("Please select a SIM and enter a prize amount.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/wins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simNumberId: simId,
          prizeAmount: parseFloat(prizeAmount),
          winDatetime,
          actualReceivedAmount: actualReceived ? parseFloat(actualReceived) : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to register win.");
        return;
      }

      toast({
        title: "Win registered! 🏆",
        description: `Prize: ${formatCurrency(prize)} ETB — My Cut: ${formatCurrency(myCut)} ETB`,
        variant: "success",
      });

      // Reset form
      setPrizeAmount("");
      setActualReceived("");
      setSelectedSimId("");
      onOpenChange(false);
      onSuccess?.();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            Register Win
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* SIM Selection */}
          {!preselectedSim ? (
            <div className="space-y-2">
              <Label htmlFor="sim-select">SIM Number</Label>
              <Select
                value={selectedSimId}
                onValueChange={setSelectedSimId}
                disabled={loadingSims}
              >
                <SelectTrigger id="sim-select">
                  <SelectValue
                    placeholder={
                      loadingSims ? "Loading ready SIMs..." : "Select a SIM number"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {sims.map((sim) => (
                    <SelectItem key={sim.id} value={sim.id}>
                      {sim.phoneNumber}
                      {sim.simName ? ` — ${sim.simName}` : ""}
                      {" "}
                      <span className="text-muted-foreground">
                        ({sim.owner.name})
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="rounded-xl bg-secondary p-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Trophy className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">{preselectedSim.phoneNumber}</p>
                {preselectedSim.simName && (
                  <p className="text-xs text-muted-foreground">{preselectedSim.simName}</p>
                )}
              </div>
            </div>
          )}

          {/* Prize Amount */}
          <div className="space-y-2">
            <Label htmlFor="prize-amount">Prize Amount (ETB)</Label>
            <Input
              id="prize-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="Enter prize amount..."
              value={prizeAmount}
              onChange={(e) => setPrizeAmount(e.target.value)}
            />
          </div>

          {/* Win Date */}
          <div className="space-y-2">
            <Label htmlFor="win-datetime">
              <Clock className="h-3.5 w-3.5 inline mr-1" />
              Win Date & Time
            </Label>
            <Input
              id="win-datetime"
              type="datetime-local"
              value={winDatetime}
              onChange={(e) => setWinDatetime(e.target.value)}
            />
          </div>

          {/* Actual Received (optional) */}
          <div className="space-y-2">
            <Label htmlFor="actual-received">
              Actual Received Amount (optional)
            </Label>
            <Input
              id="actual-received"
              type="number"
              step="0.01"
              min="0"
              placeholder="If different from prize..."
              value={actualReceived}
              onChange={(e) => setActualReceived(e.target.value)}
            />
          </div>

          {/* Revenue Preview */}
          {prize > 0 && (
            <div className="rounded-xl bg-secondary/60 border border-border p-4 space-y-2">
              <div className="flex items-center gap-2 mb-3">
                <Calculator className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Revenue Breakdown</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Prize Amount</span>
                <span className="font-medium">{formatCurrency(prize)} ETB</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Owner Gets (75%)</span>
                <span className="font-medium text-amber-400">
                  {formatCurrency(ownerAmount)} ETB
                </span>
              </div>
              <div className="flex justify-between text-sm border-t border-border pt-2">
                <span className="text-muted-foreground">
                  My Cut ({selectedSim?.owner.sharePercentage ?? 20}% of owner)
                </span>
                <span className="font-semibold text-emerald-400">
                  {formatCurrency(myCut)} ETB
                </span>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-destructive/10 border border-destructive/30 p-3">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Registering..." : "Register Win"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
