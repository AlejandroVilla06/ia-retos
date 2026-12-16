// Browser checks. Usage: node browser.checks.cjs [file.html]
// Node built-ins + system Chromium headless over CDP, sandbox ENABLED, fresh OS-temp profile. No network.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const file = path.resolve(process.argv[2] || path.join(__dirname, 'calculadora-tokens.html'));
const R = [];
const check = (n, ok, d = '') => { R.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' — ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function launch() {
  return new Promise((resolve, reject) => {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'riwi-calc-check-'));
    const p = spawn('chromium', ['--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let buf = '', done = false, stopping = false, killTimer;
    const cleanup = () => fs.rmSync(profile, { recursive: true, force: true });
    const fail = (e) => { if (!done) { done = true; clearTimeout(timer); reject(e); } };
    const stop = () => {
      if (stopping || !p.pid || p.exitCode !== null || p.signalCode !== null) return;
      stopping = true;
      killTimer = setTimeout(() => {
        if (p.exitCode === null && p.signalCode === null) p.kill('SIGKILL');
      }, 1000);
      p.kill('SIGTERM');
    };
    const timer = setTimeout(() => { fail(new Error('chromium no inició')); stop(); }, 15000);
    p.on('error', (e) => { if (!p.pid) cleanup(); fail(e); if (p.pid) stop(); });
    p.on('exit', (c, s) => { clearTimeout(timer); clearTimeout(killTimer); cleanup(); fail(new Error(`chromium terminó antes de iniciar (${s || c})`)); });
    p.stderr.on('data', (d) => {
      buf += d;
      const m = buf.match(/ws:\/\/\S+/);
      if (m && !done) { done = true; clearTimeout(timer); resolve({ p, ws: m[0], stop }); }
    });
  });
}

(async () => {
  const src = fs.readFileSync(file, 'utf8');
  check('archivo existe y sin recursos externos', !/<script[^>]+src=|<link\b|@import|(?<![A-Za-z])url\(|fetch\(|localStorage|innerHTML/i.test(src));
  let session;
  try { session = await launch(); } catch (e) { check('chromium', false, e.message); process.exit(1); }
  const { p, ws, stop } = session;
  const w = new WebSocket(ws);
  let id = 0; const pending = new Map();
  w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { a, b } = pending.get(m.id); pending.delete(m.id); m.error ? b(new Error(m.error.message)) : a(m.result); } };
  await new Promise((r) => (w.onopen = r));
  const send = (method, params = {}, sessionId) => new Promise((a, b) => { const i = ++id; pending.set(i, { a, b }); w.send(JSON.stringify({ id: i, method, params, sessionId })); });
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, x) => send(m, x, sessionId);
    const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'riwi-calc-visual-'));
    const screenshot = async (name) => {
      const result = await S('Page.captureScreenshot', { format: 'png' });
      const destination = path.join(shots, name + '.png');
      fs.writeFileSync(destination, Buffer.from(result.data, 'base64'));
      console.log('SCREENSHOT: ' + destination);
    };
    const ev = async (x) => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || '')); return r.result.value; };
    const load = async (wd, h) => { await S('Emulation.setDeviceMetricsOverride', { width: wd, height: h, deviceScaleFactor: 1, mobile: false }); await S('Page.enable'); await S('Page.navigate', { url: 'file://' + file }); await sleep(700); };
    const set = (sel, v) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    const txt = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).textContent.trim()`);

    await load(1280, 900);
    await screenshot('desktop');
    check('1280: sin scroll horizontal', await ev('document.documentElement.scrollWidth<=innerWidth'));
    check('1280: Gemma seleccionado, costo por llamada 0.00028 y 0.28 para 1000', (await txt('#c-tot')) === '0.00028' && (await txt('#r-cost')) === 'USD 0.28');
    check('1280: precios visibles 0.20/0.40', /0\.20/.test(await txt('#price-line')) && /0\.40/.test(await txt('#price-line')));
    // model change updates both prices and costs
    await ev(`(()=>{const r=document.querySelector('input[value="nvidia/nemotron-3-ultra-550b-a55b"]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    check('cambio de modelo: precios 0.50/2.20 y costos 0.00106 / USD 1.06', /0\.50/.test(await txt('#price-line')) && /2\.20/.test(await txt('#price-line')) && (await txt('#c-in-p')) === 'USD 0.50' && (await txt('#c-out-p')) === 'USD 2.20' && (await txt('#c-tot')) === '0.00106' && (await txt('#r-cost')) === 'USD 1.06');
    // volume change and budget
    await set('#volume', '10000');
    check('volumen 10000 con Nemotron: 10.60 dentro de USD 25', (await txt('#r-cost')) === 'USD 10.60' && /Cabe dentro/.test(await txt('#r-status')));
    await set('#in-tokens', '40000');
    await set('#out-tokens', '10000');
    await set('#volume', '1000');
    const warn = await txt('#r-status');
    check('advertencia de presupuesto: excede USD 25 y no lanzar', /Excede USD 25/.test(warn) && /no lanzar/i.test(warn), warn.slice(0, 80));
    check('origen cambia a editado sin fuente', /sin fuente/i.test(await txt('#src-label')));
    // invalid clears costs
    await set('#in-tokens', '');
    check('campo vacío: errores visibles y costos en —', /vacío/.test(await txt('#err-in')) && (await txt('#r-cost')) === '—' && (await txt('#c-tot')) === '—' && (await txt('#c-in')) === '—');
    check('campo vacío: proyección sin cifras', await ev(`[...document.querySelectorAll('#proj td.n')].every(t=>t.textContent==='—')`));
    for (const bad of ['-1', '2.5', 'abc', 'Infinity', '9007199254740992']) {
      await set('#in-tokens', bad);
      check(`inválido ${bad}: costo —`, (await txt('#r-cost')) === '—' && (await txt('#err-in')).startsWith('Error'));
    }
    await set('#in-tokens', '0'); await set('#out-tokens', '0');
    check('cero explícito es válido', (await txt('#r-cost')) === 'USD 0.00' && (await txt('#err-in')) === '');
    // daily scenario
    await set('#users', '100'); await set('#qpu', '5');
    check('escenario diario: 500 llamadas', /^500 llamadas/.test(await txt('#day-out')));
    await set('#qpu', '');
    check('escenario diario vacío: error, no cero', /Error/.test(await txt('#err-qpu')) && /—/.test(await txt('#day-out')));
    // manual evidence
    await set('#qpu', '2.5');
    check('escenario diario admite 2.5', /^250 llamadas/.test(await txt('#day-out')));
    check('7 registros pendientes iniciales', (await ev(`[...document.querySelectorAll('.rec .pend')].filter(e=>e.textContent==='Pendiente de tokenizador').length`)) === 7);
    check('resumen: 7 de 7 pendientes, complete: false', /7 de 7 pendientes/.test(await txt('#m-sum')) && /complete: false/.test(await txt('#m-sum')));
    check('aviso de aproximación visible con codificación vacía', /Aproximación/.test(await txt('#approx')));
    await ev(`document.getElementById('h-man').scrollIntoView()`);
    await screenshot('evidencia-pendiente');
    check('textareas copiables con el texto exacto del caso 1', (await ev(`document.getElementById('ta-caso-1').value`)) === '¿Hay envíos a Medellín?');
    check('caso 3 recortado omite solo la oración del catálogo', (await ev(`document.getElementById('ta-caso-3-recortado').value`)) === 'Mostraste una bici de aluminio y otra de acero. La usaré para ir al trabajo. ¿Cuál me recomiendas?');
    await set('#ct-caso-1', '0');
    check('conteo 0 explícito se acepta como registrado', /Registrado: 0/.test(await ev(`document.querySelector('#ct-caso-1').closest('.rec').querySelector('.pend').textContent`)));
    await set('#ct-caso-1', '');
    // export with mock download (no filesystem write)
    const exp = await ev(`(()=>{let cap=null;window.CalculatorApp.triggerDownload=(n,t)=>{cap={n,t}};const origClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){cap={n:this.download,blob:true}};const d=window.CalculatorApp.exportJson();HTMLAnchorElement.prototype.click=origClick;return {complete:d.complete,n:d.records.length,counts:d.records.map(r=>r.reference_count),cap}})()`);
    check('exportación: complete false, 7 registros con null, descarga simulada', exp.complete === false && exp.n === 7 && exp.counts.every((c) => c === null) && exp.cap && exp.cap.n === 'resultados-pruebas.json');
    // run tests button
    await ev(`document.getElementById('run-tests').click()`);
    check('Ejecutar pruebas de cálculo: todas pasan', (await ev(`[...document.querySelectorAll('#test-out li')].filter(l=>l.textContent.startsWith('FALLA')).length`)) === 0 && (await ev(`document.querySelectorAll('#test-out li').length`)) > 5);
    check('controles curso: 0.0046 / 4.60 / 46.00', /0\.0046/.test(await txt('#fx')) && /4\.60/.test(await txt('#fx')) && /46\.00/.test(await txt('#fx')) && /0\.23/.test(await txt('#fx')));
    check('sin diálogo de datos automática: sin localStorage', (await ev('localStorage.length')) === 0);
    // context comparison + navigation (counts below are synthetic test inputs, not reference evidence)
    await load(1280, 900);
    check('comparación de contextos pendiente al inicio', /Pendiente de conteos/.test(await txt('#cmp-status')));
    check('conteos de caracteres visibles (749 completo)', /749 caracteres/.test(await txt('#cmp-chars')));
    check('textarea contexto recortado sin historial y con pregunta', await ev(`(()=>{const t=document.getElementById('ta-ejemplo-entrada-recortada').value;return !t.includes('HISTORIAL')&&t.includes('[SISTEMA]')&&t.includes('¿Qué es una variable en JavaScript? Explicámelo con un ejemplo breve.')})()`));
    check('7 registros pendientes tras recarga', (await ev(`document.querySelectorAll('.rec .pend').length`)) === 7);
    await set('#ct-ejemplo-entrada', '200');
    check('un solo conteo: sigue pendiente', /Pendiente de conteos/.test(await txt('#cmp-status')));
    await set('#ct-ejemplo-entrada-recortada', '150');
    check('ambos conteos sintéticos: ahorro 50 (25.00 %) y aproximado', /50 tokens/.test(await txt('#cmp-status')) && /25\.00 %/.test(await txt('#cmp-status')) && /Aproximado/.test(await txt('#cmp-status')));
    await set('#ct-ejemplo-entrada', '0'); await set('#ct-ejemplo-entrada-recortada', '0');
    check('división por cero: sin porcentaje', /porcentaje no definido/.test(await txt('#cmp-status')));
    const navs = await ev(`[...document.querySelectorAll('.nav a')].map(a=>[a.getAttribute('href'),!!document.querySelector(a.getAttribute('href'))])`);
    check('navegación: 7 anclas con destino real', navs.length === 7 && navs.every((n) => n[1]), JSON.stringify(navs.filter((n) => !n[1])));
    // responsive checks and screenshots in OS temp
    for (const [wd, h] of [[1440, 900], [1280, 900], [768, 1024], [390, 844], [320, 700]]) {
      await load(wd, h);
      const sw = await ev('document.documentElement.scrollWidth');
      check(`${wd}: sin scroll horizontal del documento`, sw <= wd + 1, String(sw));
      check(`${wd}: nav visible con etiquetas y dentro del viewport`, await ev(`[...document.querySelectorAll('.nav a')].every(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1&&a.textContent.trim().length>0&&r.height>=44})`));
      check(`${wd}: controles y textareas dentro del ancho`, await ev(`['in-tokens','out-tokens','volume','dl','run-tests','ta-ejemplo-entrada','ta-ejemplo-entrada-recortada','m-url'].every(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1})`));
      check(`${wd}: botones y campos con altura >= 44px`, await ev(`[...document.querySelectorAll('button,input[type=text],input[type=date],select')].every(e=>e.getBoundingClientRect().height>=43.5)`));
      check(`${wd}: 7 conteos y resultados presentes`, (await ev(`document.querySelectorAll('.rec').length`)) === 7 && (await txt('#r-cost')) === 'USD 0.28');
      if (wd <= 768) check(`${wd}: tarjetas apiladas`, await ev(`document.getElementById('modelo').getBoundingClientRect().right<=document.getElementById('resultado').getBoundingClientRect().right && document.getElementById('resultado').getBoundingClientRect().top>document.getElementById('modelo').getBoundingClientRect().bottom-1`));
      // keyboard: tab reaches nav links and focus ring is drawn
      await ev(`document.querySelector('.nav a').focus()`);
      check(`${wd}: foco visible en enlace de navegación`, await ev(`getComputedStyle(document.activeElement,null).outlineStyle!=='none'`));
      await screenshot('calc-' + wd);
    }
  } catch (e) { check('navegador', false, e.stack); }
  w.close();
  await new Promise((resolve) => {
    if (p.exitCode !== null || p.signalCode !== null) return resolve();
    p.once('exit', resolve);
    stop();
  });
  const f = R.filter((r) => !r).length;
  console.log(`\n${R.length - f}/${R.length} OK`);
  process.exit(f ? 1 : 0);
})();
