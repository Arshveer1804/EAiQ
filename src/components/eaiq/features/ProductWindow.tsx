import { Lock } from "lucide-react";

/** Application-window chrome around a feature console: reads as the product, not a mock. */
export function ProductWindow({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[3rem] bg-eaiq-cyan/10 blur-3xl" />
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.75)] ring-1 ring-black/40">
        <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#0a1430] px-4 py-2.5">
          <span className="flex gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <i className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </span>
          <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-md bg-white/[0.05] px-3 py-1 text-[0.7rem] text-slate-400">
            <Lock className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">eaiq.kpmg.com/{path}</span>
          </span>
          <span className="w-12" />
        </div>
        {children}
      </div>
    </div>
  );
}
