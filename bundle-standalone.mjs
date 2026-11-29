#!/usr/bin/env node
/**
 * Bundler Mandiri Berbasis esbuild (Root Directory)
 * Mengemas src/main.tsx (App.tsx), gaya Tailwind CSS (src/index.css),
 * pustaka (React, Lucide, jsPDF), SVG inline, dan seluruh aset gambar
 * menjadi Base64 ke dalam SATU file standalone: dist-standalone/index.html.
 *
 * Cara menjalankan:
 *   node bundle-standalone.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from 'esbuild';
import { compile as compileTailwind, optimize as optimizeCss } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = __dirname;
const ASSETS_DIR = path.join(ROOT_DIR, 'src', 'assets', 'images');
const ENTRY_TSX = path.join(ROOT_DIR, 'src', 'main.tsx');
const ENTRY_CSS = path.join(ROOT_DIR, 'src', 'index.css');
const TEMPLATE_HTML = path.join(ROOT_DIR, 'index.html');
const OUT_DIR = path.join(ROOT_DIR, 'dist-standalone');
const OUT_HTML = path.join(OUT_DIR, 'index.html');

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.gif') return 'image/gif';
  return 'application/octet-stream';
}

function loadBase64Assets() {
  const map = new Map();
  if (!fs.existsSync(ASSETS_DIR)) return map;

  for (const file of fs.readdirSync(ASSETS_DIR)) {
    const fullPath = path.join(ASSETS_DIR, file);
    if (!fs.statSync(fullPath).isFile()) continue;
    const base64 = fs.readFileSync(fullPath).toString('base64');
    const dataUri = `data:${getMimeType(file)};base64,${base64}`;
    map.set(`/src/assets/images/${file}`, dataUri);
  }
  return map;
}

function createEsbuildPlugins(assetMap) {
  return [
    {
      name: 'inline-base64-and-optional-deps',
      setup(build) {
        // Mengganti referensi string aset "/src/assets/images/..." dengan Base64 data URI
        build.onLoad({ filter: /\.(tsx?|jsx?)$/ }, async (args) => {
          if (args.path.includes('node_modules')) return null;
          let contents = await fs.promises.readFile(args.path, 'utf8');
          for (const [urlPath, dataUri] of assetMap.entries()) {
            if (contents.includes(urlPath)) {
              contents = contents.split(urlPath).join(dataUri);
            }
          }
          const ext = path.extname(args.path).slice(1);
          const loader = ext === 'tsx' ? 'tsx' : ext === 'ts' ? 'ts' : ext === 'jsx' ? 'jsx' : 'js';
          return { contents, loader };
        });

        // Stub dependensi opsional jsPDF yang tidak dipakai (.html() / .svg())
        // agar esbuild membundel 100% tanpa error dan tanpa chunk eksternal
        build.onResolve({ filter: /^(canvg|html2canvas|dompurify)$/ }, (args) => ({
          path: args.path,
          namespace: 'optional-noop-stub',
        }));
        build.onLoad({ filter: /.*/, namespace: 'optional-noop-stub' }, () => ({
          contents: 'export default function() { return null; }',
          loader: 'js',
        }));
      },
    },
  ];
}

async function compileStyles() {
  const rawCss = fs.readFileSync(ENTRY_CSS, 'utf8');
  const compiled = await compileTailwind(rawCss, {
    base: ROOT_DIR,
    from: ENTRY_CSS,
    onDependency: () => {},
  });

  const scanner = new Scanner({
    sources: [
      { base: path.join(ROOT_DIR, 'src'), pattern: '**/*.{ts,tsx,js,jsx,html}', negated: false },
      { base: ROOT_DIR, pattern: 'index.html', negated: false },
    ],
  });
  const candidates = scanner.scan();
  const fullCss = compiled.build(candidates);
  const optimized = optimizeCss(fullCss, { file: ENTRY_CSS, minify: true });
  return optimized.code;
}

async function bundleAppJs(assetMap) {
  const result = await esbuild.build({
    entryPoints: [ENTRY_TSX],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2019', 'chrome80', 'firefox78', 'safari13.1'],
    minify: true,
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    loader: {
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.png': 'dataurl',
      '.svg': 'dataurl',
      '.webp': 'dataurl',
      '.css': 'text',
    },
    plugins: createEsbuildPlugins(assetMap),
  });

  if (!result.outputFiles || result.outputFiles.length === 0) {
    throw new Error('esbuild tidak menghasilkan output JS.');
  }
  return result.outputFiles[0].text;
}

function buildSingleHtml(templateHtml, cssCode, jsCode) {
  let html = templateHtml;

  // Hapus link font/stylesheet eksternal dan module script agar 100% offline-ready
  html = html.replace(/<link[^>]+href=["']https?:\/\/[^"']*["'][^>]*>\s*/gi, '');
  html = html.replace(/<script[^>]+src=["'][^"']+["'][^>]*><\/script>\s*/gi, '');

  // Sisipkan CSS terkompilasi ke dalam <head>
  html = html.replace('</head>', () => `  <style>\n${cssCode}\n  </style>\n</head>`);

  // Escape "</script" di dalam string JS dan sisipkan bundel IIFE sebelum </body>
  const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
  html = html.replace('</body>', () => `  <script>\n${safeJs}\n  </script>\n</body>`);

  return html;
}

async function main() {
  console.log('1. Mengodekan aset gambar ke Base64...');
  const assetMap = loadBase64Assets();
  console.log(`   Total aset gambar terdeteksi: ${assetMap.size}`);

  console.log('2. Mengompilasi Tailwind CSS (src/index.css)...');
  const cssCode = await compileStyles();

  console.log('3. Membundel App.tsx & seluruh modul dengan esbuild (IIFE)...');
  const jsCode = await bundleAppJs(assetMap);

  console.log('4. Menyusun file standalone dist-standalone/index.html...');
  const templateHtml = fs.readFileSync(TEMPLATE_HTML, 'utf8');
  const finalHtml = buildSingleHtml(templateHtml, cssCode, jsCode);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_HTML, finalHtml, 'utf8');

  const sizeKb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Berhasil! File standalone siap pakai (${sizeKb} KB): ${path.relative(ROOT_DIR, OUT_HTML)}`);
}

main().catch((err) => {
  console.error('Gagal membuat bundel standalone:', err);
  process.exit(1);
});
