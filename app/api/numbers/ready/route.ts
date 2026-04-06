import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/numbers/ready
// Returns all SIM numbers whose cooldown has expired (lastWinDate + 7 days <= now)
// Also includes numbers that have never won
export async function GET(request: NextRequest) {
  try {
    const now = new Date();
    const cooldownCutoff = new Date(now);
    cooldownCutoff.setDate(cooldownCutoff.getDate() - 7);

    const readyNumbers = await prisma.simNumber.findMany({
      where: {
        isBanned: false,
        OR: [
          { lastWinDate: null }, // Never won — eligible
          { lastWinDate: { lte: cooldownCutoff } }, // Cooldown passed
        ],
      },
      include: {
        owner: {
          select: { id: true, name: true, sharePercentage: true },
        },
        wins: {
          orderBy: { winDatetime: "desc" },
          take: 1,
          select: { winDatetime: true, prizeAmount: true },
        },
      },
      orderBy: { lastWinDate: "asc" },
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
