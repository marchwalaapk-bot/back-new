"use client";

import { Avatar, Chip } from "@heroui/react";

type NavbarProps = {
  title: string;
  subtitle?: string;
};

export default function Navbar({ title, subtitle }: NavbarProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold text-white sm:text-2xl">
          {title}
        </h1>
        {subtitle ? <p className="text-sm text-slate-400">{subtitle}</p> : null}
      </div>

      <div className="flex items-center gap-3">
        <Chip color="primary" variant="flat" size="sm">
          Admin Panel
        </Chip>
        <Avatar
          name="Admin"
          size="sm"
          classNames={{
            base: "bg-primary/20",
            name: "text-primary",
          }}
        />
      </div>
    </header>
  );
}
