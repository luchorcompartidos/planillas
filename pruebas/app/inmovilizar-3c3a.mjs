// Prueba en Chrome (celular de 360 px con toques) del paso 9, parte 3c-3a (v0.0.26): Inmovilizar del Reporte
// independiente del de la Grilla (Configurar vista → Inmovilizar: encabezado fijo, columnas fijas, filas fijas; y
// mantener apretado un título) y el candado de la barra de vistas (Movilizar / Volver a inmovilizar, solo en esta
// pantalla; si se movilizó desde el menú, vuelve a la última configuración). También: recargar (sigue igual), la Ficha
// sin candado, Deshacer, y que la configuración no cambie al usar el candado.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (3c3a-*.png).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
let csv = 'Cliente;Zona;Importe;Fecha;Código;Notas;Vendedor;Estado\r\n';
for (let i = 1; i <= 40; i++) csv += `Cliente número ${i};Zona ${i % 4};${i * 10};0${(i % 9) + 1}/03/2026;C-${i};Nota bastante larga ${i};Vendedor ${i % 3};${i % 2 ? 'Abierto' : 'Cerrado'}\r\n`;
writeFileSync('/tmp/3c3a.csv', csv);

const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/3c3a-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)).click(), t);
const menuHas = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).filter((x) => x.startsWith(t)), t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const setSel = async (sel, v) => { await page.$eval(`#cfg-body ${sel}`, (s, v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, String(v)); await wait(200); };
const setChk = async (sel, on) => { await page.$eval(`#cfg-body ${sel}`, (i, on) => { i.checked = on; i.dispatchEvent(new Event('change', { bubbles: true })); }, on); await wait(200); };
const snackTxt = () => page.$eval('#snack-text', (x) => x.textContent);
const snackUndo = () => page.evaluate(() => document.getElementById('snack-btn').click());
const lock = () => page.$eval('#btn-inmov', (b) => ({ off: b.classList.contains('off'), libre: b.classList.contains('libre'), lbl: b.getAttribute('aria-label') }));
const vb = async (v) => { await page.tap(`.vb[data-v="${v}"]`); await wait(300); };
const file = async () => { await wait(450); return page.evaluate(async () => {
  const db = await new Promise((ok) => { const q = indexedDB.open('planillas'); q.onsuccess = () => ok(q.result); });
  const all = await new Promise((ok) => { const q = db.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); });
  const f = all.find((x) => x.id === localStorage.getItem('planillas-ultimo'));
  return { frz: f.frz || null, vfrz: (f.vista && f.vista.frz) || null, fijar: f.vista ? f.vista.fijarPrimera : undefined };
}); };
const rep = () => page.evaluate(() => {
  const sc = document.getElementById('rep-scroll').getBoundingClientRect();
  const th = document.querySelector('#rep-table thead th');
  const tr2 = document.querySelector('#rep-table tbody tr:nth-child(2) td:last-child');
  return {
    fi: document.querySelectorAll('#rep-table tbody tr:first-child td[data-fi]').length,
    thPos: getComputedStyle(th).position, thTop: Math.round(th.getBoundingClientRect().top - sc.top),
    col0: Math.round(document.querySelector('#rep-table tbody tr:nth-child(5) td').getBoundingClientRect().left - sc.left),
    col1: Math.round(document.querySelector('#rep-table tbody tr:nth-child(5) td:nth-child(2)').getBoundingClientRect().left - sc.left),
    row2: Math.round(tr2.getBoundingClientRect().top - sc.top), sinE: document.getElementById('rep-table').classList.contains('sin-fz-e'),
  };
});
const scrollRep = (x, y) => page.evaluate((x, y) => { const s = document.getElementById('rep-scroll'); s.scrollLeft = x; s.scrollTop = y; }, x, y);

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('#btn-file-menu'); await page.waitForSelector('#menu:not([hidden])');
const [chooser] = await Promise.all([page.waitForFileChooser(), menuItem('Importar')]);
await chooser.accept(['/tmp/3c3a.csv']);
await page.waitForSelector('#rep-table tbody tr'); await wait(500);

// 1. Reporte de siempre: encabezado y primera columna fijos; candado cerrado
let r = await rep();
check('Reporte: encabezado fijo y primera columna fija (como antes)', r.thPos === 'sticky' && r.fi === 1 && !r.sinE, JSON.stringify(r));
let L = await lock();
check('candado visible y cerrado (Movilizar)', !L.off && !L.libre && /^Movilizar el Reporte/.test(L.lbl), JSON.stringify(L));
await scrollRep(400, 300); await wait(150);
r = await rep();
check('al desplazar: encabezado arriba y primera columna a la izquierda', r.thTop === 0 && r.col0 === 0, JSON.stringify(r));

// 2. Grilla: inmovilizar la primera fila; el Reporte no cambia
await vb('tabla');
L = await lock();
check('Grilla sin inmovilizar: sin candado', L.off, JSON.stringify(L));
await setName('A1'); await page.tap('#btn-more'); await wait(200);
await menuItem('Inmovilizar la primera fila'); await wait(300);
let f = await file();
check('Grilla: frz = fila 1', f.frz && f.frz.r === 1 && f.frz.c === 0, JSON.stringify(f));
L = await lock();
check('Grilla: candado cerrado', !L.off && !L.libre && /^Movilizar filas y columnas/.test(L.lbl), JSON.stringify(L));
await vb('reporte');
r = await rep();
check('Reporte sigue con lo suyo (no tomó lo de la Grilla)', r.fi === 1 && !r.sinE && f.vfrz === null, JSON.stringify({ r, f }));

// 3. Configurar vista → Inmovilizar: 2 columnas y 2 filas
await page.tap('#rep-cfg'); await wait(300);
check('Configurar vista tiene «Inmovilizar» y ya no «Primera columna fija»', await page.evaluate(() => [...document.querySelectorAll('#cfg-body h3')].some((h) => h.textContent === 'Inmovilizar') && !document.querySelector('#cfg-body [data-k="fijarPrimera"]')));
await setSel('select[data-frz="c"]', 2);
await setSel('select[data-frz="r"]', 2);
f = await file();
check('vista.frz = { r: 2, c: 2 } y la Grilla sigue con la fila 1', f.vfrz && f.vfrz.r === 2 && f.vfrz.c === 2 && f.frz.r === 1 && f.frz.c === 0, JSON.stringify(f));
await page.tap('#cfg-close').catch(() => page.evaluate(() => document.getElementById('config').hidden = true)); await wait(200);
await page.evaluate(() => { document.getElementById('config').hidden = true; });
await scrollRep(600, 500); await wait(200);
r = await rep();
const w0 = await page.$eval('#rep-table thead th[data-fi="0"]', (t) => Math.round(t.offsetWidth));
const hh = await page.$eval('#rep-table thead', (t) => Math.round(t.offsetHeight));
check('2 columnas fijas: la segunda queda al lado de la primera', r.fi === 2 && r.col0 === 0 && Math.abs(r.col1 - w0) <= 1, JSON.stringify({ r, w0 }));
check('2 filas fijas: la segunda queda debajo de la primera, bajo el encabezado', r.row2 > hh && r.row2 < hh + 80, JSON.stringify({ r, hh }));
await shot('1-reporte-2y2');

// 4. Candado en el Reporte: movilizar solo en esta pantalla y volver
await page.tap('#btn-inmov'); await wait(300);
r = await rep(); L = await lock(); f = await file();
check('candado: movilizado (sin columnas fijas ni encabezado fijo)', r.fi === 0 && r.sinE && L.libre && /Volver a inmovilizar/.test(L.lbl), JSON.stringify({ r, L }));
check('candado: la configuración no cambió', f.vfrz && f.vfrz.r === 2 && f.vfrz.c === 2, JSON.stringify(f));
check('candado: aviso', /solo|esta pantalla/.test(await snackTxt()), await snackTxt());
check('guardado en planillas-inmov (r.off)', await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('planillas-inmov')) || {}).some((x) => x.r && x.r.off)));
await shot('2-reporte-movilizado');
// Recargar: sigue movilizado (es de este dispositivo)
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('#rep-table tbody tr'); await wait(400);
r = await rep(); L = await lock();
check('al recargar sigue movilizado en esta pantalla', r.fi === 0 && L.libre, JSON.stringify({ r, L }));
await page.tap('#btn-inmov'); await wait(300);
r = await rep(); L = await lock();
check('Volver a inmovilizar: 2 columnas y 2 filas otra vez', r.fi === 2 && !r.sinE && !L.libre, JSON.stringify({ r, L }));
check('aviso «Inmovilizado de nuevo»', /Inmovilizado de nuevo: encabezado, las primeras 2 filas y las primeras 2 columnas/.test(await snackTxt()), await snackTxt());

// 5. Mantener apretado un título: menú del Reporte; Movilizar todo → candado vuelve a la última
await page.evaluate(() => { const th = document.querySelector('#rep-table thead th[data-c="2"]'); th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await wait(250);
const ops = await menuHas('Inmovilizar hasta');
check('menú del título: «Inmovilizar hasta Importe (3 columnas)»', ops.length === 1 && /Importe \(3 columnas\)/.test(ops[0]), ops.join(' | '));
await menuItem('Movilizar todo el Reporte'); await wait(300);
f = await file(); r = await rep(); L = await lock();
check('Movilizar todo: vista.frz = { e: false }', f.vfrz && f.vfrz.e === false && !f.vfrz.r && !f.vfrz.c && f.fijar === false, JSON.stringify(f));
check('candado abierto (volver a la última)', r.fi === 0 && r.sinE && L.libre && !L.off, JSON.stringify({ r, L }));
await page.tap('#btn-inmov'); await wait(300);
f = await file(); r = await rep();
check('candado: vuelve a la última (2 y 2)', f.vfrz && f.vfrz.r === 2 && f.vfrz.c === 2 && f.vfrz.e !== false && r.fi === 2, JSON.stringify({ f, r }));
await snackUndo(); await wait(300);
f = await file();
check('Deshacer: vuelve a «Movilizar todo»', f.vfrz && f.vfrz.e === false, JSON.stringify(f));
await page.evaluate(() => { const th = document.querySelector('#rep-table thead th[data-c="0"]'); th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await wait(250);
await menuItem('Encabezado y primera columna'); await wait(300);
f = await file();
check('«como al principio»: sin vista.frz y fijarPrimera automático', f.vfrz === null && f.fijar === undefined, JSON.stringify(f));
await page.evaluate(() => { const th = document.querySelector('#rep-table thead th[data-c="1"]'); th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await wait(250);
await menuItem('Inmovilizar hasta'); await wait(300);
f = await file(); r = await rep();
check('«Inmovilizar hasta Zona»: 2 columnas', f.vfrz && f.vfrz.c === 2 && r.fi === 2, JSON.stringify({ f, r }));

// 6. Ficha: sin candado
await vb('ficha');
check('Ficha: sin candado', (await lock()).off);

// 7. Grilla: candado (solo esta pantalla), Movilizar del menú y volver a la última
await vb('tabla');
await page.tap('#btn-inmov'); await wait(300);
f = await file(); L = await lock();
const fz = await page.$eval('#fz-css', (s) => s.textContent);
check('Grilla: candado moviliza (sin #fz-css) sin cambiar sheet.frz', fz === '' && f.frz.r === 1 && L.libre, JSON.stringify({ fz: fz.length, f, L }));
await vb('reporte');
r = await rep();
check('el candado de la Grilla no toca el Reporte', r.fi === 2 && !(await lock()).libre, JSON.stringify(r));
await vb('tabla');
await page.tap('#btn-inmov'); await wait(300);
check('Grilla: volver a inmovilizar', (await page.$eval('#fz-css', (s) => s.textContent)).length > 0 && !(await lock()).libre);
await setName('A1'); await page.tap('#btn-more'); await wait(200);
await menuItem('Movilizar filas y columnas'); await wait(300);
f = await file(); L = await lock();
check('Movilizar del menú: frz 0 y candado abierto', f.frz.r === 0 && f.frz.c === 0 && L.libre && !L.off, JSON.stringify({ f, L }));
await page.tap('#btn-inmov'); await wait(300);
f = await file();
check('candado: vuelve a la fila 1 (con Deshacer en el aviso)', f.frz.r === 1 && f.frz.c === 0 && /Inmovilizado: fila 1/.test(await snackTxt()), JSON.stringify(f));
await shot('3-grilla');

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `${mal} MAL` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
