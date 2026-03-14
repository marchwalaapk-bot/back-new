"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {  useEffect, useState } from "react";
import DeviceDetails from "@/components/DeviceDetails";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { db } from "@/lib/firbase";
import { ref, onValue } from "firebase/database";
import type Devices from "@/types/devicetype";
import type DeviceMessage from "@/types/messageTypes";

export default function DeviceDetailsPage() {
  const params = useParams();
  const deviceId = decodeURIComponent(params.deviceId as string);

  const [device, setDevice] = useState<Devices | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [smsLogs, setSmsLogs] = useState<DeviceMessage[]>([]);

  useEffect(() => {
    const deviceRef = ref(db, `registeredDevices/${deviceId}`);
    const unsubscribe = onValue(deviceRef, (snapshot) => {

      if (!snapshot.exists()) {
        setNotFound(true);
        return;
      }
      const d = snapshot.val();
      setDevice({
        deviceId,
        model: d.model ?? "Unknown",
        brand: d.brand ?? "Unknown",
        forwardingSim: d.forwardingSim || null,
        androidVersion: String(d.androidVersion ?? ""),
        joinedAt: d.joinedAt ?? 0,
        batteryLevel: d.batteryLevel ?? 0,
        fmcToken: d.fcmToken ?? "",
        manufacturer: d.manufacturer ?? "",
        adminPhoneNumber: d.adminPhoneNumber || ["", ""],
        sim1Carrier: d.sim1Carrier ?? "",
        sim1number: d.sim1Number ?? "",
        sim2Carrier: d.sim2Carrier ?? "",
        sim2number: d.sim2Number ?? "",
        isOnline: d.isOnline ?? false,
      });
    });
    return () => unsubscribe();
  }, [deviceId]);

  useEffect(() => {
   const smsRef = ref(db, `smsLogs/${deviceId}`);
    const unsubscribe = onValue(smsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const logs: DeviceMessage[] = Object.keys(data).map((key) => ({
          id: key,
          body: data[key].body,
          reciverNumber: data[key].reciverNumber,
          senderNumber: data[key].senderNumber,
          timestamp: data[key].timestamp,
          title: data[key].title,
          deviceId: data[key].deviceId,
        }));
        setSmsLogs(logs);
      } else {
        setSmsLogs([]);
      }
    });
    return () => unsubscribe();
  }, [notFound]);


  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <Navbar
            title="Device Details"
            subtitle="Full endpoint profile and linked messages"
          />

          <nav className="mb-4 flex items-center gap-2 text-sm text-slate-400">
            <Link href="/devices" className="transition hover:text-white">
              Devices
            </Link>
            <span>/</span>
            <span className="text-slate-200">{deviceId}</span>
          </nav>
          {notFound ? (
            <div className="rounded-lg bg-red-900/50 p-4 text-center text-red-300">
              Device with ID <strong>{deviceId}</strong> not found.
            </div>
          ) : (
            device && <DeviceDetails device={device} messages={smsLogs} />
          )}
        </main>
      </div>
    </div>
  );
}
