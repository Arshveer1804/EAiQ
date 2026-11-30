"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Clock, Cog, FileWarning, Sparkles, Ticket, UserCheck } from "lucide-react";
import { ROLES, type Role } from "@/data/eaiqFeatureDetail";
import { CommandHero } from "./cv/CommandHero";
import { TileModal } from "./cv/TileModal";

type Status = "red" | "amber" | "green" | "stale";

interface Tile {
  id: string;
  label: string;
  value: string;
  sub: string;
  status: Status;
  asOf: string;
  path: string[];
  rule: string;
  tenants: string[];
  why: string;
  next?: string;
}

const SITES = ["Mumbai-1", "Pune-2", "Chennai-1"];
/** Shown in the risk ribbon above, so not repeated in the tile grid. */
const IN_RIBBON = new Set(["sla", "avail", "full", "pue", "noise"]);

const TILES: Record<Role, Tile[]> = {
  "CEO / COO": [
    { id: "risk", label: "Sites at risk now", value: "1 of 3", sub: "Mumbai-1 is red", status: "red", asOf: "09:41", path: ["Mumbai-1", "Power", "UPS-2", "Battery string B"], rule: "UPS-2 runtime below 8 min at current load", tenants: ["Tenant Alpha", "Tenant Delta"], why: "UPS-2 battery string B is drifting. If UPS-1 trips, UPS-2 cannot hold the load for the full generator start window, so Hall 2 would lose power.", next: "Bring forward battery replacement on UPS-2 string B" },
    { id: "chg", label: "Risky changes this week", value: "3", sub: "1 waiting for your approval", status: "amber", asOf: "09:35", path: ["All sites", "Change calendar"], rule: "Planned changes that touch a degraded or single-path asset", tenants: ["Tenant Alpha"], why: "Three planned changes touch assets with reduced backup. The UPS-2 firmware update in Hall 2 needs your call because UPS-2 is already degraded.", next: "Hold the UPS-2 firmware update until string B is replaced" },
    { id: "secclock", label: "Security reporting clock", value: "4h 12m left", sub: "CERT-In · INC-2041", status: "red", asOf: "09:41", path: ["Mumbai-1", "BMS controller", "INC-2041"], rule: "6-hour CERT-In window from confirmation", tenants: [], why: "An off-hours login to a BMS controller was confirmed as a security incident at 07:53. The report is due by 13:53; the CISO owns filing." },
    { id: "head", label: "Capacity headroom", value: "3.2 MW", sub: "Sellable across 3 sites after N+1", status: "green", asOf: "09:30", path: ["All sites", "Sellable capacity"], rule: "Free power after redundancy and reservations", tenants: [], why: "3.2 MW can be sold without breaking any site's N+1 design, led by 620 kW in Pune-2 Hall 2." },
    { id: "sla", label: "SLA exposure", value: "₹ 2.4 Cr", sub: "If current risks turn into outages", status: "red", asOf: "09:41", path: ["Mumbai-1", "Hall 2", "Tenants on UPS-2 path"], rule: "Penalty formula from each tenant contract × time to restore", tenants: ["Tenant Alpha ₹1.6 Cr", "Tenant Delta ₹0.8 Cr"], why: "Two tenants sit on the UPS-2 path. Their contracts pay a service credit after 15 minutes of downtime, restore time on this path is 45 minutes." },
    { id: "avail", label: "Availability", value: "99.995%", sub: "Target 99.99% · 30 days", status: "green", asOf: "09:40", path: ["All sites", "Availability by tenant"], rule: "Uptime vs contracted target, per site and tenant", tenants: [], why: "All three sites are above target this month. Pune-2 had a 6-minute cooling event that stayed inside every tenant's SLA." },
    { id: "full", label: "Days to full", value: "140 days", sub: "Hall 3, Mumbai-1 · cooling first", status: "amber", asOf: "09:30", path: ["Mumbai-1", "Hall 3", "Forecast by resource"], rule: "Forecast of power, cooling and space, earliest of the three", tenants: [], why: "Cooling runs out before power or space in Hall 3. Signed and pipeline demand fill it in about 140 days, so new cooling needs ordering this quarter." },
    { id: "pue", label: "PUE with thermal risk", value: "1.42", sub: "2 racks above ASHRAE range", status: "amber", asOf: "stale", path: ["Pune-2", "Hall 1", "Rows C–D"], rule: "PUE never shown without thermal risk beside it", tenants: ["Tenant Beta"], why: "PUE improved after set-points were raised, but two racks in rows C–D now run above the ASHRAE recommended range." },
  ],
  "Head of DC Operations": [
    { id: "inc", label: "Open serious incidents", value: "2", sub: "1 P1 · 1 P2", status: "red", asOf: "09:41", path: ["Mumbai-1", "Incidents"], rule: "Correlated incidents, not raw alarms", tenants: ["Tenant Alpha"], why: "184 alarms in the last hour group into 2 incidents. The P1 is the UPS-2 battery string, the P2 is a CRAH fan in Pune-2." },
    { id: "mttr", label: "MTTR · time to cause", value: "38 min", sub: "−22% vs last month", status: "green", asOf: "09:40", path: ["All sites", "Incidents closed · 30 days"], rule: "Mean time from first alarm to confirmed cause and restore", tenants: [], why: "Time to cause fell because alarms now arrive pre-grouped with a ranked cause." },
    { id: "red", label: "Redundancy intact", value: "96.8%", sub: "Goal 100% · 14 racks single-path", status: "amber", asOf: "09:38", path: ["Mumbai-1", "Hall 2", "PDU-A1"], rule: "Racks that stay up if one feed fails", tenants: ["Tenant Alpha", "Tenant Gamma"], why: "14 racks lost their second feed after PDU-B3 maintenance and have not been restored to 2N." },
    { id: "maint", label: "Maintenance backlog", value: "11 overdue", sub: "4 on critical assets", status: "amber", asOf: "09:20", path: ["All sites", "Work orders"], rule: "Overdue planned maintenance from ITSM", tenants: [], why: "Four overdue work orders are on UPS and chiller assets that feed tenant halls." },
    { id: "noise", label: "Alarm-to-incident ratio", value: "92 : 1", sub: "184 alarms → 2 incidents", status: "green", asOf: "09:41", path: ["All sites", "Alarm stream"], rule: "Alarms grouped into incidents using the facility graph", tenants: [], why: "Facility and IT alarms are grouped by the power and cooling path they share." },
  ],
  "Account Manager": [
    { id: "tav", label: "Tenant availability vs SLA", value: "1 at risk", sub: "Tenant Alpha · 99.98% vs 99.99%", status: "red", asOf: "09:41", path: ["Tenant Alpha", "Mumbai-1", "Hall 2"], rule: "Tenant uptime vs contracted availability", tenants: ["Tenant Alpha"], why: "Tenant Alpha is inside the penalty band if the UPS-2 risk turns into an outage this month.", next: "Call Tenant Alpha before they find out" },
    { id: "util", label: "Power used vs contracted", value: "Tenant Delta 94%", sub: "Upsell window", status: "amber", asOf: "09:35", path: ["Tenant Delta", "Mumbai-1", "Racks R20–R28"], rule: "Measured kW vs contracted kW per tenant", tenants: ["Tenant Delta"], why: "Tenant Delta has used 94% of contracted power for 3 weeks and is growing 4% a month." },
    { id: "grow", label: "Growth trend", value: "+4% / month", sub: "Across top 5 tenants", status: "green", asOf: "09:30", path: ["All tenants", "90-day trend"], rule: "Measured load trend per tenant", tenants: [], why: "Growth is led by AI workloads in Tenant Delta and Tenant Beta." },
    { id: "sell", label: "Space and power to sell", value: "620 kW", sub: "Pune-2 Hall 2 · after N+1", status: "green", asOf: "09:30", path: ["Pune-2", "Hall 2", "Sellable capacity"], rule: "Free capacity after redundancy and reservations", tenants: [], why: "Pune-2 Hall 2 can take 620 kW while keeping its N+1 design, with reservations already removed." },
  ],
  "CISO / Compliance": [
    { id: "cert", label: "CERT-In reporting clock", value: "4h 12m left", sub: "6-hour report · INC-2041", status: "red", asOf: "09:41", path: ["Mumbai-1", "BMS controller", "INC-2041"], rule: "Clock starts when a reportable security incident is confirmed", tenants: [], why: "Unusual login to a BMS controller was confirmed as a security incident at 07:53. The 6-hour CERT-In window closes at 13:53.", next: "File the CERT-In report" },
    { id: "dpdp", label: "Data-breach report clock", value: "No open clock", sub: "72-hour window", status: "green", asOf: "09:41", path: ["All sites", "Breach register"], rule: "72-hour data-breach reporting window", tenants: [], why: "No personal-data breach is open." },
    { id: "adv", label: "Open high-risk advisories", value: "3", sub: "Building and power controllers", status: "amber", asOf: "08:00", path: ["All sites", "Controllers by make and model"], rule: "Public advisories matched to installed make and model", tenants: [], why: "Three published advisories match firmware on installed BMS and PDU controllers." },
    { id: "access", label: "Access anomalies", value: "1", sub: "Off-hours controller login", status: "amber", asOf: "09:41", path: ["Mumbai-1", "Access log"], rule: "Logins outside role, site or hours", tenants: [], why: "The same off-hours login behind INC-2041." },
    { id: "audit", label: "Audit-trail completeness", value: "100%", sub: "Every decision has a full trail", status: "green", asOf: "09:41", path: ["Decision log"], rule: "Share of decisions with inputs, rule, data time and approver", tenants: [], why: "Every tile, rule and approval in the period is recorded with its data version." },
  ],
  "Site Manager": [
    { id: "alarms", label: "Important alarms", value: "3", sub: "Mumbai-1 · this shift", status: "red", asOf: "09:41", path: ["Mumbai-1", "Hall 2", "UPS-2"], rule: "Alarms grouped into incidents, only actionable ones shown", tenants: ["Tenant Alpha", "Tenant Delta"], why: "Three actionable alarms, all on the UPS-2 path. The rest of the 184 are symptoms of the same cause.", next: "Open the recommended work order" },
    { id: "limit", label: "Racks near power limit", value: "6", sub: "Above 90% of budget", status: "amber", asOf: "09:39", path: ["Mumbai-1", "Hall 2", "Row R"], rule: "30-day peak vs rack power budget", tenants: ["Tenant Delta"], why: "Six racks in row R peaked above 90% of their budget in the last 30 days." },
    { id: "fail", label: "Cabinet failover redundancy", value: "96.8%", sub: "14 racks single-path", status: "amber", asOf: "09:38", path: ["Mumbai-1", "Hall 2", "PDU-B3"], rule: "Cabinets that stay up if one feed fails", tenants: ["Tenant Alpha", "Tenant Gamma"], why: "The second feed on 14 racks has not been restored after PDU-B3 maintenance." },
    { id: "dt", label: "Delta-T per cabinet", value: "12.4 °C", sub: "Hall 2 average", status: "green", asOf: "09:40", path: ["Mumbai-1", "Hall 2", "Thermal"], rule: "Return minus supply temperature per cabinet", tenants: [], why: "Hall 2 is inside its design delta-T." },
    { id: "days", label: "Days of power remaining", value: "210 days", sub: "Mumbai-1 at current growth", status: "green", asOf: "09:30", path: ["Mumbai-1", "Power forecast"], rule: "Forecast of power headroom after N+1", tenants: [], why: "At current growth Mumbai-1 has about 210 days of power headroom." },
  ],
};

const STATUS: Record<Status, { ring: string; dot: string; text: string; label: string }> = {
  red: { ring: "border-l-red-400", dot: "bg-red-400", text: "text-red-300", label: "Red" },
  amber: { ring: "border-l-amber-400", dot: "bg-amber-400", text: "text-amber-300", label: "Amber" },
  green: { ring: "border-l-emerald-400", dot: "bg-emerald-400", text: "text-emerald-300", label: "Green" },
  stale: { ring: "border-l-slate-500", dot: "bg-slate-400", text: "text-slate-300", label: "No fresh data" },
};

export function CommandViewConsole() {
  const [role, setRole] = useState<Role>("CEO / COO");
  const [sel, setSel] = useState<string>(TILES["CEO / COO"][0].id);
  const [acked, setAcked] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tile");
    if (t) setOpen(t);
  }, []);
  const openTile = open ? Object.values(TILES).flat().find((t) => t.id === open) : undefined;

  const tiles = TILES[role];
  const tile = useMemo(() => tiles.find((t) => t.id === sel) ?? tiles[0], [tiles, sel]);
  const effective = (t: Tile): Status => (t.asOf === "stale" ? "stale" : t.status);

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Command View</p>
        <span className="text-xs text-slate-400">{role === "Site Manager" ? "Mumbai-1" : SITES.join(" · ")}</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-slate-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Live · updated 09:41 IST
        </span>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/[0.06] px-6 py-3">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRole(r);
              setSel(TILES[r][0].id);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
              r === role ? "border-eaiq-cyan bg-eaiq-cyan/20 text-white" : "border-white/15 text-slate-300 hover:bg-white/10"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <CommandHero role={role} onPick={(id) => TILES[role].some((t) => t.id === id) && setSel(id)} onOpen={setOpen} />
      <p className="px-6 pt-4 text-[11px] text-slate-500">Double-click any tile for its 8-week trend, breakdown and insight.</p>
      {openTile && <TileModal tile={openTile} onClose={() => setOpen(null)} />}

      <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {tiles.filter((t) => !IN_RIBBON.has(t.id)).map((t) => {
            const s = STATUS[effective(t)];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSel(t.id)}
                onDoubleClick={() => setOpen(t.id)}
                title="Double-click for the full picture"
                className={`rounded-xl border border-l-[3px] border-white/[0.07] bg-white/[0.035] p-4 text-left transition-colors ${s.ring} ${t.id === tile.id ? "bg-white/[0.08] ring-1 ring-eaiq-cyan/60" : "hover:bg-white/[0.06]"}`}
              >
                <p className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-300">
                  <i className={`h-2 w-2 rounded-full ${s.dot}`} /> {t.label}
                </p>
                <p className={`mt-2 text-2xl font-black ${effective(t) === "stale" ? "text-slate-400" : "text-white"}`}>{t.value}</p>
                <p className="mt-0.5 text-xs text-slate-400">{t.sub}</p>
                <p className="mt-2 flex items-center gap-1 text-[0.65rem] text-slate-500">
                  <Clock className="h-3 w-3" />
                  {t.asOf === "stale" ? "Last reading 42 min ago — feed paused" : `As of ${t.asOf} IST`}
                </p>
              </button>
            );
          })}
        </div>

        <div className="cx-panel">
          <p className={`text-xs font-bold uppercase tracking-wider ${STATUS[effective(tile)].text}`}>
            {STATUS[effective(tile)].label} · {tile.label}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1 text-xs text-slate-300">
            {tile.path.map((p, i) => (
              <span key={p} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3 w-3 text-slate-500" />}
                <span className="rounded bg-white/10 px-1.5 py-0.5">{p}</span>
              </span>
            ))}
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan">
            <Sparkles className="h-3 w-3" /> Why it is {STATUS[effective(tile)].label.toLowerCase()}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">{tile.why}</p>

          <dl className="mt-4 space-y-2 border-t border-white/[0.07] pt-3 text-xs">
            <div className="flex gap-2">
              <dt className="w-24 flex-shrink-0 text-slate-500">Rule fired</dt>
              <dd className="text-slate-200">{tile.rule}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 flex-shrink-0 text-slate-500">Data time</dt>
              <dd className="text-slate-200">{tile.asOf === "stale" ? "Paused 42 min — tile greyed until the feed resumes" : `${tile.asOf} IST`}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 flex-shrink-0 text-slate-500">Tenants</dt>
              <dd className="text-slate-200">{tile.tenants.length ? tile.tenants.join(" · ") : "None affected"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 flex-shrink-0 text-slate-500">Computed by</dt>
              <dd className="flex items-center gap-1 text-slate-200"><Cog className="h-3 w-3 text-eaiq-cyan" /> KPI engine · explained by Gemini</dd>
            </div>
          </dl>

          {tile.next && (
            <div className="mt-4 rounded-lg border border-orange-300/40 bg-orange-400/10 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-orange-200">
                <Ticket className="h-3.5 w-3.5" /> Recommended: {tile.next}
              </p>
              {acked[tile.id] ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                  <UserCheck className="h-3.5 w-3.5" /> Acknowledged by you · recorded in the decision log
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setAcked((a) => ({ ...a, [tile.id]: true }))}
                  className="mt-2 rounded-md bg-orange-400 px-3 py-1.5 text-xs font-bold text-eaiq-navy hover:bg-orange-300"
                >
                  Acknowledge and raise ticket
                </button>
              )}
            </div>
          )}
          {effective(tile) === "stale" && (
            <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-400">
              <FileWarning className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> Missing data is flagged, not hidden: nobody trusts an old number.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
