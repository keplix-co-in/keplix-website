import { hasGraph, type Book, type BookSheet, type BookTable, type Graph, type Kind, type Val } from "./reportBook";

/**
 * A real .xlsx (Office Open XML) with real Excel graphs, written by hand: no library, nothing leaves the browser.
 * Text cells are written as inline text, so a customer name like =HYPERLINK(...) stays text and is never run as a formula.
 */
const esc = (v: string) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const A = "http://schemas.openxmlformats.org/drawingml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", C = "http://schemas.openxmlformats.org/drawingml/2006/chart", S = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", P = "http://schemas.openxmlformats.org/package/2006";

export const colName = (i: number): string => (i < 26 ? "" : colName(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

// Style numbers: the order of <cellXfs> below.
const ST = { title: 1, note: 2, head: 3, text: 4, money: 5, num: 6, pct: 7, tText: 8, tMoney: 9, tNum: 10, h2: 11, neg: 12, tNeg: 13, headR: 14 } as const;
const INR = '[&gt;=10000000]"₹"##\\,##\\,##\\,##0.00;[&gt;=100000]"₹"##\\,##\\,##0.00;"₹"##,##0.00'.replace(/"/g, "&quot;");
const xf = (num: number, font: number, fill: number, border: number, align = "") => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${align ? ` applyAlignment="1"><alignment ${align}/></xf>` : "/>"}`;
const STYLES = `${HEAD}<styleSheet xmlns="${S}"><numFmts count="3"><numFmt numFmtId="164" formatCode="${INR}"/><numFmt numFmtId="165" formatCode="0.##&quot;%&quot;"/><numFmt numFmtId="166" formatCode="&quot;₹&quot;#,##0.00"/></numFmts>`
  + `<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FF17140F"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF5F594F"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="13"/><color rgb="FF17140F"/><name val="Calibri"/></font></fonts>`
  + `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2EFE8"/><bgColor indexed="64"/></patternFill></fill></fills>`
  + `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE6E1D7"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF17140F"/></top><bottom/><diagonal/></border></borders>`
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="15">${[
    xf(0, 0, 0, 0), xf(0, 1, 0, 0), xf(0, 2, 0, 0), xf(0, 3, 2, 1), xf(0, 0, 0, 1), xf(164, 0, 0, 1), xf(0, 0, 0, 1), xf(165, 0, 0, 1), xf(0, 3, 0, 2), xf(164, 3, 0, 2), xf(0, 3, 0, 2), xf(0, 4, 0, 0), xf(166, 0, 0, 1), xf(166, 3, 0, 2), xf(0, 3, 2, 1, 'horizontal="right"'),
  ].join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const text = (ref: string, v: string, s: number) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
const num = (v: number, kind: Kind) => (kind === "money" ? Math.round(v) / 100 : v);
function cell(ref: string, v: Val | undefined, kind: Kind, total: boolean): string {
  if (typeof v === "string") return text(ref, v, total ? ST.tText : ST.text);
  if (v === null || v === undefined || !Number.isFinite(v)) return `<c r="${ref}" s="${total ? ST.tText : ST.text}"/>`;
  const s = kind === "money" ? (v < 0 ? (total ? ST.tNeg : ST.neg) : total ? ST.tMoney : ST.money) : total ? ST.tNum : kind === "pct" ? ST.pct : ST.num;
  return `<c r="${ref}" s="${s}"><v>${num(v, kind)}</v></c>`;
}

const GRAPH_ROWS = 16, GRAPH_COLS = 7;
interface Placed { table: BookTable & { graph: Graph }; /** 1-based row of the header line */ head: number; top: number }

function sheetXml(sheet: BookSheet, intro: string[], withDrawing: (p: Placed[]) => boolean) {
  const rows: string[] = []; const placed: Placed[] = []; let r = 1;
  const row = (cells: string) => { rows.push(`<row r="${r}">${cells}</row>`); r++; };
  intro.forEach((t, i) => row(text(`A${r}`, t, i === 0 ? ST.title : ST.note)));
  if (intro.length) r++;
  for (const t of sheet.tables) {
    const top = r;
    row(text(`A${r}`, t.title, ST.h2));
    if (t.note) row(text(`A${r}`, t.note, ST.note));
    const head = r;
    row(t.cols.map((c, i) => text(`${colName(i)}${r}`, c.label, c.kind === "text" ? ST.head : ST.headR)).join(""));
    for (const v of t.rows) row(t.cols.map((c, i) => cell(`${colName(i)}${r}`, v[i], c.kind, false)).join(""));
    if (t.total) row(t.cols.map((c, i) => cell(`${colName(i)}${r}`, t.total![i], c.kind, true)).join(""));
    if (hasGraph(t)) { placed.push({ table: t, head, top }); r = Math.max(r, top + GRAPH_ROWS); }
    r += 2;
  }
  const n = Math.max(1, ...sheet.tables.map((t) => t.cols.length));
  const width = (i: number) => Math.min(42, Math.max(i === 0 ? 24 : 13, ...sheet.tables.flatMap((t) => [t.cols[i]?.label, ...t.rows.map((v) => v[i])].map((v) => (typeof v === "string" ? v.length + 2 : 0)))));
  const cols = Array.from({ length: n }, (_, i) => `<col min="${i + 1}" max="${i + 1}" width="${width(i)}" customWidth="1"/>`).join("");
  const xml = `${HEAD}<worksheet xmlns="${S}" xmlns:r="${R}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${cols}</cols><sheetData>${rows.join("")}</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/>${withDrawing(placed) ? '<drawing r:id="rId1"/>' : ""}</worksheet>`;
  return { xml, placed, graphCol: n + 1 };
}

const fill = (hex: string) => `<c:spPr><a:solidFill><a:srgbClr val="${hex.replace("#", "").toUpperCase()}"/></a:solidFill></c:spPr>`;
/** Nirmala UI ships with Windows and has Hindi letters; without a named font Excel breaks Hindi words on the graphs */
const FONT = '<a:latin typeface="Nirmala UI"/><a:cs typeface="Nirmala UI"/>';
const txPr = (sz: number) => `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${sz}"><a:solidFill><a:srgbClr val="5F594F"/></a:solidFill>${FONT}</a:defRPr></a:pPr><a:endParaRPr lang="en-IN"/></a:p></c:txPr>`;
function chartXml(sheetName: string, p: Placed): string {
  const { table: t, head } = p; const g = t.graph; const n = t.rows.length; const q = `'${sheetName.replace(/'/g, "''")}'`;
  const flat = g.kind === "bar";
  const ref = (col: number) => esc(`${q}!$${colName(col)}$${head + 1}:$${colName(col)}$${head + n}`);
  const kind = t.cols[g.series[0]!.col]!.kind; const fmtCode = kind === "money" ? "&quot;₹&quot;#,##0" : "General";
  const cat = `<c:cat><c:strRef><c:f>${ref(0)}</c:f><c:strCache><c:ptCount val="${n}"/>${t.rows.map((r, i) => `<c:pt idx="${i}"><c:v>${esc(String(r[0] ?? ""))}</c:v></c:pt>`).join("")}</c:strCache></c:strRef></c:cat>`;
  const ser = g.series.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${esc(`${q}!$${colName(s.col)}$${head}`)}</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${esc(t.cols[s.col]!.label)}</c:v></c:pt></c:strCache></c:strRef></c:tx>${fill(s.color)}<c:invertIfNegative val="0"/>`
    + (g.colors && g.series.length === 1 ? g.colors.slice(0, n).map((c, k) => `<c:dPt><c:idx val="${k}"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/>${fill(c)}</c:dPt>`).join("") : "")
    // sideways bars carry their own amounts: rupee figures along the bottom run into each other
    + (flat ? `<c:dLbls><c:numFmt formatCode="${fmtCode}" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${txPr(900)}<c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>` : "")
    + `${cat}<c:val><c:numRef><c:f>${ref(s.col)}</c:f><c:numCache><c:formatCode>${fmtCode}</c:formatCode><c:ptCount val="${n}"/>${t.rows.map((r, k) => `<c:pt idx="${k}"><c:v>${num(Number(r[s.col] ?? 0), t.cols[s.col]!.kind)}</c:v></c:pt>`).join("")}</c:numCache></c:numRef></c:val></c:ser>`).join("");
  const axis = '<c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="8A8072"/></a:solidFill></a:ln></c:spPr>';
  return `${HEAD}<c:chartSpace xmlns:c="${C}" xmlns:a="${A}" xmlns:r="${R}"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-IN" sz="1200" b="1"><a:solidFill><a:srgbClr val="17140F"/></a:solidFill></a:rPr><a:t>${esc(t.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>`
    + `<c:barChart><c:barDir val="${flat ? "bar" : "col"}"/><c:grouping val="${g.kind === "stack" ? "stacked" : "clustered"}"/><c:varyColors val="0"/>${ser}<c:gapWidth val="60"/>${g.kind === "stack" ? '<c:overlap val="100"/>' : ""}<c:axId val="111"/><c:axId val="222"/></c:barChart>`
    + `<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="${flat ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${flat ? "l" : "b"}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${axis}${txPr(900)}<c:crossAx val="222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
    + `<c:valAx><c:axId val="222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="${flat ? 1 : 0}"/><c:axPos val="${flat ? "b" : "l"}"/>${flat ? "" : '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E6E1D7"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>'}<c:numFmt formatCode="${fmtCode}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${txPr(900)}<c:crossAx val="111"/><c:crosses val="${flat ? "max" : "autoZero"}"/><c:crossBetween val="between"/></c:valAx></c:plotArea>`
    + `${g.series.length > 1 ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${txPr(1000)}</c:legend>` : ""}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}
const drawingXml = (placed: Placed[], col: number) => `${HEAD}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${A}">${placed.map((p, i) =>
  `<xdr:twoCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.top - 1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${col + GRAPH_COLS}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.top - 1 + GRAPH_ROWS}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Graph ${i + 1}" descr="${esc(p.table.title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${C}"><c:chart xmlns:c="${C}" xmlns:r="${R}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join("")}</xdr:wsDr>`;
const rels = (list: { type: string; target: string }[]) => `${HEAD}<Relationships xmlns="${P}/relationships">${list.map((l, i) => `<Relationship Id="rId${i + 1}" Type="${R}/${l.type}" Target="${l.target}"/>`).join("")}</Relationships>`;

/** Excel sheet names: at most 31 letters, none of []:*?/\ and never twice. */
export function sheetNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names.map((raw) => {
    const base = raw.replace(/[[\]:*?/\\]/g, " ").replace(/^'+|'+$/g, "").trim().slice(0, 31) || "Sheet";
    let name = base; for (let i = 2; seen.has(name.toLowerCase()); i++) name = `${base.slice(0, 31 - String(i).length - 1)} ${i}`;
    seen.add(name.toLowerCase()); return name;
  });
}

/** Every file inside the .xlsx, by path. */
export function xlsxParts(book: Book): Record<string, string> {
  const names = sheetNames(book.sheets.map((s) => s.name)); const files: Record<string, string> = {}; let chart = 0; const types: string[] = [];
  book.sheets.forEach((s, i) => {
    const { xml, placed, graphCol } = sheetXml(s, i === 0 ? [book.title, book.garage, book.subtitle] : [], (p) => p.length > 0);
    const n = i + 1;
    files[`xl/worksheets/sheet${n}.xml`] = xml; types.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    if (!placed.length) return;
    files[`xl/worksheets/_rels/sheet${n}.xml.rels`] = rels([{ type: "drawing", target: `../drawings/drawing${n}.xml` }]);
    files[`xl/drawings/drawing${n}.xml`] = drawingXml(placed, graphCol); types.push(`<Override PartName="/xl/drawings/drawing${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    files[`xl/drawings/_rels/drawing${n}.xml.rels`] = rels(placed.map((p) => {
      chart++; files[`xl/charts/chart${chart}.xml`] = chartXml(names[i]!, p); types.push(`<Override PartName="/xl/charts/chart${chart}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
      return { type: "chart", target: `../charts/chart${chart}.xml` };
    }));
  });
  files["xl/styles.xml"] = STYLES;
  files["xl/workbook.xml"] = `${HEAD}<workbook xmlns="${S}" xmlns:r="${R}"><sheets>${names.map((nm, i) => `<sheet name="${esc(nm)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`;
  files["xl/_rels/workbook.xml.rels"] = rels([...names.map((_, i) => ({ type: "worksheet", target: `worksheets/sheet${i + 1}.xml` })), { type: "styles", target: "styles.xml" }]);
  files["_rels/.rels"] = rels([{ type: "officeDocument", target: "xl/workbook.xml" }]);
  files["[Content_Types].xml"] = `${HEAD}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${types.join("")}</Types>`;
  return files;
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** A plain zip without compression: these files are small. */
export function zip(files: Record<string, string | Uint8Array>, now = new Date()): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(); const local: Uint8Array[] = []; const central: Uint8Array[] = []; let at = 0;
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1); const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const order = Object.keys(files).sort((a, b) => Number(b === "[Content_Types].xml") - Number(a === "[Content_Types].xml"));
  for (const path of order) {
    const name = enc.encode(path); const raw = files[path]!; const data = typeof raw === "string" ? enc.encode(raw) : raw; const crc = crc32(data);
    const common = (v: DataView, o: number) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true); };
    const l = new Uint8Array(30 + name.length); const lv = new DataView(l.buffer); lv.setUint32(0, 0x04034b50, true); common(lv, 4); l.set(name, 30);
    const c = new Uint8Array(46 + name.length); const cv = new DataView(c.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); common(cv, 6); cv.setUint32(42, at, true); c.set(name, 46);
    local.push(l, data); central.push(c); at += l.length + data.length;
  }
  const size = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22); const ev = new DataView(end.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, order.length, true); ev.setUint16(10, order.length, true); ev.setUint32(12, size, true); ev.setUint32(16, at, true);
  const out = new Uint8Array(at + size + 22); let o = 0;
  for (const p of [...local, ...central, end]) { out.set(p, o); o += p.length; }
  return out;
}
export const toXlsx = (book: Book) => zip(xlsxParts(book));
