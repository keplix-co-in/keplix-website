import type { PortalRow } from "@/lib/caPack";

/** Reads the GSTR-2B JSON file of the GST portal inside the browser. Only the list of bills leaves this computer, never the file. */
export type Read2b = { ok: true; gstin: string; month: string; rows: PortalRow[] } | { ok: false; why: "notJson" | "not2b" | "empty" | "tooMany" };
export const MAX_2B = 1000;

type Raw = Record<string, unknown>;
const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {});
const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
/** Rupees with paise, as the portal writes them, to whole paise. */
const paise = (v: unknown) => { const n = Number(v ?? 0); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const isoDay = (v: unknown) => { const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text(v)); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; };

/** A bill has its tax either on itself or rate by rate in `items`, depending on the version of the file. */
function tax(inv: Raw) {
  const has = ["txval", "igst", "cgst", "sgst"].some((k) => inv[k] !== undefined);
  const from = has ? [inv] : list(inv.items);
  const sum = (k: string) => from.reduce((s, r) => s + paise(r[k]), 0);
  return { taxablePaise: sum("txval"), igstPaise: sum("igst"), cgstPaise: sum("cgst"), sgstPaise: sum("sgst") };
}

export function read2b(file: string): Read2b {
  let json: Raw;
  try { json = obj(JSON.parse(file.replace(/^\uFEFF/, ""))); } catch { return { ok: false, why: "notJson" }; }
  const data = obj(json.data ?? json); const doc = obj(data.docdata);
  if (!data.docdata || !text(data.gstin)) return { ok: false, why: "not2b" };
  const rows = new Map<string, PortalRow>();
  const add = (section: unknown, amended: boolean) => {
    for (const s of list(section)) for (const inv of list(s.inv)) {
      const gstin = text(s.ctin).toUpperCase(); const billNo = text(inv.inum).slice(0, 40);
      if (!gstin || !billNo) continue;
      // a corrected bill (b2ba) takes the place of the one it corrects
      if (amended) rows.delete(`${gstin}|${text(inv.oinum)}`);
      rows.set(`${gstin}|${billNo}`, { gstin, name: text(s.trdnm).slice(0, 120), billNo, date: isoDay(inv.dt), ...tax(inv), ...(text(inv.itcavl).toUpperCase() === "N" ? { noItc: true } : {}) });
    }
  };
  /** Credit and debit notes. A debit note adds to the claim like a bill; a credit note lowers it, unless its GST was never claimable. */
  const addNotes = (section: unknown, amended: boolean) => {
    for (const s of list(section)) for (const nt of list(s.nt)) {
      const gstin = text(s.ctin).toUpperCase(); const billNo = text(nt.ntnum).slice(0, 40);
      if (!gstin || !billNo) continue;
      if (amended) rows.delete(`N|${gstin}|${text(nt.ontnum)}`);
      const credit = text(nt.typ).toUpperCase() === "C"; const noItc = text(nt.itcavl).toUpperCase() === "N";
      if (credit && noItc) { rows.delete(`N|${gstin}|${billNo}`); continue; }
      rows.set(`N|${gstin}|${billNo}`, { gstin, name: text(s.trdnm).slice(0, 120), billNo, date: isoDay(nt.dt), ...tax(nt), ...(credit ? { note: true } : noItc ? { noItc: true } : {}) });
    }
  };
  add(doc.b2b, false); add(doc.b2ba, true); addNotes(doc.cdnr, false); addNotes(doc.cdnra, true);
  if (rows.size === 0) return { ok: false, why: "empty" };
  if (rows.size > MAX_2B) return { ok: false, why: "tooMany" };
  const p = /^(\d{2})(\d{4})$/.exec(text(data.rtnprd));
  return { ok: true, gstin: text(data.gstin).toUpperCase(), month: p ? `${p[2]}-${p[1]}` : "", rows: [...rows.values()] };
}
