import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isOnCooldown, calculateRevenue } from "@/lib/utils";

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
          some: { isPaidToMe: false },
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
            select: { isPaidToMe: true, isReceivedFromGame: true },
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
        unpaidCount: n.wins.filter((w) => !w.isPaidToMe).length,
        uncheckedCount: n.wins.filter((w) => !w.isReceivedFromGame).length,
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
    const { phoneNumber, simName, ownerId, registrationDate } = body;

    if (!phoneNumber || !ownerId) {
      return NextResponse.json(
        { error: "phoneNumber and ownerId are required" },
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

    const number = await prisma.simNumber.create({
      data: {
        phoneNumber,
        simName: simName || null,
        ownerId,
        registrationDate: registrationDate ? new Date(registrationDate) : new Date(),
      },
      include: { owner: true },
    });

    return NextResponse.json(number, { status: 201 });
  } catch (error) {
    console.error("POST /api/numbers error:", error);
    return NextResponse.json({ error: "Failed to create number" }, { status: 500 });
  }
}
