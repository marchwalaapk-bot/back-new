"use client";

import { useState } from "react";
import { Card, CardBody, Input, Button, Chip } from "@heroui/react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { getFavorites } from "@/data/mockFavorites";

export default function FavoritesPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const favorites = getFavorites();

  const filteredFavorites = favorites.filter((device) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      device.deviceName.toLowerCase().includes(query) ||
      device.modelName.toLowerCase().includes(query) ||
      device.deviceId.toLowerCase().includes(query)
    );
  });

  const handleDeviceClick = (deviceId: string) => {
    router.push(`/devices/${deviceId}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <div className="mx-auto max-w-2xl">
            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg mb-6">
              <CardBody className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white mb-1">
                      Favorites
                    </h1>
                    <p className="text-sm text-slate-300">
                      Quick access to your favorite devices
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Total:</p>
                      <p className="text-lg font-bold text-white">
                        {favorites.length}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="bordered"
                      className="border-slate-600 text-slate-300"
                      onPress={() => window.location.reload()}
                    >
                      Refresh
                    </Button>
                  </div>
                </div>

                <Input
                  placeholder="Search device id"
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  classNames={{
                    input:
                      "bg-slate-800 text-slate-100 placeholder:text-slate-500",
                    inputWrapper: "bg-slate-800 border border-slate-700",
                  }}
                />

                <div className="mt-4">
                  <p className="text-xs text-slate-400">
                    Showing {filteredFavorites.length}
                  </p>
                </div>
              </CardBody>
            </Card>

            {/* Favorites List */}
            {filteredFavorites.length > 0 ? (
              <div className="space-y-4">
                {filteredFavorites.map((device) => (
                  <Card
                    key={device.id}
                    isPressable
                    onPress={() => handleDeviceClick(device.id)}
                    className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg hover:shadow-xl hover:border-slate-600 transition-all cursor-pointer"
                  >
                    <CardBody className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-white">
                            {device.deviceName}
                          </h3>
                          <p className="text-sm text-slate-400">
                            {device.modelName}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {device.deviceId}
                          </p>
                        </div>
                        <Chip
                          size="sm"
                          className={
                            device.status === "online"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                          }
                        >
                          {device.status === "online" ? "Online" : "Offline"}
                        </Chip>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
                <CardBody className="p-8 text-center">
                  <p className="text-slate-400">
                    No favorites yet. Mark devices as favorite from Devices or
                    Device detail.
                  </p>
                </CardBody>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
