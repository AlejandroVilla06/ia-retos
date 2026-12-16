// Unit checks for the token-cost calculator. Usage: node --test calculadora.test.cjs
// Loads the single core <script id="core"> into a Node VM (no DOM, no network).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DELIVERY = path.join(__dirname, 'calculadora-tokens.html');
const DEPLOY = path.join(__dirname, 'para-netlify/index.html');
const html = fs.readFileSync(DELIVERY, 'utf8');

function loadCore() {
  const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
  assert.ok(m, 'core script present');
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(m[1], sandbox);
  return sandbox.CostCalculator;
}
const C = loadCore();
const M = { gemma: 'google/gemma-4-31b-it', nemo: 'nvidia/nemotron-3-ultra-550b-a55b' };
const calc = (o) => C.calculate(Object.assign({ modelId: M.gemma, inputTokens: '800', outputTokens: '300', volume: '1000' }, o));

test('delivery is byte-identical to the design artboard', () => {
  assert.ok(fs.readFileSync(DELIVERY).equals(fs.readFileSync(DEPLOY)));
});

test('artifact has no external runtime assets', () => {
  assert.doesNotMatch(html, /<script[^>]+src=|<link\b|@import|(?<![A-Za-z])url\(|fetch\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML|\bhref\s*=\s*["']https?:/i);
});

test('two paid models with the frozen snapshot prices', () => {
  assert.equal(C.MODELS.length, 2);
  const g = C.getModel(M.gemma), n = C.getModel(M.nemo);
  assert.deepEqual([C.formatMoney({ units: BigInt(g.inputHundredths), scale: 2 }), C.formatMoney({ units: BigInt(g.outputHundredths), scale: 2 })], ['0.20', '0.40']);
  assert.deepEqual([C.formatMoney({ units: BigInt(n.inputHundredths), scale: 2 }), C.formatMoney({ units: BigInt(n.outputHundredths), scale: 2 })], ['0.50', '2.20']);
  assert.equal(C.SNAPSHOT_DATE, '2026-12-15');
});

test('course control: 2/10 with 800/300 gives 0.0046 per call, 4.60 and 46.00', () => {
  const r = C.calculate({ fixture: C.FIXTURES.curso, inputTokens: '800', outputTokens: '300', volume: '1000' });
  assert.equal(C.formatMoney(r.perCall.total), '0.0046');
  assert.equal(C.formatMoney(r.custom.total), '4.60');
  assert.equal(r.custom.cap.status, 'within');
  const p = Object.fromEntries(r.projections.map((x) => [x.volume, x]));
  assert.equal(C.formatMoney(p[100].total), '0.46');
  assert.equal(C.formatMoney(p[10000].total), '46.00');
  assert.equal(p[10000].cap.status, 'exceeds');
});

test('second control: 0.10/0.50 gives 0.23 per 1000', () => {
  const r = C.calculate({ fixture: C.FIXTURES.alterno, inputTokens: '800', outputTokens: '300', volume: '1000' });
  assert.equal(C.formatMoney(r.custom.total), '0.23');
});

test('changing the model changes both prices and every cost', () => {
  const g = calc({}), n = calc({ modelId: M.nemo });
  assert.equal(C.formatMoney(g.perCall.input), '0.00016');
  assert.equal(C.formatMoney(g.perCall.output), '0.00012');
  assert.equal(C.formatMoney(g.perCall.total), '0.00028');
  assert.equal(C.formatMoney(g.custom.total), '0.28');
  assert.equal(C.formatMoney(n.perCall.input), '0.0004');
  assert.equal(C.formatMoney(n.perCall.output), '0.00066');
  assert.equal(C.formatMoney(n.perCall.total), '0.00106');
  assert.equal(C.formatMoney(n.custom.total), '1.06');
  assert.equal(C.formatMoney(n.projections[2].total), '10.60');
  assert.equal(n.projections[2].cap.status, 'within');
});

test('changing the volume changes the result; zero is explicit and valid', () => {
  assert.equal(C.formatMoney(calc({ volume: '2000' }).custom.total), '0.56');
  const z = calc({ volume: '0' });
  assert.equal(z.errors.volume, undefined);
  assert.equal(C.formatMoney(z.custom.total), '0.00');
  const zt = calc({ inputTokens: '0', outputTokens: '0' });
  assert.equal(zt.errors.inputTokens, undefined);
  assert.equal(C.formatMoney(zt.perCall.total), '0.00');
});

test('empty and invalid fields are errors, never silently zero', () => {
  for (const bad of ['', '   ', 'abc', '-1', '2.5', '1e3', 'NaN', 'Infinity', '-Infinity', '9007199254740992', '1,000', '0x10']) {
    const r = calc({ inputTokens: bad });
    assert.ok(r.errors.inputTokens, `rejects ${JSON.stringify(bad)}`);
    assert.equal(r.perCall, null);
    assert.equal(r.custom, null);
    assert.equal(r.projections.every((p) => p.total === null), true);
    const v = calc({ volume: bad });
    assert.ok(v.errors.volume, `volume rejects ${JSON.stringify(bad)}`);
    assert.equal(v.custom, null);
    assert.ok(v.perCall, 'per-call cost still available when only volume is invalid');
  }
  assert.equal(calc({ inputTokens: '9007199254740991' }).errors.inputTokens, undefined);
  assert.equal(C.formatMoney(null), '—');
});

test('budget boundary: below, exactly 25 and above', () => {
  const cheap = { inputHundredths: 2500, outputHundredths: 0 }; // 25 USD per 1M input
  const exact = C.calculate({ fixture: cheap, inputTokens: '1000000', outputTokens: '0', volume: '1' });
  assert.equal(C.formatMoney(exact.custom.total), '25.00');
  assert.equal(exact.custom.cap.status, 'reached');
  assert.match(exact.custom.cap.message, /agotado/);
  assert.match(exact.custom.cap.message, /no se aceptan nuevas consultas/);
  const over = C.calculate({ fixture: cheap, inputTokens: '1000000', outputTokens: '0', volume: '2' });
  assert.equal(over.custom.cap.status, 'exceeds');
  assert.match(over.custom.cap.message, /no lanzar/i);
  const under = C.calculate({ fixture: cheap, inputTokens: '999999', outputTokens: '0', volume: '1' });
  assert.equal(under.custom.cap.status, 'within');
});

test('exact arithmetic: no premature rounding', () => {
  const r = C.calculate({ fixture: { inputHundredths: 1, outputHundredths: 1 }, inputTokens: '1', outputTokens: '1', volume: '1' });
  assert.equal(C.formatMoney(r.perCall.total), '0.00000002');
  const big = C.calculate({ fixture: { inputHundredths: 1, outputHundredths: 1 }, inputTokens: '1', outputTokens: '1', volume: '50000000' });
  assert.equal(C.formatMoney(big.custom.total), '1.00');
});

test('daily scenario: validation, fractional queries, one call per query', () => {
  const per = calc({}).perCall;
  const ok = C.dailyScenario('100', '5', per);
  assert.equal(ok.calls, '500');
  assert.equal(C.formatMoney(ok.cost), '0.14');
  const frac = C.dailyScenario('100', '2.5', per);
  assert.equal(frac.calls, '250');
  assert.equal(C.dailyScenario('3', '2,5', per).calls, '7.5');
  for (const [u, q] of [['', '5'], ['100', ''], ['2.5', '5'], ['-1', '5'], ['100', '-2'], ['100', 'abc'], ['100', '1e3']]) {
    const r = C.dailyScenario(u, q, per);
    assert.ok(r.errors.users || r.errors.queries, `rejects ${u}/${q}`);
    assert.equal(r.cost, null);
  }
  assert.equal(C.dailyScenario('0', '0', per).errors.users, undefined);
});

test('manual reference records start pending and never fabricate counts', () => {
  const tpl = JSON.parse(fs.readFileSync(path.join(__dirname, 'resultados-pruebas.json'), 'utf8'));
  assert.equal(tpl.records.length, 7);
  assert.equal(tpl.complete, false);
  for (const r of tpl.records) assert.deepEqual([r.reference_count, r.source, r.encoding, r.date], [null, '', '', '']);
  const embedded = JSON.parse(html.match(/<script type="application\/json" id="plantilla">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(embedded, tpl);
  const s = C.summarizeRecords(tpl.records.map((r) => ({ id: r.id, count: '' })), { url: '', encoding: '', date: '' });
  assert.equal(s.pending.length, 7);
  assert.equal(s.complete, false);
  assert.equal(s.invalid.length, 0);
});

test('required cases keep exact text; trimmed case omits only the catalog sentence', () => {
  const tpl = JSON.parse(fs.readFileSync(path.join(__dirname, 'resultados-pruebas.json'), 'utf8'));
  const t = Object.fromEntries(tpl.records.map((r) => [r.id, r.text]));
  assert.equal(t['caso-1'], '¿Hay envíos a Medellín?');
  assert.equal(t['caso-2'], '¿Qué opción conviene? ¡Sólo puedo gastar $50.000!');
  assert.equal(t['caso-3'], 'El catálogo tiene nueve páginas. Mostraste una bici de aluminio y otra de acero. La usaré para ir al trabajo. ¿Cuál me recomiendas?');
  assert.equal(t['caso-3'].replace('El catálogo tiene nueve páginas. ', ''), t['caso-3-recortado']);
  const s7 = path.join(__dirname, 'fuentes-s7');
  assert.equal(t['ejemplo-entrada'], fs.readFileSync(path.join(s7, 'entrada-ejemplo.txt'), 'utf8'));
  assert.equal(t['ejemplo-salida'], fs.readFileSync(path.join(s7, 'salida-ejemplo.txt'), 'utf8'));
  assert.equal(t['ejemplo-entrada-recortada'], fs.readFileSync(path.join(__dirname, 'contexto-recortado.txt'), 'utf8'));
  const labels = Object.fromEntries(tpl.records.map((r) => [r.id, r.label]));
  assert.equal(labels['ejemplo-entrada'], 'Contexto completo del asistente');
  assert.equal(labels['ejemplo-entrada-recortada'], 'Contexto recortado del asistente');
  assert.equal(labels['ejemplo-salida'], 'Respuesta de ejemplo');
  assert.deepEqual(tpl.records.map((r) => r.id).slice(0, 4), ['caso-1', 'caso-2', 'caso-3', 'caso-3-recortado']);
});

test('project contexts: full is a byte copy of S7; reduced drops only the history section', () => {
  const s7 = fs.readFileSync(path.join(__dirname, 'fuentes-s7/entrada-ejemplo.txt'));
  const full = fs.readFileSync(path.join(__dirname, 'contexto-completo.txt'));
  assert.ok(full.equals(s7));
  const fullT = full.toString('utf8'), red = fs.readFileSync(path.join(__dirname, 'contexto-recortado.txt'), 'utf8');
  assert.equal([...fullT].length, 749);
  assert.ok([...red].length < 749);
  const a = fullT.indexOf('[HISTORIAL RELEVANTE]'), b = fullT.indexOf('[PREGUNTA ACTUAL]');
  assert.equal(red, fullT.slice(0, a) + fullT.slice(b));
  assert.doesNotMatch(red, /HISTORIAL|console\.log/);
  assert.match(red, /Respeta la privacidad: no pidas datos personales/);
  assert.match(red, /\[SISTEMA\][\s\S]*Instrucciones:/);
  assert.ok(red.includes('¿Qué es una variable en JavaScript? Explicámelo con un ejemplo breve.'));
});

test('context comparison: pending until both human counts exist; zero-division handled', () => {
  const m = M.gemma;
  assert.equal(C.compareContexts('', '', '', m).status, 'pending');
  assert.equal(C.compareContexts('100', '', 'o200k_base', m).status, 'pending');
  assert.equal(C.compareContexts('', '80', 'o200k_base', m).status, 'pending');
  assert.equal(C.compareContexts('abc', '80', 'x', m).status, 'invalid');
  // Synthetic numbers only: they are test inputs, NOT reference evidence.
  const r = C.compareContexts('200', '150', 'o200k_base', m);
  assert.deepEqual([r.status, r.saved, r.percent, r.approximate], ['ready', 50, '25.00', true]);
  assert.equal(C.compareContexts('200', '150', 'gemma tokenizer', m).approximate, false);
  const z = C.compareContexts('0', '0', 'e', m);
  assert.deepEqual([z.status, z.saved, z.percent], ['ready', 0, null]);
  assert.equal(C.compareContexts('100', '120', 'e', m).saved, -20);
});

test('record summary: zero is a real count, blank is pending, invalid is flagged', () => {
  const meta = { url: 'https://tokenizer.example/', encoding: 'o200k_base', date: '2026-12-16' };
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const full = C.summarizeRecords(ids.map((id) => ({ id, count: '0' })), meta);
  assert.equal(full.complete, true);
  const missingMeta = C.summarizeRecords(ids.map((id) => ({ id, count: '5' })), { url: '', encoding: '', date: '' });
  assert.equal(missingMeta.complete, false);
  const mixed = C.summarizeRecords([{ id: 'a', count: '' }, { id: 'b', count: '-3' }, { id: 'c', count: '7' }], meta);
  assert.equal(JSON.stringify([mixed.pending, mixed.invalid, mixed.counted]), JSON.stringify([['a'], ['b'], 1]));
});

test('export marks complete:false while anything is pending; approximation notice', () => {
  const recs = [{ id: 'a', label: 'A', text: 't', count: '' }, { id: 'b', label: 'B', text: 'u', count: '12' }];
  const meta = { url: 'https://tokenizer.example/', encoding: 'o200k_base', date: '2026-12-16' };
  const out = C.buildExport(recs, meta, M.gemma);
  assert.equal(out.complete, false);
  assert.equal(out.records[0].reference_count, null);
  assert.equal(out.records[0].encoding, '');
  assert.equal(out.records[1].reference_count, 12);
  assert.equal(out.records[1].encoding, 'o200k_base');
  assert.equal(out.approximate, true);
  assert.equal(C.approximationNotice('', M.gemma), true);
  assert.equal(C.approximationNotice('o200k_base', M.nemo), true);
  assert.equal(C.approximationNotice('Gemma tokenizer', M.gemma), false);
  assert.equal(C.approximationNotice('Gemma tokenizer', M.nemo), true);
});

test('source label does not claim measurement without a declared source', () => {
  assert.match(C.sourceLabel('example', ''), /ejemplo ficticio, no conteo propio/);
  assert.match(C.sourceLabel('edited', ''), /sin fuente/i);
  assert.doesNotMatch(C.sourceLabel('web', ''), /^Medido/);
  assert.match(C.sourceLabel('web', 'o200k_base'), /^Tokenizador web/);
});

test('built-in self tests (assert functions) all pass', () => {
  const res = C.selfTests();
  assert.ok(res.length >= 6);
  for (const r of res) assert.equal(r.ok, true, r.name + ': ' + r.detail);
});
