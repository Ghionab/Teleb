import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const COOLDOWN_DAYS = 7;

// Get the ready date based on calendar days (not hours)
// Example: Win on Monday 10 PM → Ready next Monday 00:00 AM
export function getCooldownReadyDate(lastWinDate: Date): Date {
  const readyDate = new Date(lastWinDate);
  readyDate.setDate(readyDate.getDate() + COOLDOWN_DAYS);
  // Reset to start of day for calendar-day comparison
  readyDate.setHours(0, 0, 0, 0);
  return readyDate;
}

// Check if SIM is on cooldown using calendar days
// Logic: Today - LastWinDate < 7 days (comparing calendar dates)
export function isOnCooldown(lastWinDate: Date | null): boolean {
  if (!lastWinDate) return false;
  
  // Get today's date (reset to start of day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get last win date (reset to start of day)
  const winDate = new Date(lastWinDate);
  winDate.setHours(0, 0, 0, 0);
  
  // Calculate difference in calendar days
  const diffMs = today.getTime() - winDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  // On cooldown if less than 7 days have passed
  return diffDays < COOLDOWN_DAYS;
}

// Check if SIM will be ready tomorrow (cooldown at exactly 6 days)
export function isReadyTomorrow(lastWinDate: Date | null): boolean {
  if (!lastWinDate) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const winDate = new Date(lastWinDate);
  winDate.setHours(0, 0, 0, 0);
  
  const diffMs = today.getTime() - winDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  // Ready tomorrow if exactly 6 days have passed
  return diffDays === COOLDOWN_DAYS - 1;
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
