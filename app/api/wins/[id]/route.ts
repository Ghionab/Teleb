import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH /api/wins/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { isReceivedFromGame, isPaidToMe, actualReceivedAmount } = body;

    const existing = await prisma.win.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Win not found" }, { status: 404 });
    }

    const updated = await prisma.win.update({
      where: { id },
      data: {
        ...(isReceivedFromGame !== undefined && { isReceivedFromGame }),
        ...(isPaidToMe !== undefined && { isPaidToMe }),
        ...(actualReceivedAmount !== undefined && {
          actualReceivedAmount: parseFloat(actualReceivedAmount),
        }),
      },
      include: {
        simNumber: {
          select: { phoneNumber: true, simName: true },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/wins/[id] error:", error);
    return NextResponse.json({ error: "Failed to update win" }, { status: 500 });
  }
}
