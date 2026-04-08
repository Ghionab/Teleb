import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isOnCooldown, calculateRevenue } from "@/lib/utils";
import { PrizeStatus } from "@prisma/client";

// GET /api/numbers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const filter = searchParams.get("filter") || "all";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const now = new Date();
    const cooldownDate = new Date(now);
    cooldownDate.setDate(cooldownDate.getDate() - 7);

    // Build where clause
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { phoneNumber: { contains: search, mode: "insensitive" } },
        { simName: { contains: search, mode: "insensitive" } },
        { owner: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    switch (filter) {
      case "banned":
        where.isBanned = true;
        break;
      case "unpaid":
        where.isBanned = false;
        where.wins = {
          some: { prizeStatus: { in: ["PROCESSING", "UNPAID"] } },
        };
        break;
      case "won":
        where.isBanned = false;
        where.totalWins = { gt: 0 };
        break;
      case "not_started":
        where.isBanned = false;
        where.totalWins = 0;
        break;
      default:
        break;
    }

    const [numbers, total] = await Promise.all([
      prisma.simNumber.findMany({
        where,
        include: {
          owner: {
            select: { id: true, name: true, sharePercentage: true },
          },
          wins: {
            select: { 
              isPaidToMe: true, 
              isReceivedFromGame: true,
              prizeStatus: true,
              prizeAmount: true,
              myCut: true,
              winDatetime: true,
            },
            orderBy: { winDatetime: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.simNumber.count({ where }),
    ]);

    return NextResponse.json({
      numbers: numbers.map((n) => ({
        ...n,
        isOnCooldown: isOnCooldown(n.lastWinDate),
        unpaidCount: n.wins.filter((w) => w.prizeStatus === "UNPAID" || w.prizeStatus === "PROCESSING").length,
        uncheckedCount: n.wins.filter((w) => !w.isReceivedFromGame).length,
        lastWin: n.wins[0] || null,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("GET /api/numbers error:", error);
    return NextResponse.json({ error: "Failed to fetch numbers" }, { status: 500 });
  }
}

// POST /api/numbers
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      phoneNumber, 
      simName, 
      ownerId, 
      customSharePercentage,
      registrationDate,
      hasWin,
      winPrizeAmount,
      winDate,
      winTime,
      prizeStatus,
    } = body;

    if (!phoneNumber) {
      return NextResponse.json(
        { error: "phoneNumber is required" },
        { status: 400 }
      );
    }

    // Check duplicate
    const existing = await prisma.simNumber.findUnique({
      where: { phoneNumber },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Phone number already exists" },
        { status: 409 }
      );
    }

    // Determine share percentage
    let sharePercentage = 20; // default
    if (ownerId) {
      const owner = await prisma.owner.findUnique({ where: { id: ownerId } });
      if (owner) {
        sharePercentage = owner.sharePercentage;
      }
    } else if (customSharePercentage !== undefined && customSharePercentage !== null) {
      sharePercentage = parseFloat(customSharePercentage);
    }

    // Build SIM data
    const simData: {
      phoneNumber: string;
      simName: string | null;
      ownerId: string | null;
      customSharePercentage: number | null;
      registrationDate: Date;
      lastWinDate?: Date;
      totalWins: number;
      totalPrize: number;
      totalMyCut: number;
    } = {
      phoneNumber,
      simName: simName || null,
      ownerId: ownerId || null,
      customSharePercentage: ownerId ? null : (customSharePercentage ? parseFloat(customSharePercentage) : 20),
      registrationDate: registrationDate ? new Date(registrationDate) : new Date(),
      totalWins: 0,
      totalPrize: 0,
      totalMyCut: 0,
    };

    // If hasWin is true, calculate win data
    let winData = null;
    if (hasWin) {
      const prize = winPrizeAmount ? parseFloat(winPrizeAmount) : 0;
      const { ownerAmount, myCut } = calculateRevenue(prize, sharePercentage);
      
      // Build win datetime from date and time
      let winDateTime: Date;
      if (winDate) {
        const datePart = new Date(winDate);
        if (winTime) {
          const [hours, minutes] = winTime.split(":") as [string, string];
          datePart.setHours(parseInt(hours), parseInt(minutes));
        } else {
          datePart.setHours(0, 0, 0, 0); // 12:00 AM default
        }
        winDateTime = datePart;
      } else {
        winDateTime = new Date();
        winDateTime.setHours(0, 0, 0, 0); // 12:00 AM default
      }

      winData = {
        prizeAmount: prize,
        ownerAmount,
        myCut,
        winDatetime: winDateTime,
        prizeStatus: (prizeStatus as PrizeStatus) || PrizeStatus.PROCESSING,
      };

      // Update SIM data with win info
      simData.lastWinDate = winDateTime;
      simData.totalWins = 1;
      simData.totalPrize = prize;
      simData.totalMyCut = myCut;
    }

    // Transaction: Create SIM and optionally create win
    const result = await prisma.$transaction(async (tx) => {
      // Create the SIM
      const sim = await tx.simNumber.create({
        data: simData,
        include: { owner: true },
      });

      // Create win if applicable
      if (winData) {
        await tx.win.create({
          data: {
            simNumberId: sim.id,
            ...winData,
          },
        });
      }

      return sim;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/numbers error:", error);
    // Return more detailed error message in development
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ 
      error: "Failed to create number", 
      details: errorMessage 
    }, { status: 500 });
  }
}
