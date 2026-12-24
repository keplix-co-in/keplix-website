import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// No nightly backup is running yet, so no page may promise one. Remove this test when it is switched on.
it("no page promises a backup that does not exist", () => {
  const src = join(process.cwd(), "src");
  const bad = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__"))
    .filter((f) => /backed up|(daily|nightly|automatic) backup|backups? (every|each)/i.test(readFileSync(join(src, f), "utf8")));
  expect(bad).toEqual([]);
});
