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

const AR = '/mnt/c/Windows/Fonts'; // Arial de Windows (WSL) ; sinon Liberation Sans, mêmes métriques
const CSS = `
@font-face { font-family: "ArialDoc"; src: local("Arial"), url("file://${AR}/arial.ttf"); }
@font-face { font-family: "ArialDoc"; font-weight: bold; src: local("Arial Bold"), url("file://${AR}/arialbd.ttf"); }
@font-face { font-family: "ArialDoc"; font-style: italic; src: local("Arial Italic"), url("file://${AR}/ariali.ttf"); }
@page { size: A4; }
body { font-family: "ArialDoc", "Liberation Sans", sans-serif; font-size: 10.5pt; color: #000; background: #fff; line-height: 1.45; }
h1 { font-size: 18pt; margin: 0 0 12px; }
h2 { font-size: 13.5pt; margin: 22px 0 8px; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 16px 0 6px; break-after: avoid; }
p, li { margin: 5px 0; }
a { color: #000; text-decoration: underline; }
code { font-family: inherit; }
pre { font-family: "Liberation Mono", monospace; font-size: 8.5pt; }
pre { border: 1px solid #000; padding: 6px 8px; white-space: pre-wrap; }
table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 8.5pt; }
th, td { border: 1px solid #000; padding: 4px 6px; text-align: left; vertical-align: top; overflow-wrap: break-word; }
th { overflow-wrap: normal; }
th { font-weight: bold; }
tr { break-inside: avoid; }
thead { display: table-header-group; }
td:first-child { white-space: nowrap; }
/* Tableau d'identification du document (en-têtes vides) */
table.meta thead { display: none; }
table.meta td:first-child { font-weight: bold; width: 22%; }
blockquote { margin: 8px 0; padding-left: 10px; border-left: 2px solid #000; }
img { max-width: 100%; border: 1px solid #000; }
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
  html = html.replaceAll('✅', '✓').replaceAll('❌', '✗').replaceAll('✔', '✓').replaceAll('⏭', '–');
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
    footerTemplate: `<div style="font-size:7.5pt;color:#000;width:100%;padding:0 20mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif"><span>EasyBooking · ${title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
  });
  rmSync(tmp);
  console.log(`docs/pdf/${name}.pdf`);
}
await browser.close();
