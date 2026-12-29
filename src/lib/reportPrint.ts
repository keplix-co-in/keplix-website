import { hasGraph, showVal, type Book, type BookTable, type Graph } from "./reportBook";
import { toXlsx } from "./xlsx";

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const W = 640, INK = "#3b362f", MUTED = "#5f594f";
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The table's graph as an inline picture. Every bar carries its value, because paper has no hover. */
export function graphSvg(t: BookTable & { graph: Graph }): string {
  const g = t.graph; const val = (r: number, c: number) => Number(t.rows[r]![c] ?? 0); const show = (r: number, c: number) => showVal(val(r, c), t.cols[c]!.kind);
  const txt = (x: number, y: number, s: string, anchor = "middle", size = 11, color = MUTED) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${esc(s)}</text>`;
  const legend = g.series.length > 1 ? g.series.map((s, i) => `<rect x="${i * 150}" y="0" width="11" height="11" rx="2" fill="${s.color}"/>${txt(i * 150 + 17, 10, t.cols[s.col]!.label, "start", 12, INK)}`).join("") : "";
  const top = legend ? 24 : 4;
  if (g.kind === "bar") {
    const s = g.series[0]!; const max = Math.max(1, ...t.rows.map((_, i) => Math.abs(val(i, s.col)))); const H = top + t.rows.length * 26;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.title)}">${legend}${t.rows.map((r, i) => {
      const y = top + i * 26; const w = Math.max(val(i, s.col) ? 2 : 0, (Math.abs(val(i, s.col)) / max) * 330);
      return `${txt(0, y + 15, cut(String(r[0] ?? ""), 28), "start", 12, INK)}<rect x="190" y="${y + 3}" width="${w.toFixed(1)}" height="16" rx="3" fill="${g.colors?.[i] ?? s.color}"/>${txt(196 + w, y + 15, show(i, s.col), "start", 11, INK)}`;
    }).join("")}</svg>`;
  }
  const n = t.rows.length; const stacked = g.kind === "stack"; const sum = (i: number) => g.series.reduce((a, s) => a + val(i, s.col), 0);
  const hi = Math.max(0, ...t.rows.flatMap((_, i) => (stacked ? [sum(i)] : g.series.map((s) => val(i, s.col))))); const lo = Math.min(0, ...t.rows.flatMap((_, i) => g.series.map((s) => val(i, s.col))));
  const plot = 150; const k = plot / (hi - lo || 1); const base = top + 16 + hi * k; const slot = W / n; const labels = n * (stacked ? 1 : g.series.length) <= 13;
  const bars = t.rows.map((r, i) => {
    const mid = slot * (i + 0.5); const each = Math.min(stacked ? 34 : 26, (slot * 0.72) / (stacked ? 1 : g.series.length)); let up = base;
    const b = g.series.map((s, j) => {
      const v = val(i, s.col); const h = Math.abs(v) * k; const x = stacked ? mid - each / 2 : mid - (each * g.series.length) / 2 + j * each; let y = v < 0 ? base : base - h;
      if (stacked) { up -= h; y = up; }
      const label = !stacked && labels && v !== 0 ? txt(x + each / 2, v < 0 ? y + h + 11 : y - 4, short(v, t.cols[s.col]!.kind === "money"), "middle", 9) : "";
      return `<rect x="${(x + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, each - 2).toFixed(1)}" height="${Math.max(0, h - (stacked && j ? 1 : 0)).toFixed(1)}" rx="2" fill="${g.colors?.[i] ?? s.color}"/>${label}`;
    }).join("");
    return `${b}${stacked && labels && sum(i) ? txt(mid, up - 4, String(sum(i)), "middle", 10, INK) : ""}${txt(mid, top + plot + 44, cut(String(r[0] ?? ""), Math.max(4, Math.floor(slot / 6))), "middle", 10)}`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${top + plot + 50}" role="img" aria-label="${esc(t.title)}">${legend}<line x1="0" x2="${W}" y1="${base.toFixed(1)}" y2="${base.toFixed(1)}" stroke="#8a8072"/>${bars}</svg>`;
}
/** ₹1.2L, ₹45K: the full amount is in the table under the graph. */
export function short(v: number, money: boolean): string {
  if (!money) return String(v);
  const r = Math.abs(v) / 100; const f = (n: number) => String(Math.round(n * 10) / 10);
  return `${v < 0 ? "-" : ""}₹${r >= 9_995_000 ? `${f(r / 10_000_000)}Cr` : r >= 99_950 ? `${f(r / 100_000)}L` : r >= 1000 ? `${f(r / 1000)}K` : Math.round(r)}`;
}

/** The whole report as one page to print or save as PDF. */
export function bookHtml(book: Book, lang = "en"): string {
  const num = (k: string) => (k === "text" ? "" : ' class="n"');
  // A short table moves to the next page whole, so its last lines never end up alone there. A long one may still split.
  const table = (t: BookTable) => `<article${t.rows.length <= 12 ? ' class="k"' : ""}><h3>${esc(t.title)}</h3>${t.note ? `<p>${esc(t.note)}</p>` : ""}${hasGraph(t) ? `<figure>${graphSvg(t)}</figure>` : ""}<table><thead><tr>${t.cols.map((c) => `<th${num(c.kind)}>${esc(c.label)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${t.cols.map((c, i) => `<td${num(c.kind)}>${esc(showVal(r[i], c.kind))}</td>`).join("")}</tr>`).join("")}</tbody>${t.total ? `<tfoot><tr>${t.cols.map((c, i) => `<td${num(c.kind)}>${esc(showVal(t.total![i], c.kind))}</td>`).join("")}</tr></tfoot>` : ""}</table></article>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(book.file)}</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px/1.45 "Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif;color:#17140f;margin:24px auto;max-width:720px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:26px;margin:0}header p{margin:2px 0;color:${MUTED};font-size:13px}h2{font-size:18px;margin:26px 0 8px;padding-bottom:4px;border-bottom:2px solid #17140f;break-after:avoid}h3{font-size:14px;margin:0 0 2px}article{margin:0 0 18px}article.k{break-inside:avoid}article>p{margin:0 0 6px;color:${MUTED}}figure{margin:8px 0;break-inside:avoid}svg{width:100%;height:auto;display:block}h3,article>p{break-after:avoid}tr{break-inside:avoid}table{width:100%;border-collapse:collapse}th{background:#f2efe8;text-align:left;font-weight:600}th,td{padding:5px 8px;border-bottom:1px solid #e6e1d7}.n{text-align:right;font-variant-numeric:tabular-nums}tfoot td{font-weight:700;border-top:1px solid #17140f;border-bottom:0}@media print{body{margin:0;max-width:none}}</style></head><body><header><h1>${esc(book.title)}</h1><p>${esc(book.garage)}</p><p>${esc(book.subtitle)}</p></header>${book.sheets.map((s) => `<section><h2>${esc(s.name)}</h2>${s.tables.map(table).join("")}</section>`).join("")}</body></html>`;
}

export function saveExcel(book: Book) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toXlsx(book)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.download = `${book.file}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** Opens the report in its own window with the print box, where the person picks "Save as PDF". False when the browser blocked the window. */
export function savePdf(book: Book, lang = "en"): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(bookHtml(book, lang)); w.document.close(); w.focus(); w.print();
  return true;
}
