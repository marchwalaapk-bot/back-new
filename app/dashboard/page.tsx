"use client";
import { Card, CardBody, Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import StatsCards from "@/components/StatsCards";
import AdminLicenseCard from "@/components/AdminLicenseCard";
import ApkSupportCard from "@/components/ApkSupportCard";
import FormSubmitsCard from "@/components/FormSubmitsCard";
import { getActiveDevicesCount, mockDevices } from "@/data/mockDevices";
import { mockMessages } from "@/data/mockMessages";
import { mockSMSMessages } from "@/data/mockSMS";

export default function DashboardPage() {
  const router = useRouter();
  const activeDevicesCount = getActiveDevicesCount();
  const totalMessages = mockMessages.length;
  const totalRegisteredDevices = mockDevices.length;
  const totalSMS = mockSMSMessages.length;

  const handleLogout = () => {
    if (confirm("Are you sure you want to logout?")) {
      router.push("/login");
    }
  };

  // Dummy data for admin license
  const licenseData = {
    activeUntil: new Date("2026-03-20"),
    purchaseDate: new Date("2026-02-18"),
    panelId: "Hdfc-8march",
  };

  // Dummy data for form submits
  const formSubmits = [
    { label: "Form Submits", count: 12, icon: "📝", color: "bg-yellow-500/20" },
    { label: "Card Payments", count: 9, icon: "💳", color: "bg-orange-500/20" },
    {
      label: "Net Banking Lists",
      count: 8,
      icon: "🏦",
      color: "bg-blue-500/20",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-400 flex-col lg:flex-row">
        <Sidebar />

        <main className="min-w-0 flex-1 p-4 lg:p-8 xl:px-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-white">Dashboard</h1>
              <p className="text-sm text-slate-400">
                High-level view of active endpoints and collected communications
              </p>
            </div>
            <Button
              size="sm"
              className="bg-rose-500 text-white hover:bg-rose-600"
              onPress={handleLogout}
            >
              Logout
            </Button>
          </div>

          <StatsCards
            activeDevicesCount={activeDevicesCount}
            totalMessages={totalMessages}
            totalRegisteredDevices={totalRegisteredDevices}
          />

          {/* Total Messages Section */}
          <Card className="mt-6 border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
            <CardBody className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">
                    Total Messages (SMS)
                  </p>
                  <p className="text-4xl font-bold text-white">{totalSMS}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    Incoming SMS from all devices
                  </p>
                </div>
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-teal-500/20 text-3xl">
                  💬
                </div>
              </div>
            </CardBody>
          </Card>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2 2xl:grid-cols-3">
            <AdminLicenseCard
              activeUntil={licenseData.activeUntil}
              purchaseDate={licenseData.purchaseDate}
              panelId={licenseData.panelId}
            />

            <ApkSupportCard panelId={licenseData.panelId} />

            <FormSubmitsCard formSubmits={formSubmits} />
          </div>

          <Card className="mt-6 border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
            <CardBody>
              <h2 className="text-base font-semibold text-white">
                Monitoring Summary
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                {activeDevicesCount} of {totalRegisteredDevices} devices are
                currently online. Message ingestion is active across all
                registered endpoints.
              </p>
            </CardBody>
          </Card>
        </main>
      </div>
    </div>
  );
}
