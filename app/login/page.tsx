"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@heroui/react";

export default function LoginPage() {
  const router = useRouter();
  const [authCode, setAuthCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (document.cookie.includes("monetio-admin-auth=1")) {
      router.replace("/dashboard");
    }
  }, [router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!authCode.trim()) {
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      document.cookie =
        "monetio-admin-auth=1; path=/; max-age=28800; samesite=lax";
      router.push("/dashboard");
    }, 800);
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 px-4">
      {/* Background gradient effect */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 via-slate-950 to-slate-950" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.1),transparent_50%)]" />

      {/* Monitor Icon */}
      <div className="relative z-10 mb-8">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-900/80 backdrop-blur-sm border border-blue-500/30 shadow-lg shadow-blue-500/20">
          <svg
            className="h-10 w-10 text-blue-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <rect x="2" y="3" width="20" height="14" rx="2" strokeWidth="2" />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M8 21h8M12 17v4"
            />
          </svg>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-md text-center">
        <h1 className="mb-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Sign in to Mr. Monitor
        </h1>
        <p className="mb-10 text-base text-slate-400">
          Access your dashboard and tools.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            type="text"
            placeholder="Enter authentication code"
            value={authCode}
            onValueChange={setAuthCode}
            size="lg"
            classNames={{
              input: "text-center text-lg tracking-widest",
              inputWrapper:
                "bg-slate-900/50 backdrop-blur-sm border-slate-700 hover:border-blue-500/50 transition-colors",
            }}
            isRequired
            autoFocus
          />

          <Button
            type="submit"
            size="lg"
            className="w-full bg-blue-600 font-semibold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-500 hover:shadow-blue-500/50"
            isLoading={isSubmitting}
          >
            Sign In
          </Button>
        </form>

        <div className="mt-6">
          <Button
            size="lg"
            className="w-full bg-emerald-600 font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:bg-emerald-500 hover:shadow-emerald-500/50"
            startContent={
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
            }
            onPress={() => {
              window.open(
                "https://wa.me/1234567890?text=Hello%20I%20need%20help%20with%20Mr.%20Monitor",
                "_blank",
              );
            }}
          >
            Contact on WhatsApp
          </Button>
        </div>

        <p className="mt-8 text-sm text-slate-500">
          Remote Mobile Monitoring • Admin Portal
        </p>
      </div>
    </div>
  );
}
