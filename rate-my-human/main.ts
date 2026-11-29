// Rate My Human — one-line review entry.
// Writes the review line to <MAKEFUN_OUTPUT_DIR>/entry.txt.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE = "One star. 'Make it pop.' Revision 47: 'make it pop, but less.'";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, "entry.txt");
writeFileSync(outFile, LINE + "\n", "utf8");

// Gate: the entry must be 1-200 non-blank characters, exactly as intended.
const written = readFileSync(outFile, "utf8");
if (written !== LINE + "\n" || LINE.length < 1 || LINE.length > 200) {
  throw new Error("entry.txt does not match the intended one-line review");
}
