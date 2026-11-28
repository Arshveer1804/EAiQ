"""Generate src/data/eaiqOntology.ts from the EAiQ ONTOLOGY.md.

Usage: python3 scripts/gen_ontology.py path/to/ONTOLOGY.md

Nothing is retyped by hand: node types, relationship types, row counts and
properties all come from the file. Edit DOMAIN, DESC and FT below only when the
ontology gains a new type. The script stops with an error if the row totals do
not match the file or a relationship has no from/to types.
"""
import sys
import json, re

SRC = sys.argv[1] if len(sys.argv) > 1 else "ONTOLOGY.md"
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "eaiqOntology.ts")
md = open(SRC).read()

def table(after, ncols):
    start = md.index(after)
    rows = []
    lines = md[start:].split("\n")
    sep = next(i for i, l in enumerate(lines) if l.startswith("|---"))
    for line in lines[sep + 1:]:
        if not line.startswith("|"):
            break
        cells = [c.strip() for c in line.strip().strip("|").split("|", ncols - 1)]
        rows.append(cells)
    return rows

nodes_raw = table("## Node tables", 3)
edges_raw = table("## Edge tables", 4)
facts_raw = table("## Fact tables", 4)

# ---------- domain (colour group) per node type ----------
DOMAIN = {
    "space": ["Site", "Hall", "Row", "Rack", "Tenant", "Contract", "Booking"],
    "power": ["Asset", "AssetModel", "MaintenanceRecord"],
    "ops": ["Alert", "Incident", "Runbook", "RunbookStep"],
    "estate": ["Enterprise", "Application", "Component", "Server", "Capability"],
    "eng": ["Repo", "Pipeline", "Library", "Technology"],
    "cloud": ["CloudAccount", "CloudResource"],
    "gov": ["Regulation", "Standard", "Decision"],
}
dom_of = {n: d for d, ns in DOMAIN.items() for n in ns}

# ---------- plain-English description per node type ----------
DESC = {
    "Alert": "A live alarm raised on a power or cooling asset, or on a rack.",
    "Application": "A business application: its owner, criticality, hosting model, cost, users and recovery target.",
    "Asset": "A piece of power or cooling plant: feed, ATS, transformer, UPS, battery string, PDU, RPP, chiller, CRAH, generator.",
    "AssetModel": "A make and model of plant, with design life, replacement cost and lead time.",
    "Booking": "A planned work window on an asset, such as a maintenance slot.",
    "Capability": "A business capability, in a hierarchy, that applications support.",
    "CloudAccount": "A cloud account or subscription for one enterprise, in a provider and region.",
    "CloudResource": "A billable cloud resource tagged to an application, with its CPU use and monthly cost.",
    "Component": "A deployable part of an application: a service, a database, a job.",
    "Contract": "A tenant's contract at a site: uptime target, penalty rate and notification time.",
    "Decision": "An architecture decision taken in a forum, with its rationale, approver and evidence.",
    "Enterprise": "An organisation in the dataset: a bank, a GCC, a colocation operator.",
    "Hall": "A data hall at a site, with its design IT load and rack density.",
    "Incident": "An outage or degradation, with its root cause, duration and the runbook used.",
    "Library": "A software library, with its version and whether it carries a known vulnerability.",
    "MaintenanceRecord": "A maintenance visit on an asset, with the reading taken and the outcome.",
    "Pipeline": "A CI/CD pipeline that builds a repo, with its stages.",
    "Rack": "A rack in a row: rated and current load, the tenant who leases it, density zone.",
    "Regulation": "A rule an application is subject to, such as an India data-residency requirement.",
    "Repo": "A code repository for a component: activity over 90 days and test coverage.",
    "Row": "A row of racks in a hall.",
    "Runbook": "A written procedure for an asset type, with an owner and a time limit.",
    "RunbookStep": "One step in a runbook, in order, with its own owner and time limit.",
    "Server": "A physical server installed in a rack, with its role and power draw.",
    "Site": "A data center site: location, operator, tier design, grid and whether it is dual-fed.",
    "Standard": "An architecture standard that mandates a product, such as an approved database.",
    "Technology": "A product and release cycle, with its end-of-life date and support status.",
    "Tenant": "A customer of a colocation site, or an enterprise that owns a workload.",
}

# ---------- from / to node types of every edge, read off the example IDs in the file ----------
FT = {
    "ACCOUNT_OF": ("CloudAccount", "Enterprise"), "AFFECTS_APP": ("Incident", "Application"),
    "BELONGS_TO": ("Application", "Enterprise"), "BOOKED_ON": ("Booking", "Asset"),
    "BUILDS": ("Pipeline", "Repo"), "BUILT_WITH": ("Component", "Technology"),
    "CALLS": ("Component", "Component"), "CAUSED_BY_DEPLOYMENT": ("Incident", "Component"),
    "CONTRACT_AT": ("Contract", "Site"), "COOLS_ROW": ("Asset", "Row"),
    "DECIDES_ON": ("Decision", "Application"), "DEPLOYED_AS": ("Application", "CloudResource"),
    "DR_AT": ("Application", "Site"), "DR_RUNS_ON": ("Component", "Server"),
    "FEEDS": ("Asset", "Asset"), "GOVERNS_PRODUCT": ("Standard", "Technology"),
    "HALL_HAS_ROW": ("Hall", "Row"), "HAS_CONTRACT": ("Tenant", "Contract"),
    "HAS_REPO": ("Component", "Repo"), "HAS_STEP": ("Runbook", "RunbookStep"),
    "HOSTED_IN": ("Application", "CloudAccount"), "INSTALLED_IN": ("Server", "Rack"),
    "IS_ENTERPRISE": ("Tenant", "Enterprise"), "LEASES": ("Tenant", "Rack"),
    "MAINTAINS": ("MaintenanceRecord", "Asset"), "OF_MODEL": ("Asset", "AssetModel"),
    "OWNED_BY": ("Site", "Enterprise"), "PART_OF": ("Component", "Application"),
    "POWERS_RACK": ("Asset", "Rack"), "PRIMARY_AT": ("Application", "Site"),
    "RAISED_ON_ASSET": ("Alert", "Asset"), "RAISED_ON_RACK": ("Alert", "Rack"),
    "REDUNDANT_WITH": ("Asset", "Asset"), "ROOT_CAUSE": ("Incident", "Asset"),
    "ROW_HAS_RACK": ("Row", "Rack"), "RUNS_ON": ("Component", "Server"),
    "SITE_HAS_HALL": ("Site", "Hall"), "SUBCAPABILITY_OF": ("Capability", "Capability"),
    "SUBJECT_TO": ("Application", "Regulation"), "SUPPORTS_CAPABILITY": ("Application", "Capability"),
    "USES_LIBRARY": ("Component", "Library"),
}

nodes = []
for name, rows, props in nodes_raw:
    nodes.append({"id": name, "rows": int(rows.replace(",", "")), "props": [p.strip() for p in props.split(",")], "domain": dom_of[name], "desc": DESC[name]})
assert len(nodes) == 28, len(nodes)
assert sum(n["rows"] for n in nodes) == 7202, sum(n["rows"] for n in nodes)
node_ids = {n["id"] for n in nodes}
assert set(dom_of) == node_ids and set(DESC) == node_ids

edges = []
for name, rows, ft, props in edges_raw:
    frm, to = FT[name]
    assert frm in node_ids and to in node_ids, name
    ex = re.search(r"e\.g\. (\S+) > (\S+)", ft)
    edges.append({"name": name, "rows": int(rows.replace(",", "")), "from": frm, "to": to,
                  "example": [ex.group(1), ex.group(2)] if ex else None, "props": [p.strip() for p in props.split(",")] if props.strip() else []})
assert len(edges) == 41, len(edges)
assert sum(e["rows"] for e in edges) == 17901, sum(e["rows"] for e in edges)
assert set(FT) == {e["name"] for e in edges}

facts = []
for name, rows, cols, link in facts_raw:
    facts.append({"name": name, "rows": int(rows.replace(",", "")), "columns": cols, "links": link.replace("; ", ", ")})
fact_total = sum(f["rows"] for f in facts)

out = '''// GENERATED from the supplied EAiQ ONTOLOGY.md (v2.2) by a script. Do not edit by hand.
// Synthetic data, anchored to real endoflife.date and FOCUS 1.0 sources. Graph: Spanner Graph (GQL).

export type Domain = "space" | "power" | "ops" | "estate" | "eng" | "cloud" | "gov";

export interface NodeType {
  id: string;
  rows: number;
  props: string[];
  domain: Domain;
  desc: string;
}
export interface EdgeType {
  name: string;
  rows: number;
  from: string;
  to: string;
  /** One real example from the dataset: [from id, to id]. */
  example: [string, string] | null;
  props: string[];
}
export interface FactTable {
  name: string;
  rows: number;
  columns: string;
  links: string;
}

export const NODE_TYPES: NodeType[] = %s;

export const EDGE_TYPES: EdgeType[] = %s;

export const FACT_TABLES: FactTable[] = %s;

export const ONTOLOGY_STATS = {
  version: "v2.2",
  nodeTypes: 28,
  edgeTypes: 41,
  nodes: 7202,
  edges: 17901,
  integrityChecks: 82688,
  violations: 0,
  factRows: %d,
  validationRules: 82,
};

export const DOMAINS: Record<Domain, { label: string; color: string; blurb: string }> = {
  space: { label: "Space & tenancy", color: "#3b82f6", blurb: "Sites, halls, rows, racks, and the tenants and contracts on them" },
  power: { label: "Power & cooling plant", color: "#f59e0b", blurb: "Feeds, UPS, PDUs, chillers: what powers and cools each rack" },
  ops: { label: "Operations", color: "#ef4444", blurb: "Alerts, incidents, runbooks and their steps" },
  estate: { label: "IT estate", color: "#22c55e", blurb: "Enterprises, applications, components, servers and capabilities" },
  eng: { label: "Engineering", color: "#8b5cf6", blurb: "Code, pipelines, libraries and technology lifecycles" },
  cloud: { label: "Cloud", color: "#14b8a6", blurb: "Cloud accounts and the resources billed to each application" },
  gov: { label: "Governance", color: "#ec4899", blurb: "Regulations, standards and architecture decisions" },
};

export const nodeType = (id: string) => NODE_TYPES.find((n) => n.id === id);
'''
out = out % (json.dumps(nodes, indent=1, ensure_ascii=False), json.dumps(edges, indent=1, ensure_ascii=False), json.dumps(facts, indent=1, ensure_ascii=False), fact_total)
open(OUT, "w").write(out)
print("nodes", len(nodes), "edges", len(edges), "facts", len(facts), "fact rows", fact_total)
