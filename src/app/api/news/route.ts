export const dynamic = "force-dynamic";

/** Data center and enterprise architecture news from NewsData.io, cached for an hour. */
const TTL = 60 * 60 * 1000;
let cache: { at: number; articles: Article[] } = { at: 0, articles: [] };

interface Article { title: string; description: string; url: string; image: string | null; source: string; publishedAt: string; }
interface Raw { title?: string; description?: string | null; link: string; image_url?: string | null; source_name?: string; source_id?: string; pubDate: string; duplicate?: boolean }

/* Free-plan queries are capped at 100 characters, so two short ones. */
const QUERIES = ['"data center" OR "data centre" OR datacenter OR hyperscale', '"data centers" OR "data centres" OR colocation OR "AI data center"', '"enterprise architecture" OR "enterprise architect" OR TOGAF', '"application modernization" OR "IT modernization" OR "cloud migration"'];

/* Strict: the headline itself must be about data centers or enterprise architecture. */
const KEYS = ["data center", "data centre", "datacenter", "datacentre", "data campus", "hyperscale", "colocation", "server farm", "enterprise architect", "togaf", "application modernization", "application modernisation", "it modernization", "it modernisation", "cloud migration"];
const relevant = (a: Raw) => KEYS.some((k) => (a.title ?? "").toLowerCase().includes(k));
const clean = (s: string) => s.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");

export async function GET() {
  if (cache.articles.length && Date.now() - cache.at < TTL) return Response.json({ articles: cache.articles });
  const key = process.env.NEWS_API_KEY;
  if (!key) return Response.json({ articles: [], error: "NEWS_API_KEY not set" }, { status: 503 });
  try {
    const settled = await Promise.allSettled(
      QUERIES.map(async (q) => {
        const url = new URL("https://newsdata.io/api/1/latest");
        url.searchParams.set("apikey", key);
        url.searchParams.set("qInTitle", q);
        url.searchParams.set("language", "en");
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || data.status !== "success") throw new Error(data.results?.message ?? `NewsData ${res.status}`);
        return (data.results ?? []) as Raw[];
      }),
    );
    const batches = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (!batches.length) throw new Error(settled.map((r) => (r.status === "rejected" ? String(r.reason) : "")).join("; "));
    const seen = new Set<string>();
    const articles: Article[] = batches
      .flat()
      .filter((a) => a.title && !a.duplicate && relevant(a) && !seen.has(a.title) && (seen.add(a.title), true))
      .sort((a, b) => new Date(b.pubDate.replace(" ", "T") + "Z").getTime() - new Date(a.pubDate.replace(" ", "T") + "Z").getTime())
      .slice(0, 12)
      .map((a) => ({
        title: a.title!, description: a.description ?? "", url: a.link, image: a.image_url ?? null,
        source: clean(a.source_name ?? a.source_id ?? "News"), publishedAt: a.pubDate.replace(" ", "T") + "Z",
      }));
    cache = { at: Date.now(), articles };
    return Response.json({ articles });
  } catch (e) {
    return Response.json({ articles: [], error: (e as Error).message }, { status: 502 });
  }
}
