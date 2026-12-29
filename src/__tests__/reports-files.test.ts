import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { bookHtml } from "@/lib/reportPrint";
import { buckets, byMonth, outOf100, periodRange, rangeLong, rangeProblem, rangeShort } from "@/lib/reportPeriod";
import { reportBook, salesBars, salesSheets } from "@/lib/reportFile";
import { crc32, sheetNames, toXlsx, xlsxParts } from "@/lib/xlsx";
import { NOV, all, sales } from "./helpers-reports";

type Tr = Parameters<typeof rangeLong>[1];
const en: Tr = (s, v) => translate("en", s, v);
const hi: Tr = (s, v) => translate("hi", s, v);
const at = (s: string) => Date.parse(`${s}+05:30`);

describe("report dates, in Indian time", () => {
  it("this month, last month, last 3 months and the financial year", () => {
    const now = at("2027-01-01T00:30:00"); // still 31 December in UTC
    expect(periodRange("month", now)).toEqual({ from: "2027-01-01", to: "2027-01-01" });
    expect(periodRange("last", now)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(periodRange("year", now).from).toBe("2026-04-01");
    expect(periodRange("year", at("2027-04-01T09:00:00")).from).toBe("2027-04-01");
    expect(periodRange("three", now).to).toBe("2027-01-01");
  });
  it("names and problems", () => {
    expect(rangeLong(NOV, en)).toBe("1 to 30 November 2026"); expect(rangeShort(NOV, en)).toBe("November");
    expect(rangeProblem(NOV)).toBeNull(); expect(rangeProblem({ from: "2026-11-02", to: "2026-11-01" })).not.toBeNull(); expect(rangeProblem({ from: "2025-01-01", to: "2026-12-01" })).not.toBeNull();
  });
  it("bars cover every day once", () => {
    for (const r of [NOV, { from: "2026-04-01", to: "2027-03-31" }, { from: "2026-02-10", to: "2026-02-10" }]) {
      const b = buckets(r); expect(b[0]!.from).toBe(r.from); expect(b.at(-1)!.to).toBe(r.to);
      for (let i = 1; i < b.length; i++) expect(Date.parse(b[i]!.from) - Date.parse(b[i - 1]!.to)).toBe(86400000);
    }
    expect(byMonth({ from: "2026-04-01", to: "2027-03-31" })).toBe(true);
  });
  it("shares always add up to 100", () => { for (const x of [[1, 1, 1], [35, 25, 10, 30], [0.4, 99.6]]) expect(outOf100(x).reduce((s, n) => s + n, 0)).toBe(100); });
  it("only the sales page's own file has a row for each day", () => {
    const day = (daily?: boolean) => salesSheets(sales as never, NOV, en, daily)[0]!.tables.find((t) => t.title === "Day by day");
    expect(day()).toBeUndefined(); const t = day(true)!; expect(t.rows).toHaveLength(sales.perDay.length); expect(t.total).toEqual(["Total", ...(["bills", "billedPaise", "collectedPaise"] as const).map((k) => sales.perDay.reduce((n, x) => n + x[k], 0))]);
  });
  it("weekly bars add up to the total", () => { const b = salesBars(sales as never, NOV); expect(b.reduce((s, x) => s + x.billed, 0)).toBe(sales.billedPaise); });
});

describe("report files", () => {
  const book = reportBook(all, NOV, "Test & Sons <Garage>", en); const parts = xlsxParts(book);
  it("Excel: every part is well-formed XML and the graphs are real charts", () => {
    const xml = new DOMParser();
    for (const [n, v] of Object.entries(parts)) expect(xml.parseFromString(v, "application/xml").querySelector("parsererror"), n).toBeNull();
    expect(Object.keys(parts).filter((n) => /charts\/chart\d+\.xml$/.test(n)).length).toBeGreaterThanOrEqual(7);
  });
  it("Excel: money is a rupee number, not text", () => { expect(Object.values(parts).join("")).toContain("<v>472000</v>"); });
  it("Excel: a name that starts with = stays text", () => {
    const b = xlsxParts({ ...book, sheets: [{ name: "A", tables: [{ title: "T", cols: [{ label: "N", kind: "text" }], rows: [["=1+1"]] }] }] });
    expect(Object.values(b).join("")).not.toMatch(/<f>=?1\+1/);
  });
  it("Excel: sheet names are legal and unique", () => {
    const n = sheetNames(["Jobs/mechanics", "Jobs/mechanics", "x".repeat(50)]); expect(new Set(n).size).toBe(3);
    for (const x of n) { expect(x.length).toBeLessThanOrEqual(31); expect(x).not.toMatch(/[[\]:*?/\\]/); }
  });
  it("zip checksum", () => { expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926); });
  it("PDF page: graphs are in it and names are escaped", () => {
    const h = bookHtml(book); expect((h.match(/<svg/g) ?? []).length).toBeGreaterThanOrEqual(7);
    expect(h).toContain("&lt;Garage&gt;"); expect(h).not.toMatch(/<Travels>|undefined|NaN/); expect(h).toContain("₹4,72,000");
  });
  it("PDF page: a short table is kept in one piece, a long one may split", () => {
    const one = (n: number) => bookHtml({ ...book, sheets: [{ name: "A", tables: [{ title: "T", cols: [{ label: "N", kind: "text" }], rows: Array.from({ length: n }, () => ["x"]) }] }] });
    expect(one(12)).toContain('<article class="k">'); expect(one(13)).toContain("<article>"); expect(one(1)).toContain("article.k{break-inside:avoid}");
  });
  it("writes sample files when asked", () => {
    const out = process.env.REPORT_OUT; if (!out) return;
    mkdirSync(out, { recursive: true }); writeFileSync(`${out}/en.xlsx`, toXlsx(book)); writeFileSync(`${out}/en.html`, bookHtml(book));
    const h = reportBook(all, NOV, "Test Garage", hi); writeFileSync(`${out}/hi.xlsx`, toXlsx(h)); writeFileSync(`${out}/hi.html`, bookHtml(h, "hi"));
  });
});
