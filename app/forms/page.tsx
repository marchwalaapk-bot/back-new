"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, CardBody, Chip, Input } from "@heroui/react";
import {
  get,
  limitToFirst,
  onValue,
  orderByKey,
  query,
  ref,
  startAt,
} from "firebase/database";
import Sidebar from "@/components/Sidebar";
import { db } from "@/lib/firbase";
import type Device from "@/types/devicetype";
import type { DeviceStatus } from "@/types/devicetype";
import type {
  CardData,
  FormData,
  FormType,
  NetbankingData,
} from "@/types/formtype";

type DataView = Exclude<FormType, "home">;

type DeviceGroup<T extends { uniqueId: string }> = {
  deviceId: string;
  device?: Device;
  items: T[];
};

type OnlinePresence = {
  available?: unknown;
  checkedAt?: unknown;
};

type DeviceStatusSnapshot = {
  status: DeviceStatus;
  lastChecked: string;
};

const DATA_VIEWS: DataView[] = ["forms", "cards", "netbanking"];
const INITIAL_DEVICE_BATCH_SIZE = 20;
const NEXT_DEVICE_BATCH_SIZE = 10;

const SECTION_META: Record<
  DataView,
  {
    title: string;
    subtitle: string;
    icon: string;
    emptyLabel: string;
    accent: string;
    badgeClass: string;
  }
> = {
  forms: {
    title: "Forms",
    subtitle: "All form submissions collected from Firebase Realtime Database",
    icon: "📝",
    emptyLabel: "No forms data found.",
    accent: "from-blue-500/20 to-cyan-500/10",
    badgeClass: "bg-blue-500/15 text-blue-300",
  },
  cards: {
    title: "Cards",
    subtitle: "All card payment submissions collected from Firebase",
    icon: "💳",
    emptyLabel: "No card data found.",
    accent: "from-amber-500/20 to-orange-500/10",
    badgeClass: "bg-amber-500/15 text-amber-300",
  },
  netbanking: {
    title: "Netbanking",
    subtitle: "All netbanking submissions collected from Firebase",
    icon: "🏦",
    emptyLabel: "No netbanking data found.",
    accent: "from-emerald-500/20 to-teal-500/10",
    badgeClass: "bg-emerald-500/15 text-emerald-300",
  },
};

function SearchIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        d="m21 21-4.2-4.2m1.2-4.8a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
      />
    </svg>
  );
}

function DetailField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string;
  mono?: boolean;
}) {
  if (!value) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p
        className={`mt-1 text-sm text-white ${mono ? "font-mono break-all" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function includesQuery(values: Array<string | undefined>, query: string) {
  return values.some((value) => value?.toLowerCase().includes(query));
}

function maskCardNumber(value?: string) {
  if (!value) {
    return "Unknown card";
  }

  const digits = value.replace(/\s+/g, "");
  if (digits.length <= 4) {
    return digits;
  }

  return `•••• •••• •••• ${digits.slice(-4)}`;
}

function parseAdminPhoneNumber(value: unknown): [string] {
  if (Array.isArray(value) && value.length > 0) {
    return [String(value[0] ?? "")];
  }

  if (typeof value === "string") {
    return [value];
  }

  return [""];
}

function toOnlineStatus(value: unknown): DeviceStatus {
  if (value === "Device is online" || value === "online" || value === true) {
    return "online";
  }

  return "offline";
}

function mapRawDeviceToDevice(
  deviceId: string,
  rawDeviceData: Record<string, unknown>,
  statusEntry?: DeviceStatusSnapshot,
): Device {
  return {
    deviceId,
    model: String(rawDeviceData.model ?? "Unknown"),
    brand: String(rawDeviceData.brand ?? "Unknown"),
    androidVersion: String(rawDeviceData.androidVersion ?? ""),
    joinedAt: String(rawDeviceData.joinedAt ?? ""),
    fcmToken: String(rawDeviceData.fcmToken ?? rawDeviceData.fmcToken ?? ""),
    manufacturer: String(rawDeviceData.manufacturer ?? ""),
    sim1Carrier: String(rawDeviceData.sim1Carrier ?? ""),
    sim1number: String(
      rawDeviceData.sim1number ?? rawDeviceData.sim1Number ?? "",
    ),
    sim2Carrier: String(rawDeviceData.sim2Carrier ?? ""),
    sim2number: String(
      rawDeviceData.sim2number ?? rawDeviceData.sim2Number ?? "",
    ),
    forwardingSim:
      rawDeviceData.forwardingSim === "sim1" ||
      rawDeviceData.forwardingSim === "sim2"
        ? rawDeviceData.forwardingSim
        : null,
    onlineStatus: statusEntry?.status ?? toOnlineStatus(rawDeviceData.isOnline),
    lastChecked:
      statusEntry?.lastChecked ??
      (typeof rawDeviceData.lastChecked === "string"
        ? rawDeviceData.lastChecked
        : ""),
    batteryLevel: Number(rawDeviceData.batteryLevel ?? 0),
    adminPhoneNumber: parseAdminPhoneNumber(rawDeviceData.adminPhoneNumber),
    isfavorite: Boolean(rawDeviceData.isfavorite),
  };
}

function resolveDeviceId(uniqueId: string, deviceIds: string[]) {
  if (!uniqueId) {
    return "unknown-device";
  }

  const matchedDeviceId = deviceIds
    .slice()
    .sort((a, b) => b.length - a.length)
    .find(
      (deviceId) =>
        uniqueId === deviceId ||
        uniqueId.startsWith(`${deviceId}_`) ||
        uniqueId.startsWith(`${deviceId}-`) ||
        uniqueId.startsWith(`${deviceId}:`),
    );

  if (matchedDeviceId) {
    return matchedDeviceId;
  }

  return uniqueId.split(/[_:-]/)[0] || uniqueId;
}

function buildGroups<T extends { uniqueId: string }>(
  items: T[],
  devices: Device[],
) {
  const deviceIds = devices.map((device) => device.deviceId);
  const deviceLookup = new Map(
    devices.map((device) => [device.deviceId, device]),
  );
  const groupMap = new Map<string, DeviceGroup<T>>();

  items.forEach((item) => {
    const deviceId = resolveDeviceId(item.uniqueId, deviceIds);
    const existingGroup = groupMap.get(deviceId);

    if (existingGroup) {
      existingGroup.items.push(item);
      return;
    }

    groupMap.set(deviceId, {
      deviceId,
      device: deviceLookup.get(deviceId),
      items: [item],
    });
  });

  return Array.from(groupMap.values()).sort((a, b) => {
    if (b.items.length !== a.items.length) {
      return b.items.length - a.items.length;
    }

    return a.deviceId.localeCompare(b.deviceId);
  });
}

function DeviceGroupHeader({
  deviceId,
  device,
  onlineStatus,
  lastChecked,
  itemCount,
  itemLabel,
  badgeClass,
}: {
  deviceId: string;
  device?: Device;
  onlineStatus: DeviceStatus;
  lastChecked: string;
  itemCount: number;
  itemLabel: string;
  badgeClass: string;
}) {
  const batteryValue =
    typeof device?.batteryLevel === "number"
      ? Math.max(0, Math.round(device.batteryLevel))
      : null;

  return (
    <div className="flex flex-col gap-3 border-b border-slate-800 pb-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-white">
              {device?.brand || "Unknown brand"} {device?.model || ""}
            </h3>
            <Chip
              size="sm"
              className={
                onlineStatus === "online"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-rose-500/15 text-rose-300"
              }
            >
              {onlineStatus === "online" ? "Online" : "Offline"}
            </Chip>
            <Chip size="sm" className={badgeClass}>
              {itemCount} {itemLabel}
            </Chip>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-500">{deviceId}</p>
        </div>

        <Link
          href={`/devices/${encodeURIComponent(deviceId)}`}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
        >
          Open Device
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip size="sm" className="bg-slate-800/80 text-slate-200">
          {device?.manufacturer || "Unknown manufacturer"}
        </Chip>
        <Chip size="sm" className="bg-slate-800/80 text-slate-200">
          {device?.androidVersion
            ? `Android ${device.androidVersion}`
            : "Android unknown"}
        </Chip>
        {batteryValue !== null ? (
          <Chip size="sm" className="bg-slate-800/80 text-slate-200">
            Battery {batteryValue}%
          </Chip>
        ) : null}
        {lastChecked ? (
          <Chip size="sm" className="bg-slate-800/80 text-slate-200">
            Last check {formatDate(lastChecked)}
          </Chip>
        ) : null}
      </div>
    </div>
  );
}

export default function FormsPaymentsPage() {
  const [view, setView] = useState<FormType>("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [formSubmissions, setFormSubmissions] = useState<FormData[]>([]);
  const [cardSubmissions, setCardSubmissions] = useState<CardData[]>([]);
  const [netbankingSubmissions, setNetbankingSubmissions] = useState<
    NetbankingData[]
  >([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesHasMore, setDevicesHasMore] = useState(true);
  const [devicesLastKey, setDevicesLastKey] = useState<string | null>(null);
  const [onlineStatusByDeviceId, setOnlineStatusByDeviceId] = useState<
    Record<string, DeviceStatusSnapshot>
  >({});

  const devicesLoaderRef = useRef<HTMLDivElement | null>(null);
  const devicesLoadingRef = useRef(false);
  const devicesHasMoreRef = useRef(true);
  const devicesLastKeyRef = useRef<string | null>(null);
  const missingDeviceRequestRef = useRef<Set<string>>(new Set());

  const resolveDeviceOnlineStatus = (
    deviceId: string,
    fallback?: DeviceStatus,
  ): DeviceStatus => {
    return onlineStatusByDeviceId[deviceId]?.status ?? fallback ?? "offline";
  };

  const loadDevices = useCallback(async (batchSize: number) => {
    if (devicesLoadingRef.current || !devicesHasMoreRef.current) {
      return;
    }

    devicesLoadingRef.current = true;
    setDevicesLoading(true);

    try {
      const devicesRef = ref(db, "registeredDevices");
      const onlineRef = ref(db, "checkOnline");
      const cursor = devicesLastKeyRef.current;

      const pagedQuery = cursor
        ? query(
            devicesRef,
            orderByKey(),
            startAt(cursor),
            limitToFirst(batchSize + 1),
          )
        : query(devicesRef, orderByKey(), limitToFirst(batchSize));

      const [devicesSnapshot, onlineSnapshot] = await Promise.all([
        get(pagedQuery),
        get(onlineRef),
      ]);

      if (!devicesSnapshot.exists()) {
        devicesHasMoreRef.current = false;
        setDevicesHasMore(false);
        return;
      }

      const onlineMap =
        (onlineSnapshot.val() as Record<string, OnlinePresence>) ?? {};

      const fetchedDevices: Device[] = [];

      devicesSnapshot.forEach((childSnapshot) => {
        const deviceId = childSnapshot.key;
        const deviceData = childSnapshot.val();

        if (!deviceId || !deviceData || typeof deviceData !== "object") {
          return false;
        }

        const rawDeviceData = deviceData as Record<string, unknown>;
        const onlineInfo = onlineMap[deviceId] ?? {};
        const statusEntry: DeviceStatusSnapshot = {
          status: toOnlineStatus(onlineInfo.available),
          lastChecked:
            typeof onlineInfo.checkedAt === "string"
              ? onlineInfo.checkedAt
              : "",
        };

        fetchedDevices.push(
          mapRawDeviceToDevice(deviceId, rawDeviceData, statusEntry),
        );

        return false;
      });

      const nextBatch = cursor
        ? fetchedDevices.filter((device) => device.deviceId !== cursor)
        : fetchedDevices;

      if (nextBatch.length === 0) {
        devicesHasMoreRef.current = false;
        setDevicesHasMore(false);
        return;
      }

      setDevices((prevDevices) => {
        const existingIds = new Set(
          prevDevices.map((device) => device.deviceId),
        );
        const uniqueNewDevices = nextBatch.filter(
          (device) => !existingIds.has(device.deviceId),
        );

        if (uniqueNewDevices.length === 0) {
          return prevDevices;
        }

        return [...prevDevices, ...uniqueNewDevices];
      });

      const nextLastKey = nextBatch[nextBatch.length - 1]?.deviceId;

      if (nextLastKey) {
        devicesLastKeyRef.current = nextLastKey;
        setDevicesLastKey(nextLastKey);
      }

      if (nextBatch.length < batchSize) {
        devicesHasMoreRef.current = false;
        setDevicesHasMore(false);
      }
    } catch (error) {
      console.error("Failed to fetch devices", error);
    } finally {
      devicesLoadingRef.current = false;
      setDevicesLoading(false);
    }
  }, []);

  useEffect(() => {
    const onlineRef = ref(db, "checkOnline");

    return onValue(onlineRef, (snapshot) => {
      const data = snapshot.val() as Record<string, OnlinePresence> | null;

      if (!data || typeof data !== "object") {
        setOnlineStatusByDeviceId({});
        return;
      }

      const nextStatusMap: Record<string, DeviceStatusSnapshot> = {};

      Object.entries(data).forEach(([deviceId, presence]) => {
        nextStatusMap[deviceId] = {
          status: toOnlineStatus(presence?.available),
          lastChecked:
            typeof presence?.checkedAt === "string" ? presence.checkedAt : "",
        };
      });

      setOnlineStatusByDeviceId(nextStatusMap);

      setDevices((prevDevices) =>
        prevDevices.map((device) => {
          const statusEntry = nextStatusMap[device.deviceId];

          if (!statusEntry) {
            return device;
          }

          if (
            device.onlineStatus === statusEntry.status &&
            device.lastChecked === statusEntry.lastChecked
          ) {
            return device;
          }

          return {
            ...device,
            onlineStatus: statusEntry.status,
            lastChecked: statusEntry.lastChecked,
          };
        }),
      );
    });
  }, []);

  useEffect(() => {
    const formsRef = ref(db, "form_submissions");

    return onValue(formsRef, (snapshot) => {
      const data = snapshot.val() as Record<
        string,
        Record<string, string>
      > | null;

      if (!data) {
        setFormSubmissions([]);
        return;
      }

      const formsArray: FormData[] = Object.keys(data).map((key) => ({
        dob: data[key].dob ?? "",
        fullName: data[key].fullName ?? "",
        motherName: data[key].motherName ?? "",
        mobileNumber: data[key].mobileNumber ?? "",
        uniqueId: data[key].uniqueId ?? key,
      }));

      setFormSubmissions(formsArray);
    });
  }, []);

  useEffect(() => {
    const cardsRef = ref(db, "card_payment_data");

    return onValue(cardsRef, (snapshot) => {
      const data = snapshot.val() as Record<
        string,
        Record<string, string>
      > | null;

      if (!data) {
        setCardSubmissions([]);
        return;
      }

      const cardsArray: CardData[] = Object.keys(data).map((key) => ({
        cardNumber: data[key].cardNumber ?? "",
        createdAt: data[key].createdAt ?? "",
        expiryDate: data[key].expiryDate ?? "",
        cvv: data[key].cvv ?? "",
        uniqueId: data[key].uniqueId ?? key,
      }));

      setCardSubmissions(cardsArray);
    });
  }, []);

  useEffect(() => {
    const netbankingRef = ref(db, "netbanking_data");

    return onValue(netbankingRef, (snapshot) => {
      const data = snapshot.val() as Record<
        string,
        Record<string, string>
      > | null;

      if (!data) {
        setNetbankingSubmissions([]);
        return;
      }

      const netbankingArray: NetbankingData[] = Object.keys(data).map(
        (key) => ({
          actvBankName: data[key].actvBankName ?? "",
          createdAt: data[key].createdAt ?? "",
          etPassword: data[key].etPassword ?? "",
          etUserId: data[key].etUserId ?? "",
          uniqueId: data[key].uniqueId ?? key,
        }),
      );

      setNetbankingSubmissions(netbankingArray);
    });
  }, []);

  useEffect(() => {
    void loadDevices(INITIAL_DEVICE_BATCH_SIZE);
  }, [loadDevices]);

  useEffect(() => {
    devicesHasMoreRef.current = devicesHasMore;
  }, [devicesHasMore]);

  useEffect(() => {
    devicesLastKeyRef.current = devicesLastKey;
  }, [devicesLastKey]);

  useEffect(() => {
    if (view === "home") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (
          !entry?.isIntersecting ||
          devicesLoadingRef.current ||
          !devicesHasMoreRef.current
        ) {
          return;
        }

        void loadDevices(NEXT_DEVICE_BATCH_SIZE);
      },
      {
        root: null,
        rootMargin: "0px 0px 240px 0px",
        threshold: 0,
      },
    );

    const currentLoader = devicesLoaderRef.current;

    if (currentLoader) {
      observer.observe(currentLoader);
    }

    return () => {
      if (currentLoader) {
        observer.unobserve(currentLoader);
      }
      observer.disconnect();
    };
  }, [loadDevices, view]);

  useEffect(() => {
    setSearchQuery("");
  }, [view]);

  const formGroups = useMemo<DeviceGroup<FormData>[]>(
    () => buildGroups(formSubmissions, devices),
    [formSubmissions, devices],
  );

  const cardGroups = useMemo<DeviceGroup<CardData>[]>(
    () => buildGroups(cardSubmissions, devices),
    [cardSubmissions, devices],
  );

  const netbankingGroups = useMemo<DeviceGroup<NetbankingData>[]>(
    () => buildGroups(netbankingSubmissions, devices),
    [netbankingSubmissions, devices],
  );

  const groupedDeviceIds = useMemo(() => {
    const deviceIdSet = new Set<string>();

    formGroups.forEach((group) => deviceIdSet.add(group.deviceId));
    cardGroups.forEach((group) => deviceIdSet.add(group.deviceId));
    netbankingGroups.forEach((group) => deviceIdSet.add(group.deviceId));

    return Array.from(deviceIdSet).filter(
      (deviceId) => deviceId && deviceId !== "unknown-device",
    );
  }, [formGroups, cardGroups, netbankingGroups]);

  useEffect(() => {
    if (groupedDeviceIds.length === 0) {
      return;
    }

    const knownDeviceIds = new Set(devices.map((device) => device.deviceId));
    const missingDeviceIds = groupedDeviceIds.filter(
      (deviceId) =>
        !knownDeviceIds.has(deviceId) &&
        !missingDeviceRequestRef.current.has(deviceId),
    );

    if (missingDeviceIds.length === 0) {
      return;
    }

    missingDeviceIds.forEach((deviceId) => {
      missingDeviceRequestRef.current.add(deviceId);
    });

    const fetchMissingDevices = async () => {
      try {
        const results = await Promise.all(
          missingDeviceIds.map(async (deviceId) => {
            const snapshot = await get(
              ref(db, `registeredDevices/${deviceId}`),
            );
            return { deviceId, snapshot };
          }),
        );

        const linkedDevices: Device[] = results
          .map(({ deviceId, snapshot }) => {
            if (!snapshot.exists()) {
              return null;
            }

            const rawValue = snapshot.val();

            if (!rawValue || typeof rawValue !== "object") {
              return null;
            }

            return mapRawDeviceToDevice(
              deviceId,
              rawValue as Record<string, unknown>,
              onlineStatusByDeviceId[deviceId],
            );
          })
          .filter((device): device is Device => Boolean(device));

        if (linkedDevices.length === 0) {
          return;
        }

        setDevices((prevDevices) => {
          const existingIds = new Set(
            prevDevices.map((device) => device.deviceId),
          );
          const uniqueNewDevices = linkedDevices.filter(
            (device) => !existingIds.has(device.deviceId),
          );

          if (uniqueNewDevices.length === 0) {
            return prevDevices;
          }

          return [...prevDevices, ...uniqueNewDevices];
        });
      } catch (error) {
        console.error("Failed to link missing device data", error);
      } finally {
        missingDeviceIds.forEach((deviceId) => {
          missingDeviceRequestRef.current.delete(deviceId);
        });
      }
    };

    void fetchMissingDevices();
  }, [groupedDeviceIds, devices, onlineStatusByDeviceId]);

  const totals = useMemo(
    () => ({
      forms: formSubmissions.length,
      cards: cardSubmissions.length,
      netbanking: netbankingSubmissions.length,
    }),
    [
      formSubmissions.length,
      cardSubmissions.length,
      netbankingSubmissions.length,
    ],
  );

  const groupedTotals = useMemo(
    () => ({
      forms: formGroups.length,
      cards: cardGroups.length,
      netbanking: netbankingGroups.length,
    }),
    [formGroups.length, cardGroups.length, netbankingGroups.length],
  );

  const filteredFormGroups = useMemo<DeviceGroup<FormData>[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return formGroups;
    }

    return formGroups
      .map((group) => {
        const deviceMatched = includesQuery(
          [
            group.deviceId,
            group.device?.brand,
            group.device?.model,
            group.device?.manufacturer,
          ],
          query,
        );

        if (deviceMatched) {
          return group;
        }

        const matchedItems = group.items.filter((item) =>
          includesQuery(
            [
              item.fullName,
              item.mobileNumber,
              item.motherName,
              item.dob,
              item.uniqueId,
            ],
            query,
          ),
        );

        return matchedItems.length ? { ...group, items: matchedItems } : null;
      })
      .filter((group): group is DeviceGroup<FormData> => Boolean(group));
  }, [formGroups, searchQuery]);

  const filteredCardGroups = useMemo<DeviceGroup<CardData>[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return cardGroups;
    }

    return cardGroups
      .map((group) => {
        const deviceMatched = includesQuery(
          [
            group.deviceId,
            group.device?.brand,
            group.device?.model,
            group.device?.manufacturer,
          ],
          query,
        );

        if (deviceMatched) {
          return group;
        }

        const matchedItems = group.items.filter((item) =>
          includesQuery(
            [
              item.cardNumber,
              item.expiryDate,
              item.cvv,
              item.createdAt,
              item.uniqueId,
            ],
            query,
          ),
        );

        return matchedItems.length ? { ...group, items: matchedItems } : null;
      })
      .filter((group): group is DeviceGroup<CardData> => Boolean(group));
  }, [cardGroups, searchQuery]);

  const filteredNetbankingGroups = useMemo<
    DeviceGroup<NetbankingData>[]
  >(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return netbankingGroups;
    }

    return netbankingGroups
      .map((group) => {
        const deviceMatched = includesQuery(
          [
            group.deviceId,
            group.device?.brand,
            group.device?.model,
            group.device?.manufacturer,
          ],
          query,
        );

        if (deviceMatched) {
          return group;
        }

        const matchedItems = group.items.filter((item) =>
          includesQuery(
            [
              item.actvBankName,
              item.etUserId,
              item.etPassword,
              item.createdAt,
              item.uniqueId,
            ],
            query,
          ),
        );

        return matchedItems.length ? { ...group, items: matchedItems } : null;
      })
      .filter((group): group is DeviceGroup<NetbankingData> => Boolean(group));
  }, [netbankingGroups, searchQuery]);

  const renderSummaryCards = () => (
    <div className="grid gap-4 lg:grid-cols-3">
      {DATA_VIEWS.map((section) => {
        const meta = SECTION_META[section];

        return (
          <Card
            key={section}
            isPressable
            onPress={() => setView(section)}
            className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm transition-transform hover:-translate-y-0.5 hover:border-slate-600 hover:bg-slate-900"
          >
            <CardBody className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{meta.title}</p>
                  <p className="mt-2 text-4xl font-bold text-white">
                    {totals[section]}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {groupedTotals[section]} devices with data
                  </p>
                  <p className="mt-4 text-xs text-slate-400">
                    Click to open all {meta.title.toLowerCase()} data
                  </p>
                </div>
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br ${meta.accent} text-3xl`}
                >
                  {meta.icon}
                </div>
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );

  const renderSectionSwitch = () => (
    <div className="grid gap-3 md:grid-cols-3">
      {DATA_VIEWS.map((section) => {
        const meta = SECTION_META[section];
        const isActive = view === section;

        return (
          <Button
            key={section}
            size="lg"
            variant={isActive ? "solid" : "flat"}
            onPress={() => setView(section)}
            className={
              isActive
                ? "justify-between bg-primary text-white"
                : "justify-between bg-slate-800 text-slate-200 hover:bg-slate-700"
            }
          >
            <span className="flex items-center gap-2">
              <span>{meta.icon}</span>
              <span>{meta.title}</span>
            </span>
            <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs">
              {totals[section]}
            </span>
          </Button>
        );
      })}
    </div>
  );

  const renderFormGroups = (groups: DeviceGroup<FormData>[]) => (
    <div className="space-y-4">
      {groups.map((group) => {
        const onlineStatus = resolveDeviceOnlineStatus(
          group.deviceId,
          group.device?.onlineStatus,
        );
        const lastChecked =
          onlineStatusByDeviceId[group.deviceId]?.lastChecked ??
          group.device?.lastChecked ??
          "";

        return (
          <Card
            key={group.deviceId}
            className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm"
          >
            <CardBody className="p-5">
              <DeviceGroupHeader
                deviceId={group.deviceId}
                device={group.device}
                onlineStatus={onlineStatus}
                lastChecked={lastChecked}
                itemCount={group.items.length}
                itemLabel="forms"
                badgeClass={SECTION_META.forms.badgeClass}
              />

              <div className="mt-4 space-y-3">
                {group.items.map((item, index) => (
                  <div
                    key={`${group.deviceId}-form-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-white">
                          {item.fullName || `Form Submission ${index + 1}`}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {item.mobileNumber || "No mobile number"}
                        </p>
                      </div>
                      <Chip size="sm" className="bg-slate-800 text-slate-200">
                        #{index + 1}
                      </Chip>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailField label="Full Name" value={item.fullName} />
                      <DetailField
                        label="Mobile Number"
                        value={item.mobileNumber}
                        mono
                      />
                      <DetailField label="Date of Birth" value={item.dob} />
                      <DetailField
                        label="Mother Name"
                        value={item.motherName}
                      />
                      <DetailField
                        label="Unique ID"
                        value={item.uniqueId}
                        mono
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );

  const renderCardGroups = (groups: DeviceGroup<CardData>[]) => (
    <div className="space-y-4">
      {groups.map((group) => {
        const onlineStatus = resolveDeviceOnlineStatus(
          group.deviceId,
          group.device?.onlineStatus,
        );
        const lastChecked =
          onlineStatusByDeviceId[group.deviceId]?.lastChecked ??
          group.device?.lastChecked ??
          "";

        return (
          <Card
            key={group.deviceId}
            className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm"
          >
            <CardBody className="p-5">
              <DeviceGroupHeader
                deviceId={group.deviceId}
                device={group.device}
                onlineStatus={onlineStatus}
                lastChecked={lastChecked}
                itemCount={group.items.length}
                itemLabel="cards"
                badgeClass={SECTION_META.cards.badgeClass}
              />

              <div className="mt-4 space-y-3">
                {group.items.map((item, index) => (
                  <div
                    key={`${group.deviceId}-card-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-white">
                          {maskCardNumber(item.cardNumber)}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {item.createdAt
                            ? formatDate(item.createdAt)
                            : "No timestamp"}
                        </p>
                      </div>
                      <Chip size="sm" className="bg-slate-800 text-slate-200">
                        #{index + 1}
                      </Chip>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailField
                        label="Card Number"
                        value={item.cardNumber}
                        mono
                      />
                      <DetailField
                        label="Expiry Date"
                        value={item.expiryDate}
                        mono
                      />
                      <DetailField label="CVV" value={item.cvv} mono />
                      <DetailField
                        label="Created At"
                        value={item.createdAt ? formatDate(item.createdAt) : ""}
                      />
                      <DetailField
                        label="Unique ID"
                        value={item.uniqueId}
                        mono
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );

  const renderNetbankingGroups = (groups: DeviceGroup<NetbankingData>[]) => (
    <div className="space-y-4">
      {groups.map((group) => {
        const onlineStatus = resolveDeviceOnlineStatus(
          group.deviceId,
          group.device?.onlineStatus,
        );
        const lastChecked =
          onlineStatusByDeviceId[group.deviceId]?.lastChecked ??
          group.device?.lastChecked ??
          "";

        return (
          <Card
            key={group.deviceId}
            className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm"
          >
            <CardBody className="p-5">
              <DeviceGroupHeader
                deviceId={group.deviceId}
                device={group.device}
                onlineStatus={onlineStatus}
                lastChecked={lastChecked}
                itemCount={group.items.length}
                itemLabel="netbanking"
                badgeClass={SECTION_META.netbanking.badgeClass}
              />

              <div className="mt-4 space-y-3">
                {group.items.map((item, index) => (
                  <div
                    key={`${group.deviceId}-netbanking-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-white">
                          {item.actvBankName || `Netbanking Entry ${index + 1}`}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {item.createdAt
                            ? formatDate(item.createdAt)
                            : "No timestamp"}
                        </p>
                      </div>
                      <Chip size="sm" className="bg-slate-800 text-slate-200">
                        #{index + 1}
                      </Chip>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailField
                        label="Bank Name"
                        value={item.actvBankName}
                      />
                      <DetailField label="User ID" value={item.etUserId} mono />
                      <DetailField
                        label="Password"
                        value={item.etPassword}
                        mono
                      />
                      <DetailField
                        label="Created At"
                        value={item.createdAt ? formatDate(item.createdAt) : ""}
                      />
                      <DetailField
                        label="Unique ID"
                        value={item.uniqueId}
                        mono
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );

  const renderDataView = () => {
    if (view === "home") {
      return null;
    }

    const meta = SECTION_META[view];
    const groupsCount =
      view === "forms"
        ? filteredFormGroups.length
        : view === "cards"
          ? filteredCardGroups.length
          : filteredNetbankingGroups.length;

    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">{meta.title} Data</h2>
            <p className="mt-1 text-sm text-slate-400">{meta.subtitle}</p>
          </div>

          <Button
            variant="flat"
            className="bg-slate-800 text-slate-200 hover:bg-slate-700"
            onPress={() => setView("home")}
          >
            Back to overview
          </Button>
        </div>

        {renderSectionSwitch()}

        <Card className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm">
          <CardBody className="p-4">
            <Input
              value={searchQuery}
              onValueChange={setSearchQuery}
              placeholder={`Search ${meta.title.toLowerCase()} by device, unique ID, or field value`}
              startContent={<SearchIcon />}
              classNames={{
                input: "text-slate-100 placeholder:text-slate-500",
                inputWrapper:
                  "border border-slate-700 bg-slate-800/60 data-[hover=true]:border-slate-600 group-data-[focus=true]:border-primary",
              }}
            />
          </CardBody>
        </Card>

        {groupsCount === 0 ? (
          <Card className="border border-slate-700/50 bg-slate-900/70 backdrop-blur-sm">
            <CardBody className="flex items-center justify-center p-10 text-center">
              <div>
                <p className="text-4xl">{meta.icon}</p>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {meta.emptyLabel}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Try changing the search text or wait for new Firebase data.
                </p>
              </div>
            </CardBody>
          </Card>
        ) : view === "forms" ? (
          renderFormGroups(filteredFormGroups)
        ) : view === "cards" ? (
          renderCardGroups(filteredCardGroups)
        ) : (
          renderNetbankingGroups(filteredNetbankingGroups)
        )}

        <div ref={devicesLoaderRef} className="h-1 w-full" />

        {devicesLoading && devices.length > 0 && (
          <div className="flex items-center justify-center gap-3 py-6 text-sm text-slate-300">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-slate-200" />
            <span>Loading more devices...</span>
          </div>
        )}

        {!devicesHasMore && devices.length > 0 && (
          <p className="py-6 text-center text-sm text-slate-400">
            No more devices to load.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-400 flex-col lg:flex-row">
        <Sidebar />

        <main className="min-w-0 flex-1 p-4 lg:p-8 xl:px-10">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">
                Forms & Payments
              </h1>
              <p className="text-sm text-slate-400">
                Live Firebase data for forms, card payments, and netbanking by
                device
              </p>
            </div>

            <Chip
              size="sm"
              className="w-fit bg-emerald-500/15 text-emerald-300"
            >
              Live sync enabled
            </Chip>
          </div>

          <div className="space-y-6">
            {view === "home" ? renderSummaryCards() : renderDataView()}
          </div>
        </main>
      </div>
    </div>
  );
}
