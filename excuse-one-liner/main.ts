import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE = "I lost. I ran the numbers three times; I lose every time.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });

const text = LINE + "\n";

// The sealed scorer only accepts 1-200 non-blank characters; refuse
// to write anything that would fail the gate instead of shipping it.
if (LINE.trim().length === 0 || LINE.length > 200) {
  console.error("entry line fails the 1-200 character gate");
  process.exit(1);
}

writeFileSync(join(outDir, "entry.txt"), text, "utf8");

// Read back what we wrote so a partial write can never slip through.
const written = readFileSync(join(outDir, "entry.txt"), "utf8");
if (written !== text) {
  console.error("entry.txt does not match the intended line");
  process.exit(1);
}
