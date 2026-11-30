"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Mail, MapPin, X } from "lucide-react";

/** Contacts shown when someone asks to talk to an expert. */
const EXPERTS = [
  {
    name: "Yogesh Sharma",
    title: "Partner, Technology Transformation · KPMG in India",
    focus: "",
    bio: [
      "15+ years leading data centre, cloud modernisation and AI-ready platform programmes for CXOs, with a focus on infrastructure resilience and large-scale integration.",
    ],
    tags: [
      "Data centres and digital infrastructure",
      "Infrastructure resilience and SRE",
      "Cloud strategy and modernisation",
      "AI-ready platforms",
      "Enterprise transformation and integration",
    ],
    location: "Mumbai, India",
    email: "yogeshsharma5@kpmg.com",
    photo: "/experts/yogesh-sharma.png",
  },
  {
    name: "Harneet Singh",
    title: "Management Consultant, KPMG India",
    focus: "",
    bio: [
      "Works with data centre and enterprise clients on enterprise architecture, mapping the IT and facility estate and shaping modernisation roadmaps.",
    ],
    tags: ["Enterprise architecture", "Data centre operations", "Application rationalisation", "IT strategy and roadmaps"],
    location: "Gurugram, India",
    email: "harneetsingh1@kpmg.com",
    photo: "/experts/harneet-singh.png",
  },
] as { name: string; title: string; focus: string; location: string; email: string; photo: string; bio?: string[]; tags?: string[] }[];

export function TalkToExpert({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (window.location.hash === "#talk-to-an-expert") setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", k);
    };
  }, [open]);

  const copy = (email: string) => {
    navigator.clipboard?.writeText(email).catch(() => {});
    setCopied(email);
    setTimeout(() => setCopied(""), 1600);
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        Talk to an expert
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-eaiq-navy/70 p-4 pt-24 backdrop-blur-sm" onClick={() => setOpen(false)}>
            <div role="dialog" aria-modal="true" aria-label="Talk to an expert" onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white text-left shadow-2xl">
              <div className="relative h-24 bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg">
                <p className="absolute left-6 top-5 text-[11px] font-bold uppercase tracking-[0.2em] text-eaiq-cyan">Talk to an expert · EA<span className="normal-case">i</span>Q</p>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 rounded-full p-1.5 text-white/80 hover:bg-white/10 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {EXPERTS.map((x) => (
                <div key={x.email} className="flex flex-col px-6 pb-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.photo} alt={x.name} className="relative z-10 -mt-14 h-28 w-28 rounded-full border-4 border-white object-cover shadow-md" />
                  <p className="mt-3 text-2xl font-black text-eaiq-navy">{x.name}</p>
                  <p className="text-sm font-bold text-eaiq-kpmg sm:min-h-[2.5rem]">{x.title}</p>
                  {x.focus && <p className="mt-1 text-sm text-slate-600">{x.focus}</p>}
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" /> {x.location}</p>
                  <div className="mt-3 sm:min-h-[5.5rem]">{x.bio?.map((b) => <p key={b} className="text-[13px] leading-relaxed text-slate-700">{b}</p>)}</div>
                  {x.tags && (
                    <div className="mt-3 flex flex-wrap content-start gap-1.5 sm:min-h-[8.5rem]">
                      {x.tags.map((t) => <span key={t} className="rounded-full bg-eaiq-ice px-2.5 py-1 text-[11px] font-semibold text-eaiq-kpmg">{t}</span>)}
                    </div>
                  )}
                  <div className="mb-3 mt-auto flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                    <Mail className="h-4 w-4 text-eaiq-kpmg" />
                    <a href={`mailto:${x.email}?subject=${encodeURIComponent("EAiQ · conversation request")}`} className="flex-1 truncate text-sm font-semibold text-slate-800 hover:text-eaiq-kpmg">{x.email}</a>
                    <button type="button" onClick={() => copy(x.email)} aria-label="Copy email" className="rounded-md p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-800">
                      {copied === x.email ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  <a href={`mailto:${x.email}?subject=${encodeURIComponent("EAiQ · conversation request")}`} className="flex w-full items-center justify-center gap-2 rounded-lg bg-eaiq-kpmg px-4 py-3 text-sm font-bold text-white hover:bg-eaiq-blue">
                    <Mail className="h-4 w-4" /> Email {x.name.split(" ")[0]}
                  </a>
                </div>
              ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
