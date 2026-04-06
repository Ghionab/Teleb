import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const COOLDOWN_DAYS = 7;

export function getCooldownReadyDate(lastWinDate: Date): Date {
  const readyDate = new Date(lastWinDate);
  readyDate.setDate(readyDate.getDate() + COOLDOWN_DAYS);
  return readyDate;
}

export function isOnCooldown(lastWinDate: Date | null): boolean {
  if (!lastWinDate) return false;
  const readyDate = getCooldownReadyDate(lastWinDate);
  return new Date() < readyDate;
}

export function calculateRevenue(prizeAmount: number, sharePercentage: number) {
  const ownerAmount = prizeAmount * 0.75;
  const myCut = ownerAmount * (sharePercentage / 100);
  return { ownerAmount, myCut };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string | null): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function getDaysAgo(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}

export function getDaysUntilReady(lastWinDate: Date | string | null): number {
  if (!lastWinDate) return 0;
  const readyDate = getCooldownReadyDate(new Date(lastWinDate));
  const diffMs = readyDate.getTime() - new Date().getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
