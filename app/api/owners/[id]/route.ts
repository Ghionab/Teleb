import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/owners/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const owner = await prisma.owner.findUnique({
      where: { id },
      include: {
        simNumbers: {
          include: {
            wins: {
              orderBy: { winDatetime: "desc" },
              select: {
                id: true,
                prizeAmount: true,
                myCut: true,
                ownerAmount: true,
                prizeStatus: true,
                winDatetime: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 });
    }

    // Calculate totals
    const totalPrize = owner.simNumbers.reduce((sum, sim) => sum + sim.totalPrize, 0);
    const totalMyCut = owner.simNumbers.reduce((sum, sim) => sum + sim.totalMyCut, 0);
    
    // Calculate remaining My Cut (not yet paid)
    const remainingMyCut = owner.simNumbers.reduce((sum, sim) => {
      return sum + sim.wins
        .filter(w => w.prizeStatus !== "PAID")
        .reduce((wSum, w) => wSum + w.myCut, 0);
    }, 0);

    // Build flattened win list for easy reporting
    const allWins = owner.simNumbers.flatMap(sim => 
      sim.wins.map(win => ({
        ...win,
        simPhone: sim.phoneNumber,
        simName: sim.simName,
      }))
    ).sort((a, b) => new Date(b.winDatetime).getTime() - new Date(a.winDatetime).getTime());

    return NextResponse.json({
      id: owner.id,
      name: owner.name,
      phone: owner.phone,
      sharePercentage: owner.sharePercentage,
      createdAt: owner.createdAt,
      simCount: owner.simNumbers.length,
      totalPrize,
      totalMyCut,
      remainingMyCut,
      simNumbers: owner.simNumbers.map(sim => ({
        id: sim.id,
        phoneNumber: sim.phoneNumber,
        simName: sim.simName,
        totalWins: sim.totalWins,
        totalPrize: sim.totalPrize,
        totalMyCut: sim.totalMyCut,
        lastWinDate: sim.lastWinDate,
        isBanned: sim.isBanned,
        wins: sim.wins, // Include all wins
      })),
      allWins, // Flattened win list
    });
  } catch (error) {
    console.error("GET /api/owners/[id] error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: "Failed to fetch owner", details: errorMessage }, { status: 500 });
  }
}

// PATCH /api/owners/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, phone, sharePercentage } = body;

    const existing = await prisma.owner.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 });
    }

    const updated = await prisma.owner.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(sharePercentage !== undefined && { sharePercentage }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/owners/[id] error:", error);
    return NextResponse.json({ error: "Failed to update owner" }, { status: 500 });
  }
}

// DELETE /api/owners/[id]
// Sets owner_id = NULL on all associated SIMs instead of blocking
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.owner.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 });
    }

    // Transaction: Update all SIMs to have NULL owner, then delete owner
    await prisma.$transaction([
      prisma.simNumber.updateMany({
        where: { ownerId: id },
        data: { 
          ownerId: null,
          // Set a default custom share percentage when owner is removed
          customSharePercentage: existing.sharePercentage,
        },
      }),
      prisma.owner.delete({ where: { id } }),
    ]);

    return NextResponse.json({ 
      success: true, 
      message: "Owner deleted. SIMs are now unassigned." 
    });
  } catch (error) {
    console.error("DELETE /api/owners/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete owner" }, { status: 500 });
  }
}
