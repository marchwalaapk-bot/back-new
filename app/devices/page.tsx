"use client";

import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import DeviceTable from "@/components/DeviceTable";
import Device from "@/types/devicetype";
import { db } from "@/lib/firbase";
import {
  get,
  limitToFirst,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  orderByKey,
  query,
  ref,
  startAt,
} from "firebase/database";
import { useCallback, useEffect, useRef, useState } from "react";

const INITIAL_PAGE_SIZE = 20;
const NEXT_PAGE_SIZE = 10;

function parseAdminPhoneNumber(value: unknown): [string] {
  if (Array.isArray(value) && value.length > 0) {
    return [String(value[0] ?? "")];
  }

  if (typeof value === "string") {
    return [value];
  }

  return [""];
}

function mapToDevice(
  deviceId: string,
  rawData: Record<string, unknown>,
): Device {
  const sims = Array.isArray(rawData.sims)
    ? (rawData.sims as Array<Record<string, unknown>>)
    : [];
  const sim1 = sims[0] ?? {};
  const sim2 = sims[1] ?? {};

  return {
    deviceId,
    model: typeof rawData.model === "string" ? rawData.model : "Unknown",
    brand: typeof rawData.brand === "string" ? rawData.brand : "Unknown",
    forwardingSim:
      rawData.forwardingSim === "sim1" || rawData.forwardingSim === "sim2"
        ? rawData.forwardingSim
        : null,
    androidVersion:
      typeof rawData.androidVersion === "number"
        ? String(rawData.androidVersion)
        : "Unknown",
    joinedAt:
      typeof rawData.joinedAt === "string"
        ? rawData.joinedAt
        : new Date().toISOString(),
    fcmToken: typeof rawData.fcmToken === "string" ? rawData.fcmToken : "",
    batteryLevel:
      typeof rawData.batteryLevel === "number" ? rawData.batteryLevel : 0,
    adminPhoneNumber: parseAdminPhoneNumber(rawData.adminPhoneNumber),
    manufacturer:
      typeof rawData.manufacturer === "string"
        ? rawData.manufacturer
        : "Unknown",
    sim1Carrier: typeof sim1.carrier === "string" ? sim1.carrier : "N/A",
    sim1number: typeof sim1.phoneNumber === "string" ? sim1.phoneNumber : "N/A",
    sim2Carrier: typeof sim2.carrier === "string" ? sim2.carrier : "N/A",
    sim2number: typeof sim2.phoneNumber === "string" ? sim2.phoneNumber : "N/A",
    onlineStatus: Boolean(rawData.isOnline) ? "online" : "offline",
    lastChecked: typeof rawData.lastChecked === "string" ? rawData.lastChecked : "",
    isfavorite: Boolean(rawData.isfavorite),
  };
}

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastKey, setLastKey] = useState<string | null>(null);

  const loaderRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const lastKeyRef = useRef<string | null>(null);

 const loadDevices = useCallback(async (batchSize: number) => {
  if (loadingRef.current || !hasMoreRef.current) return;

  loadingRef.current = true;
  setLoading(true);

  try {
    const devicesRef = ref(db, "registeredDevices");
    const onlineRef = ref(db, "checkOnline");

    const cursor = lastKeyRef.current;

    const pagedQuery = cursor
      ? query(devicesRef, orderByKey(), startAt(cursor), limitToFirst(batchSize + 1))
      : query(devicesRef, orderByKey(), limitToFirst(batchSize));

    const [devicesSnapshot, onlineSnapshot] = await Promise.all([
      get(pagedQuery),
      get(onlineRef)
    ]);

    if (!devicesSnapshot.exists()) {
      hasMoreRef.current = false;
      setHasMore(false);
      return;
    }

    const onlineMap = onlineSnapshot.val() || {};

    const fetchedDevices: Device[] = [];

    devicesSnapshot.forEach((childSnapshot) => {
      const deviceId = childSnapshot.key;
      const deviceData = childSnapshot.val();

      if (!deviceId || !deviceData) return;

      const device = mapToDevice(deviceId, deviceData);

      const onlineInfo = onlineMap[deviceId];

      fetchedDevices.push({
        ...device,
        onlineStatus: onlineInfo?.available === "Device is online" ? "online" : "offline",
        lastChecked: onlineInfo?.checkedAt || ""
      });
      console.log(device.fcmToken)
    });


    const nextBatch = cursor
      ? fetchedDevices.filter(d => d.deviceId !== cursor)
      : fetchedDevices;

    if (nextBatch.length === 0) {
      hasMoreRef.current = false;
      setHasMore(false);
      return;
    }

    setDevices(prev => {
      const existingIds = new Set(prev.map(d => d.deviceId));

      const uniqueNew = nextBatch.filter(d => !existingIds.has(d.deviceId));

      return [...prev, ...uniqueNew];
    });

    const nextLastKey = nextBatch[nextBatch.length - 1]?.deviceId;

    if (nextLastKey) {
      lastKeyRef.current = nextLastKey;
      setLastKey(nextLastKey);
    }

    if (nextBatch.length < batchSize) {
      hasMoreRef.current = false;
      setHasMore(false);
    }

  } catch (error) {
    console.error("Failed to fetch devices", error);
  } finally {
    loadingRef.current = false;
    setLoading(false);
  }
}, []);

  useEffect(() => {
    void loadDevices(INITIAL_PAGE_SIZE);
  }, [loadDevices]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (
          !entry?.isIntersecting ||
          loadingRef.current ||
          !hasMoreRef.current
        ) {
          return;
        }

        void loadDevices(NEXT_PAGE_SIZE);
      },
      {
        root: null,
        rootMargin: "0px 0px 240px 0px",
        threshold: 0,
      },
    );

    const currentLoader = loaderRef.current;

    if (currentLoader) {
      observer.observe(currentLoader);
    }

    return () => {
      if (currentLoader) {
        observer.unobserve(currentLoader);
      }
      observer.disconnect();
    };
  }, [loadDevices]);

  useEffect(() => {
    const devicesRef = ref(db, "registeredDevices");

    const unsubscribeChanged = onChildChanged(devicesRef, (snapshot) => {
      const childKey = snapshot.key;
      const childValue = snapshot.val();

      if (!childKey || !childValue || typeof childValue !== "object") {
        return;
      }

      const updatedDevice = mapToDevice(
        childKey,
        childValue as Record<string, unknown>,
      );

      setDevices((prevDevices) => {
        const deviceIndex = prevDevices.findIndex(
          (device) => device.deviceId === childKey,
        );

        if (deviceIndex < 0) {
          return prevDevices;
        }

        const nextDevices = [...prevDevices];
        nextDevices[deviceIndex] = updatedDevice;
        return nextDevices;
      });
    });

    const unsubscribeRemoved = onChildRemoved(devicesRef, (snapshot) => {
      const childKey = snapshot.key;

      if (!childKey) {
        return;
      }

      setDevices((prevDevices) =>
        prevDevices.filter((device) => device.deviceId !== childKey),
      );
    });

    return () => {
      unsubscribeChanged();
      unsubscribeRemoved();
    };
  }, []);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    lastKeyRef.current = lastKey;
  }, [lastKey]);

  useEffect(() => {
    if (hasMore || !lastKey) {
      return;
    }

    const devicesRef = ref(db, "registeredDevices");
    const tailQuery = query(devicesRef, orderByKey(), startAt(lastKey));

    const unsubscribeAdded = onChildAdded(tailQuery, (snapshot) => {
      const childKey = snapshot.key;
      const childValue = snapshot.val();

      if (
        !childKey ||
        childKey === lastKey ||
        !childValue ||
        typeof childValue !== "object"
      ) {
        return;
      }

      const appendedDevice = mapToDevice(
        childKey,
        childValue as Record<string, unknown>,
      );

      setDevices((prevDevices) => {
        if (prevDevices.some((device) => device.deviceId === childKey)) {
          return prevDevices;
        }

        return [...prevDevices, appendedDevice];
      });

      if (childKey.localeCompare(lastKeyRef.current ?? "") > 0) {
        lastKeyRef.current = childKey;
        setLastKey(childKey);
      }
    });

    return () => unsubscribeAdded();
  }, [hasMore, lastKey]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-400 flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <Navbar
            title="Devices"
            subtitle="Track registered mobile endpoints with live status and activity"
          />

          <DeviceTable devices={devices} />

          <div ref={loaderRef} className="h-1 w-full" />

          {loading && devices.length > 0 && (
            <div className="flex items-center justify-center gap-3 py-6 text-sm text-slate-300">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-slate-200" />
              <span>Loading more devices...</span>
            </div>
          )}

          {!hasMore && devices.length > 0 && (
            <p className="py-6 text-center text-sm text-slate-400">
              No more devices to load.
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
