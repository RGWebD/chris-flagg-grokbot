import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const docs = resolve("docs");
const index = resolve(docs, "index.html");
const fallback = resolve(docs, "404.html");

if (!existsSync(index)) {
  throw new Error("docs/index.html missing after Vite build");
}
copyFileSync(index, fallback);
console.log("Wrote docs/404.html fallback for GitHub Pages");
