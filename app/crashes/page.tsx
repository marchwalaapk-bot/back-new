"use client";

import { useState } from "react";
import { Card, CardBody, Input, Button } from "@heroui/react";
import Sidebar from "@/components/Sidebar";
import { getCrashLogsByDeviceId, type CrashLog } from "@/data/mockCrashLogs";

export default function CrashesPage() {
  const [deviceId, setDeviceId] = useState("");
  const [crashes, setCrashes] = useState<CrashLog[]>([]);
  const [selectedCrash, setSelectedCrash] = useState<CrashLog | null>(null);

  const handleLoadCrashes = () => {
    if (deviceId.trim()) {
      const logs = getCrashLogsByDeviceId(deviceId.trim());
      setCrashes(logs);
      setSelectedCrash(null);
    }
  };

  const handleClear = () => {
    setDeviceId("");
    setCrashes([]);
    setSelectedCrash(null);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-2",
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <div className="mx-auto max-w-5xl">
            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg mb-6">
              <CardBody className="p-6">
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-white mb-1">
                    Crashes
                  </h1>
                  <p className="text-sm text-slate-300">
                    Per-device crash logs
                  </p>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Enter deviceId (uniqueid)"
                    value={deviceId}
                    onValueChange={setDeviceId}
                    classNames={{
                      input:
                        "bg-slate-800 text-slate-100 placeholder:text-slate-500",
                      inputWrapper: "bg-slate-800 border border-slate-700",
                    }}
                    className="flex-1"
                  />
                  <Button
                    className="bg-teal-500 text-white hover:bg-teal-600"
                    onPress={handleLoadCrashes}
                  >
                    Load Crashes
                  </Button>
                  <Button
                    variant="bordered"
                    className="border-slate-600 text-slate-300"
                    onPress={handleClear}
                  >
                    Clear
                  </Button>
                </div>
              </CardBody>
            </Card>

            {/* Crash List and Viewer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Crash List */}
              <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg">
                <CardBody className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-white">Crash List</h2>
                    <span className="text-xs text-slate-400">
                      {crashes.length}
                    </span>
                  </div>

                  {crashes.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {crashes.map((crash) => (
                        <button
                          key={crash.id}
                          onClick={() => setSelectedCrash(crash)}
                          className={`w-full text-left p-3 rounded-lg border transition-all ${
                            selectedCrash?.id === crash.id
                              ? "bg-slate-700/50 border-slate-600"
                              : "bg-slate-800/50 border-slate-700/50 hover:bg-slate-800"
                          }`}
                        >
                          <p className="text-sm font-medium text-white truncate">
                            {crash.errorMessage}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {formatDate(crash.timestamp)}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            v{crash.appVersion}
                          </p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-slate-400">No crashes loaded.</p>
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Crash Viewer */}
              <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg">
                <CardBody className="p-6">
                  <h2 className="text-lg font-bold text-white mb-4">
                    Crash Viewer
                  </h2>

                  {selectedCrash ? (
                    <div className="space-y-4">
                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-1">
                          Error Message
                        </p>
                        <p className="text-sm text-white">
                          {selectedCrash.errorMessage}
                        </p>
                      </div>

                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-1">Device ID</p>
                        <p className="text-sm text-white break-all">
                          {selectedCrash.deviceId}
                        </p>
                      </div>

                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-1">Timestamp</p>
                        <p className="text-sm text-white">
                          {formatDate(selectedCrash.timestamp)}
                        </p>
                      </div>

                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-1">
                          App Version
                        </p>
                        <p className="text-sm text-white">
                          v{selectedCrash.appVersion}
                        </p>
                      </div>

                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-2">
                          Stack Trace
                        </p>
                        <pre className="text-xs text-slate-200 whitespace-pre-wrap font-mono overflow-x-auto">
                          {selectedCrash.stackTrace}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-slate-400">Select a crash</p>
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
