import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/dashboard
export async function GET(request: NextRequest) {
  try {
    const [
      totalNumbers,
      totalWins,
      myCutSum,
      owedToAdmin,
      checkingWins,
      recentWins,
      topNumbers,
    ] = await Promise.all([
      // Total SIM numbers
      prisma.simNumber.count({ where: { isBanned: false } }),

      // Total wins
      prisma.win.count(),

      // Total earned (sum of myCut)
      prisma.win.aggregate({
        _sum: { myCut: true },
      }),

      // I owe admin (myCut where isPaidToMe = false)
      prisma.win.aggregate({
        where: { isPaidToMe: false },
        _sum: { myCut: true },
      }),

      // Checking: wins not yet confirmed received from game
      prisma.win.count({ where: { isReceivedFromGame: false } }),

      // Recent wins
      prisma.win.findMany({
        take: 5,
        orderBy: { winDatetime: "desc" },
        include: {
          simNumber: {
            select: { phoneNumber: true, simName: true },
          },
        },
      }),

      // Top performing numbers
      prisma.simNumber.findMany({
        where: { totalWins: { gt: 0 } },
        orderBy: { totalPrize: "desc" },
        take: 5,
        select: {
          id: true,
          phoneNumber: true,
          simName: true,
          totalWins: true,
          totalPrize: true,
          totalMyCut: true,
        },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalNumbers,
        totalWins,
        totalEarned: myCutSum._sum.myCut || 0,
        iOweAdmin: owedToAdmin._sum.myCut || 0,
        checkingCount: checkingWins,
      },
      recentWins,
      topNumbers,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
