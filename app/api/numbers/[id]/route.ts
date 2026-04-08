import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateRevenue, isOnCooldown } from "@/lib/utils";
import { PrizeStatus } from "@prisma/client";

// GET /api/numbers/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const number = await prisma.simNumber.findUnique({
      where: { id },
      include: {
        owner: true,
        wins: {
          orderBy: { winDatetime: "desc" },
        },
      },
    });

    if (!number) {
      return NextResponse.json({ error: "Number not found" }, { status: 404 });
    }

    // Calculate computed fields
    const isOnCooldownValue = isOnCooldown(number.lastWinDate);
    const unpaidCount = number.wins.filter(w => w.prizeStatus !== PrizeStatus.PAID).length;

    return NextResponse.json({
      ...number,
      isOnCooldown: isOnCooldownValue,
      unpaidCount,
    });
  } catch (error) {
    console.error("GET /api/numbers/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch number" }, { status: 500 });
  }
}

// PATCH /api/numbers/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { 
      phoneNumber, 
      simName, 
      isBanned, 
      ownerId, 
      customSharePercentage, 
      winAction, // 'edit' | 'create' | undefined
      winId, // ID of win to edit (if winAction === 'edit')
      winPrizeAmount, 
      winDate, 
      winTime, 
      prizeStatus 
    } = body;

    const existing = await prisma.simNumber.findUnique({
      where: { id },
      include: { owner: true, wins: { orderBy: { winDatetime: "desc" } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Number not found" }, { status: 404 });
    }

    // Get the latest win for potential editing
    const latestWin = existing.wins?.[0];

    // Build SIM update data
    const simUpdateData: {
      phoneNumber?: string;
      simName?: string | null;
      isBanned?: boolean;
      ownerId?: string | null;
      customSharePercentage?: number | null;
      totalWins?: number;
      totalPrize?: number;
      totalMyCut?: number;
      lastWinDate?: Date;
    } = {};

    // Handle phone number update with duplicate check
    if (phoneNumber !== undefined && phoneNumber !== existing.phoneNumber) {
      const duplicate = await prisma.simNumber.findFirst({
        where: { phoneNumber, id: { not: id } },
      });
      if (duplicate) {
        return NextResponse.json({ error: "Phone number already exists" }, { status: 409 });
      }
      simUpdateData.phoneNumber = phoneNumber;
    }

    if (simName !== undefined) {
      simUpdateData.simName = simName || null;
    }
    if (isBanned !== undefined) {
      simUpdateData.isBanned = isBanned;
    }
    if (ownerId !== undefined) {
      simUpdateData.ownerId = ownerId || null;
      // If setting owner, clear custom share percentage
      // If clearing owner, set custom share percentage
      if (ownerId) {
        simUpdateData.customSharePercentage = null;
      } else if (customSharePercentage !== undefined) {
        simUpdateData.customSharePercentage = parseFloat(customSharePercentage);
      }
    }

    // Determine share percentage for win calculation
    let sharePercentage = 20; // default
    if (ownerId !== undefined) {
      if (ownerId) {
        const owner = await prisma.owner.findUnique({ where: { id: ownerId } });
        if (owner) sharePercentage = owner.sharePercentage;
      } else if (customSharePercentage !== undefined) {
        sharePercentage = parseFloat(customSharePercentage);
      }
    } else if (existing.owner) {
      sharePercentage = existing.owner.sharePercentage;
    } else if (existing.customSharePercentage !== null) {
      sharePercentage = existing.customSharePercentage;
    }

    // Handle win operations
    let winOperation: { type: 'create' | 'update' | null; data?: any; winId?: string } = { type: null };
    let prizeDelta = 0;
    let myCutDelta = 0;
    let newWinDate: Date | null = null;

    if (winAction === 'edit' && winPrizeAmount && latestWin) {
      // EDIT EXISTING WIN
      const newPrize = parseFloat(winPrizeAmount);
      const oldPrize = latestWin.prizeAmount;
      const oldMyCut = latestWin.myCut;
      
      const { ownerAmount, myCut: newMyCut } = calculateRevenue(newPrize, sharePercentage);
      
      // Calculate deltas for SIM totals
      prizeDelta = newPrize - oldPrize;
      myCutDelta = newMyCut - oldMyCut;

      // Build win datetime
      let winDateTime: Date;
      if (winDate) {
        const datePart = new Date(winDate);
        if (winTime) {
          const [hours, minutes] = winTime.split(":") as [string, string];
          datePart.setHours(parseInt(hours), parseInt(minutes));
        } else {
          datePart.setHours(0, 0, 0, 0);
        }
        winDateTime = datePart;
      } else {
        winDateTime = latestWin.winDatetime;
      }
      newWinDate = winDateTime;

      winOperation = {
        type: 'update',
        winId: winId || latestWin.id,
        data: {
          prizeAmount: newPrize,
          ownerAmount,
          myCut: newMyCut,
          winDatetime: winDateTime,
          prizeStatus: (prizeStatus as PrizeStatus) || latestWin.prizeStatus,
        },
      };

      // Update SIM totals
      simUpdateData.totalPrize = existing.totalPrize + prizeDelta;
      simUpdateData.totalMyCut = existing.totalMyCut + myCutDelta;
      if (newWinDate && (!existing.lastWinDate || newWinDate >= existing.lastWinDate)) {
        simUpdateData.lastWinDate = newWinDate;
      }

    } else if (winAction === 'create' && winPrizeAmount) {
      // CREATE NEW WIN
      const prize = parseFloat(winPrizeAmount);
      const { ownerAmount, myCut } = calculateRevenue(prize, sharePercentage);

      // Build win datetime
      let winDateTime: Date;
      if (winDate) {
        const datePart = new Date(winDate);
        if (winTime) {
          const [hours, minutes] = winTime.split(":") as [string, string];
          datePart.setHours(parseInt(hours), parseInt(minutes));
        } else {
          datePart.setHours(0, 0, 0, 0);
        }
        winDateTime = datePart;
      } else {
        winDateTime = new Date();
        winDateTime.setHours(0, 0, 0, 0);
      }

      winOperation = {
        type: 'create',
        data: {
          prizeAmount: prize,
          ownerAmount,
          myCut,
          winDatetime: winDateTime,
          prizeStatus: (prizeStatus as PrizeStatus) || PrizeStatus.PROCESSING,
        },
      };

      // Update SIM totals for new win
      simUpdateData.totalWins = existing.totalWins + 1;
      simUpdateData.totalPrize = existing.totalPrize + prize;
      simUpdateData.totalMyCut = existing.totalMyCut + myCut;
      simUpdateData.lastWinDate = winDateTime;
    }

    // Transaction: Update SIM and optionally create/update win
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.simNumber.update({
        where: { id },
        data: simUpdateData,
        include: { owner: true },
      });

      if (winOperation.type === 'create' && winOperation.data) {
        await tx.win.create({
          data: {
            simNumberId: id,
            ...winOperation.data,
          },
        });
      } else if (winOperation.type === 'update' && winOperation.data && winOperation.winId) {
        await tx.win.update({
          where: { id: winOperation.winId },
          data: winOperation.data,
        });
      }

      return updated;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("PATCH /api/numbers/[id] error:", error);
    return NextResponse.json({ error: "Failed to update number" }, { status: 500 });
  }
}

// DELETE /api/numbers/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.simNumber.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Number not found" }, { status: 404 });
    }

    // Delete all associated wins first, then delete the SIM
    await prisma.$transaction([
      prisma.win.deleteMany({ where: { simNumberId: id } }),
      prisma.simNumber.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/numbers/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete number" }, { status: 500 });
  }
}
