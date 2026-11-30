/** The change set for “round GST per invoice”, each file linked to its graph node. */

export interface FileChange {
  path: string;
  node: string;
  owner: "AI · routine" | "Expert";
  add: number;
  del: number;
  diff: { t: " " | "+" | "-"; s: string }[];
}

export const FILES: FileChange[] = [
  {
    path: "billing/tax/TaxRuleService.java", node: "TaxRuleService.calculate()", owner: "AI · routine", add: 6, del: 4,
    diff: [
      { t: " ", s: "public Money calculate(Line line, TaxRule rule) {" },
      { t: "-", s: "  Money tax = line.amount().multiply(rule.rate());" },
      { t: "-", s: "  return tax.round(HALF_UP);              // per line" },
      { t: "+", s: "  // Rounding moves to the invoice total (GST rule 2026-11)" },
      { t: "+", s: "  return line.amount().multiply(rule.rate()); // unrounded" },
      { t: " ", s: "}" },
    ],
  },
  {
    path: "billing/invoice/InvoiceBuilder.java", node: "InvoiceBuilder.finalise()", owner: "AI · routine", add: 9, del: 2,
    diff: [
      { t: " ", s: "public Invoice finalise() {" },
      { t: "-", s: "  Money tax = lines.stream().map(Line::tax).reduce(Money::add);" },
      { t: "+", s: "  Money tax = lines.stream().map(Line::rawTax).reduce(Money::add)" },
      { t: "+", s: "                   .orElse(Money.ZERO)" },
      { t: "+", s: "                   .round(HALF_UP);       // once per invoice" },
      { t: " ", s: "  return new Invoice(lines, tax);" },
      { t: " ", s: "}" },
    ],
  },
  {
    path: "jobs/CreditNoteJob.java", node: "credit_note_job", owner: "Expert", add: 14, del: 11,
    diff: [
      { t: " ", s: "void recompute(Return r) {" },
      { t: "-", s: "  var rows = jdbc.query(\"SELECT tax FROM invoice_lines WHERE …\");" },
      { t: "+", s: "  var inv = invoiceApi.get(r.invoiceId());   // no direct table read" },
      { t: "+", s: "  var credit = inv.proRataCredit(r.lines()); // rounding rule for returns" },
      { t: " ", s: "  post(credit);" },
      { t: " ", s: "}" },
    ],
  },
  {
    path: "billing/tax/TaxRoundingTest.java", node: "TaxRoundingTest", owner: "AI · routine", add: 182, del: 0,
    diff: [
      { t: "+", s: "@Test void roundsOncePerInvoice() { … }" },
      { t: "+", s: "@Test void creditNoteMatchesOriginalRounding() { … }" },
      { t: "+", s: "@Test void eInvoiceTotalsAgreeWithGstPortal() { … }" },
      { t: "+", s: "// + 23 more generated from production invoice samples" },
    ],
  },
];
