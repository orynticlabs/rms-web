"use client";

// Phone number input with a country-code picker, defaulting to India (+91) — this product's
// current market, same default as the full-country-name field elsewhere on the Profile page.
// `value`/`onChange` keep working with the existing plain-text `phone` column: the combined
// "+91 98765 43210" string is what's parsed back out on mount and what's sent on every change,
// so no schema change or migration was needed to add this.

import { useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Input } from "./input";
import { cn } from "@/lib/utils";

interface CountryCode {
  dialCode: string;
  flag: string;
  name: string;
}

// Same market shortlist as the Country field (app/admin/profile/page.tsx's COUNTRIES) — India
// first/default, rest alphabetical by name.
const COUNTRY_CODES: CountryCode[] = [
  { dialCode: "+91", flag: "🇮🇳", name: "India" },
  { dialCode: "+61", flag: "🇦🇺", name: "Australia" },
  { dialCode: "+1", flag: "🇨🇦", name: "Canada" },
  { dialCode: "+49", flag: "🇩🇪", name: "Germany" },
  { dialCode: "+977", flag: "🇳🇵", name: "Nepal" },
  { dialCode: "+65", flag: "🇸🇬", name: "Singapore" },
  { dialCode: "+971", flag: "🇦🇪", name: "United Arab Emirates" },
  { dialCode: "+44", flag: "🇬🇧", name: "United Kingdom" },
  { dialCode: "+1", flag: "🇺🇸", name: "United States" },
];
const DEFAULT_DIAL_CODE = "+91";

function splitValue(value: string): { dialCode: string; number: string } {
  const trimmed = value.trim();
  // Longest-prefix match so "+1 ..." isn't mistaken for the wrong +1 country and "+971" isn't
  // matched as "+91" with a stray "1" — check longer dial codes first.
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.dialCode.length - a.dialCode.length);
  for (const c of sorted) {
    if (trimmed.startsWith(c.dialCode)) {
      return { dialCode: c.dialCode, number: trimmed.slice(c.dialCode.length).trim() };
    }
  }
  return { dialCode: DEFAULT_DIAL_CODE, number: trimmed };
}

export interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  id?: string;
}

export function PhoneInput({ value, onChange, placeholder, className, id }: PhoneInputProps) {
  const { dialCode, number } = useMemo(() => splitValue(value), [value]);

  const combine = (nextDialCode: string, nextNumber: string) =>
    nextNumber ? `${nextDialCode} ${nextNumber}` : "";

  return (
    <div className={cn("flex gap-2", className)}>
      <Select value={dialCode} onValueChange={(next) => onChange(combine(next, number))}>
        <SelectTrigger className="w-[104px] shrink-0 px-2">
          <SelectValue>
            {dialCode} {COUNTRY_CODES.find((c) => c.dialCode === dialCode)?.flag}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {COUNTRY_CODES.map((c) => (
            <SelectItem key={`${c.name}-${c.dialCode}`} value={c.dialCode}>
              {c.flag} {c.dialCode} {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        value={number}
        onChange={(e) => onChange(combine(dialCode, e.target.value))}
        placeholder={placeholder ?? "90000 00000"}
        className="flex-1"
      />
    </div>
  );
}
