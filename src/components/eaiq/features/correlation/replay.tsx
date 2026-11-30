"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { ALARMS, STORM_SECONDS, clock } from "./data";

/** Replays the storm at ~25× real time; loops back once it reaches the end. */
export function useReplay(start = STORM_SECONDS) {
  const [t, setT] = useState(start);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const step = (now: number) => {
      const dt = last.current === null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setT((v) => {
        const n = v + dt * 25;
        if (n >= STORM_SECONDS) {
          setPlaying(false);
          return STORM_SECONDS;
        }
        return n;
      });
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      last.current = null;
    };
  }, [playing]);

  const play = () => {
    if (t >= STORM_SECONDS - 1) setT(0);
    setPlaying(true);
  };
  return { t, setT, playing, play, pause: () => setPlaying(false) };
}

export function ReplayBar({ r }: { r: ReturnType<typeof useReplay> }) {
  const fired = ALARMS.filter((a) => a.t <= r.t).length;
  const incidents = r.t >= 420 ? 2 : r.t >= 3 ? 1 : 0;
  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.06] px-6 py-3">
      <button type="button" onClick={r.playing ? r.pause : r.play} className="flex h-8 w-8 items-center justify-center rounded-full bg-eaiq-bright text-white shadow-[0_0_20px_rgba(30,73,226,0.6)] hover:bg-eaiq-blue" aria-label={r.playing ? "Pause replay" : "Play replay"}>
        {r.playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <button type="button" onClick={() => { r.pause(); r.setT(0); }} className="text-slate-400 hover:text-white" aria-label="Rewind">
        <RotateCcw className="h-4 w-4" />
      </button>
      <span className="w-20 font-mono text-sm text-eaiq-cyan">{clock(r.t)}</span>
      <input type="range" min={0} max={STORM_SECONDS} value={r.t} onChange={(e) => { r.pause(); r.setT(+e.target.value); }} className="min-w-[160px] flex-1 accent-eaiq-cyan" aria-label="Replay position" />
      <span className="text-sm"><b className="text-white">{fired}</b> <span className="text-slate-400">alarms</span></span>
      <span className="text-slate-600">→</span>
      <span className="text-sm"><b className="text-eaiq-cyan">{incidents}</b> <span className="text-slate-400">incident{incidents === 1 ? "" : "s"}</span></span>
    </div>
  );
}
