/**
 * `npm run check:routes` — route validation against the canonical route list
 * (docs/TECHNICAL_ARCHITECTURE.md §4.1 pages, §4.2 API).
 *   FAIL  if any implemented route is not in the canonical list.
 *   INFO  canonical routes not implemented yet (expected during staged delivery).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const doc = readFileSync(path.join(root, "docs/TECHNICAL_ARCHITECTURE.md"), "utf8");

const section = (start, end) => doc.slice(doc.indexOf(start), doc.indexOf(end, doc.indexOf(start)));
const pages = new Set([...section("### 4.1", "### 4.2").matchAll(/^\| `(\/[^`]*)`/gm)].map((m) => m[1]));
const apis = new Set([...section("### 4.2", "## 5.").matchAll(/^\| `(?:GET|POST) (\/api\/[^`?]*)/gm)].map((m) => m[1]));
// /rehabilitation/[domain] implements the three canonical hub routes.
const expand = (r) => (r === "/rehabilitation/[domain]" ? ["/rehabilitation/orthopedic", "/rehabilitation/neurological", "/rehabilitation/cardiopulmonary"] : [r]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/^(page|route)\.(t|j)sx?$/.test(name)) out.push(full);
  }
  return out;
}

const implemented = walk(path.join(root, "src/app")).map((file) => {
  const rel = path.relative(path.join(root, "src/app"), path.dirname(file)).split(path.sep);
  const route = "/" + rel.filter((seg) => seg && !/^\(.*\)$/.test(seg)).join("/");
  return { route: route === "/" ? "/" : route.replace(/\/$/, ""), kind: path.basename(file).startsWith("page") ? "page" : "api" };
});

const unknown = [];
const seen = new Set();
for (const { route, kind } of implemented) {
  const ok = kind === "page" ? expand(route).every((r) => pages.has(r)) : apis.has(route);
  if (!ok) unknown.push(`${kind} ${route}`);
  for (const r of expand(route)) seen.add(r);
}

const pending = [...pages, ...apis].filter((r) => !seen.has(r));
console.log(`Implemented routes: ${implemented.length}`);
for (const r of implemented) console.log(`  ✓ ${r.kind.padEnd(4)} ${r.route}`);
console.log(`\nCanonical routes not yet implemented (${pending.length}):`);
for (const r of pending) console.log(`  · ${r}`);

if (unknown.length) {
  console.error(`\n✗ Routes not in the canonical list (docs/TECHNICAL_ARCHITECTURE.md §4):\n  ${unknown.join("\n  ")}`);
  process.exit(1);
}
console.log("\n✓ Every implemented route is canonical.");
