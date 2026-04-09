import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/numbers/ready
// Returns all SIM numbers whose cooldown has expired (calculated dynamically from wins)
// Also includes numbers that have never won
export async function GET(request: NextRequest) {
  try {
    // Get all non-banned SIMs with their wins
    const allNumbers = await prisma.simNumber.findMany({
      where: {
        isBanned: false,
      },
      include: {
        owner: {
          select: { id: true, name: true, sharePercentage: true },
        },
        wins: {
          orderBy: { winDatetime: "desc" },
          select: { winDatetime: true, prizeAmount: true },
        },
      },
    });

    // Calculate today at midnight for calendar-day comparison
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Filter to only ready SIMs (dynamically calculated from actual wins)
    const readyNumbers = allNumbers.filter((sim) => {
      const latestWin = sim.wins[0];
      
      // Never won = ready
      if (!latestWin) return true;
      
      // Calculate days since last win (calendar days)
      const lastWinDate = new Date(latestWin.winDatetime);
      lastWinDate.setHours(0, 0, 0, 0);
      
      const diffMs = today.getTime() - lastWinDate.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      // Ready if 7+ days have passed
      return diffDays >= 7;
    });

    // Sort by last win date (oldest first, then never-won)
    readyNumbers.sort((a, b) => {
      const dateA = a.wins[0]?.winDatetime ? new Date(a.wins[0].winDatetime).getTime() : 0;
      const dateB = b.wins[0]?.winDatetime ? new Date(b.wins[0].winDatetime).getTime() : 0;
      return dateA - dateB;
    });

    return NextResponse.json({
      count: readyNumbers.length,
      numbers: readyNumbers,
    });
  } catch (error) {
    console.error("GET /api/numbers/ready error:", error);
    return NextResponse.json({ error: "Failed to fetch ready numbers" }, { status: 500 });
  }
}
