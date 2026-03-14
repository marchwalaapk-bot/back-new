"use client";

import { Card, CardBody, Button } from "@heroui/react";

type FormSubmit = {
  label: string;
  count: number;
  icon: string;
  color: string;
};

type FormSubmitsCardProps = {
  formSubmits: FormSubmit[];
};

export default function FormSubmitsCard({ formSubmits }: FormSubmitsCardProps) {
  const totalSubmits = formSubmits.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="border border-slate-700/50 bg-linear-to-br from-blue-900/20 to-slate-900/60 backdrop-blur-sm">
      <CardBody className="gap-4 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">All Form Submits</h3>
          <Button
            size="sm"
            variant="light"
            className="text-cyan-400 hover:bg-cyan-500/10"
          >
            View Forms →
          </Button>
        </div>

        <div className="grid gap-3">
          {formSubmits.map((submit, index) => (
            <div
              key={index}
              className="flex items-center justify-between rounded-lg bg-slate-800/40 p-4 border border-slate-700/30 hover:border-slate-600/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${submit.color} text-xl`}
                >
                  {submit.icon}
                </div>
                <span className="font-medium text-slate-200">
                  {submit.label}
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700/50 font-bold text-white">
                {submit.count}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between rounded-lg bg-linear-to-r from-blue-500/10 to-purple-500/10 p-4 border border-blue-500/20">
          <span className="font-semibold text-slate-200">Total Submits</span>
          <span className="text-2xl font-bold text-blue-400">
            {totalSubmits}
          </span>
        </div>
      </CardBody>
    </Card>
  );
}
