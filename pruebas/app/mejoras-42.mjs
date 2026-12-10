// Prueba en Chrome de la v0.2.5: escribiendo una fórmula, tocar otra hoja (pestañas de abajo) u otra planilla (tira de
// arriba) deja elegir ahí la celda o el rango («modo referencia»): franja con la fórmula, ✓ guarda en la celda de origen,
// ⮐ Volver sigue escribiendo, ✕ cancela, otra acción deja de elegir (con «Retomar»); fórmulas '[Planilla]Hoja1'!A1 que
// se calculan y se ponen al día cuando cambia la otra planilla. PC de 1200 px (mouse y teclado) y celular de 360 px
// (toques). Antes: bash pruebas/app/armar.sh. Capturas: m42-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };

async function abrir(mobile) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  if (mobile) await page.setViewport({ width: 360, height: 740, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  else await page.setViewport({ width: 1200, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument(() => { localStorage.setItem('planillas-varias-hojas', '1'); });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on');
  return { page, errs };
}
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;

// ---------- PC ----------
{
  const { page, errs } = await abrir(false);
  const shot = (n) => page.screenshot({ path: `${SHOTS}/m42-${n}.png` });
  const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
  const noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
  const okDialog = () => page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); });
  const put = async (r, t) => { await setName(r); await page.focus('#grid-wrap'); await page.keyboard.type(t); await page.keyboard.press('Enter'); await wait(150); };
  const type = async (r, t) => { await setName(r); await page.focus('#grid-wrap'); await page.keyboard.type(t); await wait(100); };
  const txt = (r, c) => page.$eval(td(r, c), (x) => x.textContent);
  const fx = () => page.$eval('#formula', (x) => x.value);
  const bar = () => page.evaluate(() => { const b = document.getElementById('xr-bar'); return b.hidden ? null : b.textContent; });
  const hoja = () => page.$eval('#hojabar .hj.on', (x) => x.textContent.replace(/^⮐ /, ''));
  const planilla = () => page.$eval('#filebar .fl.on', (x) => x.textContent.replace(/^⮐ /, ''));
  const tabH = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll('#hojabar .hj')].find((x) => x.textContent.replace(/^⮐ /, '') === n); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); return true; }, n);
  const tabF = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll('#filebar .fl')].find((x) => x.textContent.replace(/^⮐ /, '') === n); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); return true; }, n);
  const stored = () => page.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result); }; }));
  const fileNamed = async (n) => { await wait(800); return (await stored()).find((f) => f.name === n); };

  await page.click('.vb[data-v="tabla"]'); await wait(300);
  const p1 = await planilla();
  await put('A1', '5'); await put('A2', '7');
  await page.click('#hojabar [data-act="add"]'); await wait(400); await noSnack();
  check('Hoja2 agregada y a la vista', (await hoja()) === 'Hoja2');
  await put('B1', '10'); await put('B2', '20');
  await tabH('Hoja1'); await wait(400);

  // 1) Otra hoja: «=» + tocar la pestaña Hoja2 + tocar B1 + ✓
  await type('C1', '=');
  await tabH('Hoja2'); await wait(500);
  check('tocar otra hoja con «=»: se pasa a la Hoja2', (await hoja()) === 'Hoja2');
  const b1 = await bar();
  check('franja «Referencia para «Hoja1» C1»', !!b1 && /Referencia para «Hoja1» C1/.test(b1) && /Tocá una celda de «Hoja2»/.test(b1), b1);
  check('la fórmula sigue en la barra', (await fx()) === '=');
  check('la pestaña de origen marcada (⮐)', await page.evaluate(() => !!document.querySelector('#hojabar .hj.xr-o') && document.querySelector('#hojabar .hj.xr-o').textContent === 'Hoja1'));
  check('marco punteado en la hoja', await page.evaluate(() => document.body.classList.contains('xr-on')));
  await page.click(td(0, 1)); await wait(250);
  check('tocar B1 de la Hoja2 mete «Hoja2!B1»', (await fx()) === '=Hoja2!B1', await fx());
  check('…resaltado en la franja', await page.evaluate(() => document.querySelector('#xr-bar mark')?.textContent === 'Hoja2!B1'));
  check('…y la celda de la Hoja2 no cambió', (await txt(0, 1)) === '10');
  await page.click(td(1, 1)); await wait(250);
  check('tocar otra celda reemplaza lo recién metido', (await fx()) === '=Hoja2!B2', await fx());
  await shot('1-otra-hoja');
  await page.click('#xr-bar [data-x="save"]'); await wait(500);
  check('✓: vuelve a la Hoja1', (await hoja()) === 'Hoja1' && !(await bar()));
  check('…y C1 = 20 (=Hoja2!B2)', (await txt(0, 2)) === '20', await txt(0, 2));
  let f = await fileNamed(p1);
  check('guardado =Hoja2!B2 en la Hoja1', f.cells.C1 === '=Hoja2!B2', JSON.stringify(f.cells));
  check('la Hoja2 no cambió', JSON.stringify((f.hojas || [])[0].cells) === JSON.stringify({ B1: '10', B2: '20' }), JSON.stringify((f.hojas || [])[0]));

  // 2) Rango con el mouse y Enter
  await type('C2', '=SUMA(');
  await tabH('Hoja2'); await wait(500);
  await page.hover(td(0, 1)); await page.mouse.down(); await page.hover(td(1, 1)); await page.mouse.up(); await wait(250);
  check('arrastrar B1:B2 en la Hoja2', (await fx()) === '=SUMA(Hoja2!B1:B2', await fx());
  await page.keyboard.type(')'); await wait(100);
  check('se sigue escribiendo en la barra (franja al día)', /SUMA\(Hoja2!B1:B2\)/.test(await bar()));
  await page.keyboard.press('Enter'); await wait(500);
  check('Enter: guarda y vuelve (C2 = 30)', (await hoja()) === 'Hoja1' && (await txt(1, 2)) === '30', await txt(1, 2));

  // 3) ⮐ Volver: sigue escribiendo en la celda de origen
  await type('C3', '=');
  await tabH('Hoja2'); await wait(500);
  await page.click(td(0, 1)); await wait(250);
  await page.click('#xr-bar [data-x="edit"]'); await wait(500);
  check('⮐ Volver: en la Hoja1, editando C3 con la referencia', (await hoja()) === 'Hoja1' && (await fx()) === '=Hoja2!B1' && await page.evaluate(() => document.activeElement.id === 'formula' || document.activeElement.id === 'cell-ed'), await fx());
  await page.keyboard.type('*2'); await page.keyboard.press('Enter'); await wait(400);
  check('…y al terminar C3 = 20', (await txt(2, 2)) === '20', await txt(2, 2));
  // Tocar la pestaña de origen = Volver
  await type('C4', '=');
  await tabH('Hoja2'); await wait(500);
  await page.click(td(1, 1)); await wait(200);
  await tabH('Hoja1'); await wait(500);
  check('tocar la pestaña de origen = Volver', (await hoja()) === 'Hoja1' && (await fx()) === '=Hoja2!B2' && !(await bar()), await fx());
  await page.keyboard.press('Enter'); await wait(400);

  // 4) ✕ cancela
  await type('C5', '=');
  await tabH('Hoja2'); await wait(500);
  await page.click(td(0, 1)); await wait(200);
  await page.click('#xr-bar [data-x="cancel"]'); await wait(500);
  check('✕: vuelve sin cambios', (await hoja()) === 'Hoja1' && (await txt(4, 2)) === '' && !(await bar()));
  // Esc también
  await type('C5', '=');
  await tabH('Hoja2'); await wait(500);
  await page.keyboard.press('Escape'); await wait(500);
  check('Esc: vuelve sin cambios', (await hoja()) === 'Hoja1' && (await txt(4, 2)) === '' && !(await bar()));

  // 5) Otra acción: deja de elegir y ofrece Retomar
  await type('C6', '=');
  await tabH('Hoja2'); await wait(500);
  await page.click(td(0, 1)); await wait(200);
  await page.click('.vb[data-v="ficha"]'); await wait(500);
  const sn = await page.evaluate(() => document.getElementById('snackbar').textContent);
  check('otra acción: aviso «quedó sin guardar» con Retomar', /quedó sin guardar/.test(sn) && /Retomar/.test(sn), sn);
  check('…sin franja', !(await bar()));
  await page.evaluate(() => { const b = document.querySelector('#snackbar button'); if (b) b.click(); }); await wait(600);
  check('Retomar: de nuevo en C6 con la fórmula', (await hoja()) === 'Hoja1' && (await fx()) === '=Hoja2!B1', `${await hoja()} ${await fx()}`);
  await page.keyboard.press('Enter'); await wait(400);
  check('…guardada (C6 = 10)', (await txt(5, 2)) === '10');

  // 6) Donde no va una referencia (=A1): tocar otra hoja hace lo de siempre
  await type('C7', '=A1');
  await tabH('Hoja2'); await wait(600);
  check('«=A1» + otra hoja: se guarda y cambia de hoja (como antes)', (await hoja()) === 'Hoja2' && !(await bar()));
  await tabH('Hoja1'); await wait(400);
  check('…C7 = 5', (await txt(6, 2)) === '5');

  // 7) Otra planilla
  await noSnack();
  await page.click('#filebar .fl-add'); await wait(300);
  await page.$eval('#dialog input', (x) => { x.value = 'Ventas 2026'; }); await okDialog(); await wait(600);
  if (await page.$eval('.vb.on', (x) => x.dataset.v) !== 'tabla') { await page.click('.vb[data-v="tabla"]'); await wait(300); }
  await put('A1', '100'); await put('A2', '50');
  await page.click('.vb[data-v="reporte"]'); await wait(300); // la otra planilla queda en Reporte: para elegir se ve la Grilla
  await tabF(p1); await wait(600);
  if ((await hoja()) !== 'Hoja1') { await tabH('Hoja1'); await wait(400); }
  await type('D1', '=SUMA(');
  await tabF('Ventas 2026'); await wait(800);
  check('tocar otra planilla con «=SUMA(»: se pasa a «Ventas 2026»', (await planilla()) === 'Ventas 2026');
  check('…en la Grilla (aunque esté en Reporte)', await page.evaluate(() => !document.getElementById('grid-wrap').hidden));
  const b2 = await bar();
  check('franja con la planilla de origen', !!b2 && new RegExp(`de «${p1}»`).test(b2), b2);
  check('la planilla de origen marcada en la tira', await page.evaluate(() => document.querySelector('#filebar .fl.xr-o')?.textContent.replace(/^⮐ /, '')) === p1);
  await page.hover(td(0, 0)); await page.mouse.down(); await page.hover(td(1, 0)); await page.mouse.up(); await wait(250);
  check('rango de la otra planilla: \'[Ventas 2026]Hoja1\'!A1:A2', (await fx()) === "=SUMA('[Ventas 2026]Hoja1'!A1:A2", await fx());
  await shot('2-otra-planilla');
  await page.keyboard.type(')'); await page.keyboard.press('Enter'); await wait(900);
  check('Enter: vuelve a la planilla de origen', (await planilla()) === p1 && (await hoja()) === 'Hoja1');
  check('…D1 = 150', (await txt(0, 3)) === '150', await txt(0, 3));
  f = await fileNamed('Ventas 2026');
  check('«Ventas 2026» sigue en Reporte (no cambió su vista)', f.view === 'reporte', f.view);
  // Cambia la otra planilla → se pone al día
  await tabF('Ventas 2026'); await wait(700);
  await page.click('.vb[data-v="tabla"]'); await wait(300);
  await put('A1', '200');
  await tabF(p1); await wait(900);
  check('cambio en la otra planilla: D1 = 250', (await txt(0, 3)) === '250', await txt(0, 3));
  // Escrita a mano, con otra planilla que no está
  await put('D2', "='[No existe]Hoja1'!A1");
  check('planilla que no está: #¡REF!', (await txt(1, 3)) === '#¡REF!');
  await put('D3', '=[Ventas 2026]Hoja1!A2*2');
  check('sin comillas también: D3 = 100', (await txt(2, 3)) === '100', await txt(2, 3));
  // Al recargar (lee la otra planilla de lo guardado)
  await page.reload({ waitUntil: 'networkidle0' }); await wait(1500);
  check('al recargar: D1 = 250', (await txt(0, 3)) === '250', await txt(0, 3));
  await shot('3-recargar');
  check('sin errores de la página', !errs.length, errs.join(' | '));
}

// ---------- Celular (toques) ----------
{
  const { page, errs } = await abrir(true);
  const shot = (n) => page.screenshot({ path: `${SHOTS}/m42-${n}.png` });
  const noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
  const fx = () => page.$eval('#formula', (x) => x.value);
  const hoja = () => page.$eval('#hojabar .hj.on', (x) => x.textContent.replace(/^⮐ /, ''));
  const txt = (r, c) => page.$eval(td(r, c), (x) => x.textContent);
  await page.tap('.vb[data-v="tabla"]'); await wait(300);
  await page.tap(td(0, 0)); await wait(200); await page.tap(td(0, 0)); await wait(300);
  await page.keyboard.type('8'); await page.tap('#ed-ok'); await wait(300);
  await noSnack();
  await page.tap('#hojabar [data-act="add"]'); await wait(500); await noSnack();
  await page.tap(td(0, 0)); await wait(200); await page.tap(td(0, 0)); await wait(300);
  await page.keyboard.type('=');
  await page.tap('#hojabar .hj:not(.on)'); await wait(600);
  check('celular: tocar Hoja1 con «=» → modo referencia', (await hoja()) === 'Hoja1' && await page.evaluate(() => !document.getElementById('xr-bar').hidden));
  await shot('4-celular-franja');
  await page.tap(td(0, 0)); await wait(300);
  check('celular: tocar A1 mete «Hoja1!A1»', (await fx()) === '=Hoja1!A1', await fx());
  check('…sin el clic que cambia la celda elegida', await page.$eval('#name-box', (x) => x.value) === 'A1');
  await page.tap('#xr-bar [data-x="save"]'); await wait(600);
  check('celular: ✓ vuelve a la Hoja2 con A1 = 8', (await hoja()) === 'Hoja2' && (await txt(0, 0)) === '8', `${await hoja()} ${await txt(0, 0)}`);
  await shot('5-celular-listo');
  check('celular: sin errores de la página', !errs.length, errs.join(' | '));
}

await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
process.exit(mal ? 1 : 0);
