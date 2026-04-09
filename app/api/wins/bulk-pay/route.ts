import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PrizeStatus } from "@prisma/client";

// POST /api/wins/bulk-pay - Bulk update wins to PAID status
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { winIds } = body;

    if (!Array.isArray(winIds) || winIds.length === 0) {
      return NextResponse.json({ error: "No win IDs provided" }, { status: 400 });
    }

    // Perform bulk update in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update all wins to PAID status
      const updateResult = await tx.win.updateMany({
        where: {
          id: { in: winIds },
          prizeStatus: { not: PrizeStatus.PAID }, // Only update non-paid wins
        },
        data: {
          prizeStatus: PrizeStatus.PAID,
        },
      });

      // Get all affected SIM IDs to recalculate totals
      const affectedWins = await tx.win.findMany({
        where: { id: { in: winIds } },
        select: { simNumberId: true },
      });

      const affectedSimIds = [...new Set(affectedWins.map(w => w.simNumberId))];

      // Recalculate totals for affected SIMs
      for (const simId of affectedSimIds) {
        const simWins = await tx.win.findMany({
          where: { simNumberId: simId },
        });

        const totalPrize = simWins.reduce((sum, w) => sum + w.prizeAmount, 0);
        const totalMyCut = simWins.reduce((sum, w) => sum + w.myCut, 0);

        await tx.simNumber.update({
          where: { id: simId },
          data: {
            totalPrize,
            totalMyCut,
          },
        });
      }

      return { updatedCount: updateResult.count };
    });

    return NextResponse.json({
      updatedCount: result.updatedCount,
      message: `Successfully marked ${result.updatedCount} wins as paid`,
    });
  } catch (error) {
    console.error("POST /api/wins/bulk-pay error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ 
      error: "Failed to bulk update payment status", 
      details: errorMessage 
    }, { status: 500 });
  }
}
