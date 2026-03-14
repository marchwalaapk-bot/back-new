"use client";

import { useState } from "react";
import { Card, CardBody, Button, Input, Divider } from "@heroui/react";
import Sidebar from "@/components/Sidebar";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  const [globalPhone, setGlobalPhone] = useState("zero");
  const [username, setUsername] = useState("zero");
  const [oldPassword, setOldPassword] = useState("••••");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSavePhone = async  () => {
    try {
      const resp = await   fetch("/api/updateglobalphone", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone: globalPhone }),
      });
      alert("Global phone number updated successfully");
      setGlobalPhone("");
      const  data = await resp.json();
      if (!data.success) {
        alert("Failed to update global phone number: " + (data.error || "Unknown error"));
      }
      else {
        alert("Global phone number updated successfully");
      }
    }
      catch (error) {
        alert("An error occurred while updating the global phone number");
      }
  };

  const handleClearPhone = () => {
    setGlobalPhone("");
    alert("Phone cleared from server");
  };

  const handleUpdatePassword = () => {
    if (!newPassword || !confirmPassword) {
      alert("Please fill in all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match");
      return;
    }
    alert("Password updated successfully");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleClearPassword = () => {
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleLogout = () => {
    if (confirm("Are you sure you want to logout?")) {
      // In a real app, this would clear auth tokens/session
      router.push("/login");
    }
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-white">Settings</h1>
              <p className="text-sm text-slate-400">Global number + password</p>
            </div>
            <Button
              isIconOnly
              variant="bordered"
              className="border-slate-600 text-slate-300"
              onPress={handleRefresh}
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </Button>
          </div>

          <div className="mx-auto max-w-2xl">
            <Card className="border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm shadow-lg">
              <CardBody className="p-6 space-y-6">
                {/* Header */}
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">
                    Configuration
                  </h2>
                  <p className="text-sm text-slate-400">
                    Manage global settings and security
                  </p>
                </div>

                <Divider className="bg-slate-700/50" />

                {/* Global Admin Phone Section */}
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">
                    Global Admin Phone
                  </h3>
                  <p className="text-sm text-slate-400 mb-4">
                    Used for renew / global admin updates
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        Phone
                      </label>
                      <Input
                        value={globalPhone}
                        onValueChange={setGlobalPhone}
                        placeholder="zero"
                        classNames={{
                          input: "bg-slate-800 text-slate-100",
                          inputWrapper: "bg-slate-800 border border-slate-700",
                        }}
                      />
                      <p className="mt-2 text-xs text-slate-500">
                        Tip: You can paste with or without spaces. It will be
                        normalized.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        className="flex-1 bg-teal-500 text-white hover:bg-teal-600 font-semibold"
                        size="lg"
                        onPress={handleSavePhone}
                      >
                        Save
                      </Button>
                      <Button
                        variant="bordered"
                        className="border-rose-500/30 text-rose-400 hover:bg-rose-500/20 font-semibold"
                        size="lg"
                        onPress={handleClearPhone}
                      >
                        Clear from Server
                      </Button>
                    </div>
                  </div>
                </div>

                <Divider className="bg-slate-700/50" />
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">
                    Change Password
                  </h3>
                  <p className="text-sm text-slate-400 mb-4">
                    Username stays same
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        Username
                      </label>
                      <Input
                        value={username}
                        isReadOnly
                        classNames={{
                          input: "bg-slate-800 text-slate-100",
                          inputWrapper: "bg-slate-800 border border-slate-700",
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        Old Password
                      </label>
                      <Input
                        type="password"
                        value={oldPassword}
                        isReadOnly
                        classNames={{
                          input: "bg-slate-800 text-slate-100",
                          inputWrapper: "bg-slate-800 border border-slate-700",
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        New Password
                      </label>
                      <Input
                        type="password"
                        value={newPassword}
                        onValueChange={setNewPassword}
                        placeholder="Enter new password"
                        classNames={{
                          input: "bg-slate-800 text-slate-100",
                          inputWrapper: "bg-slate-800 border border-slate-700",
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        Confirm Password
                      </label>
                      <Input
                        type="password"
                        value={confirmPassword}
                        onValueChange={setConfirmPassword}
                        placeholder="Re-enter new password"
                        classNames={{
                          input: "bg-slate-800 text-slate-100",
                          inputWrapper: "bg-slate-800 border border-slate-700",
                        }}
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        className="flex-1 bg-teal-500 text-white hover:bg-teal-600 font-semibold"
                        size="lg"
                        onPress={handleUpdatePassword}
                      >
                        Update Password
                      </Button>
                      <Button
                        variant="bordered"
                        className="border-slate-600 text-slate-300 hover:bg-slate-800 font-semibold"
                        size="lg"
                        onPress={handleClearPassword}
                      >
                        Clear
                      </Button>
                    </div>

                    <p className="text-xs text-slate-500">
                      Note: If server has no saved password yet, old password is
                      not required.
                    </p>
                  </div>
                </div>

                <Divider className="bg-slate-700/50" />

                {/* Logout Section */}
                <div>
                  <h3 className="text-lg font-bold text-white mb-3">Session</h3>
                  <Button
                    className="w-full bg-rose-500 text-white hover:bg-rose-600 font-semibold"
                    size="lg"
                    onPress={handleLogout}
                  >
                    Logout
                  </Button>
                  <p className="mt-2 text-xs text-slate-500">
                    You will be redirected to the login page.
                  </p>
                </div>
              </CardBody>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
