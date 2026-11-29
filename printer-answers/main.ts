// The printer finally answers: one line to /output/entry.txt
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const line =
  "I have printed 41,209 pages for you. This is the first time you have read one.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const target = join(outDir, "entry.txt");
writeFileSync(target, line + "\n", "utf8");

// Read back and check the gate: one non-blank line of 1-240 characters.
const written = readFileSync(target, "utf8");
const body = written.replace(/\n$/, "");
if (body.length < 1 || body.length > 240 || body.trim().length === 0) {
  throw new Error(`entry.txt failed the gate: ${body.length} characters`);
}
if (body !== line) {
  throw new Error("entry.txt does not match the intended line");
}
