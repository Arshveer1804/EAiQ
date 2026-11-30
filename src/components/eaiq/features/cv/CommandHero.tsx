"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Sparkles, UserCheck, X } from "lucide-react";
import type { Role } from "@/data/eaiqFeatureDetail";
import { BOT_NAME } from "@/data/eaiq";

type St = "red" | "amber" | "green";
const C: Record<St, string> = { red: "#f87171", amber: "#fbbf24", green: "#34d399" };

/* ───────── data ───────── */

const SITES: { id: string; lon: number; lat: number; st: St; load: string; path: string[]; tenants: string[]; note: string }[] = [
  { id: "Mumbai-1", lon: 72.88, lat: 19.07, st: "red", load: "8.6 MW · 2 halls", path: ["Mumbai-1", "Hall 2", "UPS-2", "Battery string B"], tenants: ["Tenant Alpha", "Tenant Delta"], note: "UPS-2 runtime below 8 min at current load" },
  { id: "Pune-2", lon: 73.86, lat: 18.52, st: "amber", load: "5.1 MW · 2 halls", path: ["Pune-2", "Hall 1", "CRAH-4", "Fan bearing"], tenants: ["Tenant Beta"], note: "CRAH-4 fan vibration up · 2 racks above ASHRAE range" },
  { id: "Chennai-1", lon: 80.27, lat: 13.08, st: "green", load: "6.4 MW · 3 halls", path: ["Chennai-1", "All halls"], tenants: [], note: "All systems inside limits" },
];

/** Stylised outline of India, [lon, lat]. */
const INDIA: [number, number][] = [
  [68.2, 23.6], [70.1, 20.9], [72.8, 19.2], [73.4, 16.2], [74.6, 13], [76.2, 9.6], [77.5, 8.1], [78.3, 9], [79.8, 10.3], [80.3, 13],
  [80.2, 15.6], [82.3, 17], [84.8, 19.2], [86.9, 21], [88.6, 21.8], [89, 22.6], [88.4, 24.5], [88.3, 26.4], [92, 26.7], [95.2, 27.8],
  [97, 28.1], [94.6, 29.3], [91.6, 27.9], [88.8, 28], [85, 28.4], [81, 30.2], [79, 32.4], [78, 35.4], [75.2, 36.9], [74, 34.6],
  [73.9, 32.6], [71.5, 30.4], [70, 28.1], [69.6, 26.6], [70.8, 25.2], [68.8, 24.3],
];
const px = (lon: number) => ((lon - 68) / 17) * 300;
const py = (lat: number) => ((25.5 - lat) / 18.5) * 330;

const RIBBON: { id: string; label: string; value: string; sub: string; st: St | "stale"; asOf: string }[] = [
  { id: "sla", label: "SLA exposure", value: "₹ 2.4 Cr", sub: "if open risks become outages", st: "red", asOf: "09:41" },
  { id: "avail", label: "Availability · 30 d", value: "99.995%", sub: "target 99.99%", st: "green", asOf: "09:40" },
  { id: "full", label: "Days to full", value: "140", sub: "Mumbai-1 Hall 3 · cooling", st: "amber", asOf: "09:30" },
  { id: "pue", label: "PUE · thermal risk", value: "1.42 · 2 racks", sub: "above ASHRAE range", st: "stale", asOf: "feed paused 42 min" },
  { id: "noise", label: "Alarms → incidents", value: "184 → 2", sub: "last hour", st: "green", asOf: "09:41" },
];

const BRIEF: Record<Role, string> = {
  "CEO / COO": "Overnight, Mumbai-1 went red: UPS-2 battery string B is drifting, and ₹ 2.4 Cr of SLA credits sit on that path. Pune-2 is amber on cooling. One decision needs you today: bring forward the UPS-2 battery replacement.",
  "Head of DC Operations": "184 alarms in the last hour group into 2 incidents. The P1 is UPS-2 string B at Mumbai-1; the P2 is a CRAH-4 fan at Pune-2. 14 racks are still single-path after PDU-B3 maintenance.",
  "Account Manager": "Tenant Alpha is inside its penalty band if the UPS-2 risk turns into an outage. Tenant Delta has used 94% of contracted power for 3 weeks, an upsell window worth acting on.",
  "CISO / Compliance": "An off-hours login to a Mumbai-1 BMS controller was confirmed as a security incident at 07:53. The 6-hour CERT-In window closes at 13:53. No personal-data breach is open.",
  "Site Manager": "Three actionable alarms this shift, all on the UPS-2 path in Hall 2. Six racks in row R are above 90% of their power budget. Delta-T is inside design.",
};

const DECIDE: Record<Role, { what: string; by: string }[]> = {
  "CEO / COO": [{ what: "Approve early battery replacement · UPS-2 string B", by: "today" }, { what: "Approve cooling order · Mumbai-1 Hall 3", by: "this quarter" }],
  "Head of DC Operations": [{ what: "Assign P1 · UPS-2 string B", by: "now" }, { what: "Restore second feed on 14 racks", by: "this shift" }],
  "Account Manager": [{ what: "Call Tenant Alpha about UPS-2 risk", by: "today" }, { what: "Send Tenant Delta a power upgrade proposal", by: "this week" }],
  "CISO / Compliance": [{ what: "File CERT-In report · INC-2041", by: "13:53" }, { what: "Patch 3 controllers with open advisories", by: "this week" }],
  "Site Manager": [{ what: "Open work order · UPS-2 string B", by: "now" }, { what: "Rebalance 6 racks in row R", by: "this week" }],
};

/** Hours ago (0 = now, 09:41). */
const LANES: { site: string; alarms: number[]; inc: { h: number; label: string; st: St }[] }[] = [
  { site: "Mumbai-1", alarms: [0.1, 0.2, 0.3, 0.35, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 13], inc: [{ h: 1.5, label: "P1 · UPS-2 string B", st: "red" }, { h: 1.8, label: "Security · INC-2041", st: "red" }] },
  { site: "Pune-2", alarms: [0.4, 0.5, 0.55, 0.6, 6.3, 6.35, 6.4, 18], inc: [{ h: 0.6, label: "P2 · CRAH-4 fan", st: "amber" }, { h: 6.35, label: "Cooling event · 6 min · closed", st: "green" }] },
  { site: "Chennai-1", alarms: [9, 15.5], inc: [] },
];

/* ───────── A · estate map ───────── */

function EstateMap({ site, setSite }: { site: string; setSite: (s: string) => void }) {
  const s = SITES.find((x) => x.id === site)!;
  const outline = INDIA.map(([lo, la], i) => `${i ? "L" : "M"}${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join(" ") + "Z";
  return (
    <div className="cx-panel">
      <p className="cx-label">Estate · 3 sites · 20.1 MW · western and southern India</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_1fr]">
        <svg viewBox="0 0 300 330" className="mx-auto w-full max-w-[320px] overflow-hidden rounded-lg">
          <defs>
            <pattern id="cvdots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1" fill="#38bdf8" fillOpacity="0.28" /></pattern>
            <clipPath id="cvclip"><path d={outline} /></clipPath>
          </defs>
          <path d={outline} fill="#0b1830" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1" />
          <rect width="300" height="330" fill="url(#cvdots)" clipPath="url(#cvclip)" />
          {SITES.map((x) => {
            const on = x.id === site;
            const cx = px(x.lon);
            const cy = py(x.lat);
            return (
              <g key={x.id} onClick={() => setSite(x.id)} className="cursor-pointer">
                {x.st !== "green" && <circle cx={cx} cy={cy} r="11" fill={C[x.st]} opacity="0.25" className="eaiq-pulse" />}
                <circle cx={cx} cy={cy} r={on ? 7 : 5.5} fill={C[x.st]} stroke="#fff" strokeWidth={on ? 2 : 1} />
                <text x={x.id === "Pune-2" ? cx + 13 : cx - 14} y={x.id === "Pune-2" ? cy + 16 : x.id === "Mumbai-1" ? cy - 10 : cy - 8} textAnchor={x.id === "Pune-2" ? "start" : "end"} fill="#e2e8f0" fontSize="13" fontWeight={on ? 800 : 600}>{x.id}</text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-2">
          {SITES.map((x) => (
            <button key={x.id} type="button" onClick={() => setSite(x.id)} className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left ${x.id === site ? "border-eaiq-cyan/60 bg-white/[0.08]" : "border-white/[0.07] hover:bg-white/[0.05]"}`}>
              <i className="h-2.5 w-2.5 rounded-full" style={{ background: C[x.st] }} />
              <span className="flex-1 text-sm font-bold text-white">{x.id}</span>
              <span className="text-[11px] text-slate-400">{x.load}</span>
            </button>
          ))}
          <div className="rounded-lg bg-white/[0.04] p-3">
            <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-300">
              {s.path.map((p, i) => (
                <span key={p} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="h-3 w-3 text-slate-500" />}
                  <span className="rounded bg-white/10 px-1.5 py-0.5">{p}</span>
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-200">{s.note}</p>
            <p className="mt-1 text-[11px] text-slate-400">Tenants on this path: {s.tenants.length ? s.tenants.join(" · ") : "none"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── B · morning brief + timeline + decisions ───────── */

function Brief({ role }: { role: Role }) {
  const text = BRIEF[role];
  const [n, setN] = useState(0);
  const [raw, setRaw] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => setN(0), [role]);
  useEffect(() => {
    if (n >= text.length) return;
    const id = setTimeout(() => setN((v) => Math.min(text.length, v + 3)), 16);
    return () => clearTimeout(id);
  }, [n, text]);
  const W = 420;
  const x = (h: number) => W - 10 - (h / 24) * (W - 90);

  return (
    <div className="cx-panel space-y-4">
      <div>
        <p className="flex items-center gap-1.5 cx-label"><Sparkles className="h-3 w-3 text-eaiq-cyan" /> Since you last looked · {BOT_NAME.toUpperCase()} brief</p>
        <p className="mt-1.5 min-h-[4.5rem] text-sm leading-relaxed text-slate-100">
          {text.slice(0, n)}
          {n < text.length && <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-slate-300 align-middle" />}
        </p>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <p className="cx-label">Last 24 hours</p>
          <div className="ml-auto flex rounded-md bg-white/[0.06] p-0.5 text-[10.5px] font-bold">
            {[["Incidents", false], ["Raw alarms", true]].map(([l, v]) => (
              <button key={String(l)} type="button" onClick={() => setRaw(v as boolean)} className={`rounded px-2 py-0.5 ${raw === v ? "bg-eaiq-cyan/25 text-white" : "text-slate-400"}`}>{String(l)}</button>
            ))}
          </div>
        </div>
        <svg viewBox={`0 0 ${W} 112`} className="mt-1 w-full">
          {[24, 18, 12, 6, 0].map((h) => (
            <g key={h}>
              <line x1={x(h)} x2={x(h)} y1="4" y2="96" stroke="#ffffff" strokeOpacity="0.06" />
              <text x={x(h)} y="108" textAnchor="middle" fill="#64748b" fontSize="9.5">{h === 0 ? "now" : `−${h} h`}</text>
            </g>
          ))}
          {LANES.map((l, i) => {
            const y = 18 + i * 32;
            return (
              <g key={l.site}>
                <text x="0" y={y + 4} fill="#cbd5e1" fontSize="10.5" fontWeight="700">{l.site}</text>
                <line x1={x(24)} x2={x(0)} y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.12" />
                {raw
                  ? l.alarms.map((h, k) => <line key={k} x1={x(h)} x2={x(h)} y1={y - 6} y2={y + 6} stroke="#94a3b8" strokeWidth="1.5" />)
                  : l.inc.map((e) => (
                      <g key={e.label}>
                        <rect x={x(e.h) - 5} y={y - 5} width="10" height="10" transform={`rotate(45 ${x(e.h)} ${y})`} fill={C[e.st]} />
                        <title>{e.label}</title>
                      </g>
                    ))}
                {!raw && l.inc.length === 0 && <text x={x(12)} y={y - 6} textAnchor="middle" fill="#64748b" fontSize="9.5">quiet</text>}
              </g>
            );
          })}
        </svg>
        <p className="text-[11px] text-slate-500">{raw ? "184 alarms in the last hour, mostly symptoms of the same cause." : "Alarms grouped by the power and cooling path they share."}</p>
      </div>

      <div>
        <p className="cx-label">Waiting on you · {role}</p>
        <p className="mt-0.5 text-[10.5px] text-slate-500">Red items not acknowledged within 30 min escalate to the next level.</p>
        <div className="mt-1.5 space-y-1.5">
          {DECIDE[role].map((d) => (
            <div key={d.what} className="flex items-center gap-2 rounded-lg border border-orange-300/30 bg-orange-400/[0.08] px-3 py-2">
              <span className="flex-1 text-xs text-slate-100">{d.what} <span className="text-slate-400">· by {d.by}</span></span>
              {done[d.what] ? (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300"><UserCheck className="h-3.5 w-3.5" /> Approved</span>
              ) : (
                <button type="button" onClick={() => setDone((v) => ({ ...v, [d.what]: true }))} className="rounded bg-orange-400 px-2 py-1 text-[11px] font-bold text-eaiq-navy hover:bg-orange-300">Approve</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────── C · SLA cascade ───────── */

function Cascade({ onClose }: { onClose: () => void }) {
  const [fixed, setFixed] = useState(false);
  const cols = [20, 190, 360, 530];
  const node = (x: number, y: number, h: number, label: string, sub: string, c: string) => (
    <g>
      <rect x={x} y={y} width="10" height={h} rx="3" fill={c} />
      <text x={x + 16} y={y + h / 2 - 2} fill="#f1f5f9" fontSize="11.5" fontWeight="700">{label}</text>
      <text x={x + 16} y={y + h / 2 + 12} fill="#94a3b8" fontSize="10">{sub}</text>
    </g>
  );
  const link = (x1: number, y1: number, x2: number, y2: number, w: number, c: string) => {
    const m = (x1 + x2) / 2;
    return <path d={`M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`} fill="none" stroke={c} strokeOpacity={fixed ? 0.08 : 0.3} strokeWidth={w} className="transition-all duration-700" />;
  };
  const red = fixed ? "#475569" : "#f87171";
  return (
    <div className="cx-panel">
      <div className="flex flex-wrap items-center gap-3">
        <p className="cx-label">SLA exposure · from asset to rupees</p>
        <span className={`text-xl font-black ${fixed ? "text-emerald-300" : "text-red-300"}`}>{fixed ? "₹ 0" : "₹ 2.4 Cr"}</span>
        <button type="button" onClick={() => setFixed((v) => !v)} className="ml-auto rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10">
          {fixed ? "Show today" : "If string B is replaced"}
        </button>
        <button type="button" onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <svg viewBox="0 0 700 190" className="mt-2 w-full">
        {["Cause", "Power path", "Tenant", "Contract"].map((h, i) => (
          <text key={h} x={cols[i]} y="12" fill="#64748b" fontSize="10" fontWeight="700" letterSpacing="1">{h.toUpperCase()}</text>
        ))}
        {link(cols[0] + 10, 95, cols[1], 95, 60, red)}
        {link(cols[1] + 10, 75, cols[2], 60, 40, red)}
        {link(cols[1] + 10, 115, cols[2], 140, 20, red)}
        {link(cols[2] + 10, 60, cols[3], 60, 40, red)}
        {link(cols[2] + 10, 140, cols[3], 140, 20, red)}
        {node(cols[0], 65, 60, "UPS-2 · string B", "runtime < 8 min", red)}
        {node(cols[1], 65, 60, "Mumbai-1 Hall 2", "rows R and S", red)}
        {node(cols[2], 40, 40, "Tenant Alpha", fixed ? "₹ 0" : "₹ 1.6 Cr", red)}
        {node(cols[2], 130, 20, "Tenant Delta", fixed ? "₹ 0" : "₹ 0.8 Cr", red)}
        {node(cols[3], 40, 40, "Credit after 15 min", "restore on this path 45 min", red)}
        {node(cols[3], 130, 20, "Credit after 15 min", "restore on this path 45 min", red)}
      </svg>
      <p className="text-[11px] text-slate-400">
        {fixed ? "With string B replaced, UPS-2 holds Hall 2 through the generator start window. Nothing on this path is exposed." : "Penalty formula from each tenant contract × time to restore. Band width = ₹ at risk."}
      </p>
    </div>
  );
}

/* ───────── hero ───────── */

export function CommandHero({ role, onPick, onOpen }: { role: Role; onPick: (id: string) => void; onOpen: (id: string) => void }) {
  const [site, setSite] = useState("Mumbai-1");
  const [sla, setSla] = useState(false);
  return (
    <div className="space-y-4 border-b border-white/[0.06] p-6">
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {RIBBON.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              if (r.id === "sla") setSla((v) => !v);
              onPick(r.id);
            }}
            onDoubleClick={() => onOpen(r.id)}
            title="Double-click for the full picture"
            className={`rounded-xl border border-white/[0.07] bg-white/[0.035] px-3.5 py-2.5 text-left hover:bg-white/[0.07] ${r.id === "sla" && sla ? "ring-1 ring-red-300/60" : ""}`}
          >
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"><i className="h-1.5 w-1.5 rounded-full" style={{ background: r.st === "stale" ? "#94a3b8" : C[r.st] }} />{r.label}</p>
            <p className={`mt-1 text-lg font-black ${r.st === "stale" ? "text-slate-400" : "text-white"}`}>{r.value}</p>
            <p className="text-[10.5px] text-slate-500">{r.sub}{r.id === "sla" && <span className="text-red-300"> · {sla ? "hide" : "trace"}</span>}</p>
            <p className="mt-0.5 text-[10px] text-slate-500">{r.st === "stale" ? `Last reading · ${r.asOf}` : `As of ${r.asOf} IST`}</p>
          </button>
        ))}
      </div>
      {sla && <Cascade onClose={() => setSla(false)} />}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <EstateMap site={site} setSite={setSite} />
        <Brief role={role} />
      </div>
    </div>
  );
}
