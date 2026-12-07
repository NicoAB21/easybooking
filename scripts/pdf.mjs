// Génère les PDF des livrables (docs/pdf/) à partir du Markdown, avec Chromium (Playwright).
// Usage : npm run pdf
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { marked } from 'marked';

const REPO = 'https://github.com/NicoAB21/easybooking/blob/main';
const DOCS = [
  ['plan-de-test', 'Plan de test'],
  ['fiche-de-tests', 'Fiche de tests'],
  ['rapport-qualite', 'Rapport de synthèse qualité'],
];

// Liens relatifs (autres .md, exports, code) → GitHub, pour qu'ils restent cliquables dans le PDF.
marked.use({
  renderer: {
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      const url = /^(https?:|#|mailto:)/.test(href) ? href : `${REPO}/${new URL(href, 'https://x/docs/').pathname.slice(1)}`;
      return `<a href="${url}">${text}</a>`;
    },
  },
});

const CSS = `
@page { size: A4; margin: 16mm 14mm 18mm; }
body { font-family: "DejaVu Sans", "Segoe UI", sans-serif; font-size: 10pt; color: #1a1a1a; line-height: 1.45; }
h1 { color: #1f3a5f; font-size: 21pt; margin: 0 0 10px; }
h2 { color: #1f3a5f; font-size: 14pt; border-bottom: 2.5px solid #2e7d32; padding-bottom: 4px; margin: 22px 0 10px; break-after: avoid; }
h3 { color: #1f3a5f; font-size: 11.5pt; margin: 16px 0 6px; break-after: avoid; }
p, li { margin: 5px 0; }
a { color: #1f5fa8; text-decoration: none; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.5pt; background: #eef1f5; padding: 1px 3px; border-radius: 3px; }
pre { background: #f5f7fa; border: 1px solid #d5dbe3; border-radius: 4px; padding: 8px 10px; font-size: 8.5pt; overflow: hidden; white-space: pre-wrap; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 8.5pt; }
th { background: #1f3a5f; color: #fff; text-align: left; padding: 5px 6px; }
td { border: 1px solid #d5dbe3; padding: 4px 6px; vertical-align: top; overflow-wrap: anywhere; }
tr:nth-child(even) td { background: #f5f7fa; }
tr { break-inside: avoid; }
td:first-child { white-space: nowrap; }
.ok { color: #2e7d32; font-weight: bold; }
.ko { color: #c62828; font-weight: bold; }
thead { display: table-header-group; }
/* Tableau d'en-tête du document (colonnes vides) : pas de bandeau sombre */
table.meta th { display: none; }
table.meta td:first-child { font-weight: bold; width: 22%; background: #eef1f5; }
blockquote { border-left: 4px solid #f0a500; background: #fff8e1; margin: 10px 0; padding: 6px 12px; }
img { max-width: 100%; border: 1px solid #d5dbe3; border-radius: 4px; }
h3 + p + p img { max-height: 190mm; }
.annexe h3 { break-before: page; }
`;

mkdirSync('docs/pdf', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();

for (const [name, title] of DOCS) {
  let html = marked.parse(readFileSync(`docs/${name}.md`, 'utf8'));
  // 1er tableau sans en-têtes = bloc d'identification du document
  html = html.replace(/<table>\s*<thead>\s*<tr>\s*<th><\/th>\s*<th><\/th>/, '<table class="meta"><thead><tr><th></th><th></th>');
  // Pas de police émoji dans Chromium headless : coches dessinées avec DejaVu
  html = html.replaceAll('✅', '<span class="ok">✓</span>').replaceAll('❌', '<span class="ko">✗</span>')
    .replaceAll('✔', '<span class="ok">✓</span>').replaceAll('⏭', '–');
  // Annexe de captures : une capture par page
  html = html.replace(/(<h2[^>]*>Annexe[\s\S]*)$/, '<div class="annexe">$1</div>');
  const tmp = resolve(`docs/.${name}.tmp.html`); // dans docs/ pour que les chemins d'images relatifs fonctionnent
  writeFileSync(tmp, `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${title} – EasyBooking</title><style>${CSS}</style></head><body>${html}</body></html>`);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.pdf({
    path: `docs/pdf/${name}.pdf`,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="font-size:7.5pt;color:#777;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>EasyBooking · ${title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' },
  });
  rmSync(tmp);
  console.log(`docs/pdf/${name}.pdf`);
}
await browser.close();
