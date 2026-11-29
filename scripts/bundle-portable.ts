/**
 * Skrip Pembundel Portabel (Single-File Offline HTML Bundler)
 * Mengemas seluruh aplikasi React + Tailwind CSS + jsPDF + aset gambar (Base64) + SVG
 * menjadi SATU file HTML portabel yang berjalan 100% offline di semua browser modern
 * (termasuk lewat protokol file:// tanpa server).
 *
 * Jalankan: npm run build:portable
 */

import fs from 'fs';
import path from 'path';
import { build, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const ROOT_DIR = path.resolve(process.cwd());
const TMP_DIR = path.resolve(ROOT_DIR, '.portable-build-tmp');
const ASSETS_DIR = path.resolve(ROOT_DIR, 'src/assets/images');
const OUT_DIST_HTML = path.resolve(ROOT_DIR, 'dist/Penjelajah-Nusantara-IPS7-Portable.html');
const OUT_PUBLIC_HTML = path.resolve(ROOT_DIR, 'public/LKPD-IPS7-Karangharjo-Mandiri.html');

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  return 'application/octet-stream';
}

function collectBase64Assets(): Map<string, string> {
  const assetMap = new Map<string, string>();
  if (!fs.existsSync(ASSETS_DIR)) return assetMap;

  const files = fs.readdirSync(ASSETS_DIR);
  for (const file of files) {
    const fullPath = path.join(ASSETS_DIR, file);
    if (!fs.statSync(fullPath).isFile()) continue;
    const mime = getMimeType(file);
    const buffer = fs.readFileSync(fullPath);
    const dataUri = `data:${mime};base64,${buffer.toString('base64')}`;
    assetMap.set(`/src/assets/images/${file}`, dataUri);
  }
  return assetMap;
}

function inlineBase64AssetsPlugin(assetMap: Map<string, string>): Plugin {
  return {
    name: 'inline-base64-assets',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.ts') && !id.endsWith('.tsx') && !id.endsWith('.js') && !id.endsWith('.jsx')) {
        return null;
      }
      let updated = code;
      let changed = false;
      for (const [assetUrl, dataUri] of assetMap.entries()) {
        if (updated.includes(assetUrl)) {
          updated = updated.split(assetUrl).join(dataUri);
          changed = true;
        }
      }
      return changed ? { code: updated, map: null } : null;
    },
  };
}

function escapeInlineScript(jsCode: string): string {
  // Mencegah string literal "</script>" memutus tag <script> HTML
  return jsCode.replace(/<\/script/gi, '<\\/script');
}

async function runPortableBundle() {
  console.log('1. Mengonversi aset gambar lokal menjadi Base64...');
  const assetMap = collectBase64Assets();
  console.log(`   Ditemukan ${assetMap.size} aset gambar untuk di-inline.`);

  if (fs.existsSync(TMP_DIR)) {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }

  console.log('2. Membangun bundel Vite (IIFE + CSS tunggal) untuk dukungan penuh file:// offline...');
  await build({
    root: ROOT_DIR,
    base: './',
    plugins: [inlineBase64AssetsPlugin(assetMap), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': ROOT_DIR,
      },
    },
    build: {
      outDir: TMP_DIR,
      emptyOutDir: true,
      assetsInlineLimit: 100 * 1024 * 1024,
      cssCodeSplit: false,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'portable.bundle.js',
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  });

  console.log('3. Menggabungkan HTML, CSS, JS, dan aset menjadi satu file portabel...');
  const builtHtmlPath = path.join(TMP_DIR, 'index.html');
  let html = fs.readFileSync(builtHtmlPath, 'utf-8');

  // Hapus tautan Google Fonts eksternal agar 100% bebas ketergantungan jaringan offline
  html = html.replace(/<link[^>]+href=["']https?:\/\/fonts\.(googleapis|gstatic)\.com[^"']*["'][^>]*>\s*/gi, '');

  // Ambil CSS hasil kompilasi
  let cssContent = '';
  const assetsOutDir = path.join(TMP_DIR, 'assets');
  if (fs.existsSync(assetsOutDir)) {
    for (const f of fs.readdirSync(assetsOutDir)) {
      if (f.endsWith('.css')) {
        cssContent += fs.readFileSync(path.join(assetsOutDir, f), 'utf-8') + '\n';
      }
    }
  }

  // Ambil JS IIFE hasil kompilasi
  const jsBundlePath = path.join(TMP_DIR, 'portable.bundle.js');
  const jsContent = fs.readFileSync(jsBundlePath, 'utf-8');

  // Hapus <link rel="stylesheet" ...> dan <script ... src="..."> hasil Vite
  html = html.replace(/<link[^>]+rel=["']stylesheet["'][^>]*>\s*/gi, '');
  html = html.replace(/<script[^>]+src=["'][^"']+["'][^>]*><\/script>\s*/gi, '');

  // Sisipkan CSS inline sebelum </head> (pakai callback agar pola $ tidak ditafsirkan)
  html = html.replace('</head>', () => `  <style>\n${cssContent}\n  </style>\n</head>`);

  // Sisipkan JS IIFE inline sebelum </body> (tanpa type="module" agar berjalan di file:// semua browser)
  const safeJs = escapeInlineScript(jsContent);
  html = html.replace('</body>', () => `  <script>\n${safeJs}\n  </script>\n</body>`);

  // Pastikan direktori tujuan ada
  fs.mkdirSync(path.dirname(OUT_DIST_HTML), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_PUBLIC_HTML), { recursive: true });

  fs.writeFileSync(OUT_DIST_HTML, html, 'utf-8');
  fs.writeFileSync(OUT_PUBLIC_HTML, html, 'utf-8');

  // Bersihkan direktori sementara
  fs.rmSync(TMP_DIR, { recursive: true, force: true });

  const sizeKb = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
  console.log(`Selesai! File HTML portabel berhasil dibuat (${sizeKb} KB):`);
  console.log(`- ${path.relative(ROOT_DIR, OUT_DIST_HTML)}`);
  console.log(`- ${path.relative(ROOT_DIR, OUT_PUBLIC_HTML)}`);
}

runPortableBundle().catch((err) => {
  console.error('Gagal membundel file HTML portabel:', err);
  if (fs.existsSync(TMP_DIR)) {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }
  process.exit(1);
});
