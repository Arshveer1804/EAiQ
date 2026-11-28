import Link from "next/link";
import { EaiqHeader } from "@/components/eaiq/EaiqHeader";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-eaiq-navy text-white">
      <EaiqHeader />
      <main className="mx-auto max-w-3xl px-6 py-32 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">Page not found</p>
        <h1 className="mt-4 text-4xl font-black sm:text-5xl">That page has moved on.</h1>
        <p className="mt-4 text-lg text-slate-300">The link may be out of date. Start again from the home page, or go straight to an agent suite.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-lg bg-eaiq-bright px-5 py-3 font-bold hover:bg-eaiq-blue">Home</Link>
          <Link href="/data-center" className="rounded-lg bg-white/10 px-5 py-3 font-bold hover:bg-white/20">Data center</Link>
          <Link href="/enterprise" className="rounded-lg bg-white/10 px-5 py-3 font-bold hover:bg-white/20">Enterprise</Link>
        </div>
      </main>
    </div>
  );
}
