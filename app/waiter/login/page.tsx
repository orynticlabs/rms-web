"use client";

// Employee ID + password login for the Waiter Panel — same /api/auth/login, same session cookie,
// same restaurant_cafe_management_os.users row as the desktop admin login (app/admin/login); only
// the lookup field differs (Employee ID = the account's existing 5-digit user_id, see
// orycms/lib/identity-ids.ts, shown on every account's own Profile page already — not a second ID
// system). See orycms/hooks/use-orycms-session.tsx for why a signed-in waiter lands on /waiter and
// not /admin.

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

function WaiterLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleSignIn = async () => {
    if (isSubmitting) return;
    if (!/^\d{5}$/.test(employeeId)) {
      setError("Enter your 5-digit Employee ID.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/backend/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, password }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !data?.success) {
        setError(data?.error?.message ?? "Incorrect Employee ID or password.");
        setIsSubmitting(false);
        return;
      }

      const from = searchParams.get("from") ?? "";
      router.push(from && from.startsWith("/waiter") ? from : "/waiter");
    } catch {
      setError("Network error. Please try again.");
      setIsSubmitting(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isSubmitting) handleSignIn();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-10 text-foreground">
      <div className="w-full max-w-[360px]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-orange text-white">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight">Waiter Panel</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">Sign in with your Employee ID</p>
          </div>
        </div>

        <div className="mt-8 space-y-4" onKeyDown={onKey}>
          <div className="space-y-1.5">
            <Label htmlFor="employeeId">Employee ID</Label>
            <Input
              id="employeeId"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder="00000"
              inputMode="numeric"
              maxLength={5}
              autoFocus
              className="h-12 text-center font-mono text-[20px] tracking-[0.3em]"
              onKeyDown={(e) => e.key === "Enter" && passwordRef.current?.focus()}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <PasswordInput id="password" ref={passwordRef} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12" />
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[12.5px] text-destructive">{error}</div>
          )}

          <Button className="h-12 w-full text-[15px]" onClick={handleSignIn} disabled={isSubmitting}>
            <Lock className="mr-2 h-4 w-4" />
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </div>

        <p className="mt-6 text-center text-[11.5px] text-muted-foreground">
          Your Employee ID is on your account — ask your manager if you don&apos;t have it.
        </p>
      </div>
    </div>
  );
}

export default function WaiterLoginPage() {
  return (
    <Suspense fallback={null}>
      <WaiterLoginForm />
    </Suspense>
  );
}
