// Génère docs/fiche-de-tests.md à partir des exports d'exécution (JUnit Vitest, JSON perf, JSON Playwright, captures).
// Usage : npm run fiche  (après npm run rapports, ou après chaque suite).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const E = 'docs/executions';
const decode = (s) => s.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const esc = (s) => String(s).replace(/\|/g, '\\|');
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
const mtime = (f) => (existsSync(f) ? statSync(f).mtime.toLocaleString('fr-FR') : '-');

const captures = existsSync(`${E}/captures`) ? readdirSync(`${E}/captures`).sort() : [];
const proofFor = (id) => captures.filter((c) => c.startsWith(`${id}-`)).map((c) => `[${c.replace('.png', '')}](executions/captures/${c})`).join('<br>');

/** Cas Vitest depuis un fichier JUnit. */
function junit(suite) {
  const xml = read(`${E}/junit-${suite}.xml`);
  if (!xml) return [];
  return [...xml.matchAll(/<testcase [^>]*name="([^"]+)" time="([\d.]+)"(\/>|>([\s\S]*?)<\/testcase>)/g)].map((m) => {
    const full = decode(m[1]).split(' > ').pop();
    const [id, ...rest] = full.split(' ');
    const status = /<failure/.test(m[4] ?? '') ? '❌ Échec' : /<skipped/.test(m[4] ?? '') ? '⏭ Ignoré' : '✅ Réussi';
    return { id, title: rest.join(' '), status, ms: Math.round(Number(m[2]) * 1000) };
  });
}

function table(rows, proof = false) {
  const head = proof ? '| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée | Preuve |\n|---|---|---|---|---|' : '| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée |\n|---|---|---|---|';
  return [head, ...rows.map((r) => `| ${r.id} | ${esc(r.title)} | ${r.status} | ${r.ms} ms |${proof ? ` ${proofFor(r.id) || '-'} |` : ''}`)].join('\n');
}

const sections = [];
const summary = [];

for (const [suite, label, src] of [['unit', 'Tests unitaires', 'tests/unit/'], ['integration', "Tests d'intégration", 'tests/integration/'], ['security', 'Tests de sécurité', 'tests/security/']]) {
  const rows = junit(suite);
  summary.push([label, rows.length, rows.filter((r) => r.status.startsWith('✅')).length, `junit-${suite}.xml`, `sortie-${suite}.txt`]);
  sections.push(`## ${label} (${rows.length} cas)\n\nOutil : Vitest${suite === 'unit' ? '' : ' + Supertest'} · Code : \`${src}\` · Exports : [junit-${suite}.xml](executions/junit-${suite}.xml), [sortie-${suite}.txt](executions/sortie-${suite}.txt) · Date d'exécution : ${mtime(`${E}/junit-${suite}.xml`)}\n\n${table(rows)}`);
}

// Performance
const perf = read(`${E}/perf-results.json`) ? JSON.parse(read(`${E}/perf-results.json`)) : { results: [] };
const perfStatus = Object.fromEntries(junit('perf').map((r) => [r.id, r.status]));
const perfIds = [...new Set(perf.results.map((r) => r.id.replace(/[ab]$/, '')))];
summary.push(['Tests de performance', perfIds.length, Object.values(perfStatus).filter((s) => s.startsWith('✅')).length, 'perf-results.json', 'perf-results.md']);
sections.push(`## Tests de performance (${perfIds.length} cas)

Outil : autocannon piloté par Vitest, serveur réel dans un processus séparé · Code : \`tests/perf/\` · Exports : [perf-results.json](executions/perf-results.json), [perf-results.md](executions/perf-results.md) · Date d'exécution : ${perf.date ? new Date(perf.date).toLocaleString('fr-FR') : '-'} (Node ${perf.node ?? '?'})

Mesures complètes (nombre de requêtes, latence moyenne) dans [perf-results.md](executions/perf-results.md). Seuils vérifiés par cas : voir l'intitulé de chaque test dans le [plan de test](plan-de-test.md#tests-de-performance). Statut issu de [junit-perf.xml](executions/junit-perf.xml).

| ID | Scénario | Résultat | Conn. | Req/s | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |
|---|---|---|---|---|---|---|---|---|
${perf.results.map((r) => `| ${r.id} | ${esc(r.label)} | ${perfStatus[r.id.replace(/[ab]$/, '')] ?? '-'} | ${r.connections ?? '-'} | ${r.rps ?? '-'} | ${r.latP97_5Ms ?? '-'} | ${r.latP99Ms ?? '-'} | ${r.errors ?? 0} / ${r.non2xx ?? 0} | ${esc(r.note ?? '')} |`).join('\n')}`);

// E2E
const e2e = read(`${E}/e2e-results.json`) ? JSON.parse(read(`${E}/e2e-results.json`)) : null;
const specs = (e2e?.suites ?? []).flatMap(function flat(s) { return [...(s.specs ?? []), ...(s.suites ?? []).flatMap(flat)]; });
const e2eRows = specs.map((s) => {
  const r = s.tests[0].results.at(-1);
  const [id, ...rest] = s.title.split(' ');
  return { id, title: rest.join(' '), status: r.status === 'passed' ? '✅ Réussi' : `❌ ${r.status}`, ms: r.duration };
});
summary.push(['Tests E2E (bout en bout)', e2eRows.length, e2eRows.filter((r) => r.status.startsWith('✅')).length, 'e2e-results.json', 'captures/']);
sections.push(`## Tests E2E dans le navigateur (${e2eRows.length} cas)

Outil : Playwright (Chromium) · Code : \`tests/e2e/\` · Exports : [e2e-results.json](executions/e2e-results.json), captures d'écran dans [executions/captures/](executions/captures/) · Date d'exécution : ${e2e ? new Date(e2e.stats.startTime).toLocaleString('fr-FR') : '-'}

${table(e2eRows, true)}`);

// Mutation
const mut = read(`${E}/mutation-results.json`) ? JSON.parse(read(`${E}/mutation-results.json`)) : [];
sections.push(`## Contrôle de l'efficacité des tests : mutation manuelle (${mut.filter((m) => m.killed).length}/${mut.length} mutants tués)

Script : \`scripts/mutation.py\` · Export : [mutation-results.json](executions/mutation-results.json). Un bug est injecté à la fois dans le code ; il est « tué » si au moins un test échoue.

| Mutant | Bug injecté | Tué ? | Tests qui l'ont détecté |
|---|---|---|---|
${mut.map((m) => `| ${m.id} | ${esc(m.mutation)} | ${m.killed ? '✅ oui' : '❌ non'} | ${m.killedBy.join(', ')} |`).join('\n')}`);

// Annexe : captures intégrées comme images (une par étape clé des tests E2E).
const titleOf = Object.fromEntries(e2eRows.map((r) => [r.id, r.title]));
const annex = captures.map((c) => {
  const name = c.replace('.png', '');
  const id = name.split('-').slice(0, 2).join('-');
  const step = name.split('-')[1].match(/\d+([a-z])$/)?.[1];
  return `### ${name}\n\n${id} : ${esc(titleOf[id] ?? '')}${step ? ` (étape ${step})` : ''}\n\n![${name}](executions/captures/${c})`;
});

const total = summary.reduce((n, s) => n + s[1], 0);
writeFileSync('docs/fiche-de-tests.md', `# Fiche de tests – EasyBooking

| | |
|---|---|
| Équipe | Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET |
| Version testée | commit \`${process.env.GIT_SHA ?? 'voir historique Git'}\`, fiche générée le ${new Date().toLocaleString('fr-FR')} par \`npm run fiche\` |
| Référentiel | [plan de test](plan-de-test.md) : objectif, étapes, données et exigences de chaque cas |

Chaque cas garde le même identifiant dans le nom du test automatisé, le plan de test et le rapport qualité. L'intitulé décrit le comportement attendu, et la colonne « Résultat obtenu » vient de la dernière exécution.

## Synthèse

| Type de test | Cas | Réussis | Export brut | Sortie / preuves |
|---|---|---|---|---|
${summary.map((s) => `| ${s[0]} | ${s[1]} | ${s[2]} | [${s[3]}](executions/${s[3]}) | [${s[4]}](executions/${s[4]}) |`).join('\n')}
| Total | ${total} | | | |

${sections.join('\n\n')}

## Annexe : captures d'écran des tests E2E

${annex.join('\n\n')}
`);
console.log(`docs/fiche-de-tests.md : ${total} cas`);
