// Prueba en Chrome (celular de 360 px con toques, y teclado) del paso 9 / 3c-2 (v0.0.25): combinar y separar celdas
// (Más…, aviso si se pierden datos, Deshacer, ancho de la combinada, flechas y toques, cuadro de nombre, insertar una
// columna adentro, Exterior en una combinada, Ficha con la tapada, recargar) y ordenar las filas por una columna
// (A → Z / Z → A, números antes que texto, vacías al final, encabezado fijo, fórmulas con su fila, rango elegido,
// combinada a lo alto que no deja, Deshacer). Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (co-*.png).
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/co-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const menuHas = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).filter((x) => x.includes(t)), t);
const closeMenu = () => page.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const css = (sel, prop) => page.$eval(sel, (el, p) => getComputedStyle(el)[p], prop);
const tapSel = async (sel) => { await page.tap(sel); await wait(200); };
const cellTxt = (r, c) => page.$eval(td(r, c), (x) => x.textContent);
const dialogBtn = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent === t); if (!b) return false; b.click(); return true; }, t);
const dialogOpen = () => page.$eval('#dialog', (x) => !x.hidden);
const more = async (item) => { await tapSel('#btn-more'); const ok = await menuItem(item); await wait(250); return ok; };
const colMenu = async (c, item) => {
  await page.$eval(`#grid thead th[data-c="${c}"]`, (th) => th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
  await wait(250); const ok = await menuItem(item); await wait(300); return ok;
};
const saved = () => page.evaluate(async () => { const r = indexedDB.open('planillas'); await new Promise((ok) => { r.onsuccess = ok; }); const db = r.result; const tx = db.transaction('files'); const all = await new Promise((ok) => { const q = tx.objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }); return all.sort((x, y) => y.updated - x.updated)[0]; });
async function typeAt(refName, text) {
  await setName(refName);
  await page.$eval('#formula', (x) => x.focus()); await wait(100);
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(80);
}
const toGrid = async () => { await page.tap('.vb[data-v="tabla"]'); await wait(300); };
const toFicha = async () => { await page.tap('.vb[data-v="ficha"]'); await wait(300); };
const colA = () => page.evaluate(() => [2, 3, 4, 5, 6, 7].map((r) => document.querySelector(`#grid td[data-r="${r - 1}"][data-c="0"]`).textContent));

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await toGrid();

// ---------- 1. Combinar ----------
await typeAt('A1', 'Nombre'); await typeAt('B1', 'Precio'); await typeAt('C1', 'Doble');
const datos = [['Pera', '30'], ['banana', '5'], ['Ana', '100'], ['zapallo', 'caro'], ['Uva', ''], ['Higo', '5']];
for (let i = 0; i < datos.length; i++) {
  await typeAt(`A${i + 2}`, datos[i][0]);
  if (datos[i][1]) await typeAt(`B${i + 2}`, datos[i][1]);
  await typeAt(`C${i + 2}`, `=B${i + 2}*2`);
}
await typeAt('A10', 'Título largo de la sección');
const w1 = await page.$eval(td(9, 0), (x) => x.offsetWidth);
await setName('A10:C10');
await tapSel('#btn-more');
check('Más… ofrece «Combinar celdas A10:C10»', (await menuHas('Combinar celdas A10:C10')).length === 1, JSON.stringify(await menuHas('Combinar')));
await closeMenu(); await wait(150);
await more('Combinar celdas'); await wait(200);
check('sin datos que se pierdan no pregunta', !(await dialogOpen()));
const span = await page.$eval(td(9, 0), (x) => x.colSpan);
const w3 = await page.$eval(td(9, 0), (x) => x.offsetWidth);
check('A10 ocupa 3 columnas (colspan)', span === 3, String(span));
check('el ancho es el de las 3 columnas', w3 > w1 * 2.6, `${w1} → ${w3}`);
check('B10 y C10 no se dibujan', (await css(td(9, 1), 'display')) === 'none' && (await css(td(9, 2), 'display')) === 'none');
check('el texto entero se ve', (await page.$eval(td(9, 0), (x) => x.scrollWidth <= x.clientWidth + 1)));
check('el cuadro de nombre dice A10', (await page.$eval('#name-box', (x) => x.value)) === 'A10', await page.$eval('#name-box', (x) => x.value));
await shot('1-combinada');
// Tocar en el medio de la combinada la elige
const box = await (await page.$(td(9, 0))).boundingBox();
await page.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height / 2); await wait(200);
check('tocar la parte derecha elige A10', (await page.$eval('#name-box', (x) => x.value)) === 'A10');
// Con datos: pregunta, Combinar borra, Deshacer vuelve
await setName('B3:C4');
await more('Combinar celdas'); await wait(200);
check('con datos pregunta', await dialogOpen() && /se borran 3 celdas/.test(await page.$eval('#dialog', (x) => x.textContent)), await page.$eval('#dialog', (x) => x.textContent.slice(0, 160)));
await dialogBtn('Cancelar'); await wait(200);
check('Cancelar no combina', (await page.$eval(td(2, 1), (x) => x.rowSpan)) === 1 && (await cellTxt(3, 1)) === '100');
await more('Combinar celdas'); await wait(200); await dialogBtn('Combinar'); await wait(300);
check('Combinar: B3 abarca 2 filas y 2 columnas', (await page.$eval(td(2, 1), (x) => `${x.rowSpan}x${x.colSpan}`)) === '2x2');
let f = await saved();
check('se guardan merges y se borran las otras', JSON.stringify(f.merges) === '["A10:C10","B3:C4"]' && !f.cells.B4 && !f.cells.C3 && f.cells.B3 === '5', JSON.stringify(f.merges));
await shot('2-con-datos');
await tapSel('#btn-undo'); await wait(250);
f = await saved();
check('Deshacer: vuelven los datos y se separa', JSON.stringify(f.merges) === '["A10:C10"]' && f.cells.B4 === '100' && f.cells.C3 === '=B3*2', JSON.stringify(f.merges));

// ---------- 2. Moverse con el teclado ----------
await setName('A10');
await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.press('ArrowRight'); await wait(120);
check('→ desde la combinada va a D10', (await page.$eval('#name-box', (x) => x.value)) === 'D10', await page.$eval('#name-box', (x) => x.value));
await page.keyboard.press('ArrowLeft'); await wait(120);
check('← vuelve a A10 (no a C10)', (await page.$eval('#name-box', (x) => x.value)) === 'A10', await page.$eval('#name-box', (x) => x.value));
await setName('B11'); await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.press('ArrowUp'); await wait(120);
check('↑ desde B11 va a A10', (await page.$eval('#name-box', (x) => x.value)) === 'A10');
await setName('C10');
check('el cuadro de nombre con C10 elige A10', (await page.$eval('#name-box', (x) => x.value)) === 'A10');
await setName('B9:B10');
check('un rango que toca la combinada la abarca entera', (await page.$eval('#name-box', (x) => x.value)) === 'A9:C10', await page.$eval('#name-box', (x) => x.value));
// Ctrl+M separa y vuelve a combinar
await setName('A10'); await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.down('Control'); await page.keyboard.press('m'); await page.keyboard.up('Control'); await wait(250);
check('Ctrl+M separa', (await page.$eval(td(9, 0), (x) => x.colSpan)) === 1 && (await css(td(9, 1), 'display')) !== 'none');
await setName('A10:C10'); await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.down('Control'); await page.keyboard.press('m'); await page.keyboard.up('Control'); await wait(250);
check('Ctrl+M combina', (await page.$eval(td(9, 0), (x) => x.colSpan)) === 3);

// ---------- 3. Insertar una columna adentro, Exterior, Ficha ----------
// v0.1.1: insertar va a la izquierda de lo elegido (con la columna B entera se elegiría A:C, por la combinada A10:C10)
await setName('B1'); await tapSel('#btn-more'); await wait(250);
await menuItem('Insertar columnas a la izquierda').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(300);
f = await saved();
check('insertar en el medio agranda la combinada (A10:D10)', JSON.stringify(f.merges) === '["A10:D10"]', JSON.stringify(f.merges));
await tapSel('#btn-undo'); await wait(250);
f = await saved();
check('Deshacer la vuelve a A10:C10', JSON.stringify(f.merges) === '["A10:C10"]', JSON.stringify(f.merges));
await setName('A10'); await more('Formato de celda'); await wait(250);
await page.$eval('#menu-items [data-f="bds"][data-v="thick"]', (b) => b.click()); await wait(100);
await page.$eval('#menu-items [data-f="bdw"][data-v="out"]', (b) => b.click()); await wait(250);
check('Exterior en la combinada: la derecha es la de C10', (await css(td(9, 0), 'borderRightWidth')) === '3px', await css(td(9, 0), 'borderRight'));
check('Exterior: abajo también', (await css(td(9, 0), 'borderBottomWidth')) === '3px', await css(td(9, 0), 'borderBottom'));
await page.$eval('#menu-items [data-f="ok"]', (b) => b.click()); await wait(200);
await shot('3-exterior');
await setName('A10'); await toFicha();
check('Ficha de la fila 10: B es la tapada (solo lectura)', await page.$eval('#ff1', (x) => x.readOnly && /Combinada con A10/.test(x.placeholder)), await page.$eval('#ff1', (x) => x.placeholder));
check('Ficha: A tiene el título', (await page.$eval('#ff0', (x) => x.value)) === 'Título largo de la sección');
await shot('4-ficha');
await toGrid();

// ---------- 4. Ordenar ----------
await colMenu(1, 'Ordenar las filas por la columna B: A → Z');
check('A → Z por Precio: números de menor a mayor, texto, vacías al final', JSON.stringify(await colA()) === JSON.stringify(['banana', 'Higo', 'Pera', 'Ana', 'zapallo', 'Uva']), JSON.stringify(await colA()));
check('el encabezado no se mueve', (await cellTxt(0, 0)) === 'Nombre');
f = await saved();
check('las fórmulas siguen a su fila', f.cells.C2 === '=B2*2' && f.cells.C5 === '=B5*2' && (await cellTxt(4, 2)) === '200', `${f.cells.C2} ${f.cells.C5} ${await cellTxt(4, 2)}`);
check('la fila 10 (después de filas vacías) no entra en el orden', (await cellTxt(9, 0)) === 'Título largo de la sección');
check('la combinada de abajo (fuera de los datos ordenados) no se mueve', JSON.stringify(f.merges) === '["A10:C10"]');
await shot('5-ordenado');
await colMenu(0, 'Ordenar las filas por la columna A: Z → A');
check('Z → A por Nombre (sin mayúsculas)', JSON.stringify(await colA()) === JSON.stringify(['zapallo', 'Uva', 'Pera', 'Higo', 'banana', 'Ana']), JSON.stringify(await colA()));
await tapSel('#btn-undo'); await wait(250);
check('Deshacer vuelve al orden anterior', JSON.stringify(await colA()) === JSON.stringify(['banana', 'Higo', 'Pera', 'Ana', 'zapallo', 'Uva']), JSON.stringify(await colA()));
// Solo un rango de filas elegido
await setName('A2:B4');
await more('Ordenar las filas por la columna A: Z → A');
check('con A2:B4 elegido ordena solo esas filas', JSON.stringify(await colA()) === JSON.stringify(['Pera', 'Higo', 'banana', 'Ana', 'zapallo', 'Uva']), JSON.stringify(await colA()));
// Una combinada a lo alto dentro de los datos no deja
await setName('D3:D4'); await more('Combinar celdas'); await wait(250);
await setName('A2');
await colMenu(0, 'Ordenar las filas por la columna A: A → Z');
check('combinada a lo alto: no ordena y avisa', JSON.stringify(await colA()) === JSON.stringify(['Pera', 'Higo', 'banana', 'Ana', 'zapallo', 'Uva'])
  && /D3:D4 está combinada/.test(await page.$eval('#snackbar', (x) => x.textContent)), await page.$eval('#snackbar', (x) => x.textContent));
await setName('D3'); await more('Separar celdas'); await wait(250);
// Combinada a lo ancho en una fila: se mueve con ella
await setName('D7:E7'); await more('Combinar celdas'); await wait(250);
await colMenu(0, 'Ordenar las filas por la columna A: A → Z');
f = await saved();
const uva = Object.entries(f.cells).find(([, v]) => v === 'Uva');
check('la combinada de una fila se mueve con su fila (Uva)', uva && f.merges.includes(`D${uva[0].slice(1)}:E${uva[0].slice(1)}`), `${uva && uva[0]} ${JSON.stringify(f.merges)}`);

// ---------- 5. Recargar ----------
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);
await toGrid();
check('al recargar la combinada sigue', (await page.$eval(td(9, 0), (x) => x.colSpan)) === 3);
check('menú de la columna con Ordenar', (await (async () => { await page.$eval('#grid thead th[data-c="2"]', (th) => th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))); await wait(200); return (await menuHas('Ordenar las filas por la columna C')).length === 2; })()));
await closeMenu();
check('sin errores en la página', errs.length === 0, errs.join(' | '));
console.log(mal ? `${mal} MAL` : 'Todo OK');
await browser.close();
process.exit(mal ? 1 : 0);
