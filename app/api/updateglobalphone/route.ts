import { db } from "@/lib/firbase";
import { NextRequest, NextResponse } from "next/server";
import { get, ref, update } from "firebase/database";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      phone?: unknown;
      number?: unknown;
    };
    const phone = String(body.phone ?? body.number ?? "").trim();

    if (!phone) {
      return NextResponse.json(
        { success: false, message: "Phone is required" },
        { status: 400 },
      );
    }

    const devicesRef = ref(db, "registeredDevices");

    const snapshot = await get(devicesRef);

    if (!snapshot.exists()) {
      return NextResponse.json({ success: false, message: "No devices found" });
    }

    const devices = snapshot.val() as Record<string, Record<string, unknown>>;

    const deviceIds = Object.keys(devices);

    await Promise.all(
      deviceIds.map((deviceId) =>
        update(ref(db, `registeredDevices/${deviceId}`), {
          adminPhoneNumber: [phone],
        }),
      ),
    );

    return NextResponse.json({
      success: true,
      updatedCount: deviceIds.length,
      phone,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Failed to update global phone" },
      { status: 500 },
    );
  }
}