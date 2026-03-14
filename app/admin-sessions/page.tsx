"use client";

import { useState } from "react";
import { Card, CardBody, Button, Chip } from "@heroui/react";
import Sidebar from "@/components/Sidebar";
import {
  getActiveDevicesCount,
  getTotalSessionsCount,
  getAdminSessions,
  logoutSession,
  logoutAllSessions,
} from "@/data/mockAdminSessions";

export default function AdminSessionsPage() {
  const [sessions, setSessions] = useState(getAdminSessions());
  const activeDevices = getActiveDevicesCount();
  const totalSessions = getTotalSessionsCount();

  const handleLogout = (sessionId: string) => {
    logoutSession(sessionId);
    setSessions([...getAdminSessions()]);
  };

  const handleLogoutAll = () => {
    logoutAllSessions();
    setSessions([...getAdminSessions()]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <div className="mx-auto max-w-2xl">
            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg mb-6">
              <CardBody className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h1 className="text-2xl font-bold text-white mb-1">
                      Admin Sessions
                    </h1>
                    <p className="text-sm text-slate-300">
                      Active admin sessions connected to devices
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="bordered"
                      className="border-slate-600 text-slate-300"
                      onPress={() => window.location.reload()}
                    >
                      Refresh
                    </Button>
                    <Button
                      size="sm"
                      className="bg-rose-500 text-white hover:bg-rose-600"
                      onPress={handleLogoutAll}
                    >
                      Logout All
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                    <p className="text-xs text-slate-400 mb-1">
                      Active devices
                    </p>
                    <p className="text-3xl font-bold text-white">
                      {activeDevices}
                    </p>
                  </div>
                  <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                    <p className="text-xs text-slate-400 mb-1">
                      Total sessions
                    </p>
                    <p className="text-3xl font-bold text-white">
                      {totalSessions}
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Sessions List */}
            <div className="space-y-4">
              {sessions.map((session) => (
                <Card
                  key={session.id}
                  className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg"
                >
                  <CardBody className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white">
                          {session.deviceName}
                        </h3>
                        <Chip
                          size="sm"
                          className={
                            session.status === "active"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : "bg-slate-500/20 text-slate-400 border border-slate-500/30"
                          }
                        >
                          {session.status === "active" ? "Active" : "Inactive"}
                        </Chip>
                      </div>
                      <Button
                        size="sm"
                        className="bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30"
                        onPress={() => handleLogout(session.id)}
                        isDisabled={session.status === "inactive"}
                      >
                        Logout
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Admin:</span>
                        <span className="text-slate-200">
                          {session.adminName}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Last seen:</span>
                        <span className="text-slate-200">
                          {formatDate(session.lastSeen)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Admins:</span>
                        <span className="text-slate-200">
                          {session.adminCount}
                        </span>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}

              {sessions.length === 0 && (
                <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
                  <CardBody className="p-8 text-center">
                    <p className="text-slate-400">No active sessions</p>
                  </CardBody>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
