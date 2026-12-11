// One-off: download latin subsets of the PRD typefaces and emit local @font-face CSS.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssPath = join(root, "web", "public", "fonts", "gf.css");
const css = readFileSync(cssPath, "utf8");

// Split into (comment, block) pairs.
const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]+\})/g)];
const latin = blocks.filter(([, subset]) => subset === "latin").map(([, , block]) => block);

const out = [];
for (const block of latin) {
  const family = /font-family:\s*'([^']+)'/.exec(block)[1];
  const style = /font-style:\s*(\w+)/.exec(block)[1];
  const weight = /font-weight:\s*([\d\s]+)/.exec(block)[1].trim();
  const url = /url\((https:[^)]+\.woff2)\)/.exec(block)[1];
  const slug = `${family.toLowerCase().replace(/\s+/g, "-")}-${weight.replace(/\s+/g, "-")}-${style}`;
  const file = `${slug}.woff2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(root, "web", "public", "fonts", file), buf);
  out.push(
    `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;` +
    `src:url('/fonts/${file}') format('woff2');}`
  );
  console.log(file, buf.length, "bytes");
}
writeFileSync(join(root, "web", "public", "fonts", "fonts.css"), out.join("\n") + "\n");
console.log("fonts.css written with", out.length, "faces");
