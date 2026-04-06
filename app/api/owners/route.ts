import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/owners
export async function GET(request: NextRequest) {
  try {
    const owners = await prisma.owner.findMany({
      include: {
        _count: { select: { simNumbers: true } },
        simNumbers: {
          select: { totalWins: true, totalPrize: true, totalMyCut: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      owners.map((o) => ({
        id: o.id,
        name: o.name,
        phone: o.phone,
        sharePercentage: o.sharePercentage,
        createdAt: o.createdAt,
        simCount: o._count.simNumbers,
        totalWins: o.simNumbers.reduce((sum, s) => sum + s.totalWins, 0),
        totalPrize: o.simNumbers.reduce((sum, s) => sum + s.totalPrize, 0),
        totalMyCut: o.simNumbers.reduce((sum, s) => sum + s.totalMyCut, 0),
      }))
    );
  } catch (error) {
    console.error("GET /api/owners error:", error);
    return NextResponse.json({ error: "Failed to fetch owners" }, { status: 500 });
  }
}

// POST /api/owners
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone, sharePercentage } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: "name and phone are required" },
        { status: 400 }
      );
    }

    const owner = await prisma.owner.create({
      data: {
        name,
        phone,
        sharePercentage: sharePercentage ?? 20,
      },
    });

    return NextResponse.json(owner, { status: 201 });
  } catch (error) {
    console.error("POST /api/owners error:", error);
    return NextResponse.json({ error: "Failed to create owner" }, { status: 500 });
  }
}
