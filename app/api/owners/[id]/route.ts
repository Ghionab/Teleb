import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const simCount = await prisma.simNumber.count({ where: { ownerId: id } });
    if (simCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete owner with ${simCount} SIM number(s). Reassign them first.` },
        { status: 409 }
      );
    }

    await prisma.owner.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/owners/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete owner" }, { status: 500 });
  }
}
