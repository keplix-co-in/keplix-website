import { formatPaise } from "@/lib/money";

/** One report file. The Excel file and the print page are both made from this, and every graph is drawn from the table beside it, so they can never disagree. */
export type Kind = "text" | "money" | "num" | "pct";
export type Val = string | number | null;
export interface Col { label: string; kind: Kind }
/** Graph of a table: the first column names the bars, each series is another column. "bar" = lying bars. */
export interface Graph { kind: "col" | "stack" | "bar"; series: { col: number; color: string }[]; /** one colour per row, for a single series */ colors?: string[] }
/** Money is in paise everywhere in here. */
export interface BookTable { title: string; note?: string; cols: Col[]; rows: Val[][]; total?: Val[]; graph?: Graph }
export interface BookSheet { name: string; tables: BookTable[] }
export interface Book { title: string; subtitle: string; garage: string; file: string; sheets: BookSheet[] }

export const showVal = (v: Val | undefined, kind: Kind) => (v === null || v === undefined || v === "" ? "" : typeof v === "string" ? v : kind === "money" ? formatPaise(v) : kind === "pct" ? `${v}%` : String(v));
/** A graph of nothing is noise: it needs at least one bar that is not zero. */
export const hasGraph = (t: BookTable): t is BookTable & { graph: Graph } => !!t.graph && t.rows.length > 0 && t.graph.series.some((s) => t.rows.some((r) => Number(r[s.col] ?? 0) !== 0));
