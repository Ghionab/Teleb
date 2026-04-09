import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PrizeStatus } from "@prisma/client";

// PATCH /api/wins/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { 
      isReceivedFromGame, 
      isPaidToMe, 
      actualReceivedAmount, 
      prizeStatus,
      prizeAmount,
      myCut,
      ownerAmount,
      winDatetime
    } = body;

    const existing = await prisma.win.findUnique({ 
      where: { id },
      include: { simNumber: true }
    });
    if (!existing) {
      return NextResponse.json({ error: "Win not found" }, { status: 404 });
    }

    const simId = existing.simNumberId;
    const sim = existing.simNumber;

    // Build update data
    const updateData: {
      isReceivedFromGame?: boolean;
      isPaidToMe?: boolean;
      actualReceivedAmount?: number | null;
      prizeStatus?: PrizeStatus;
      prizeAmount?: number;
      myCut?: number;
      ownerAmount?: number;
      winDatetime?: Date;
    } = {};

    // Handle win data edits (prizeAmount, myCut, ownerAmount, winDatetime)
    let prizeDelta = 0;
    let myCutDelta = 0;
    let newWinDate: Date | null = null;

    if (prizeAmount !== undefined) {
      const newPrize = parseFloat(prizeAmount);
      prizeDelta = newPrize - existing.prizeAmount;
      updateData.prizeAmount = newPrize;
    }
    if (myCut !== undefined) {
      const newMyCut = parseFloat(myCut);
      myCutDelta = newMyCut - existing.myCut;
      updateData.myCut = newMyCut;
    }
    if (ownerAmount !== undefined) {
      updateData.ownerAmount = parseFloat(ownerAmount);
    }
    if (winDatetime !== undefined) {
      newWinDate = new Date(winDatetime);
      updateData.winDatetime = newWinDate;
    }

    // Handle prizeStatus - sync with boolean flags
    if (prizeStatus !== undefined) {
      updateData.prizeStatus = prizeStatus as PrizeStatus;
      // Auto-sync boolean flags based on status
      if (prizeStatus === "PROCESSING") {
        updateData.isReceivedFromGame = false;
        updateData.isPaidToMe = false;
      } else if (prizeStatus === "UNPAID") {
        updateData.isReceivedFromGame = true;
        updateData.isPaidToMe = false;
      } else if (prizeStatus === "PAID") {
        updateData.isReceivedFromGame = true;
        updateData.isPaidToMe = true;
      }
    }

    // Handle individual boolean flags - update prizeStatus accordingly
    if (isReceivedFromGame !== undefined && prizeStatus === undefined) {
      updateData.isReceivedFromGame = isReceivedFromGame;
      // Update prizeStatus based on flags
      if (!isReceivedFromGame) {
        updateData.prizeStatus = PrizeStatus.PROCESSING;
      } else if (isReceivedFromGame && (isPaidToMe === undefined ? existing.isPaidToMe : isPaidToMe)) {
        updateData.prizeStatus = PrizeStatus.PAID;
      } else if (isReceivedFromGame) {
        updateData.prizeStatus = PrizeStatus.UNPAID;
      }
    }

    if (isPaidToMe !== undefined && prizeStatus === undefined) {
      updateData.isPaidToMe = isPaidToMe;
      // Update prizeStatus based on flags
      if (isPaidToMe) {
        updateData.prizeStatus = PrizeStatus.PAID;
        updateData.isReceivedFromGame = true;
      } else if (!isPaidToMe && (isReceivedFromGame === undefined ? existing.isReceivedFromGame : isReceivedFromGame)) {
        updateData.prizeStatus = PrizeStatus.UNPAID;
      } else if (!isPaidToMe) {
        updateData.prizeStatus = PrizeStatus.PROCESSING;
      }
    }

    if (actualReceivedAmount !== undefined) {
      updateData.actualReceivedAmount = actualReceivedAmount ? parseFloat(actualReceivedAmount) : null;
    }

    // Transaction: Update win and recalculate SIM totals if needed
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.win.update({
        where: { id },
        data: updateData,
        include: {
          simNumber: {
            select: { phoneNumber: true, simName: true },
          },
        },
      });

      // Recalculate SIM totals if prize or myCut changed
      if (prizeDelta !== 0 || myCutDelta !== 0 || newWinDate) {
        const simUpdateData: {
          totalPrize?: number;
          totalMyCut?: number;
          lastWinDate?: Date;
        } = {};

        if (prizeDelta !== 0) {
          simUpdateData.totalPrize = sim.totalPrize + prizeDelta;
        }
        if (myCutDelta !== 0) {
          simUpdateData.totalMyCut = sim.totalMyCut + myCutDelta;
        }
        // Always recalculate lastWinDate from actual latest win after date edit
        const actualLatestWin = await tx.win.findFirst({
          where: { simNumberId: simId },
          orderBy: { winDatetime: "desc" },
        });
        if (actualLatestWin) {
          simUpdateData.lastWinDate = actualLatestWin.winDatetime;
        } else {
          simUpdateData.lastWinDate = undefined; // No wins left
        }

        if (Object.keys(simUpdateData).length > 0) {
          await tx.simNumber.update({
            where: { id: simId },
            data: simUpdateData,
          });
        }
      }

      return updated;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("PATCH /api/wins/[id] error:", error);
    return NextResponse.json({ error: "Failed to update win" }, { status: 500 });
  }
}
