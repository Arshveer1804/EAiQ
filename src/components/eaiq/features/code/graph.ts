/** Symbol-level code graph for the change “round GST per invoice, not per line” in the Billing app. */

export type Layer = "UI" | "Service" | "Batch" | "Data" | "External";

export interface CodeNode {
  id: string;
  label: string;
  kind: string;
  layer: Layer;
  hop: number; // distance from the changed method
  /** What the change does to it. */
  change?: "edit" | "new" | "expert";
  breaks?: boolean; // would break under the naive change
}

export interface CodeEdge {
  from: string;
  to: string;
  conf: number; // link confidence %
  violation?: boolean; // breaks an architecture rule until fixed
  afterFix?: boolean; // only exists once the fix is applied
  beforeFixOnly?: boolean;
}

export const NODES: CodeNode[] = [
  { id: "calc", label: "TaxRuleService.calculate()", kind: "Method", layer: "Service", hop: 0, change: "edit" },
  { id: "addLine", label: "InvoiceBuilder.addLine()", kind: "Caller", layer: "Service", hop: 1, change: "edit" },
  { id: "finalise", label: "InvoiceBuilder.finalise()", kind: "Method", layer: "Service", hop: 1, change: "edit" },
  { id: "credit", label: "credit_note_job", kind: "Batch job", layer: "Batch", hop: 1, change: "expert", breaks: true },
  { id: "api", label: "Invoice API", kind: "Service", layer: "Service", hop: 2 },
  { id: "lines", label: "invoice_lines", kind: "Table", layer: "Data", hop: 2 },
  { id: "gst", label: "GST e-invoice adapter", kind: "Downstream app", layer: "External", hop: 3 },
  { id: "portal", label: "Customer portal · invoices", kind: "UI", layer: "UI", hop: 3 },
  { id: "reports", label: "Finance reports", kind: "UI", layer: "UI", hop: 3 },
  { id: "test", label: "TaxRoundingTest", kind: "Tests · 26 new", layer: "Service", hop: 1, change: "new" },
];

export const EDGES: CodeEdge[] = [
  { from: "calc", to: "addLine", conf: 99 },
  { from: "calc", to: "finalise", conf: 99 },
  { from: "calc", to: "credit", conf: 96 },
  { from: "calc", to: "test", conf: 100 },
  { from: "addLine", to: "lines", conf: 98 },
  { from: "finalise", to: "lines", conf: 97 },
  { from: "credit", to: "lines", conf: 94, violation: true, beforeFixOnly: true },
  { from: "credit", to: "api", conf: 99, afterFix: true },
  { from: "api", to: "lines", conf: 99, afterFix: true },
  { from: "lines", to: "gst", conf: 95 },
  { from: "lines", to: "portal", conf: 91 },
  { from: "lines", to: "reports", conf: 58 },
];

export const edgesFor = (fixed: boolean) => EDGES.filter((e) => (fixed ? !e.beforeFixOnly : !e.afterFix));
export const byId = (id: string) => NODES.find((n) => n.id === id)!;

export const CHECKS = [
  { c: "Every caller of calculate() updated", ok: true },
  { c: "Unit and regression tests · 412 pass", ok: true },
  { c: "Architecture rule: no service reads another's tables", ok: false, fix: "credit_note_job read invoice_lines directly — moved to the Invoice API" },
  { c: "Open-source CVEs · 7 → 2", ok: true },
];

export interface CodeProps {
  step: number; // 0 see · 1 design · 2 change · 3 verify
  fixed: boolean;
  onFix: () => void;
}
