"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Info, ScrollText, UserCheck } from "lucide-react";

export interface AuditEntry {
  t: string;
  who: string;
  what: string;
}

export function useAudit() {
  const [log, setLog] = useState<AuditEntry[]>([]);
  const add = (who: string, what: string) =>
    setLog((l) => [
      { t: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }), who, what },
      ...l,
    ]);
  return { log, add };
}

export function DemoBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <p>
        <b>Deterministic and read-only.</b> Same inputs always give the same output, and EAiQ itself changes nothing — every action waits for a person.
      </p>
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {title && <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{title}</p>}
      {children}
    </div>
  );
}

export function Bar({ value, max = 100, tone = "bg-eaiq-bright" }: { value: number; max?: number; tone?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${tone} transition-all`} style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} />
    </div>
  );
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "red" | "amber" | "blue" }) {
  const t = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    red: "bg-red-100 text-red-800",
    amber: "bg-amber-100 text-amber-800",
    blue: "bg-eaiq-ice text-eaiq-blue",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${t}`}>{children}</span>;
}

export function Sparkline({ data, color = "#005eb8", w = 160, h = 40 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * w},${h - 4 - ((v - min) / span) * (h - 8)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Btn({
  children,
  onClick,
  disabled,
  variant = "solid",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "solid" | "ghost" | "gate";
}) {
  const v = {
    solid: "bg-eaiq-bright text-white hover:bg-eaiq-blue",
    ghost: "border border-slate-300 text-slate-700 hover:bg-slate-50",
    gate: "bg-orange-500 text-white hover:bg-orange-600",
  }[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${v}`}
    >
      {children}
    </button>
  );
}

/** The human gate: nothing "goes out" until a person approves. */
export function ApprovalGate({
  title,
  body,
  approveLabel,
  doneText,
  role,
  disabledReason,
  onApprove,
  onReject,
}: {
  title: string;
  body: string;
  approveLabel: string;
  doneText: string;
  role: string;
  disabledReason?: string;
  onApprove: () => void;
  onReject?: () => void;
}) {
  const [state, setState] = useState<"pending" | "approved" | "rejected">("pending");
  return (
    <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-5">
      <p className="flex items-center gap-2 font-black text-eaiq-deep">
        <UserCheck className="h-5 w-5 text-orange-600" /> {title}
      </p>
      <p className="mt-1 text-sm text-slate-700">{body}</p>
      {state === "pending" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Btn
            variant="gate"
            disabled={Boolean(disabledReason)}
            onClick={() => {
              setState("approved");
              onApprove();
            }}
          >
            {approveLabel} as {role}
          </Btn>
          {onReject && (
            <Btn
              variant="ghost"
              disabled={Boolean(disabledReason)}
              onClick={() => {
                setState("rejected");
                onReject();
              }}
            >
              Reject
            </Btn>
          )}
          {disabledReason && <span className="text-xs font-semibold text-red-700">{disabledReason}</span>}
        </div>
      )}
      {state === "approved" && (
        <p className="mt-4 flex items-center gap-2 text-sm font-bold text-emerald-700">
          <Check className="h-4 w-4" /> {doneText}
        </p>
      )}
      {state === "rejected" && <p className="mt-4 text-sm font-bold text-slate-600">Rejected by {role}. Nothing was raised.</p>}
    </div>
  );
}

export function AuditLog({ log }: { log: AuditEntry[] }) {
  return (
    <Panel title="Audit log">
      <p className="mb-2 flex items-center gap-2 text-xs text-slate-500">
        <ScrollText className="h-3.5 w-3.5" /> Every action is written here, with who and when.
      </p>
      {log.length === 0 ? (
        <p className="text-sm italic text-slate-400">No actions yet.</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {log.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-mono text-xs text-slate-400">{e.t}</span>
              <span>
                <b className="text-slate-800">{e.who}</b> · {e.what}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm font-semibold text-slate-700">
        {label}
        <span className="text-lg font-black text-eaiq-deep">
          {value}
          <span className="ml-0.5 text-xs font-semibold text-slate-500">{unit}</span>
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[#1e49e2]"
      />
    </label>
  );
}

/** A query-string value (for deep links like ?asset=pb), or null. Needs a Suspense boundary above it. */
export function useQueryParam(name: string): string | null {
  return useSearchParams().get(name);
}
