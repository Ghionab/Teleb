import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateRevenue } from "@/lib/utils";
import { PrizeStatus } from "@prisma/client";

// POST /api/wins/bulk-update-prize - Update prize amounts for multiple wins
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { winIds, prizeAmount } = body;

    if (!Array.isArray(winIds) || winIds.length === 0) {
      return NextResponse.json({ error: "No win IDs provided" }, { status: 400 });
    }

    if (!prizeAmount || typeof prizeAmount !== "number" || prizeAmount <= 0) {
      return NextResponse.json({ error: "Invalid prize amount" }, { status: 400 });
    }

    // Fetch all wins with their SIM details
    const wins = await prisma.win.findMany({
      where: { id: { in: winIds } },
      include: {
        simNumber: {
          include: {
            owner: true,
          },
        },
      },
    });

    if (wins.length === 0) {
      return NextResponse.json({ error: "No wins found" }, { status: 404 });
    }

    // Perform bulk updates in a transaction
    const results = await prisma.$transaction(async (tx) => {
      const updatedWins = [];

      for (const win of wins) {
        // Determine share percentage
        let sharePercentage = 20; // default
        if (win.simNumber.owner) {
          sharePercentage = win.simNumber.owner.sharePercentage;
        } else if (win.simNumber.customSharePercentage !== null) {
          sharePercentage = win.simNumber.customSharePercentage;
        }

        // Calculate revenue
        const { ownerAmount, myCut } = calculateRevenue(prizeAmount, sharePercentage);

        // Calculate deltas for SIM totals
        const prizeDelta = prizeAmount - win.prizeAmount;
        const myCutDelta = myCut - win.myCut;

        // Update the win
        const updatedWin = await tx.win.update({
          where: { id: win.id },
          data: {
            prizeAmount,
            ownerAmount,
            myCut,
          },
        });

        // Update SIM totals
        await tx.simNumber.update({
          where: { id: win.simNumberId },
          data: {
            totalPrize: { increment: prizeDelta },
            totalMyCut: { increment: myCutDelta },
          },
        });

        updatedWins.push(updatedWin);
      }

      return updatedWins;
    });

    return NextResponse.json({
      updatedCount: results.length,
      message: `Successfully updated ${results.length} wins`,
    });
  } catch (error) {
    console.error("POST /api/wins/bulk-update-prize error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ 
      error: "Failed to bulk update prizes", 
      details: errorMessage 
    }, { status: 500 });
  }
}
