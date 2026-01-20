import { copyFileSync, mkdirSync, existsSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";

const SRC_DIR = "src";
const DIST_DIR = "dist";
const ICONS_DIR = join(DIST_DIR, "icons");

function ensureDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

async function buildTypeScript(entry: string, output: string): Promise<void> {
  const result = await Bun.build({
    entrypoints: [entry],
    outdir: DIST_DIR,
    naming: output,
    target: "browser",
    minify: false,
    sourcemap: "external",
  });
  
  if (!result.success) {
    console.error(`Failed to build ${entry}:`);
    for (const log of result.logs) {
      console.error(log);
    }
    process.exit(1);
  }
}

function generateIcon(size: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#8b5cf6"/>
        <stop offset="100%" style="stop-color:#6366f1"/>
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="10" fill="url(#grad)"/>
    <circle cx="24" cy="24" r="8" fill="white" opacity="0.9"/>
    <circle cx="24" cy="24" r="4" fill="#8b5cf6"/>
  </svg>`;
  return svg;
}

async function main(): Promise<void> {
  console.log("Building extension...");
  
  ensureDir(DIST_DIR);
  ensureDir(ICONS_DIR);
  
  await Promise.all([
    buildTypeScript(join(SRC_DIR, "content.ts"), "content.js"),
    buildTypeScript(join(SRC_DIR, "background.ts"), "background.js"),
    buildTypeScript(join(SRC_DIR, "popup.ts"), "popup.js"),
  ]);
  
  copyFileSync(join(SRC_DIR, "content.css"), join(DIST_DIR, "content.css"));
  copyFileSync("popup.html", join(DIST_DIR, "popup.html"));
  copyFileSync("manifest.json", join(DIST_DIR, "manifest.json"));
  
  for (const size of [16, 48, 128]) {
    writeFileSync(join(ICONS_DIR, `icon${size}.svg`), generateIcon(size));
    writeFileSync(join(ICONS_DIR, `icon${size}.png`), generateIcon(size));
  }
  
  const manifest = JSON.parse(readFileSync(join(DIST_DIR, "manifest.json"), "utf-8"));
  manifest.icons = {
    "16": "icons/icon16.svg",
    "48": "icons/icon48.svg", 
    "128": "icons/icon128.svg"
  };
  manifest.action.default_icon = {
    "16": "icons/icon16.svg",
    "48": "icons/icon48.svg",
    "128": "icons/icon128.svg"
  };
  writeFileSync(join(DIST_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
  
  console.log("Build complete! Extension ready at:", DIST_DIR);
}

main().catch(console.error);
