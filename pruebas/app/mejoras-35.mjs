// Prueba en Chrome (celular de 360 px con toques por CDP y PC con mouse) de la v0.0.35: cálculos al pie de la Grilla
// (Suma, Recuento y Promedio por defecto; elegir otras; recordar o no), ordenar arrastrando las pestañas de hojas y de
// planillas (mouse; dedo: mantener y arrastrar; mantener y soltar = menú) y el Índice de planillas (pestaña, columnas,
// abrir, renombrar, columnas propias, buscar, ordenar y usar el orden en la tira, arrastrar filas, planilla con el
// índice, ocultar). Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (m35-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const cdp = await page.createCDPSession();
const shot = (n, p = page) => p.screenshot({ path: `${SHOTS}/m35-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t, p = page) => p.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const okDialog = (p = page) => p.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); });
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const snackTxt = (p = page) => p.$eval('#snack-text', (x) => x.textContent);
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(120);
}
const pie = (p = page) => p.$eval('#statbar', (x) => (x.hidden ? '(oculto)' : x.querySelector('#st-btn').textContent.trim()));
const center = (sel, p = page) => p.$eval(sel, (x) => { const b = x.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
const touch = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: pt.x, y: pt.y, id: 1 }] });
async function holdDrag(from, toPt, hold = 600) {
  await noSnack();
  const a = await center(from);
  await touch('touchStart', a); await wait(hold);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', { x: a.x + ((toPt.x - a.x) * i) / 8, y: a.y + ((toPt.y - a.y) * i) / 8 }); await wait(40); }
  await touch('touchEnd', toPt); await wait(400);
}
// El aviso de abajo tapa las pestañas de hojas: se lo saca antes de tocarlas
const noSnack = (p = page) => p.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
const hojas = (p = page) => p.$$eval('#hojabar .hj', (b) => b.map((x) => x.textContent).join(' | '));
const tira = (p = page) => p.$$eval('#filebar .fl', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}`).join(' | '));
async function nuevaPlanilla(n) {
  await page.tap('#filebar .fl-add'); await wait(300);
  await page.$eval('#dialog input', (x, n) => { x.value = n; }, n); await okDialog(); await wait(500);
}

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Cálculos al pie
check('pie visible en la Grilla (vacío: Σ)', await pie() === 'Σ', await pie());
await typeAt('A1', '5'); await typeAt('A2', '10,5'); await typeAt('A3', 'hola'); await typeAt('A4', '=A1+A2'); await typeAt('B1', '50%');
await setName('A1:A4'); await wait(100);
check('A1:A4: Suma, Recuento y Promedio', await pie() === 'Suma: 31,0Recuento: 4Promedio: 10,33Largo (total): 13', await pie());
await setName('A3'); await wait(100);
check('una celda de texto: solo el Largo (v0.1.1)', await pie() === 'Largo: 4', await pie());
await setName('A1'); await wait(100);
check('una celda con número: Suma 5 · Recuento 1 · Promedio 5', await pie() === 'Suma: 5Recuento: 1Promedio: 5Largo: 1', await pie());
await setName('A1:Z200'); await wait(100);
check('rango grande (con 50% = 0,5)', await pie() === 'Suma: 31,5Recuento: 5Promedio: 7,88Largo (total): 16', await pie());
await shot('1-pie');
await page.tap('#st-btn'); await wait(250);
check('tocar el pie: elegir cálculos', await page.$eval('#dialog-title', (x) => x.textContent) === 'Cálculos al pie' && await page.$$eval('#dialog-body [data-st]', (x) => x.length) === 7);
await page.$eval('#dialog-body [data-st="promedio"]', (x) => x.click());
await page.$eval('#dialog-body [data-st="max"]', (x) => x.click());
await page.$eval('#dialog-body [data-st="min"]', (x) => x.click()); await wait(150);
check('cambia en vivo (sin Promedio, con Mín y Máx)', await pie() === 'Suma: 31,5Recuento: 5Mín: 0,5Máx: 15,5Largo (total): 16', await pie());
await shot('2-pie-elegir');
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
// Cambiar un valor recalcula el pie
await typeAt('A1', '6'); await setName('A1:A4'); await wait(100);
check('al cambiar A1 el pie se pone al día', await pie() === 'Suma: 33,0Recuento: 4Mín: 6,0Máx: 16,5Largo (total): 13', await pie());
await page.tap('.vb[data-v="reporte"]'); await wait(300);
check('fuera de la Grilla no hay pie', await pie() === '(oculto)');
await page.tap('.vb[data-v="tabla"]'); await wait(300);
await page.reload({ waitUntil: 'networkidle0' }); await wait(300);
await setName('A1:A4'); await wait(100);
check('recordado al volver a abrir', await pie() === 'Suma: 33,0Recuento: 4Mín: 6,0Máx: 16,5Largo (total): 13', await pie());
// Sin recordar: al volver a abrir, las de siempre
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(250);
check('Configuración: sección Cálculos al pie', await page.$eval('#dialog-body', (x) => /Cálculos al pie/.test(x.textContent) && !!x.querySelector('#aj-st [data-st-mem]') && !!x.querySelector('#aj-ix')));
await page.$eval('#aj-st [data-st-mem]', (x) => x.click()); await wait(100);
await page.evaluate(() => document.getElementById('scrim').click());
await page.reload({ waitUntil: 'networkidle0' }); await wait(300);
await setName('A1:A4'); await wait(100);
check('sin «Recordar»: vuelven Suma, Recuento y Promedio', await pie() === 'Suma: 33,0Recuento: 4Promedio: 11,0Largo (total): 13', await pie());
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(250);
await page.$eval('#aj-st [data-st-mem]', (x) => x.click()); await wait(100);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(100);

// 2) Hojas: arrastrar con el dedo (mantener y arrastrar)
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('#aj-hojas', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await page.tap('#hojabar .hj-add'); await wait(300); await page.tap('#hojabar .hj-add'); await wait(300);
check('tres hojas', await hojas() === 'Hoja1 | Hoja2 | Hoja3', await hojas());
const h1 = await center('#hojabar .hj[data-h]:first-child');
await holdDrag('#hojabar .hj:nth-child(3)', { x: h1.x - 20, y: h1.y });
check('dedo: Hoja3 arrastrada al principio', await hojas() === 'Hoja3 | Hoja1 | Hoja2', await hojas());
check('aviso con Deshacer', /movida/.test(await snackTxt()), await snackTxt());
check('sin menú abierto al soltar después de arrastrar', await page.$eval('#menu', (x) => x.hidden));
await shot('3-hojas');
await page.tap('#btn-undo'); await wait(300);
check('↶ vuelve el orden', await hojas() === 'Hoja1 | Hoja2 | Hoja3', await hojas());
// Deslizar sin mantener: no mueve
await noSnack(); const a2 = await center('#hojabar .hj:nth-child(2)');
await touch('touchStart', a2); await wait(60);
for (let i = 1; i <= 5; i++) { await touch('touchMove', { x: a2.x - i * 20, y: a2.y }); await wait(30); }
await touch('touchEnd', { x: a2.x - 100, y: a2.y }); await wait(300);
check('deslizar enseguida no mueve la pestaña', await hojas() === 'Hoja1 | Hoja2 | Hoja3', await hojas());
// Mantener y soltar sin mover: menú
await noSnack(); const a3 = await center('#hojabar .hj:nth-child(3)');
await touch('touchStart', a3); await wait(650); await touch('touchEnd', a3); await wait(300);
check('mantener y soltar: menú de la hoja', await page.$eval('#menu', (x) => !x.hidden) && /Hoja3/.test(await page.$eval('#menu-title', (x) => x.textContent)));
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await page.reload({ waitUntil: 'networkidle0' }); await wait(300);
const h3 = await center('#hojabar .hj:nth-child(3)');
await holdDrag('#hojabar .hj:nth-child(1)', { x: h3.x + 30, y: h3.y });
check('dedo: Hoja1 al final', await hojas() === 'Hoja2 | Hoja3 | Hoja1', await hojas());
await page.reload({ waitUntil: 'networkidle0' }); await wait(300);
check('orden de hojas guardado', await hojas() === 'Hoja2 | Hoja3 | Hoja1', await hojas());

// 3) Tira de planillas: arrastrar con el dedo y orden guardado
const nombre0 = await page.$eval('#file-title', (x) => x.textContent);
await nuevaPlanilla('Gastos'); await nuevaPlanilla('Ventas');
check('tira: Índice primero', await tira() === `Índice | ${nombre0} | Gastos | Ventas*`, await tira());
const g = await center('#filebar .fl[data-id]:nth-child(2)'); // la primera planilla (después del Índice)
await holdDrag('#filebar .fl[data-id]:nth-child(4)', { x: g.x - 25, y: g.y });
check('dedo: Ventas al principio de la tira', await tira() === `Índice | Ventas* | ${nombre0} | Gastos`, await tira());
check('el menú no se abrió', await page.$eval('#menu', (x) => x.hidden));
await shot('4-tira');
await page.reload({ waitUntil: 'networkidle0' }); await wait(400);
check('orden de la tira guardado', await tira() === `Índice | Ventas* | ${nombre0} | Gastos`, await tira());

// 4) Índice
await page.tap('#filebar .fl-ix'); await wait(500);
check('Índice abierto (la planilla escondida)', await page.$eval('#indice', (x) => !x.hidden) && await page.$eval('#grid-wrap', (x) => getComputedStyle(x).display === 'none') && await page.$eval('#viewbar', (x) => getComputedStyle(x).display === 'none'));
check('pestaña Índice resaltada', await tira() === `Índice* | Ventas | ${nombre0} | Gastos`, await tira());
const filas = () => page.$$eval('#ix-table tbody tr', (t) => t.map((r) => [...r.cells].slice(1, 8).map((c) => (c.querySelector('input') ? c.querySelector('input').value : c.textContent.trim())).join(' · ')));
let fs1 = await filas();
check('una fila por planilla, en el orden de la tira', fs1.length === 3 && fs1[0].startsWith('1 · Ventas') && fs1[1].startsWith(`2 · ${nombre0}`), fs1.join(' // '));
check('«3 Hojas» solo en la de tres hojas', / · 3 Hojas · /.test(fs1[1]) && !/Hojas/.test(fs1[0]), fs1[1]);
check('fechas de creación y modificación', /\d\d\/\d\d\/\d{4} \d\d:\d\d · \d\d\/\d\d\/\d{4} \d\d:\d\d · Este dispositivo/.test(fs1[0]), fs1[0]);
check('títulos del sistema y propios', (await page.$$eval('#ix-table thead th', (t) => t.map((x) => x.textContent).join('|'))).includes('N.º|Nombre|Vínculo|Hojas|Creación|Última modificación|Ubicación|Visibilidad|Descripción|Etiqueta'));
await shot('5-indice');
// Escribir en Descripción y Etiqueta
await page.tap('#ix-table tbody tr:nth-child(3) input[data-col="d"]'); await page.keyboard.type('Gastos del mes'); await page.keyboard.press('Enter'); await wait(150);
await page.tap('#ix-table tbody tr:nth-child(3) input[data-col="e"]'); await page.keyboard.type('Casa'); await page.keyboard.press('Enter'); await wait(150);
const ixd = await page.evaluate(() => JSON.parse(localStorage.getItem('planillas-indice')));
check('Descripción y Etiqueta guardadas', Object.values(ixd.v).some((u) => u.d === 'Gastos del mes' && u.e === 'Casa'), JSON.stringify(ixd.v));
// Renombrar desde el índice
await page.$eval('#ix-table tbody tr:nth-child(1) input[data-f="name"]', (x) => { x.focus(); x.select(); });
await page.keyboard.type('Ventas 2026'); await page.keyboard.press('Enter'); await wait(700);
check('renombrar desde el índice cambia la tira', (await tira()).includes('Ventas 2026'), await tira());
// Buscar
await page.type('#ix-q', 'casa'); await wait(200);
fs1 = await filas();
check('buscar «casa» (sin mayúsculas): solo Gastos', fs1.length === 1 && /Gastos/.test(fs1[0]), fs1.join(' // '));
await page.$eval('#ix-q', (x) => { x.value = ''; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(150);
// Columna propia
await page.tap('#ix-table .ix-addc'); await wait(200);
await page.$eval('#dialog input', (x) => { x.value = 'Prioridad'; }); await okDialog(); await wait(200);
check('columna propia agregada', (await page.$$eval('#ix-table thead th', (t) => t.map((x) => x.textContent))).includes('Prioridad'));
// Ordenar por nombre y pasarlo a la tira
await page.tap('#ix-table th[data-sort="name"]'); await wait(200);
fs1 = await filas();
check('ordenar por Nombre (solo la tabla)', /Gastos/.test(fs1[0]) && await page.$eval('#ix-orden', (x) => !x.hidden), fs1.map((x) => x.split(' · ')[1]).join(', '));
check('la tira no cambió todavía', (await tira()).startsWith('Índice* | Ventas 2026'), await tira());
await page.evaluate(() => document.querySelector('#ix-orden [data-act="usar"]').click()); await wait(300);
check('«Usar este orden en las pestañas»', (await tira()).startsWith('Índice* | Gastos'), await tira());
await shot('6-indice-orden');
// Abrir desde el índice
await page.evaluate(() => [...document.querySelectorAll('#ix-table tbody tr')].find((r) => /Gastos/.test(r.querySelector('input').value)).querySelector('.ix-open').click()); await wait(500);
check('Abrir ↗: abre la planilla y cierra el índice', await page.$eval('#indice', (x) => x.hidden) && await page.$eval('#file-title', (x) => x.textContent) === 'Gastos' && await page.$eval('#viewbar', (x) => getComputedStyle(x).display !== 'none'));
// ⋮ → Índice; Esc lo cierra (en la PC); crear planilla con el índice
await page.tap('#btn-file-menu'); await wait(200);
check('⋮ → Índice de planillas', await menuItem('Índice de planillas')); await wait(500);
check('abierto desde ⋮', await page.$eval('#indice', (x) => !x.hidden));
await page.tap('#ix-more'); await wait(200); await menuItem('Crear una planilla con el índice'); await wait(800);
const cel = await page.evaluate(async () => {
  const id = localStorage.getItem('planillas-ultimo');
  const db = await new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => ok(r.result); });
  return new Promise((ok) => { const q = db.transaction('files').objectStore('files').get(id); q.onsuccess = () => ok(q.result); });
});
check('planilla con el índice (copia editable)', /^Índice de planillas/.test(cel.name) && cel.cells.B1 === 'Nombre' && cel.cells.B2 === 'Gastos' && cel.cells.H2 === 'Gastos del mes' && cel.cells.J1 === 'Prioridad' && cel.cells.G1 === 'Visibilidad' && cel.cells.G2 === '–', JSON.stringify(cel.cells).slice(0, 200));
// Ocultar el índice
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('#aj-ix', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('índice oculto: sin pestaña', !(await page.$('#filebar .fl-ix')), await tira());
await page.tap('#btn-file-menu'); await wait(200);
check('índice oculto: sin ⋮ → Índice', !(await page.evaluate(() => [...document.querySelectorAll('#menu-items button')].some((b) => b.textContent.startsWith('Índice')))));
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('#aj-ix', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('índice visible otra vez', !!(await page.$('#filebar .fl-ix')), await tira());

// 5) PC con mouse: arrastrar pestañas de planillas y filas del índice
const pc = await ctx.newPage();
await pc.setViewport({ width: 1200, height: 800 });
await pc.setRequestInterception(true);
pc.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
pc.on('pageerror', (e) => errs.push(`PC: ${e.message}`));
await pc.goto(URL0, { waitUntil: 'networkidle0' }); await wait(400);
const t0 = (await tira(pc)).split(' | ').map((x) => x.replace('*', ''));
async function mouseDrag(p, fromSel, toPt) {
  const a = await center(fromSel, p);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  for (let i = 1; i <= 10; i++) { await p.mouse.move(a.x + ((toPt.x - a.x) * i) / 10, a.y + ((toPt.y - a.y) * i) / 10); await wait(20); }
  await p.mouse.up(); await wait(400);
}
const last = await center('#filebar .fl[data-id]:last-child', pc);
await mouseDrag(pc, '#filebar .fl[data-id]:nth-child(2)', { x: last.x + 40, y: last.y });
const t1 = (await tira(pc)).split(' | ').map((x) => x.replace('*', ''));
check('mouse: la primera planilla al final de la tira', t1[t1.length - 1] === t0[1] && t1[1] === t0[2], `${t0.join(',')} → ${t1.join(',')}`);
check('mouse: sin abrir la planilla al soltar', await pc.$eval('#menu', (x) => x.hidden));
await pc.click('#filebar .fl-ix'); await wait(500);
const r1 = await pc.$$eval('#ix-table tbody tr input[data-f="name"]', (x) => x.map((i) => i.value));
const dst = await center('#ix-table tbody tr:nth-child(1) td.ix-h', pc);
await mouseDrag(pc, '#ix-table tbody tr:last-child td.ix-h', { x: dst.x, y: dst.y - 8 });
const r2 = await pc.$$eval('#ix-table tbody tr input[data-f="name"]', (x) => x.map((i) => i.value));
check('mouse: fila del índice arrastrada arriba (y la tira igual)', r2[0] === r1[r1.length - 1] && (await tira(pc)).split(' | ')[1].replace('*', '') === r2[0], `${r1.join(',')} → ${r2.join(',')}`);
await shot('7-pc-indice', pc);
await pc.keyboard.press('Escape'); await wait(300);
check('Esc cierra el índice', await pc.$eval('#indice', (x) => x.hidden));
// Pie en la PC con Mayús + flechas
await pc.click('.vb[data-v="tabla"]'); await wait(300);
check('PC: pie visible', !(await pie(pc)).startsWith('(oculto)'), await pie(pc));
await shot('8-pc-pie', pc);

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
await browser.close();
