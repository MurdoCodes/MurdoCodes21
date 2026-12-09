// Copies pdf.js's worker into public/ so the browser loads it as a static
// file. (Bundling it breaks the Next.js 14 production build.) Runs on install.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
try {
  const src = join(dirname(require.resolve("pdfjs-dist/package.json")), "build", "pdf.worker.min.mjs");
  const dest = join(process.cwd(), "public", "pdf.worker.min.mjs");
  if (!existsSync(dirname(dest))) mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log("Copied pdf.js worker to public/pdf.worker.min.mjs");
} catch (err) {
  console.warn("Could not copy the pdf.js worker:", err instanceof Error ? err.message : err);
}
