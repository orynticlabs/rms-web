"use client";

// Shifts & Attendance — frontend-only demo UI, no backend/DB yet.

import { Clock } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { cn } from "@/lib/utils";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STAFF = ["Deepak Kumar", "Sunita Yadav", "Mohammed Irfan", "Arjun Mehta", "Fatima Sheikh"];

type Shift = "Morning" | "Evening" | "Off";
const SHIFT_STYLE: Record<Shift, string> = {
  Morning: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400",
  Evening: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20 dark:text-indigo-400",
  Off: "bg-surface-muted text-muted-foreground border-border",
};

const SCHEDULE: Record<string, Shift[]> = {
  "Deepak Kumar": ["Morning", "Morning", "Morning", "Morning", "Morning", "Off", "Off"],
  "Sunita Yadav": ["Morning", "Morning", "Off", "Morning", "Morning", "Morning", "Off"],
  "Mohammed Irfan": ["Evening", "Evening", "Evening", "Off", "Evening", "Evening", "Evening"],
  "Arjun Mehta": ["Evening", "Off", "Evening", "Evening", "Evening", "Evening", "Off"],
  "Fatima Sheikh": ["Off", "Morning", "Morning", "Morning", "Off", "Evening", "Evening"],
};

interface AttendanceRow {
  name: string;
  checkIn: string | null;
  checkOut: string | null;
  status: "present" | "late" | "absent";
}

const TODAY_ATTENDANCE: AttendanceRow[] = [
  { name: "Deepak Kumar", checkIn: "09:02 AM", checkOut: null, status: "present" },
  { name: "Sunita Yadav", checkIn: "09:18 AM", checkOut: null, status: "late" },
  { name: "Mohammed Irfan", checkIn: "04:55 PM", checkOut: null, status: "present" },
  { name: "Arjun Mehta", checkIn: null, checkOut: null, status: "absent" },
  { name: "Fatima Sheikh", checkIn: "08:58 AM", checkOut: "05:02 PM", status: "present" },
];

const ATTENDANCE_STYLE: Record<AttendanceRow["status"], string> = {
  present: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400",
  late: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400",
  absent: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function ShiftsPage() {
  return (
    <AppShell section="Shifts & Attendance">
      <div className="mx-auto max-w-[1100px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Team" title="Shifts & Attendance" description="This week's roster and today's check-ins." />

        <div>
          <div className="mb-2 text-[13px] font-semibold">This week's roster</div>
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[680px] text-[12.5px]">
              <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
                <tr>
                  <th className="h-9 px-4 text-left font-medium">Staff</th>
                  {DAYS.map((d) => (
                    <th key={d} className="h-9 px-2 text-center font-medium">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STAFF.map((name) => (
                  <tr key={name} className="border-b border-border last:border-0">
                    <td className="px-4 py-2.5 font-medium">{name}</td>
                    {SCHEDULE[name].map((shift, i) => (
                      <td key={i} className="px-2 py-2.5 text-center">
                        <span className={cn("inline-flex rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium", SHIFT_STYLE[shift])}>{shift === "Off" ? "Off" : shift[0]}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-amber-500/20 bg-amber-500/10" /> Morning (M)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-indigo-500/20 bg-indigo-500/10" /> Evening (E)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-border bg-surface-muted" /> Off
            </span>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
            <Clock className="h-3.5 w-3.5" /> Today's attendance
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <ul className="divide-y divide-border">
              {TODAY_ATTENDANCE.map((a) => (
                <li key={a.name} className="flex items-center justify-between px-4 py-3 text-[13px]">
                  <span className="font-medium">{a.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11.5px] text-muted-foreground">
                      {a.checkIn ? `In ${a.checkIn}` : "—"}
                      {a.checkOut ? ` · Out ${a.checkOut}` : ""}
                    </span>
                    <span className={cn("inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize", ATTENDANCE_STYLE[a.status])}>{a.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
