"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/react";
import { db } from "@/lib/firbase";
import { ref, update } from "firebase/database";
import { FaRegStar, FaStar } from "react-icons/fa";
import Devices, { DeviceStatus } from "@/types/devicetype";

type DeviceTableProps = {
  devices: Devices[];
};

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

const SearchIcon = () => (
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

export default function DeviceTable({ devices }: DeviceTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DeviceStatus>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [favoriteUpdatingIds, setFavoriteUpdatingIds] = useState<Set<string>>(
    new Set(),
  );

  async function checkStatus(deviceId: string, fcmToken: string) {
    setCheckingIds((prev) => new Set(prev).add(deviceId));

    try {
      const response = await fetch("/api/checkstatus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: fcmToken,
          title: "Status Check",
          body: "Checking device status, please wait...",
        }),
      });

      const result = await response.json();

      if (!result.success) {
        console.error("Failed to check status:", result.error);
      }
    } catch (error) {
      console.error("Error while checking status:", error);
    } finally {
      setCheckingIds((prev) => {
        const next = new Set(prev);
        next.delete(deviceId);
        return next;
      });
    }
  }

  async function toggleFavorite(deviceId: string, currentValue: boolean) {
    setFavoriteUpdatingIds((prev) => new Set(prev).add(deviceId));

    try {
      const deviceRef = ref(db, `registeredDevices/${deviceId}`);
      await update(deviceRef, { isfavorite: !currentValue });
    } catch (error) {
      console.error("Failed to update favorite state", error);
    } finally {
      setFavoriteUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(deviceId);
        return next;
      });
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const filteredDevices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return devices.filter((device) => {
      const matchesStatus =
        statusFilter === "all" ||
        device.onlineStatus === statusFilter;
      const matchesQuery =
        query.length === 0 ||
        device.deviceId.toLowerCase().includes(query) ||
        device.model.toLowerCase().includes(query) ||
        device.brand.toLowerCase().includes(query) ||
        device.androidVersion.toLowerCase().includes(query);

      return matchesStatus && matchesQuery;
    });
  }, [devices, searchQuery, statusFilter]);

  if (isLoading) {
    return (
      <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
        <CardBody className="space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full rounded-lg" />
          ))}
        </CardBody>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
      <CardBody>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Search by device ID, model, or OS version"
            startContent={<SearchIcon />}
            className="max-w-xl"
            classNames={{
              inputWrapper:
                "bg-slate-800/50 border-slate-700/50 hover:border-slate-600",
            }}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={statusFilter === "all" ? "solid" : "flat"}
              color={statusFilter === "all" ? "primary" : "default"}
              onPress={() => setStatusFilter("all")}
            >
              All
            </Button>
            <Button
              size="sm"
              variant={statusFilter === "online" ? "solid" : "flat"}
              color={statusFilter === "online" ? "success" : "default"}
              onPress={() => setStatusFilter("online")}
            >
              Online
            </Button>
            <Button
              size="sm"
              variant={statusFilter === "offline" ? "solid" : "flat"}
              color={statusFilter === "offline" ? "danger" : "default"}
              onPress={() => setStatusFilter("offline")}
            >
              Offline
            </Button>
          </div>
        </div>

        <Table
          aria-label="Devices table for admin monitoring"
          classNames={{
            wrapper: "bg-transparent",
            th: "bg-slate-800/50 text-slate-300",
            td: "text-slate-200",
          }}
        >
          <TableHeader>
            <TableColumn>DEVICE ID</TableColumn>
            <TableColumn>MOBILE MODEL</TableColumn>
            <TableColumn>OS VERSION</TableColumn>
            <TableColumn>STATUS</TableColumn>
            <TableColumn>LAST ACTIVE</TableColumn>
            <TableColumn>ACTIONS</TableColumn>
          </TableHeader>
          <TableBody emptyContent="No devices found.">
            {filteredDevices.map((device) => (
              <TableRow key={device.deviceId}>
                <TableCell>
                  <Link
                    href={`/devices/${encodeURIComponent(device.deviceId)}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {device.deviceId}
                  </Link>
                </TableCell>
                <TableCell>{device.model + " " + device.brand}</TableCell>
                <TableCell>{device.androidVersion}</TableCell>
                <TableCell>
                  <Chip
                    size="sm"
                    color={device.onlineStatus === "online" ? "success" : "danger"}
                    variant="flat"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          device.onlineStatus === "online" ? "bg-emerald-400" : "bg-rose-400"
                        }`}
                      />
                      {device.onlineStatus === "online" ? "Online" : "Offline"}
                    </span>
                  </Chip>
                </TableCell>
                <TableCell>{formatDate(device.lastChecked)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="flat"
                      color="primary"
                      isLoading={checkingIds.has(device.deviceId)}
                      onPress={() =>
                        checkStatus(device.deviceId, device.fcmToken)
                      }
                    >
                      Check Status
                    </Button>

                    <Button
                      isIconOnly
                      size="sm"
                      variant="flat"
                      color={device.isfavorite ? "warning" : "default"}
                      isLoading={favoriteUpdatingIds.has(device.deviceId)}
                      aria-label={
                        device.isfavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      onPress={() =>
                        toggleFavorite(device.deviceId, Boolean(device.isfavorite))
                      }
                    >
                      {device.isfavorite ? (
                        <FaStar className="h-4 w-4" />
                      ) : (
                        <FaRegStar className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardBody>
    </Card>
  );
}
