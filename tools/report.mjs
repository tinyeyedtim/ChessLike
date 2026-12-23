import { readFileSync } from 'node:fs';
const L = readFileSync(process.argv[2] ?? '.tools/runs.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const bad = L.filter((r) => r.error);
const ok = L.filter((r) => !r.error);
console.log('runs', ok.length, 'errors', bad.length, 'won', ok.filter((r) => r.won).length, ((100 * ok.filter((r) => r.won).length) / ok.length).toFixed(1) + '%');
const e = {}; for (const b of bad) { const k = b.error.replace(/\d+/g, '#').slice(0, 170); (e[k] ??= []).push(b.seed); }
for (const k in e) console.log(e[k].length, 'x', k, 'seed', e[k][0]);
const reach = Array(26).fill(0), die = Array(26).fill(0);
for (const r of ok) { for (let i = 1; i <= r.battle; i++) reach[i]++; if (!r.won) die[r.battle]++; }
console.log('win% per battle', reach.map((n, i) => (i && n ? i + ':' + Math.round(100 - (100 * die[i]) / n) : '')).join(' '));
const by = {}, how = {}; for (const r of ok) if (!r.won) { by[r.who] = (by[r.who] ?? 0) + 1; how[r.how] = (how[r.how] ?? 0) + 1; }
console.log('killed by', JSON.stringify(by), JSON.stringify(how));
const t = ok.flatMap((r) => r.turns); console.log('avg turns', (t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), 'max', Math.max(...t));
