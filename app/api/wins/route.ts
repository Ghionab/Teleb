import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isOnCooldown, calculateRevenue, getCooldownReadyDate } from "@/lib/utils";

// GET /api/wins
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const simId = searchParams.get("simId");
    const unpaidOnly = searchParams.get("unpaid") === "true";
    const uncheckedOnly = searchParams.get("unchecked") === "true";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (simId) where.simNumberId = simId;
    if (unpaidOnly) where.isPaidToMe = false;
    if (uncheckedOnly) where.isReceivedFromGame = false;

    const [wins, total] = await Promise.all([
      prisma.win.findMany({
        where,
        include: {
          simNumber: {
            select: {
              id: true,
              phoneNumber: true,
              simName: true,
              owner: { select: { name: true, sharePercentage: true } },
            },
          },
        },
        orderBy: { winDatetime: "desc" },
        skip,
        take: limit,
      }),
      prisma.win.count({ where }),
    ]);

    return NextResponse.json({
      wins,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("GET /api/wins error:", error);
    return NextResponse.json({ error: "Failed to fetch wins" }, { status: 500 });
  }
}

// POST /api/wins
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simNumberId, prizeAmount, winDatetime, actualReceivedAmount } = body;

    if (!simNumberId || !prizeAmount) {
      return NextResponse.json(
        { error: "simNumberId and prizeAmount are required" },
        { status: 400 }
      );
    }

    // Fetch the SIM with owner share percentage
    const sim = await prisma.simNumber.findUnique({
      where: { id: simNumberId },
      include: { owner: true },
    });

    if (!sim) {
      return NextResponse.json({ error: "SIM number not found" }, { status: 404 });
    }

    if (sim.isBanned) {
      return NextResponse.json({ error: "This SIM number is banned" }, { status: 403 });
    }

    // Cooldown check
    if (isOnCooldown(sim.lastWinDate)) {
      const readyDate = getCooldownReadyDate(sim.lastWinDate!);
      return NextResponse.json(
        {
          error: "This number is still on cooldown",
          readyDate: readyDate.toISOString(),
        },
        { status: 409 }
      );
    }

    const prize = parseFloat(prizeAmount);
    const { ownerAmount, myCut } = calculateRevenue(prize, sim.owner.sharePercentage);
    const winTime = winDatetime ? new Date(winDatetime) : new Date();

    // Transaction: create win + update sim totals
    const [win] = await prisma.$transaction([
      prisma.win.create({
        data: {
          simNumberId,
          prizeAmount: prize,
          ownerAmount,
          myCut,
          actualReceivedAmount: actualReceivedAmount ? parseFloat(actualReceivedAmount) : null,
          winDatetime: winTime,
        },
        include: {
          simNumber: {
            include: { owner: true },
          },
        },
      }),
      prisma.simNumber.update({
        where: { id: simNumberId },
        data: {
          totalWins: { increment: 1 },
          totalPrize: { increment: prize },
          totalMyCut: { increment: myCut },
          lastWinDate: winTime,
        },
      }),
    ]);

    return NextResponse.json(win, { status: 201 });
  } catch (error) {
    console.error("POST /api/wins error:", error);
    return NextResponse.json({ error: "Failed to register win" }, { status: 500 });
  }
}
