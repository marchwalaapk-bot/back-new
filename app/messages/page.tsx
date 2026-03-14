"use client";

import MessageTable from "@/components/MessageTable";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { mockMessages } from "@/data/mockMessages";

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <Sidebar />

        <main className="flex-1 p-4 lg:p-8">
          <Navbar
            title="Messages"
            subtitle="Review message events captured from all monitored devices"
          />

          <MessageTable messages={mockMessages} />
        </main>
      </div>
    </div>
  );
}
