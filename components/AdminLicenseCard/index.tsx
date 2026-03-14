"use client";

import { Card, CardBody, Button } from "@heroui/react";
import { useState, useEffect } from "react";

type AdminLicenseCardProps = {
  activeUntil: Date;
  purchaseDate: Date;
  panelId: string;
};

export default function AdminLicenseCard({
  activeUntil,
  purchaseDate,
  panelId,
}: AdminLicenseCardProps) {
  const [timeRemaining, setTimeRemaining] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date();
      const difference = activeUntil.getTime() - now.getTime();

      if (difference > 0) {
        setTimeRemaining({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeRemaining();
    const timer = setInterval(calculateTimeRemaining, 1000);
    return () => clearInterval(timer);
  }, [activeUntil]);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <Card className="border border-slate-700/50 bg-linear-to-br from-slate-900/80 to-slate-800/60 backdrop-blur-sm">
      <CardBody className="gap-4 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Admin Expires in</h3>
          <Button
            size="sm"
            className="bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/30"
            radius="full"
          >
            Renew (Telegram)
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-400">Active until:</p>
            <p className="font-semibold text-white">
              {formatDate(activeUntil)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Purchase date:</p>
            <p className="font-semibold text-white">
              {formatDate(purchaseDate)}
            </p>
          </div>
        </div>

        <div className="my-4 rounded-2xl bg-slate-950/50 p-6 border border-slate-700/30">
          <div className="flex items-center justify-center gap-2 text-center">
            <div className="flex flex-col items-center">
              <span className="text-5xl font-bold text-white tabular-nums">
                {String(timeRemaining.days).padStart(2, "0")}
              </span>
            </div>
            <span className="text-3xl font-bold text-slate-500">:</span>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-bold text-white tabular-nums">
                {String(timeRemaining.hours).padStart(2, "0")}
              </span>
            </div>
            <span className="text-3xl font-bold text-slate-500">:</span>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-bold text-white tabular-nums">
                {String(timeRemaining.minutes).padStart(2, "0")}
              </span>
            </div>
            <span className="text-3xl font-bold text-slate-500">:</span>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-bold text-white tabular-nums">
                {String(timeRemaining.seconds).padStart(2, "0")}
              </span>
            </div>
            <span className="ml-2 text-lg font-medium text-slate-400">Sec</span>
          </div>
          <p className="mt-3 text-center text-sm text-slate-400">
            Days until {formatDate(activeUntil)}
          </p>
        </div>

        <Button
          className="w-full bg-linear-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-400 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-500/30 font-semibold"
          size="lg"
          radius="lg"
        >
          Renew License (Telegram)
        </Button>

        <p className="text-center text-xs text-slate-500">
          Panel ID: <span className="font-mono text-slate-400">{panelId}</span>
        </p>
      </CardBody>
    </Card>
  );
}
