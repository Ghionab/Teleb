import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/dashboard
export async function GET(request: NextRequest) {
  try {
    const [
      totalNumbers,
      totalWins,
      myCutSum,
      // Calculate outstanding amount (PROCESSING + UNPAID status)
      outstandingAmount,
      // Count by prize status
      processingCount,
      unpaidCount,
      paidCount,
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

      // Outstanding amount (myCut where prizeStatus is PROCESSING or UNPAID)
      prisma.win.aggregate({
        where: { 
          prizeStatus: { in: ["PROCESSING", "UNPAID"] }
        },
        _sum: { myCut: true },
      }),

      // Processing wins count
      prisma.win.count({ where: { prizeStatus: "PROCESSING" } }),

      // Unpaid wins count
      prisma.win.count({ where: { prizeStatus: "UNPAID" } }),

      // Paid wins count
      prisma.win.count({ where: { prizeStatus: "PAID" } }),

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
        outstandingAmount: outstandingAmount._sum.myCut || 0,
        processingCount,
        unpaidCount,
        paidCount,
      },
      recentWins,
      topNumbers,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    // Return detailed error for debugging
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ 
      error: "Failed to fetch dashboard data", 
      details: errorMessage 
    }, { status: 500 });
  }
}
