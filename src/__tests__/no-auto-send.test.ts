import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Nothing in KEPLIX sends a WhatsApp message by itself: staff always press send.
// These are the old promises that said otherwise. They must not come back.
const FALSE_PROMISES = [
  "Sent 3 days before the date",
  "2 hours after delivery",
  "gets a WhatsApp reminder on this day",
  "gets one welcome message",
  "Job updates are always sent",
  "WhatsApp confirmation goes out at once",
  "Automatic reminders pause",
  "It goes from the garage WhatsApp number",
  "Add insurance and PUC dates to get reminders",
];

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "__tests__") return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? sources(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe("messages are never promised as automatic", () => {
  const files = sources(join(process.cwd(), "src")).map((p) => ({ p, text: readFileSync(p, "utf8") }));
  it.each(FALSE_PROMISES)("no screen says: %s", (phrase) => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => f.text.includes(phrase)).map((f) => f.p)).toEqual([]);
  });
});
