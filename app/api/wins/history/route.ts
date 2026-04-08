import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PrizeStatus } from "@prisma/client";

// GET /api/wins/history
// Global win history with filters (All, Unpaid, Paid)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "all"; // all, unpaid, paid
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "100");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    
    // Filter by prize status
    if (filter === "unpaid") {
      where.prizeStatus = { in: ["PROCESSING", "UNPAID"] };
    } else if (filter === "paid") {
      where.prizeStatus = "PAID";
    }

    const [wins, total] = await Promise.all([
      prisma.win.findMany({
        where,
        include: {
          simNumber: {
            select: {
              id: true,
              phoneNumber: true,
              simName: true,
              owner: { select: { name: true } },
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
    console.error("GET /api/wins/history error:", error);
    return NextResponse.json({ error: "Failed to fetch win history" }, { status: 500 });
  }
}
