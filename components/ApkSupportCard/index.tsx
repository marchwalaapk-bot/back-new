"use client";

import { Card, CardBody, Button } from "@heroui/react";

type ApkSupportCardProps = {
  panelId: string;
};

export default function ApkSupportCard({ panelId }: ApkSupportCardProps) {
  const handleContactSupport = () => {
    const message = `hello sir fixmy harmfull + ${panelId}`;
    // In a real app, this would open WhatsApp with the pre-filled message
    console.log("Opening WhatsApp with message:", message);
    alert(`WhatsApp would open with message: ${message}`);
  };

  return (
    <Card className="border border-amber-700/30 bg-linear-to-br from-amber-900/20 to-slate-900/60 backdrop-blur-sm">
      <CardBody className="gap-4 p-6">
        <h3 className="text-lg font-bold text-white">Fix My Apk Harmfull</h3>

        <div className="rounded-lg bg-amber-500/10 p-4 border border-amber-500/20">
          <p className="font-semibold text-amber-300 text-sm mb-2">
            Need help for harmful/fix issue?
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            Click below and WhatsApp will open with auto message:{" "}
            <span className="font-mono text-amber-400">
              hello sir fixmy harmfull
            </span>{" "}
            + your panel id.
          </p>
        </div>

        <Button
          className="w-full bg-linear-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/30 font-semibold"
          size="lg"
          radius="lg"
          onPress={handleContactSupport}
        >
          contact Harmfull team
        </Button>

        <p className="text-center text-xs text-slate-500">
          Panel ID: <span className="font-mono text-slate-400">{panelId}</span>
        </p>
      </CardBody>
    </Card>
  );
}
