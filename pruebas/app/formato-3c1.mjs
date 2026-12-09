// Prueba en Chrome (celular de 360 px con toques) de la Etapa 3c-1 (v0.0.24): bordes (todos, exterior con otra línea y
// color, ninguno, Deshacer), fuente y tamaño de letra, y tipos de columna de la Ficha (número, fecha con calendario,
// Sí/No, lista de opciones; aviso; el tipo sigue a su columna al insertar; se guarda al recargar; menú de la columna).
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (f3-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/f3-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const menuHas = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).filter((x) => x.includes(t)), t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const css = (sel, prop) => page.$eval(sel, (el, p) => getComputedStyle(el)[p], prop);
const tapSel = async (sel) => { await page.tap(sel); await wait(200); };
const fmtBtn = async (f, v) => { await page.$eval(`#menu-items [data-f="${f}"][data-v="${v}"]`, (b) => b.click()); await wait(200); };
const cellTxt = (r, c) => page.$eval(td(r, c), (x) => x.textContent);
async function typeAt(refName, text) {
  await setName(refName);
  await page.$eval('#formula', (x) => x.focus()); await wait(120);
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(100);
}
const toGrid = async () => { await page.tap('.vb[data-v="tabla"]'); await wait(300); };
const toFicha = async () => { await page.tap('.vb[data-v="ficha"]'); await wait(300); };

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await toGrid();

// ---------- 1. Bordes ----------
await setName('B2:C3'); await tapSel('#btn-more'); await menuItem('Formato de celda'); await wait(250);
check('panel con Bordes, Fuente y Tamaño', await page.$eval('#menu-items', (x) => /Bordes/.test(x.textContent) && /Fuente/.test(x.textContent) && /Tamaño de letra/.test(x.textContent)));
await shot('1-panel');
await fmtBtn('bdw', 'all');
check('Todos: abajo de C3 negro de 1 px', (await css(td(2, 2), 'borderBottom')) === '1px solid rgb(0, 0, 0)', await css(td(2, 2), 'borderBottom'));
check('Todos: la línea de arriba de B2 se dibuja como la de abajo de B1', (await css(td(0, 1), 'borderBottomColor')) === 'rgb(0, 0, 0)', await css(td(0, 1), 'borderBottom'));
check('Todos: la de la izquierda de B2 es la de la derecha de A2', (await css(td(1, 0), 'borderRightColor')) === 'rgb(0, 0, 0)');
check('B2 no dibuja arriba ni a la izquierda (sin líneas dobles)', (await css(td(1, 1), 'borderTopWidth')) === '0px' && (await css(td(1, 1), 'borderLeftWidth')) === '0px', `${await css(td(1, 1), 'borderTop')} / ${await css(td(1, 1), 'borderLeft')}`);
// v0.2.3: con bordes ya puestos en lo elegido, otra línea u otro color los cambia en el momento (quedan donde están)
await fmtBtn('bds', 'thick');
check('v0.2.3: otra línea cambia los bordes que ya hay (abajo de C3 grueso)', (await css(td(2, 2), 'borderBottomWidth')) === '3px', await css(td(2, 2), 'borderBottom'));
check('v0.2.3: …también la de adentro', (await css(td(1, 1), 'borderRightWidth')) === '3px', await css(td(1, 1), 'borderRight'));
await fmtBtn('bdc', '#C00000');
check('v0.2.3: otro color también (abajo de C3 rojo)', (await css(td(2, 2), 'borderBottomColor')) === 'rgb(192, 0, 0)', await css(td(2, 2), 'borderBottom'));
await fmtBtn('bdw', 'none');
await fmtBtn('bdw', 'out');
check('Exterior grueso rojo: derecha de C3', (await css(td(2, 2), 'borderRight')) === '3px solid rgb(192, 0, 0)', await css(td(2, 2), 'borderRight'));
check('Exterior: arriba de B2 (abajo de B1) rojo', (await css(td(0, 1), 'borderBottom')) === '3px solid rgb(192, 0, 0)', await css(td(0, 1), 'borderBottom'));
check('Exterior: adentro, la línea de la grilla', (await css(td(1, 1), 'borderRightWidth')) === '1px' && (await css(td(1, 1), 'borderRightColor')) !== 'rgb(192, 0, 0)', await css(td(1, 1), 'borderRight'));
await shot('2-exterior');
await fmtBtn('bdw', 'none');
check('Ninguno: abajo de B1 vuelve a la línea de la grilla', (await css(td(0, 1), 'borderBottomColor')) !== 'rgb(192, 0, 0)' && (await css(td(0, 1), 'borderBottomWidth')) === '1px', await css(td(0, 1), 'borderBottom'));
check('Ninguno: derecha de C3 vuelve', (await css(td(2, 2), 'borderRightWidth')) === '1px' && (await css(td(2, 2), 'borderRightColor')) !== 'rgb(0, 0, 0)');
await page.$eval('#menu-items [data-f="ok"]', (b) => b.click()); await wait(200);
await tapSel('#btn-undo');
check('Deshacer: vuelve el exterior rojo', (await css(td(2, 2), 'borderRight')) === '3px solid rgb(192, 0, 0)', await css(td(2, 2), 'borderRight'));
// Abajo de un rango (solo esa línea)
await setName('E5'); await tapSel('#btn-more'); await menuItem('Formato de celda'); await wait(250);
await fmtBtn('bds', 'double'); await fmtBtn('bdw', 'b');
check('Abajo doble en E5', /double/.test(await css(td(4, 4), 'borderBottomStyle')), await css(td(4, 4), 'borderBottom'));

// ---------- 2. Fuente y tamaño ----------
await fmtBtn('fn', 'Courier New');
check('Fuente Courier New (con respaldo monospace)', /Courier New/.test(await css(td(4, 4), 'fontFamily')) && /monospace/.test(await css(td(4, 4), 'fontFamily')), await css(td(4, 4), 'fontFamily'));
await fmtBtn('fs', '20');
check('Tamaño 20 pt (26,7 px)', Math.abs(parseFloat(await css(td(4, 4), 'fontSize')) - 26.67) < 0.2, await css(td(4, 4), 'fontSize'));
check('el botón 20 queda marcado', await page.$eval('#menu-items [data-f="fs"][data-v="20"]', (b) => b.classList.contains('on')));
await fmtBtn('fs', '');
check('Tamaño normal', Math.abs(parseFloat(await css(td(4, 4), 'fontSize')) - 14) < 0.2, await css(td(4, 4), 'fontSize'));
await fmtBtn('fn', '');
check('Fuente automática', !/Courier/.test(await css(td(4, 4), 'fontFamily')));
await fmtBtn('fn', 'Times New Roman'); await fmtBtn('fs', '16');
await shot('3-fuente');
await page.$eval('#menu-items [data-f="ok"]', (b) => b.click()); await wait(200);

// ---------- 3. Tipos de columna en la Ficha ----------
const heads = ['Nombre', 'Importe', 'Fecha', 'Pagado', 'Prioridad'];
for (let i = 0; i < heads.length; i++) await typeAt(`${'ABCDE'[i]}1`, heads[i]);
await typeAt('A2', 'Ana'); await typeAt('B2', '10'); await typeAt('E2', 'Alta');
await typeAt('A3', 'Beto'); await typeAt('E3', 'Baja');
await setName('B1'); await tapSel('#btn-more');
check('menú de la Grilla con «Tipo del campo en la Ficha»', (await menuHas('Tipo del campo en la Ficha (automático)')).length === 1, JSON.stringify(await menuHas('Tipo del campo')));
await page.evaluate(() => document.getElementById("scrim").click()); await wait(150);
await setName('A2');
await toFicha();
check('tipo detectado de Importe: Número (sin elegir)', await page.$eval('[data-ft="1"]', (b) => b.textContent === 'Número' && !b.classList.contains('set')));
await tapSel('[data-ft="1"]');
check('menú de tipos', (await menuHas('Lista de opciones')).length === 1 && (await menuHas('Automático (según lo escrito: Número)')).length === 1, JSON.stringify(await menuHas('(')));
await menuItem('Número'); await wait(300);
check('Importe: Número elegido', await page.$eval('[data-ft="1"]', (b) => b.textContent === 'Número' && b.classList.contains('set')));
check('Importe: teclado de números', (await page.$eval('#ff1', (x) => x.getAttribute('inputmode'))) === 'decimal');
await page.tap('#ff1'); await wait(100);
await page.$eval('#ff1', (x) => { x.value = 'abc'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
check('aviso «No es un número»', await page.$eval('[data-wc="1"]', (x) => !x.hidden && x.textContent === 'No es un número'));
await page.$eval('#ff1', (x) => { x.value = '12,5'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
check('el aviso se va con un número', await page.$eval('[data-wc="1"]', (x) => x.hidden));
// Fecha
await tapSel('[data-ft="2"]'); await menuItem('Fecha'); await wait(300);
check('Fecha: botón de calendario con <input type=date>', !!(await page.$('.f-cal input[type="date"][data-dc="2"]')));
await page.$eval('input[data-dc="2"]', (x) => { x.value = '2026-12-25'; x.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(150);
check('el calendario escribe dd/mm/aaaa', (await page.$eval('#ff2', (x) => x.value)) === '25/12/2026');
await page.$eval('#ff2', (x) => { x.value = '31/02/2026'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
check('aviso de fecha mal escrita', await page.$eval('[data-wc="2"]', (x) => !x.hidden));
await page.$eval('#ff2', (x) => { x.value = '01/03/2026'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
check('el calendario toma lo escrito a mano', (await page.$eval('input[data-dc="2"]', (x) => x.value)) === '2026-03-01');
// Sí/No
await tapSel('[data-ft="3"]'); await menuItem('Sí/No'); await wait(300);
check('Pagado: casilla', !!(await page.$('#ff3[type="checkbox"]')));
await tapSel('#ff3');
check('tildar escribe «Sí»', (await page.$eval('[data-bl="3"]', (x) => x.textContent)) === 'Sí');
await tapSel('#ff3');
check('destildar escribe «No»', (await page.$eval('[data-bl="3"]', (x) => x.textContent)) === 'No');
// Lista
await tapSel('[data-ft="4"]'); await menuItem('Lista de opciones'); await wait(300);
check('la lista empieza con lo que hay en la columna', (await page.$eval('#dialog-input', (x) => x.value)) === 'Alta; Baja', await page.$eval('#dialog-input', (x) => x.value));
await page.$eval('#dialog-input', (x) => { x.value = 'Alta; Media; Baja; media'; });
await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].find((b) => b.textContent === 'Listo').click()); await wait(300);
check('Prioridad: lista con 3 opciones (+ vacía, sin repetir «media»)', (await page.$$eval('#ff4 option', (o) => o.map((x) => x.value).join('|'))) === '|Alta|Media|Baja', await page.$$eval('#ff4 option', (o) => o.map((x) => x.value).join('|')));
check('el valor de la fila queda elegido', (await page.$eval('#ff4', (x) => x.value)) === 'Alta');
await page.$eval('#ff4', (x) => { x.value = 'Media'; x.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(150);
await shot('4-ficha');
// Enter pasa al siguiente campo aunque sea una lista o una casilla
await page.$eval('#ff2', (x) => x.focus());
await page.keyboard.press('Enter'); await wait(100);
check('Enter en Fecha pasa a la casilla de Pagado', await page.evaluate(() => document.activeElement && document.activeElement.id === 'ff3'));
// Deshacer el tipo de lista
await page.$eval('[data-ft="4"]', (b) => b.click()); await wait(200); await menuItem('Automático'); await wait(300);
check('volver a Automático: campo de texto', (await page.$eval('#ff4', (x) => x.tagName)) === 'TEXTAREA'); // campo de texto con renglones desde la v0.0.33
await tapSel('#btn-undo');
check('Deshacer: vuelve la lista', (await page.$eval('#ff4', (x) => x.tagName)) === 'SELECT');
// Lo de la Ficha llegó a la Grilla
await toGrid();
check('Grilla: C2 25/12 → 01/03/2026, D2 No, E2 Media', (await cellTxt(1, 2)) === '01/03/2026' && (await cellTxt(1, 3)) === 'No' && (await cellTxt(1, 4)) === 'Media', `${await cellTxt(1, 2)} ${await cellTxt(1, 3)} ${await cellTxt(1, 4)}`);
await setName('B1'); await tapSel('#btn-more');
check('el menú de la columna muestra el tipo elegido', (await menuHas('Tipo del campo en la Ficha (Número)')).length === 1);
// Insertar una columna a la izquierda: los tipos se corren
await page.evaluate(() => document.getElementById("scrim").click()); await wait(150);
await setName('A1'); await tapSel('#btn-more'); await menuItem('Insertar columnas a la izquierda').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(300);
await setName('B2');
await toFicha();
check('al insertar, Importe (ahora C) sigue siendo Número', (await page.$eval('#ff2', (x) => x.getAttribute('inputmode'))) === 'decimal');
check('… y Prioridad (ahora F) sigue siendo lista', (await page.$eval('#ff5', (x) => x.tagName)) === 'SELECT');
// Se guarda al recargar
await wait(700);
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);
await toFicha();
check('al recargar siguen los tipos', (await page.$eval('#ff2', (x) => x.getAttribute('inputmode'))) === 'decimal' && (await page.$eval('#ff4[type="checkbox"]', () => true).catch(() => false)));
await toGrid();
check('al recargar sigue la fuente de E5 (ahora F5)', /Times New Roman/.test(await css(td(4, 5), 'fontFamily')) && /serif/.test(await css(td(4, 5), 'fontFamily')), await css(td(4, 5), 'fontFamily'));
await shot('5-grilla');

check('sin errores de la página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `${mal} MAL` : 'Todo OK');
process.exit(mal ? 1 : 0);
