/**
 * `npm run check:literals` — complements ESLint for files ESLint does not cover:
 *   1. Colour literals in stylesheets outside tokens/primitives.css.
 *   2. font-family declarations outside the token files.
 *   3. Hard-coded prices (rupee literals or the known paise amounts) anywhere in
 *      src/ except the pricing seed — the single encoding of BUSINESS_RULES.md.
 *   4. Future physiotherapist-module values (BUSINESS_RULES §4) anywhere in src/.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "src");
const rel = (f) => path.relative(root, f).split(path.sep).join("/");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name !== "migrations") walk(full, out);
    } else out.push(full);
  }
  return out;
}

const files = walk(src);
const failures = [];
const fail = (file, line, message) => failures.push(`${rel(file)}:${line}  ${message}`);

for (const file of files) {
  const r = rel(file);
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((text, i) => {
    const n = i + 1;
    const isComment = /^\s*(\/\*\*?|\*|\/\/)/.test(text);
    if (file.endsWith(".css")) {
      if (r !== "src/styles/tokens/primitives.css" && /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\((?!\s*var\()/.test(text)) {
        fail(file, n, "colour literal outside primitives.css");
      }
      if (!r.startsWith("src/styles/tokens/") && /font-family\s*:/.test(text) && !/var\(--font-/.test(text)) {
        fail(file, n, "font-family outside the token files");
      }
    }
    if (/\.(ts|tsx)$/.test(file) && r !== "src/lib/pricing/seed-data.ts") {
      if (!isComment && /₹\s*\d/.test(text)) fail(file, n, "rupee literal — use the pricing source");
      if (!isComment && /\b(25_?000|74_?900)\b/.test(text)) fail(file, n, "known price amount literal — use the pricing source");
    }
    if (/\.(ts|tsx|css)$/.test(file) && /(₹\s*117|\b11_?700\b|\b60\s*%\s*(of|share))/i.test(text)) {
      fail(file, n, "future physiotherapist-module value — must stay in docs/BUSINESS_RULES.md §4");
    }
  });
}

if (failures.length) {
  console.error(`✗ ${failures.length} literal violation(s):\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ No colour, font or price literals outside their single sources (${files.length} files checked).`);
