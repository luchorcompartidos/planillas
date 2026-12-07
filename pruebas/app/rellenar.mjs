// Prueba en Chrome del paso 4b-2 (v0.0.23). Celular de 360 px (toques por CDP): tocar celdas para armar la fórmula
// (tocar = celda, tocar otra = la reemplaza, operador y otra, mantener y arrastrar = rango, Enter; dentro de un texto
// no), cuadradito para rellenar (números, fórmulas, fechas de a un mes, «Item 1» a la derecha; Deshacer), Más… →
// Rellenar hacia abajo, cortar y pegar con las referencias que siguen a lo movido (y Deshacer). PC (mouse y teclado):
// clic y arrastre para armar =SUMA(…), Ctrl+D y Ctrl+R, y el cuadradito con el mouse.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (rel-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let page = await browser.newPage();
let cdp = await page.target().createCDPSession();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/rel-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const rc = (k) => { const m = /^([A-Z])(\d+)$/.exec(k); return [+m[2] - 1, m[1].charCodeAt(0) - 65]; };
const td = (k) => { const [r, c] = rc(k); return `#grid td[data-r="${r}"][data-c="${c}"]`; };
const at = (k) => page.$eval(td(k), (x) => x.textContent);
const raw = (k) => page.evaluate((k) => window.__planillas?.cells?.[k], k);
const fval = () => page.$eval('#formula', (x) => x.value);
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const snackTxt = () => page.$eval('#snack-text', (x) => x.textContent);
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(100);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(200);
}
const center = (sel) => page.$eval(sel, (x) => { const b = x.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: p.x, y: p.y, id: 1 }] });
// v0.0.34: si está abierta la lista de funciones del asistente (tapa celdas), primero «×»
const closeFx = async () => { await wait(60); if (await page.evaluate(() => { const b = document.querySelector('.fxa'); return !!b && !b.hidden && !b.classList.contains('hint'); })) { await page.tap('.fxa [data-x]'); await wait(120); } };
async function tapCell(k) { await closeFx(); const p = await center(td(k)); await touch('touchStart', p); await wait(60); await touch('touchEnd', p); await wait(150); }
async function holdDrag(from, toSel, hold = 350) {
  const a = await center(from); const b = await center(toSel);
  await touch('touchStart', a); await wait(hold);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 6, y: a.y + ((b.y - a.y) * i) / 6 }); await wait(40); }
  await touch('touchEnd', b); await wait(250);
}
const cellsNow = () => page.evaluate(async () => { const r = indexedDB.open('planillas'); await new Promise((ok) => { r.onsuccess = ok; }); const db = r.result; const tx = db.transaction('files'); const all = await new Promise((ok) => { const q = tx.objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }); return all.sort((x, y) => y.updated - x.updated)[0].cells; });
const rawOf = async (k) => { await wait(400); return (await cellsNow())[k]; };

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Datos
for (const [k, v] of [['A1', 'N'], ['B1', 'Precio'], ['C1', 'Cant'], ['A2', '1'], ['A3', '2'], ['B2', '10'], ['B3', '20'], ['B4', '30'], ['B5', '40'], ['C2', '3']]) await typeAt(k, v);

// 2) Tocar celdas para armar la fórmula (celular)
await setName('D2'); await page.tap('#formula'); await wait(100);
await page.$eval('#formula', (x) => { x.value = ''; }); await page.keyboard.type('='); await wait(100);
check('consejo la primera vez', /Tocá una celda/.test(await snackTxt()), await snackTxt());
// v0.0.34: al escribir «=» aparece la lista de funciones (asistente); tapCell la cierra con «×» para tocar las celdas que tapa
await tapCell('B2');
check('tocar mete la celda', await fval() === '=B2', await fval());
check('la edición sigue abierta', await page.evaluate(() => document.activeElement.id) === 'formula');
await tapCell('B3');
check('tocar otra la reemplaza', await fval() === '=B3', await fval());
check('marca la celda tocada', await page.$eval(td('B3'), (x) => x.classList.contains('pt')) && !(await page.$eval(td('B2'), (x) => x.classList.contains('pt'))));
await page.keyboard.type('*'); await tapCell('C2');
check('operador y otra', await fval() === '=B3*C2', await fval());
await page.keyboard.type('+SUMA(');
await holdDrag(td('B2'), td('B5'));
check('mantener y arrastrar = rango', await fval() === '=B3*C2+SUMA(B2:B5', await fval());
await page.keyboard.type(')'); await page.tap(td('A2')); await wait(200);
check('después de «)» tocar no mete (cierra la edición)', await fval() !== '=B3*C2+SUMA(B2:B5)A2');
check('quedó la fórmula', await at('D2') === '160', await at('D2'));
check('la celda elegida pasó a A2', await page.$eval('#name-box', (x) => x.value) === 'A2');
// Escribiendo en la celda misma (doble toque) y dentro de un texto no se mete
await setName('D3'); await page.tap('#formula'); await wait(100);
await page.$eval('#formula', (x) => { x.value = ''; }); await page.keyboard.type('="a('); await tapCell('B2');
check('dentro de comillas no mete (cierra la edición)', await rawOf('D3') === '="a(', await rawOf('D3'));
await setName('D3'); await page.tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; }); await page.keyboard.type('=');
await tapCell('B4'); await page.keyboard.press('Enter'); await wait(150);
check('Enter guarda la tocada', await at('D3') === '30', await at('D3'));
await shot('1-tocar');

// 3) Cuadradito para rellenar (celular)
await setName('A2:A3'); await wait(100);
check('cuadradito visible', !(await page.$eval('#fill-h', (x) => x.hidden)));
await holdDrag('#fill-h', td('A6'), 30);
check('serie 3, 4, 5', [await at('A4'), await at('A5'), await at('A6')].join() === '3,4,5', [await at('A4'), await at('A5'), await at('A6')].join());
check('queda elegido A2:A6', await page.$eval('#name-box', (x) => x.value) === 'A2:A6');
check('aviso con Deshacer', /Rellenado A4:A6/.test(await snackTxt()), await snackTxt());
await page.tap('#btn-undo'); await wait(200);
check('Deshacer lo saca', await at('A4') === '' && await at('A6') === '');
await page.tap('#btn-redo'); await wait(200);
check('Rehacer lo vuelve', await at('A6') === '5');
// Fórmula hacia abajo
const nudge = () => page.$eval('#grid-wrap', (w) => { w.scrollLeft += 60; }); // que el cuadradito no quede en el borde de la pantalla
await typeAt('E2', '=B2*2'); await setName('E2'); await nudge();
await holdDrag('#fill-h', td('E5'), 30);
check('fórmula corrida', await rawOf('E5') === '=B5*2' && await at('E5') === '80', `${await rawOf('E5')} ${await at('E5')}`);
// Fechas de a un mes
await typeAt('F2', '15/01/2026'); await typeAt('F3', '15/02/2026'); await setName('F2:F3'); await nudge();
await holdDrag('#fill-h', td('F5'), 30);
check('fechas de a un mes', await at('F5') === '15/04/2026', await at('F5'));
// A la derecha: Item 1
await typeAt('B8', 'Item 1'); await setName('B8');
await holdDrag('#fill-h', td('D8'), 30);
check('Item 2, Item 3 a la derecha', await at('C8') === 'Item 2' && await at('D8') === 'Item 3', `${await at('C8')} ${await at('D8')}`);
// Soltar sin pasar de la selección: nada
const before = await at('B9');
await holdDrag('#fill-h', td('B8'), 30);
check('sin arrastrar fuera no rellena', await at('B9') === before);
await shot('2-cuadradito');
// Tocar cerca de la esquina (sin arrastrar) elige la celda de al lado igual
await setName('B2');
const ph = await center('#fill-h');
await touch('touchStart', ph); await wait(50); await touch('touchEnd', ph); await wait(200);
check('tocar el cuadradito sin mover avisa', /Arrastrá el cuadradito/.test(await snackTxt()), await snackTxt());

// 4) Más… → Rellenar hacia abajo
await typeAt('G2', '=A2+1'); await setName('G2:G4');
await page.tap('#btn-more'); await wait(200);
await menuItem('Rellenar hacia abajo'); await wait(250);
check('Rellenar hacia abajo (fórmula corrida)', await rawOf('G4') === '=A4+1' && await at('G4') === '4', `${await rawOf('G4')} ${await at('G4')}`);
check('la selección queda', await page.$eval('#name-box', (x) => x.value) === 'G2:G4');

// 5) Cortar y pegar: las referencias siguen a lo movido
await typeAt('B10', '7'); await typeAt('C10', '=B10*2'); await typeAt('H1', '=B10+C10');
await setName('B10:C10'); await page.tap('#btn-cut'); await wait(200);
await setName('B12'); await page.tap('#btn-paste'); await wait(300);
check('lo movido llegó', await at('B12') === '7' && await at('C12') === '14', `${await at('B12')} ${await at('C12')}`);
check('la movida apunta a lo movido', await rawOf('C12') === '=B12*2', await rawOf('C12'));
check('la de afuera también', await rawOf('H1') === '=B12+C12' && await at('H1') === '21', `${await rawOf('H1')} ${await at('H1')}`);
check('el origen quedó vacío', await at('B10') === '' && await at('C10') === '');
await page.tap('#btn-undo'); await wait(250);
check('Deshacer vuelve todo', await rawOf('H1') === '=B10+C10' && await at('C10') === '14' && await at('B12') === '', await rawOf('H1'));
// Copiar (no cortar) sigue corriendo las relativas
await setName('C10'); await page.tap('#btn-copy'); await wait(150); await setName('C11'); await page.tap('#btn-paste'); await wait(250);
check('copiar corre las relativas', await rawOf('C11') === '=B11*2', await rawOf('C11'));
await shot('3-cortar');

// 6) PC: mouse y teclado
await page.close();
page = await browser.newPage();
cdp = await page.target().createCDPSession();
await page.setViewport({ width: 1200, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.click('.vb[data-v="tabla"]'); await wait(300);
const clickCell = async (k) => { const p = await center(td(k)); await page.mouse.click(p.x, p.y); await wait(100); };
await clickCell('J2'); await page.keyboard.type('=SUMA('); await wait(100);
const a = await center(td('B2')); const b = await center(td('B5'));
await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up(); await wait(200);
check('PC: arrastrar mete el rango', await fval() === '=SUMA(B2:B5', await fval());
check('PC: el cuadro de la celda sigue con el foco', await page.evaluate(() => document.activeElement.id) === 'cell-ed');
await page.keyboard.type(')'); await page.keyboard.press('Enter'); await wait(150);
check('PC: resultado', await at('J2') === '100', await at('J2'));
// Ctrl+D y Ctrl+R
// Enter dejó elegida J3. Ctrl+D con puppeteer no llega a la página (Chrome sin ventana lo toma antes): evento armado
await page.$eval('#grid-wrap', (w) => w.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, bubbles: true, cancelable: true }))); await wait(250);
check('Ctrl+D copia la de arriba', await rawOf('J3') === '=SUMA(B3:B6)', await rawOf('J3'));
await clickCell('K2'); await page.keyboard.down('Control'); await page.keyboard.press('r'); await page.keyboard.up('Control'); await wait(250);
check('Ctrl+R copia la de la izquierda', await rawOf('K2') === '=SUMA(C2:C5)', await rawOf('K2'));
// Cuadradito con el mouse
await clickCell('A2'); await page.keyboard.down('Shift'); await clickCell('A3'); await page.keyboard.up('Shift');
const h = await center('#fill-h'); const t = await center(td('A9'));
await page.mouse.move(h.x, h.y); await page.mouse.down(); await page.mouse.move(t.x, t.y, { steps: 8 }); await wait(100);
check('PC: vista previa al arrastrar', await page.$$eval('#grid td.fl', (x) => x.length) === 6, String(await page.$$eval('#grid td.fl', (x) => x.length)));
await page.mouse.up(); await wait(250);
check('PC: cuadradito con el mouse', await at('A9') === '8', await at('A9'));
check('PC: atajos en la lista', await page.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', ctrlKey: true, bubbles: true })); return new Promise((ok) => setTimeout(() => ok(/Ctrl\+D/.test(document.getElementById('dialog').textContent)), 200)); }));
await page.screenshot({ path: `${SHOTS}/rel-4-pc.png` });

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `HAY ${mal} ERRORES` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
