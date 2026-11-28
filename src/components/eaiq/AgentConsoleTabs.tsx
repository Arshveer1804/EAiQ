"use client";

import { useState } from "react";

/** Switches between an agent's working consoles. A single console shows no tabs. */
export function AgentConsoleTabs({ tabs }: { tabs: { id: string; label: string; node: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div>
      {tabs.length > 1 && (
        <div role="tablist" className="mb-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={t.id === active}
              onClick={() => setActive(t.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${t.id === active ? "bg-white text-eaiq-kpmg" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {cur?.node}
    </div>
  );
}
