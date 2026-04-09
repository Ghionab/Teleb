import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/wins/yesterday - Get all wins from yesterday (previous calendar day)
export async function GET() {
  try {
    // Get yesterday's date range
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    
    const yesterdayEnd = new Date(yesterday);
    yesterdayEnd.setHours(23, 59, 59, 999);

    const wins = await prisma.win.findMany({
      where: {
        winDatetime: {
          gte: yesterday,
          lte: yesterdayEnd,
        },
      },
      orderBy: { winDatetime: "desc" },
      include: {
        simNumber: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                sharePercentage: true,
              },
            },
          },
        },
      },
    });

    // Transform to include share percentage info
    const transformedWins = wins.map((win) => ({
      id: win.simNumberId,
      winId: win.id,
      prizeAmount: win.prizeAmount,
      ownerAmount: win.ownerAmount,
      myCut: win.myCut,
      winDatetime: win.winDatetime,
      prizeStatus: win.prizeStatus,
      simNumber: {
        id: win.simNumber.id,
        phoneNumber: win.simNumber.phoneNumber,
        simName: win.simNumber.simName,
        owner: win.simNumber.owner,
        customSharePercentage: win.simNumber.customSharePercentage,
      },
    }));

    return NextResponse.json({ wins: transformedWins });
  } catch (error) {
    console.error("GET /api/wins/yesterday error:", error);
    return NextResponse.json({ error: "Failed to fetch yesterday's wins" }, { status: 500 });
  }
}
