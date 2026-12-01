import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'docs');
const outFile = path.join(outDir, 'index.html');

const distHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  console.error('Error: dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

let html = fs.readFileSync(distHtmlPath, 'utf-8');

// Inline every <link rel="stylesheet" ... href="/assets/...">
const cssLinkRegex = /<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
html = html.replace(cssLinkRegex, (match, href) => {
  if (/^https?:\/\//i.test(href)) return match;
  const assetPath = path.join(distDir, href.replace(/^\/+/, ''));
  if (!fs.existsSync(assetPath)) {
    throw new Error(`Stylesheet asset not found: ${assetPath}`);
  }
  const css = fs.readFileSync(assetPath, 'utf-8').replace(/<\/style/gi, '<\\/style');
  return `<style>\n${css}\n</style>`;
});

// Extract and inline local <script type="module" ... src="/assets/..."></script>
const inlinedScripts = [];
const scriptTagRegex = /<script\s+[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*><\/script>/gi;
html = html.replace(scriptTagRegex, (match, src) => {
  if (/^https?:\/\//i.test(src)) return match;
  const assetPath = path.join(distDir, src.replace(/^\/+/, ''));
  if (!fs.existsSync(assetPath)) {
    throw new Error(`Script asset not found: ${assetPath}`);
  }
  const js = fs.readFileSync(assetPath, 'utf-8').replace(/<\/script/gi, '<\\/script');
  inlinedScripts.push(js);
  return '';
});

if (inlinedScripts.length === 0) {
  console.error('Error: No local module script found in dist/index.html to inline.');
  process.exit(1);
}

// Place inlined module script right before </body> so #root is parsed first
const combinedScriptTag = inlinedScripts
  .map((js) => `<script type="module">\n${js}\n</script>`)
  .join('\n');

html = html.replace(/<\/body>/i, () => `  ${combinedScriptTag}\n  </body>`);

// Update document language attribute for Korean UI
html = html.replace(/<html\s+lang=["']en["']/i, '<html lang="ko"');

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, html, 'utf-8');

const sizeKB = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
console.log(`Standalone HTML generated: ${path.relative(rootDir, outFile)} (${sizeKB} KB)`);
