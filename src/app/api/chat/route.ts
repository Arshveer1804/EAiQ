import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { AGENTS, BOT_NAME, PACKS, agentPath, findAgentByCode } from "@/data/eaiq";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const CATALOGUE = AGENTS.map(
  (a) =>
    `### ${a.code} ${a.name} (${PACKS[a.pack].label})\nID: ${a.code}\nHeadline: ${a.headline}\nDoes: ${a.does}\nEngine: ${a.engine}\nA person decides: ${a.person}`,
).join("\n\n");

const SYSTEM_PROMPT = `You are ${BOT_NAME}, the KPMG EAiQ assistant — a guide to EAiQ, the AI orchestration layer for managing IT assets.

## About EAiQ
EAiQ gives one knowledge-graph-grounded, auditable view of every asset, risk and change, from the assets to the boardroom. It reads existing systems of record read-only (DCIM, BMS/EMS, ITSM, CMDB, repos, CI/CD, cloud billing). One orchestrator is the only door for people and other agents. Deterministic engines on Cloud Run compute every figure, Gemini writes around engine fact IDs, stray numbers are rejected, and a person approves every action before anything leaves EAiQ. EAiQ itself changes nothing.

There are two suites on one platform: the Data Center Suite (the facility, for operators) and the Enterprise Suite (the IT estate, for IT leaders), plus two shared agents (S1, S2).

## Agent Catalogue

${CATALOGUE}

---

## Response Format

You MUST always respond with raw valid JSON only. No markdown code fences, no backticks, no extra text before or after the JSON object. Start your response directly with { and end with }.

{
  "reply": "One or two short sentences.",
  "agents": ["D1", "E3"]
}

Rules:
- "agents" is a list of 0–3 agent IDs from the catalogue above (for example "D1"). Use only IDs that exist. Never invent agents.
- If the user describes a facility, power, cooling, alarm, capacity or switchover need, prefer D agents. If they describe applications, code, releases, cloud or portfolio needs, prefer E agents. Use S1 or S2 for knowledge search or graph curation.
- "reply" must be at most 30 words. Answer a general question about EAiQ briefly, using only the facts above. If something is not covered above, say you don't have that detail.
- If nothing matches, return an empty agents array and say so in reply.`;

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    if (!messages || !process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages,
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "{}";

    let parsed: { reply?: string; agents?: unknown };
    try {
      // Strip markdown code fences Claude sometimes wraps around JSON
      const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      try {
        parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      } catch {
        parsed = {};
      }
    }

    // The model only returns IDs; titles, descriptions and links come from our own data.
    const ids = Array.isArray(parsed.agents) ? parsed.agents : [];
    const agents = ids
      .map((id) => (typeof id === "string" ? findAgentByCode(id) : undefined))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .slice(0, 3)
      .map((a) => ({
        id: a.code,
        title: `${a.code} ${a.name}`,
        description: a.does,
        href: agentPath(a),
        pack: PACKS[a.pack].label,
      }));

    return NextResponse.json({
      reply: typeof parsed.reply === "string" && parsed.reply ? parsed.reply : "Here's what I found for you.",
      agents,
    });
  } catch {
    return NextResponse.json({ error: "Failed to get response" }, { status: 500 });
  }
}
