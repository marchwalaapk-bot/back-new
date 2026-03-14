"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { remove } from "firebase/database";
import { Button, Card, CardBody, Chip, Input } from "@heroui/react";
import { useRouter } from "next/navigation";
import { onValue, ref, update } from "firebase/database";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { mockDevices } from "@/data/mockDevices";
import { db } from "@/lib/firbase";

type DayFilter = "all" | "1" | "7" | "30";

type FirebaseSMSPayload = {
  body?: unknown;
  title?: unknown;
  senderNumber?: unknown;
  reciverNumber?: unknown;
  receiverNumber?: unknown;
  timestamp?: unknown;
};

type NotificationItem = {
  id: string;
  deviceId: string;
  messageId: string;
  title: string;
  body: string;
  senderNumber: string;
  receiverNumber: string;
  timestamp: string;
};

const INITIAL_VISIBLE = 30;
const LOAD_MORE_STEP = 20;

const dayFilterOptions: Array<{ label: string; value: DayFilter }> = [
  { label: "All", value: "all" },
  { label: "24h", value: "1" },
  { label: "7d", value: "7" },
  { label: "30d", value: "30" },
];

const financeKeywords = [
  "bank",
  "upi",
  "debit",
  "debited",
  "credit",
  "credited",
  "payment",
  "wallet",
  "paytm",
  "phonepe",
  "gpay",
  "google pay",
  "rs",
  "rupees",
  "neft",
  "imps",
  "card",
  "balance",
];

function toSafeText(value: unknown, fallback: string) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return fallback;
}

function toISOTime(value: unknown) {
  if (typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? new Date(0).toISOString()
      : parsed.toISOString();
  }

  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? new Date(0).toISOString()
      : parsed.toISOString();
  }

  return new Date(0).toISOString();
}

function formatTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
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

function isFinanceNotification(item: NotificationItem) {
  const content =
    `${item.title} ${item.body} ${item.senderNumber}`.toLowerCase();
  return financeKeywords.some((keyword) => content.includes(keyword));
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const [hiddenMessageIds, setHiddenMessageIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [hiddenDeviceIds, setHiddenDeviceIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    // Safety net: never stay stuck on "loading" for more than 10 s
    const timeoutId = setTimeout(() => {
      setIsLoading(false);
    }, 10_000);

    const notificationsRef = ref(db, "smsLogs");

    const unsubscribe = onValue(
      notificationsRef,
      (snapshot) => {
        // Clear loading immediately so a throw below never blocks the UI
        clearTimeout(timeoutId);
        setIsLoading(false);

        const rawData = snapshot.val() as Record<
          string,
          Record<string, FirebaseSMSPayload>
        > | null;

        if (!rawData || typeof rawData !== "object") {
          setNotifications([]);
          setFetchError(null);
          return;
        }

        const normalizedNotifications: NotificationItem[] = [];

        for (const [deviceId, deviceNotifications] of Object.entries(rawData)) {
          if (!deviceNotifications || typeof deviceNotifications !== "object") {
            continue;
          }

          for (const [messageId, payload] of Object.entries(
            deviceNotifications,
          )) {
            if (!payload || typeof payload !== "object") {
              continue;
            }

            const normalizedPayload = payload as FirebaseSMSPayload;

            normalizedNotifications.push({
              id: `${deviceId}-${messageId}`,
              deviceId,
              messageId,
              title: toSafeText(normalizedPayload.title, "New SMS"),
              body: toSafeText(normalizedPayload.body, "No message body"),
              senderNumber: toSafeText(
                normalizedPayload.senderNumber,
                "Unknown sender",
              ),
              receiverNumber: toSafeText(
                normalizedPayload.receiverNumber ??
                  normalizedPayload.reciverNumber,
                "Unknown receiver",
              ),
              timestamp: toISOTime(normalizedPayload.timestamp),
            });
          }
        }

        normalizedNotifications.sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );

        setNotifications(normalizedNotifications);
        setFetchError(null);
      },
      () => {
        clearTimeout(timeoutId);
        setNotifications([]);
        setFetchError(
          "Could not load notifications. Check your Firebase configuration.",
        );
        setIsLoading(false);
      },
    );

    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  const activeNotifications = useMemo(() => {
    return notifications.filter(
      (item) =>
        !hiddenMessageIds.has(item.id) && !hiddenDeviceIds.has(item.deviceId),
    );
  }, [notifications, hiddenMessageIds, hiddenDeviceIds]);

  const filteredNotifications = useMemo(() => {
    let result = activeNotifications;
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (normalizedQuery) {
      result = result.filter((item) => {
        const values = [
          item.deviceId,
          item.messageId,
          item.title,
          item.body,
          item.senderNumber,
          item.receiverNumber,
        ];

        return values.some((value) =>
          value.toLowerCase().includes(normalizedQuery),
        );
      });
    }

    if (dayFilter !== "all") {
      const days = Number(dayFilter);
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

      result = result.filter((item) => {
        const timestamp = new Date(item.timestamp).getTime();
        return !Number.isNaN(timestamp) && timestamp >= cutoff;
      });
    }

    return result;
  }, [activeNotifications, dayFilter, searchQuery]);

  const uniqueDevicesCount = useMemo(() => {
    return new Set(activeNotifications.map((item) => item.deviceId)).size;
  }, [activeNotifications]);

  const financeCount = useMemo(() => {
    return activeNotifications.filter(isFinanceNotification).length;
  }, [activeNotifications]);

  const hiddenCount = notifications.length - activeNotifications.length;

  const visibleItems = useMemo(
    () => filteredNotifications.slice(0, visibleCount),
    [filteredNotifications, visibleCount],
  );

  const hasMore = visibleCount < filteredNotifications.length;

  const getDeviceStatus = (deviceId: string) => {
    const device = mockDevices.find((entry) => entry.deviceId === deviceId);
    return device?.status ?? "offline";
  };

  const handleOpenDevice = (deviceId: string) => {
    router.push(`/devices/${encodeURIComponent(deviceId)}`);
  };


  const deleteNotification = async  (notificationId: string) => {
    await remove(ref(db, `smsLogs/${notificationId.split("-")[0]}/${notificationId.split("-")[1]}`));
    setHiddenMessageIds((previous) => {
      const next = new Set(previous);
      next.add(notificationId);
      return next;
    });
  };

  const hideDevice = (deviceId: string) => {
    setHiddenDeviceIds((previous) => {
      const next = new Set(previous);
      next.add(deviceId);
      return next;
    });
  };

  const hideAllShown = () => {
    setHiddenMessageIds((previous) => {
      const next = new Set(previous);
      for (const item of filteredNotifications) {
        next.add(item.id);
      }
      return next;
    });
  };

  const resetHidden = () => {
    setHiddenMessageIds(new Set());
    setHiddenDeviceIds(new Set());
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDayFilter("all");
  };

  // Reset visible slice whenever filters / search / hidden sets change
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [searchQuery, dayFilter, hiddenMessageIds, hiddenDeviceIds]);

  // IntersectionObserver — appends next 20 when sentinel enters viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting || loadingMoreRef.current) return;
        if (visibleCount >= filteredNotifications.length) return;

        loadingMoreRef.current = true;
        setIsLoadingMore(true);

        // Small delay so the spinner is visible briefly
        setTimeout(() => {
          setVisibleCount((prev) =>
            Math.min(prev + LOAD_MORE_STEP, filteredNotifications.length),
          );
          setIsLoadingMore(false);
          loadingMoreRef.current = false;
        }, 350);
      },
      { root: null, rootMargin: "0px 0px 300px 0px", threshold: 0 },
    );

    const el = loaderRef.current;
    if (el) observer.observe(el);
    return () => {
      if (el) observer.unobserve(el);
      observer.disconnect();
    };
  }, [visibleCount, filteredNotifications.length]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-400 flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <Navbar
            title="Notifications"
            subtitle="Incoming SMS events captured from monitored devices"
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
              <CardBody className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Total Events
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {notifications.length}
                </p>
              </CardBody>
            </Card>

            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
              <CardBody className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Visible
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {visibleItems.length}
                  {filteredNotifications.length > visibleItems.length && (
                    <span className="ml-1 text-sm font-normal text-slate-400">
                      / {filteredNotifications.length}
                    </span>
                  )}
                </p>
              </CardBody>
            </Card>

            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
              <CardBody className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Devices
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {uniqueDevicesCount}
                </p>
              </CardBody>
            </Card>

            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
              <CardBody className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Finance Tagged
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {financeCount}
                </p>
              </CardBody>
            </Card>
          </div>

          <Card className="mt-6 border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
            <CardBody className="space-y-4 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <Input
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Search by device, sender, receiver, title, body, or message ID"
                  className="w-full"
                  classNames={{
                    inputWrapper:
                      "bg-slate-800/50 border border-slate-700/50 hover:border-slate-600",
                  }}
                />

                <div className="flex flex-wrap gap-2">
                  {dayFilterOptions.map((option) => (
                    <Button
                      key={option.value}
                      size="sm"
                      variant={dayFilter === option.value ? "solid" : "flat"}
                      color={dayFilter === option.value ? "primary" : "default"}
                      onPress={() => setDayFilter(option.value)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="bordered"
                  className="border-slate-600 text-slate-300"
                  onPress={() => window.location.reload()}
                >
                  Refresh
                </Button>

                <Button size="sm" variant="flat" onPress={resetFilters}>
                  Reset Filters
                </Button>

                <Button
                  size="sm"
                  color="danger"
                  variant="flat"
                  onPress={hideAllShown}
                  isDisabled={filteredNotifications.length === 0}
                >
                  Hide All Shown
                </Button>

                <Button
                  size="sm"
                  color="secondary"
                  variant="flat"
                  onPress={resetHidden}
                  isDisabled={hiddenCount === 0}
                >
                  Restore Hidden ({hiddenCount})
                </Button>
              </div>
            </CardBody>
          </Card>

          <div className="mt-6 space-y-4">
            {isLoading && (
              <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
                <CardBody className="p-8 text-center text-slate-300">
                  Loading notifications...
                </CardBody>
              </Card>
            )}

            {!isLoading && fetchError && (
              <Card className="border border-rose-500/40 bg-rose-500/10">
                <CardBody className="p-6">
                  <p className="text-sm text-rose-200">{fetchError}</p>
                </CardBody>
              </Card>
            )}

            {!isLoading &&
              !fetchError &&
              filteredNotifications.length === 0 && (
                <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
                  <CardBody className="p-8 text-center">
                    <p className="text-slate-300">
                      No notifications match this view.
                    </p>
                  </CardBody>
                </Card>
              )}

            {!isLoading &&
              !fetchError &&
              visibleItems.map((item) => {
                const status = getDeviceStatus(item.deviceId);

                return (
                  <Card
                    key={item.id}
                    className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm"
                  >
                    <CardBody className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-400">Message ID</p>
                          <p className="text-sm font-semibold text-slate-100">
                            {item.messageId}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isFinanceNotification(item) ? (
                            <Chip size="sm" color="warning" variant="flat">
                              Finance
                            </Chip>
                          ) : null}

                          <Chip
                            size="sm"
                            className={
                              status === "online"
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            }
                          >
                            {status === "online" ? "Online" : "Offline"}
                          </Chip>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1 text-sm text-slate-300">
                        <p>
                          <span className="text-slate-400">Device:</span>{" "}
                          {item.deviceId}
                        </p>
                        <p>
                          <span className="text-slate-400">From:</span>{" "}
                          {item.senderNumber}
                        </p>
                        <p>
                          <span className="text-slate-400">To:</span>{" "}
                          {item.receiverNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatTimestamp(item.timestamp)}
                        </p>
                      </div>

                      <div className="mt-3 rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
                        <p className="text-sm font-medium text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">
                          {item.body}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          color="primary"
                          variant="flat"
                          onPress={() => handleOpenDevice(item.deviceId)}
                        >
                          Open Device
                        </Button>

                        <Button
                          size="sm"
                          color="danger"
                          variant="flat"
                          onPress={() => deleteNotification(item.id)}
                        >
                          Delete
                        </Button>

                        <Button
                          size="sm"
                          variant="bordered"
                          className="border-rose-500/40 text-rose-400"
                          onPress={() => hideDevice(item.deviceId)}
                        >
                          Hide Device
                        </Button>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}

            {/* Sentinel div — observed by IntersectionObserver */}
            {!isLoading && !fetchError && (
              <div ref={loaderRef} className="h-1 w-full" />
            )}

            {isLoadingMore && (
              <div className="flex items-center justify-center gap-3 py-6 text-sm text-slate-300">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-slate-200" />
                <span>Loading more notifications...</span>
              </div>
            )}

            {!isLoading &&
              !fetchError &&
              !hasMore &&
              filteredNotifications.length > 0 && (
                <p className="py-6 text-center text-sm text-slate-400">
                  All {filteredNotifications.length} notifications loaded.
                </p>
              )}
          </div>
        </main>
      </div>
    </div>
  );
}
