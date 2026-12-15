"use client";

// Signs in with the same catalog identity used on the catalog site (catalog_users), via
// /api/auth/login — see AGENTS.md "Build order" / "Plan-wise feature gating". Only accounts
// with an active entitlement for this product can sign in here; everything else (wrong
// password, unknown account, no entitlement, rate limit) surfaces as the server's message.

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChefHat, KeyRound, Lock, Mail, ClipboardList, LineChart, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { onAutofillSync } from "@/lib/utils";
import { desktopLogin } from "@/lib/backend-api";
import { isDesktopApp } from "@/lib/desktop";

const highlights = [
  {
    icon: ClipboardList,
    title: "Orders, synced everywhere",
    body: "Dine-in, takeaway and online orders land in one queue the kitchen and counter both see.",
  },
  {
    icon: ChefHat,
    title: "Kitchen tickets, not shouting",
    body: "KOT/KDS routing to the right station, with status from new to ready.",
  },
  {
    icon: LineChart,
    title: "Food cost you can see",
    body: "Recipes, ingredient deduction and day-close reporting in one place.",
  },
];

type Step = "login" | "forgot-email" | "forgot-otp" | "forgot-reset" | "forgot-done";

// public/orynticlabs-logo.png is black text on a transparent background (4202×577, ~7.3:1).
function BrandLockup() {
  return (
    <div className="flex items-center gap-3">
      <Image src="/orynticlabs-logo.png" alt="OrynticLabs" width={146} height={20} priority className="h-5 w-auto shrink-0" />
      <span className="h-4 w-px bg-border-strong" aria-hidden />
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Restaurant &amp; Café OS</span>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Forgot-password flow state — kept separate from the sign-in fields above.
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  // Resend-code cooldown — seconds remaining until "Resend code" is clickable again. Mirrors the
  // server's own per-email cooldown (see RESEND_COOLDOWN_SECONDS in forgot-password/route.ts);
  // this is UX only, the server is the real enforcement, so the two can drift slightly (e.g. a
  // network-slow request) without anything breaking — the server will just reject an early resend
  // and hand back a fresh retryAfterSeconds to resync this countdown.
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  const startForgotPassword = () => {
    setError(null);
    setResetEmail(emailRef.current?.value.trim() || email);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setDevOtp(null);
    setResendCooldown(0);
    setStep("forgot-email");
  };

  const handleSendOtp = async () => {
    if (isSubmitting || resendCooldown > 0) return;
    if (!resetEmail || !/^\S+@\S+\.\S+$/.test(resetEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message: string; code?: string; retryAfterSeconds?: number };
        data?: { message: string; devOtp?: string; resendAfterSeconds?: number };
      } | null;
      if (!res.ok || !data?.success) {
        // A too-soon resend still starts (or resyncs) the countdown from the server's real
        // remaining time, instead of leaving the button clickable while the server keeps rejecting it.
        if (data?.error?.code === "RESEND_COOLDOWN" && data.error.retryAfterSeconds) {
          setResendCooldown(data.error.retryAfterSeconds);
        }
        setError(data?.error?.message ?? "Something went wrong. Please try again.");
        return;
      }
      setDevOtp(data.data?.devOtp ?? null);
      setResendCooldown(data.data?.resendAfterSeconds ?? 30);
      setStep("forgot-otp");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (isSubmitting) return;
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !data?.success) {
        setError(data?.error?.message ?? "Incorrect or expired code.");
        return;
      }
      setStep("forgot-reset");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (isSubmitting) return;
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp, newPassword }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !data?.success) {
        setError(data?.error?.message ?? "Something went wrong. Please try again.");
        return;
      }
      setStep("forgot-done");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const backToSignIn = () => {
    setError(null);
    setEmail(resetEmail);
    setPassword("");
    setStep("login");
  };

  const redirectAfterLogin = () => {
    const from = searchParams.get("from") ?? "";
    const dest = from && from.startsWith("/") && !from.startsWith("//") ? from : "/admin";
    router.push(dest);
  };

  const handleSignIn = async () => {
    if (isSubmitting) return;

    // Browser/password-manager autofill sets the DOM value directly without firing React's
    // "input" event, so state can lag behind what's actually in the field at submit time.
    const emailValue = emailRef.current?.value.trim() || email;
    const passwordValue = passwordRef.current?.value || password;

    if (!emailValue || !passwordValue) {
      setError("Email and password are required.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(emailValue)) {
      setError("Enter a valid email address.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !data?.success) {
        setError(data?.error?.message ?? "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      // Additive, best-effort: acquires a JWT from the NestJS backend for direct (non-cookie)
      // calls. Not gated on isDesktopApp() — POS/Billing/Payments/Floor-Plan screens call
      // restaurant-cafe-backend directly from any admin session, Electron or a plain dev
      // browser tab, so every login needs this token attempt regardless of shell. Never blocks
      // or fails the real (cookie) login above — see orycms/lib/backend-api.ts and the plan's
      // "Stage: Electron <-> Next.js <-> NestJS integration".
      await desktopLogin(emailValue, passwordValue, isDesktopApp() ? "Electron Admin" : "Web Admin").catch((err) => {
        console.warn("Backend (JWT) login did not complete — web session is unaffected:", err);
      });

      redirectAfterLogin();
    } catch {
      setError("Network error. Please try again.");
      setIsSubmitting(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isSubmitting) handleSignIn();
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Left panel – desktop only */}
      <aside className="relative hidden overflow-hidden border-r border-border lg:flex lg:w-[52%] lg:flex-col lg:justify-between xl:w-[55%]">
        <div className="absolute inset-0 bg-surface-muted/60" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-[size:32px_32px] opacity-30" />
        <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-accent/60 to-transparent" />

        <div className="relative flex flex-1 flex-col justify-between px-10 py-10">
          <div className="flex items-center justify-between gap-4">
            <BrandLockup />
            <Badge variant="outline" className="border-border bg-surface/80 px-3 py-1 text-[11px]">
              Console v1.0.0
            </Badge>
          </div>

          <div className="max-w-[500px]">
            <h1 className="mt-3 text-[36px] font-semibold leading-tight tracking-tight xl:text-[42px]">
              Run your floor, kitchen and counter from one sign-in.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
              Sign in with the account your outlet admin set up for you to reach orders, the
              kitchen display, menu, inventory and reports.
            </p>

            <div className="mt-8 grid gap-3">
              {highlights.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.title} className="flex gap-3 rounded-xl border border-border bg-surface/80 p-4 shadow-xs backdrop-blur-sm">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent text-foreground">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-medium">{s.title}</div>
                      <div className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{s.body}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
            <span>Basic · Pro · Growth · Custom</span>
            <span className="h-1 w-1 rounded-full bg-border-strong" />
            <span>Role-based access</span>
          </div>
        </div>
      </aside>

      {/* Right panel – form */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 lg:px-12">
        <div className="mb-8 flex justify-center lg:hidden">
          <BrandLockup />
        </div>

        <div className="w-full max-w-[420px] rounded-2xl border border-border bg-surface p-6 shadow-[0_20px_60px_-20px_rgba(20,24,31,0.18)] lg:p-8">
          {step === "login" ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight">Welcome back</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">Sign in with your outlet credentials.</p>
                </div>
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <Lock className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-6 space-y-4" onKeyDown={onKey}>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Work email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      ref={emailRef}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onAnimationStart={onAutofillSync(setEmail)}
                      className="h-10 pl-10"
                      placeholder="you@restaurant.com"
                      autoComplete="email"
                      autoFocus
                      suppressHydrationWarning
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="password">Password</Label>
                    <button
                      type="button"
                      onClick={startForgotPassword}
                      className="text-[11.5px] text-muted-foreground hover:text-foreground"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput
                    id="password"
                    ref={passwordRef}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onAnimationStart={onAutofillSync(setPassword)}
                    className="h-10"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    suppressHydrationWarning
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[12.5px] text-destructive">
                    {error}
                  </div>
                )}

                <Button className="mt-1 h-10 w-full" onClick={handleSignIn} disabled={isSubmitting}>
                  {isSubmitting ? "Signing in…" : "Sign in"}
                </Button>
              </div>

              <div className="mt-5">
                <Separator className="mb-5" />
                <p className="text-center text-[12px] text-muted-foreground">
                  No account?{" "}
                  <span className="font-medium text-foreground/70">Ask your outlet manager for an invite.</span>
                </p>
              </div>
            </>
          ) : step === "forgot-email" ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight">Forgot password?</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">We&apos;ll email you a 6-digit code.</p>
                </div>
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <KeyRound className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-6 space-y-4" onKeyDown={(e) => e.key === "Enter" && !isSubmitting && handleSendOtp()}>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Work email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="h-10 pl-10"
                      placeholder="you@restaurant.com"
                      autoComplete="email"
                      autoFocus
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[12.5px] text-destructive">
                    {error}
                  </div>
                )}

                <Button className="h-10 w-full" onClick={handleSendOtp} disabled={isSubmitting}>
                  {isSubmitting ? "Sending code…" : "Send code"}
                </Button>

                <Button variant="outline" className="h-10 w-full" onClick={backToSignIn}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to sign in
                </Button>
              </div>
            </>
          ) : step === "forgot-otp" ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight">Enter the code</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">We sent a 6-digit code to {resetEmail}.</p>
                </div>
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-6 space-y-4" onKeyDown={(e) => e.key === "Enter" && !isSubmitting && handleVerifyOtp()}>
                {devOtp && (
                  <div className="rounded-xl border border-border bg-surface-muted/60 p-3 text-[12.5px] text-muted-foreground">
                    SMTP isn&apos;t configured yet — dev-only code: <span className="font-mono font-semibold text-foreground">{devOtp}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="otp">6-digit code</Label>
                  <Input
                    id="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="h-10 text-center font-mono text-lg tracking-[0.3em]"
                    placeholder="000000"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[12.5px] text-destructive">
                    {error}
                  </div>
                )}

                <Button className="h-10 w-full" onClick={handleVerifyOtp} disabled={isSubmitting}>
                  {isSubmitting ? "Verifying…" : "Verify code"}
                </Button>

                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <button type="button" onClick={() => setStep("forgot-email")} className="text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="mr-1 inline h-3.5 w-3.5" />
                    Change email
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isSubmitting || resendCooldown > 0}
                    className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:text-muted-foreground"
                  >
                    {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend code"}
                  </button>
                </div>
              </div>
            </>
          ) : step === "forgot-reset" ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight">Set a new password</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">Choose a new password for {resetEmail}.</p>
                </div>
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <Lock className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-6 space-y-4" onKeyDown={(e) => e.key === "Enter" && !isSubmitting && handleResetPassword()}>
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <PasswordInput
                    id="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-10"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm password</Label>
                  <PasswordInput
                    id="confirm-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-10"
                    placeholder="Re-enter the new password"
                    autoComplete="new-password"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-[12.5px] text-destructive">
                    {error}
                  </div>
                )}

                <Button className="h-10 w-full" onClick={handleResetPassword} disabled={isSubmitting}>
                  {isSubmitting ? "Updating…" : "Update password"}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight">Password updated</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">Sign in with your new password.</p>
                </div>
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-6">
                <Button className="h-10 w-full" onClick={backToSignIn}>
                  Back to sign in
                </Button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
