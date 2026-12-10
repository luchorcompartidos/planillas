// Prueba en Chrome de la v0.2.4: (1) confirmar lo escrito en una celda con ✓ (salir de otra forma pregunta Confirmar o
// Cancelar; las vacías se guardan como antes; Enter de la PC confirma; ✕ cancela; botones al lado de la celda sin barra
// de fórmula; en el celular ✓ guarda) y (2) reordenar registros y columnas del Reporte arrastrando
// (con el mouse y con el dedo), cambiando también la Grilla (fórmulas que siguen) o solo el Reporte (Configurar vista).
// Antes: bash pruebas/app/armar.sh. Capturas: m41-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };

// ---------- PC ----------
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1200, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n, p = page) => p.screenshot({ path: `${SHOTS}/m41-${n}.png` });
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const setName = async (v, p = page) => { await p.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const noSnack = (p = page) => p.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
const dlg = (p = page) => p.evaluate(() => (document.getElementById('dialog').hidden ? null : document.getElementById('dialog').textContent));
const dlgBtn = (t, p = page) => p.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent === t); if (!b) return false; b.click(); return true; }, t);
const editA1 = async () => { await page.click(td(0, 0)); await wait(250); await page.click(td(0, 0)); await wait(250); };
const stored = (p = page) => p.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result); }; }));
const cellsNow = async (p = page) => { await wait(900); const f = (await stored(p)).sort((a, b) => b.updated - a.updated)[0]; return f; };
async function put(refName, text) { await setName(refName); await page.focus('#grid-wrap'); await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(150); }

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.click('.vb[data-v="tabla"]'); await wait(300);

// 1) Celda vacía: Enter y tocar fuera guardan como siempre
await put('A1', 'hola');
await setName('B1'); await page.focus('#grid-wrap'); await page.keyboard.type('vacía antes');
check('escribiendo: se ven ✓ y ✕ en la barra de fórmula', await page.$eval('#ed-acts', (x) => !x.hidden && x.parentElement.id === 'formula-bar'));
await page.click(td(5, 5)); await wait(300);
check('celda vacía + tocar fuera: se guarda sin preguntar', !(await dlg()) && (await page.$eval(td(0, 1), (x) => x.textContent)) === 'vacía antes');
check('✓ y ✕ se esconden al terminar', await page.$eval('#ed-acts', (x) => x.hidden));

// 2) Celda con contenido: tocar fuera pregunta
await editA1();
await page.keyboard.type(' mundo');
await page.click(td(6, 3)); await wait(400);
const d1 = await dlg();
check('con contenido + tocar fuera: pregunta Confirmar/Cancelar', !!d1 && /Guardar el cambio en A1/.test(d1) && /Confirmar/.test(d1), d1);
check('…mientras tanto la celda muestra lo de antes', (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola');
await shot('1-pregunta');
await dlgBtn('Cancelar'); await wait(300);
check('Cancelar: queda lo de antes', (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola');
await editA1();
await page.keyboard.type(' mundo');
await page.click(td(6, 3)); await wait(400);
await dlgBtn('Confirmar'); await wait(400);
check('Confirmar: se guarda en A1', (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola mundo');
await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await wait(300);
check('…y se deshace con Ctrl+Z', (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola');

// 3) ✓ y ✕
await editA1();
await page.keyboard.type('!');
await page.click('#ed-ok'); await wait(300);
check('✓ guarda sin preguntar', !(await dlg()) && (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola!');
await editA1();
await page.keyboard.type('???');
await page.click('#ed-no'); await wait(300);
check('✕ cancela', !(await dlg()) && (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola!');
// Enter de la PC confirma
await editA1();
await page.keyboard.type('1'); await page.keyboard.press('Enter'); await wait(300);
check('Enter (PC) confirma', !(await dlg()) && (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola!1');
// Botón de la barra (fuera de la celda) también pregunta
await editA1();
await page.keyboard.type('2');
await page.click('.vb[data-v="ficha"]'); await wait(500);
check('tocar otra vista con un cambio sin confirmar: pregunta', /Guardar el cambio en A1/.test(await dlg() || ''));
await dlgBtn('Confirmar'); await wait(400);
await page.click('.vb[data-v="tabla"]'); await wait(400);
check('…Confirmar lo guarda igual', (await page.$eval(td(0, 0), (x) => x.textContent)) === 'hola!12');
// Sin barra de fórmula: los botones van al lado de la celda
await page.evaluate(() => { localStorage.setItem('planillas-areas', JSON.stringify({ formula: 0 })); });
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);
await editA1();
const fl = await page.$eval('#ed-acts', (x) => [x.hidden, x.classList.contains('flota'), x.parentElement.id]);
check('sin barra de fórmula: ✓ ✕ flotan al lado de la celda', !fl[0] && fl[1] && fl[2] === 'grid-wrap', fl.join(','));
await shot('2-flota');
await page.keyboard.press('Escape'); await wait(200);
await page.evaluate(() => { localStorage.removeItem('planillas-areas'); });
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);

// ---------- 4) Reporte: datos ----------
const rows = [['Nombre', 'Edad', 'Ciudad', 'Doble'], ['Ana', '30', 'Rosario', '=B2*2'], ['Beto', '40', 'Salta', '=B3*2'], ['Ceci', '50', 'Jujuy', '=B4*2'], ['Dani', '60', 'Tandil', '=B5*2']];
await page.click(td(0, 0)); await page.keyboard.press('Delete'); await wait(200); await page.keyboard.press('Enter').catch(() => {}); await wait(200);
for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) await put(`${'ABCD'[c]}${r + 1}`, rows[r][c]);
await put('F1', '=B5');
await page.click('.vb[data-v="reporte"]'); await wait(500);
const repNames = () => page.$$eval('#rep-table tbody tr[data-r]', (t) => t.map((x) => x.querySelector('td[data-c="0"]').textContent).join(','));
const repHeads = () => page.$$eval('#rep-table thead th[data-c]', (t) => t.map((x) => x.textContent.replace(/[▲▼↕]/g, '').trim()).join(','));
check('Reporte inicial', (await repNames()) === 'Ana,Beto,Ceci,Dani', await repNames());
async function mouseDrag(from, to, after = false) {
  const a = await page.$eval(from, (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  const b = await page.$eval(to, (x, after) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2 + (x.tagName === 'TH' ? (after ? r.width / 3 : -r.width / 3) : 0), r.top + r.height / 2 + (x.tagName === 'TR' ? (after ? r.height / 3 : -r.height / 3) : 0)]; }, after);
  await page.mouse.move(a[0], a[1]); await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8); await wait(30); }
  await wait(100);
  await page.mouse.up(); await wait(500);
}
// Dani (fila 5) arriba de Ana: con la Grilla
await mouseDrag('#rep-table tbody tr[data-r="4"]', '#rep-table tbody tr[data-r="1"]');
check('arrastrar un registro con el mouse: cambia el Reporte', (await repNames()) === 'Dani,Ana,Beto,Ceci', await repNames());
await shot('3-reporte-filas');
let f = await cellsNow();
check('…y la Grilla (Dani en la fila 2)', f.cells.A2 === 'Dani' && f.cells.A3 === 'Ana', `${f.cells.A2},${f.cells.A3}`);
check('…las fórmulas siguen a lo movido (D2 = B2*2; F1 = B2)', f.cells.D2 === '=B2*2' && f.cells.D5 === '=B5*2' && f.cells.F1 === '=B2', `${f.cells.D2} ${f.cells.D5} ${f.cells.F1}`);
check('…sin orden propio del Reporte', !(f.vista && f.vista.filas));
// Columna Ciudad antes de Nombre (con la Grilla)
await mouseDrag('#rep-table thead th[data-c="2"]', '#rep-table thead th[data-c="0"]');
check('arrastrar un título: cambia las columnas del Reporte', (await repHeads()).startsWith('Ciudad,Nombre,Edad'), await repHeads());
f = await cellsNow();
check('…y la Grilla (Ciudad en la columna A)', f.cells.A1 === 'Ciudad' && f.cells.B1 === 'Nombre' && f.cells.C1 === 'Edad', `${f.cells.A1},${f.cells.B1},${f.cells.C1}`);
check('…fórmulas corridas (D2 = C2*2)', f.cells.D2 === '=C2*2' && f.cells.F1 === '=C2', `${f.cells.D2} ${f.cells.F1}`);
// Deshacer
await page.evaluate(() => document.querySelector('#snack-btn').click()); await wait(500);
f = await cellsNow();
check('Deshacer (del aviso) vuelve la columna', f.cells.A1 === 'Nombre' && f.cells.C1 === 'Ciudad', `${f.cells.A1},${f.cells.C1}`);
// Configurar vista: apagar «Cambiar también la Grilla»
const openCfg = async () => { await page.evaluate(() => { const b = document.querySelector('#rep-config, [data-act="vista"], #btn-vista-cfg'); if (b) b.click(); }); await wait(300); };
const cfgOpened = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /Vista/.test(x.textContent) && x.offsetParent && x.closest('#reporte, .rep-bar, #viewbar'));
  if (b) { b.click(); return b.textContent; } return null;
});
await wait(400);
let chk = await page.$('#cfg-body input[data-k="arrGrilla"]');
if (!chk) { await openCfg(); chk = await page.$('#cfg-body input[data-k="arrGrilla"]'); }
check('Configurar vista: opción «Cambiar también la Grilla», activada', !!chk && await page.$eval('#cfg-body input[data-k="arrGrilla"]', (x) => x.checked), cfgOpened || '');
await page.$eval('#cfg-body input[data-k="arrGrilla"]', (x) => { x.checked = false; x.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(300);
await shot('4-config');
await page.evaluate(() => { document.getElementById('config').hidden = true; }); await wait(200);
// Solo el Reporte: Beto al final
const before = await repNames();
await mouseDrag('#rep-table tbody tr[data-r="3"]', '#rep-table tbody tr[data-r="4"]', true);
const r1 = await repNames();
f = await cellsNow();
check('apagada: arrastrar cambia el Reporte', r1 === 'Dani,Ana,Ceci,Beto', `${before} → ${r1}`);
check('…pero no la Grilla', f.cells.A2 === 'Dani' && f.cells.A3 === 'Ana' && f.cells.A4 === 'Beto' && f.cells.A5 === 'Ceci', ['A2', 'A3', 'A4', 'A5'].map((k) => f.cells[k]).join(','));
check('…y se guarda en la vista (filas)', JSON.stringify(f.vista.filas) === '[1,2,4,3]', JSON.stringify(f.vista && f.vista.filas));
await mouseDrag('#rep-table thead th[data-c="3"]', '#rep-table thead th[data-c="0"]');
f = await cellsNow();
check('apagada: columna solo en el Reporte', (await repHeads()).startsWith('Doble,Nombre') && f.cells.A1 === 'Nombre', await repHeads());
// Insertar una fila en la Grilla: el orden del Reporte la sigue
await page.click('.vb[data-v="tabla"]'); await wait(300);
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(400);
await page.click('.vb[data-v="reporte"]'); await wait(400);
check('al recargar sigue el orden del Reporte', (await repNames()).endsWith('Dani,Ana,Ceci,Beto') || (await repNames()) === 'Dani,Ana,Ceci,Beto', await repNames());
// Ordenado por columna: pide quitar el orden
await page.click('#rep-table thead th[data-c="1"]'); await wait(400);
await mouseDrag('#rep-table tbody tr[data-r="3"]', '#rep-table tbody tr[data-r="1"]');
check('ordenado: arrastrar pide quitar el orden', /ordenado/.test(await dlg() || ''), await dlg());
await dlgBtn('Quitar el orden'); await wait(400);
check('…Quitar el orden vuelve al orden propio', (await repNames()) === 'Dani,Ana,Ceci,Beto', await repNames());
// Volver al orden de la Grilla
await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Vista/.test(x.textContent) && x.offsetParent && x.closest('#reporte, .rep-bar, #viewbar')); if (b) b.click(); }); await wait(400);
const okReset = await page.evaluate(() => { const b = document.querySelector('#cfg-body [data-ordengrilla]'); if (!b) return 'no'; if (b.disabled) return 'off'; b.click(); return 'ok'; });
await wait(400);
check('«Volver al orden de la Grilla»', okReset === 'ok' && ((await repNames()) === 'Dani,Ana,Beto,Ceci' && (await repHeads()).startsWith('Nombre')), `${okReset} ${await repNames()} ${await repHeads()}`);
check('sin errores en la página (PC)', !errs.length, errs.join(' | '));

// ---------- 5) Celular: Enter = renglón, ✓ guarda; arrastrar con el dedo ----------
const ctx2 = await browser.createBrowserContext();
const m = await ctx2.newPage();
await m.setViewport({ width: 360, height: 740, hasTouch: true, isMobile: true });
await m.setRequestInterception(true);
m.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs2 = []; m.on('pageerror', (e) => errs2.push(e.message));
await m.goto(URL0, { waitUntil: 'networkidle0' }); await m.waitForSelector('.vb.on');
await m.tap('.vb[data-v="tabla"]'); await wait(300);
const mtd = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const data = [['Título', 'N'], ['uno', '1'], ['dos', '2'], ['tres', '3']];
for (let r = 0; r < data.length; r++) for (let c = 0; c < 2; c++) {
  await m.tap(mtd(r, c)); await wait(120); await m.tap(mtd(r, c)); await wait(200);
  await m.keyboard.type(data[r][c]); await m.tap('#ed-ok'); await wait(200);
}
check('celular: ✓ guarda (celdas vacías)', (await m.$eval(mtd(3, 0), (x) => x.textContent)) === 'tres');
await m.tap(mtd(1, 0)); await wait(150); await m.tap(mtd(1, 0)); await wait(300);
await m.keyboard.type(' más'); await wait(150);
check('celular: escribiendo en una celda con algo', await m.evaluate(() => document.getElementById('cell-ed').value === 'uno más'));
await m.tap(mtd(6, 1)); await wait(500);
check('celular: tocar otra celda pregunta', /Guardar el cambio en A2/.test(await dlg(m) || ''));
await shot('5-celular-pregunta', m);
await dlgBtn('Confirmar', m); await wait(400);
check('…Confirmar guarda', (await m.$eval(mtd(1, 0), (x) => x.textContent)) === 'uno más');
await m.tap('.vb[data-v="reporte"]'); await wait(500);
const mNames = () => m.$$eval('#rep-table tbody tr[data-r]', (t) => t.map((x) => x.querySelector('td').textContent).join(','));
const cdp = await m.createCDPSession();
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const ctr = (s) => m.$eval(s, (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; });
let a = await ctr('#rep-table tbody tr[data-r="3"] td'); let b = await ctr('#rep-table tbody tr[data-r="1"] td');
await touch('touchStart', a[0], a[1]); await wait(650);
for (let i = 1; i <= 8; i++) { await touch('touchMove', a[0], a[1] + (b[1] - b[2] / 3 - a[1]) * i / 8); await wait(40); }
await shot('6-celular-arrastre', m);
await touch('touchEnd'); await wait(600);
check('celular: mantener apretado y arrastrar mueve el registro', (await mNames()) === 'tres,uno más,dos', await mNames());
// Deslizar enseguida no mueve
a = await ctr('#rep-table tbody tr[data-r="1"] td');
await touch('touchStart', a[0], a[1]); await wait(50);
for (let i = 1; i <= 5; i++) { await touch('touchMove', a[0], a[1] + 12 * i); await wait(20); }
await touch('touchEnd'); await wait(500);
check('celular: deslizar enseguida no mueve nada', (await mNames()) === 'tres,uno más,dos', await mNames());
// Mantener apretado y soltar sin mover: cambiar el valor (como antes)
a = await ctr('#rep-table tbody tr[data-r="2"] td');
await touch('touchStart', a[0], a[1]); await wait(700); await touch('touchEnd'); await wait(500);
check('celular: mantener y soltar sin mover abre «cambiar el valor» (como antes)', !!(await dlg(m)), await dlg(m));
check('sin errores en la página (celular)', !errs2.length, errs2.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
