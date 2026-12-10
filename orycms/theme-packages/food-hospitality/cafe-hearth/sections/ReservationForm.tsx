"use client";

import React from "react";
import { CalendarDays, CheckCircle2, Clock3, MessageCircle, Phone, Users } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { Eyebrow, Img, PrimaryButton, contactOf, headingStyle, str, telHref, whatsappHref } from "./shared";

const fieldClass = "h-11 w-full rounded-xl border bg-transparent px-3 text-[14px] outline-none focus:ring-2";
const fieldStyle: React.CSSProperties = { borderColor: "var(--t-border)", color: "var(--t-foreground)", ["--tw-ring-color" as string]: "color-mix(in srgb, var(--t-primary) 35%, transparent)" };

function Label({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold" style={{ color: "var(--t-foreground)" }}>
      <Icon className="h-3.5 w-3.5" style={{ color: "var(--t-primary)" }} />
      {children}
    </span>
  );
}

/** "7:30 PM" or "19:30" → "19:30". */
function to24h(slot: string): string | null {
  const m = slot.trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  return h < 24 ? `${String(h).padStart(2, "0")}:${m[2]}` : null;
}

/**
 * Table request form. On a live storefront whose plan includes reservations, the host app puts
 * `settings.booking = { endpoint, tenantId }` (restro-cafe-os orycms/lib/storefront-config.ts)
 * and the request is saved to the restaurant's reservation log. Without it (theme studio
 * preview, or a host with no booking backend) submitting opens WhatsApp — or a phone call —
 * with the request filled in, so the café confirms it directly.
 */
export default function ReservationForm({ props, settings }: ThemeSectionProps) {
  const booking = (settings as { booking?: { endpoint?: string; tenantId?: string } }).booking;
  const contact = contactOf(settings);
  const slots = Array.isArray(props.slots) ? (props.slots as string[]) : [];
  const maxGuests = typeof props.maxGuests === "number" && props.maxGuests > 0 ? Math.min(props.maxGuests, 50) : 10;
  const today = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [form, setForm] = React.useState({ date: "", time: "", guests: "2", name: "", phone: "", note: "" });
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState<false | "saved" | "whatsapp">(false);
  const [sending, setSending] = React.useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const openWhatsApp = () => {
    const lines = [
      `Hi ${settings.brand.name}, I'd like to reserve a table.`,
      `Date: ${new Date(`${form.date}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}`,
      `Time: ${form.time}`,
      `Guests: ${form.guests}`,
      `Name: ${form.name.trim()}`,
      `Phone: ${form.phone.trim()}`,
      form.note.trim() && `Note: ${form.note.trim()}`,
    ].filter(Boolean);
    const target = whatsappHref(contact.whatsapp || contact.phone, lines.join("\n")) ?? telHref(contact.phone);
    if (target) window.open(target, "_blank", "noopener,noreferrer");
    setSent("whatsapp");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date || !form.time || !form.name.trim() || !form.phone.trim()) return setError("Please add a date, time, your name and phone number.");
    setError(null);
    const time = to24h(form.time);
    if (!booking?.endpoint || !booking.tenantId || !time) return openWhatsApp();

    setSending(true);
    try {
      const res = await fetch(booking.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: booking.tenantId,
          customerName: form.name.trim(),
          customerPhone: form.phone.trim(),
          partySize: Number(form.guests),
          date: form.date,
          time,
          notes: form.note.trim(),
        }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message?: string } } | null;
      if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "We couldn't send your request.");
      setSent("saved");
    } catch (err) {
      setError(`${err instanceof Error ? err.message : "We couldn't send your request."} You can also send it on WhatsApp.`);
    } finally {
      setSending(false);
    }
  };

  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 @3xl:grid-cols-[0.9fr_1.1fr] @3xl:py-24">
        <div className="flex flex-col">
          {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
          <h2 className="mt-3 text-[32px] font-semibold leading-tight @3xl:text-[40px]" style={headingStyle}>{str(props.heading)}</h2>
          {str(props.intro) && <p className="mt-4 text-[15px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{str(props.intro)}</p>}
          <Img src={str(props.image)} className="mt-8 hidden aspect-[4/3] w-full rounded-[24px] @3xl:block" />
        </div>

        <div className="rounded-[28px] p-6 @3xl:p-8" style={{ background: "var(--t-surface)" }}>
          {sent ? (
            <div className="grid min-h-[360px] place-items-center text-center">
              <div className="max-w-sm">
                <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: "var(--t-primary)" }} />
                <h3 className="mt-4 text-[24px] font-semibold" style={headingStyle}>{sent === "saved" ? "Request received" : "Almost there"}</h3>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--t-muted)" }}>
                  {sent === "saved"
                    ? `Thanks, ${form.name.trim()}! We've got your request for ${form.guests} on ${new Date(`${form.date}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} at ${form.time}. We'll confirm on ${form.phone.trim()} shortly.`
                    : "Your request is ready in WhatsApp. Send the message and our team will confirm your table shortly."}
                </p>
                <button type="button" onClick={() => setSent(false)} className="mt-5 text-[13px] font-semibold underline-offset-4 hover:underline" style={{ color: "var(--t-primary)" }}>
                  Make another request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-4 @2xl:grid-cols-2">
              <label className="block">
                <Label icon={CalendarDays}>Date</Label>
                <input type="date" min={today} value={form.date} onChange={set("date")} required className={fieldClass} style={fieldStyle} />
              </label>
              <label className="block">
                <Label icon={Clock3}>Time</Label>
                <select value={form.time} onChange={set("time")} required className={fieldClass} style={fieldStyle}>
                  <option value="">Choose a time</option>
                  {slots.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <Label icon={Users}>Guests</Label>
                <select value={form.guests} onChange={set("guests")} className={fieldClass} style={fieldStyle}>
                  {Array.from({ length: maxGuests }, (_, i) => String(i + 1)).map((n) => (
                    <option key={n} value={n}>{n} {n === "1" ? "guest" : "guests"}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <Label icon={Phone}>Phone</Label>
                <input type="tel" value={form.phone} onChange={set("phone")} required maxLength={20} placeholder="+91" className={fieldClass} style={fieldStyle} />
              </label>
              <label className="block @2xl:col-span-2">
                <Label icon={Users}>Name</Label>
                <input value={form.name} onChange={set("name")} required maxLength={60} placeholder="Your name" className={fieldClass} style={fieldStyle} />
              </label>
              <label className="block @2xl:col-span-2">
                <Label icon={MessageCircle}>Anything we should know? (optional)</Label>
                <textarea value={form.note} onChange={set("note")} maxLength={240} rows={3} placeholder="Birthday, high chair, window seat…" className={`${fieldClass} h-auto py-2.5`} style={fieldStyle} />
              </label>
              {error && (
                <p role="alert" className="text-[13px] font-medium text-[#B42318] @2xl:col-span-2">
                  {error}
                  {booking?.endpoint && (contact.whatsapp || contact.phone) && (
                    <button type="button" onClick={openWhatsApp} className="ml-1 underline underline-offset-2">
                      Send on WhatsApp
                    </button>
                  )}
                </p>
              )}
              <div className="@2xl:col-span-2">
                <PrimaryButton type="submit" className="w-full" disabled={sending}>
                  {booking?.endpoint ? <CalendarDays className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
                  {sending ? "Sending…" : str(props.submitLabel, "Request a table")}
                </PrimaryButton>
                {str(props.note) && <p className="mt-3 text-center text-[12px]" style={{ color: "var(--t-muted)" }}>{str(props.note)}</p>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
