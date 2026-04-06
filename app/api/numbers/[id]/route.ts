import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH /api/numbers/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { simName, isBanned, ownerId } = body;

    const existing = await prisma.simNumber.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Number not found" }, { status: 404 });
    }

    const updated = await prisma.simNumber.update({
      where: { id },
      data: {
        ...(simName !== undefined && { simName }),
        ...(isBanned !== undefined && { isBanned }),
        ...(ownerId !== undefined && { ownerId }),
      },
      include: { owner: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/numbers/[id] error:", error);
    return NextResponse.json({ error: "Failed to update number" }, { status: 500 });
  }
}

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

    return NextResponse.json(number);
  } catch (error) {
    console.error("GET /api/numbers/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch number" }, { status: 500 });
  }
}
