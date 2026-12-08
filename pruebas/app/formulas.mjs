// Prueba en Chrome (celular de 360 px con toques) de la Etapa 4a (v0.0.18): fórmulas en la Grilla (resultado, recálculo,
// error con aviso, lista «fx»), insertar/borrar filas y copiar/pegar con las referencias corridas, formato de celda (panel:
// negrita, color, relleno, formato de número; Ctrl+B), Reporte (resultados, formato, alineación, «Ajustar texto»,
// colores en los dos temas) y Ficha (fórmula sin editar, se recalcula). Antes: bash pruebas/app/armar.sh.
// Capturas en /tmp/app-capturas (fx-*.png).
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/fx-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const txt = (sel) => page.$eval(sel, (x) => x.textContent);
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const snackTxt = () => page.$eval('#snack-text', (x) => x.textContent);
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(120);
}

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Datos y fórmulas
const data = [['A1', 'Producto'], ['B1', 'Precio'], ['C1', 'Cant.'], ['D1', 'Total'], ['E1', 'Código'],
  ['A2', 'café molido'], ['B2', '3,5'], ['C2', '2'], ['A3', 'té verde'], ['B3', '1200'], ['C3', '1'], ['A4', 'yerba'], ['B4', '800'], ['C4', '3']];
for (const [k, v] of data) await typeAt(k, v);
await typeAt('D2', '=B2*C2'); await typeAt('D3', '=B3*C3'); await typeAt('D4', '=b4*c4');
await typeAt('E2', '=MAYUSC(IZQUIERDA(A2;3))&"-"&LARGO(A2)');
await typeAt('D5', '=SUMA(D2:D4)');
check('D2 = 7', await txt(td(1, 3)) === '7', await txt(td(1, 3)));
check('D5 = 3607', await txt(td(4, 3)) === '3607', await txt(td(4, 3)));
check('E2 texto', await txt(td(1, 4)) === 'CAF-11', await txt(td(1, 4)));
check('número a la derecha', await page.$eval(td(4, 3), (x) => x.classList.contains('num')));
await setName('D5'); await wait(100);
check('barra de fórmula muestra la fórmula', await page.$eval('#formula', (x) => x.value) === '=SUMA(D2:D4)');
// Recalcula al cambiar un dato
await typeAt('C2', '4');
check('recalcula D2 y D5', await txt(td(1, 3)) === '14' && await txt(td(4, 3)) === '3614', `${await txt(td(1, 3))} ${await txt(td(4, 3))}`);
// Error con aviso
await typeAt('F2', '=BUSCARH(1;A1:B2;2)');
check('error #¿NOMBRE?', await txt(td(1, 5)) === '#¿NOMBRE?' && await page.$eval(td(1, 5), (x) => x.classList.contains('err')));
check('aviso del error', /no existe/.test(await snackTxt()), await snackTxt());
await typeAt('F3', '=F3+1');
check('circular', await txt(td(2, 5)) === '#¡CIRCULAR!');
await shot('1-grilla');

// 2) Lista «fx»: empieza la fórmula en la celda elegida
await setName('F4'); await page.tap('#btn-fx'); await wait(250);
check('lista de funciones', await page.$$eval('#menu-items button', (b) => b.some((x) => x.textContent.startsWith('NOMPROPIO('))));
await shot('2-fx');
await menuItem('NOMPROPIO('); await wait(250);
check('inserta «=NOMPROPIO(»', await page.$eval('#cell-ed', (x) => !x.hidden && x.value === '=NOMPROPIO('), await page.$eval('#cell-ed', (x) => x.value));
await page.keyboard.type('A3)'); await page.keyboard.press('Enter'); await wait(150);
check('NOMPROPIO', await txt(td(3, 5)) === 'Té Verde', await txt(td(3, 5)));
// Con la edición abierta: agrega la función al final
await setName('G2'); await page.tap('#formula'); await wait(100); await page.keyboard.type('=LARGO(A2)+');
await page.tap('#btn-fx'); await wait(250); await menuItem('ABS('); await wait(250);
check('agrega al final', await page.$eval('#formula', (x) => x.value) === '=LARGO(A2)+ABS(', await page.$eval('#formula', (x) => x.value));
await page.keyboard.type('-1)'); await page.keyboard.press('Enter'); await wait(150);
check('LARGO+ABS = 12', await txt(td(1, 6)) === '12', await txt(td(1, 6)));

// 3) Insertar una fila arriba de la 3: las referencias se corren
await setName('A3'); await page.$eval('#btn-more', (b) => b.click()); await wait(200);
await menuItem('Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(250);
await setName('D6'); await wait(100);
check('SUMA se agranda', await page.$eval('#formula', (x) => x.value) === '=SUMA(D2:D5)', await page.$eval('#formula', (x) => x.value));
await setName('D4'); await wait(100);
check('D4 (era D3) = B4*C4', await page.$eval('#formula', (x) => x.value) === '=B4*C4');
check('total igual', await txt(td(5, 3)) === '3614');
// Copiar D5 a D3 (fila nueva): =B3*C3
await typeAt('A3', 'mate'); await typeAt('B3', '10'); await typeAt('C3', '5');
await setName('D5'); await page.$eval('#btn-copy', (b) => b.click()); await wait(200);
await setName('D3'); await page.$eval('#btn-paste', (b) => b.click()); await wait(300);
await setName('D3'); await wait(100);
check('pegar corre las referencias', await page.$eval('#formula', (x) => x.value) === '=B3*C3', await page.$eval('#formula', (x) => x.value));
check('total con la nueva', await txt(td(5, 3)) === '3664', await txt(td(5, 3)));
// Borrar la fila 4 (té): la suma se achica
await setName('A4'); await page.$eval('#btn-more', (b) => b.click()); await wait(200);
await menuItem('Eliminar fila 4'); await wait(250);
await setName('D5'); await wait(100);
check('borrar fila achica la SUMA', await page.$eval('#formula', (x) => x.value) === '=SUMA(D2:D4)' && await txt(td(4, 3)) === '2464', `${await page.$eval('#formula', (x) => x.value)} ${await txt(td(4, 3))}`);

// 4) Formato de celda: negrita, relleno, color y formato de número
await setName('D5'); await page.$eval('#btn-more', (b) => b.click()); await wait(200);
await menuItem('Formato de celda'); await wait(250);
check('panel de formato', await page.$eval('#menu-title', (x) => x.textContent) === 'Formato de D5');
await shot('3-formato');
await page.$eval('[data-f="b"]', (b) => b.click()); await wait(200);
await page.$eval('[data-f="bg"][data-v="#FFF2CC"]', (b) => b.click()); await wait(200);
await page.$eval('[data-f="fc"][data-v="#C00000"]', (b) => b.click()); await wait(200);
await page.$eval('[data-f="nf"][data-v="\\"$ \\"#,##0.00"]', (b) => b.click()); await wait(200);
check('se ve como moneda', await txt(td(4, 3)) === '$ 2.464,00', await txt(td(4, 3)));
const st = await page.$eval(td(4, 3), (x) => { const s = getComputedStyle(x); return [s.fontWeight, s.backgroundColor, s.color]; });
check('negrita, relleno y color', st[0] === '700' && st[1] === 'rgb(255, 242, 204)' && st[2] === 'rgb(192, 0, 0)', st.join(' '));
await page.$eval('[data-f="ok"]', (b) => b.click()); await wait(200);
// Formato de número en un dato escrito: B2 (3,5) con 2 decimales
await setName('B2'); await page.$eval('#btn-more', (b) => b.click()); await wait(200);
await menuItem('Formato de celda'); await wait(200);
await page.$eval('[data-f="nf"][data-v="#,##0.00"]', (b) => b.click()); await wait(200);
await page.$eval('[data-f="ok"]', (b) => b.click()); await wait(150);
check('dato con 2 decimales', await txt(td(1, 1)) === '3,50' && await page.$eval('#formula', (x) => x.value) === '3,5', await txt(td(1, 1)));
// Ctrl+B en la PC (con la grilla enfocada)
await setName('A1'); await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.down('Control'); await page.keyboard.press('b'); await page.keyboard.up('Control'); await wait(250);
check('Ctrl+B', await page.$eval(td(0, 0), (x) => getComputedStyle(x).fontWeight) === '700');
// Alineación al centro en C (Cant.) para el Reporte y «Ajustar texto» en A2
await setName('C2'); await page.keyboard.down('Control'); await page.keyboard.down('Shift'); await page.$eval('#grid-wrap', (x) => x.focus());
await page.keyboard.press('E'); await page.keyboard.up('Shift'); await page.keyboard.up('Control'); await wait(250);
await typeAt('A2', 'café molido de especialidad tostado medio');
await setName('A2'); await page.$eval('#btn-more', (b) => b.click()); await wait(200);
await menuItem('Alineación'); await wait(200); await page.$eval('[data-k="wr"]', (b) => b.click()); await wait(200); await page.$eval('[data-k="ok"]', (b) => b.click()); await wait(150);
await shot('4-grilla-formato');

// 5) Reporte: resultados, formato, alineación, ajustar texto y colores
await page.tap('.vb[data-v="reporte"]'); await wait(400);
const rcell = (r, c) => `#rep-table tbody tr[data-r="${r}"] td[data-c="${c}"]`;
check('Reporte: resultado con formato', await txt(rcell(4, 3)) === '$ 2.464,00', await txt(rcell(4, 3)));
check('Reporte: texto de fórmula', await txt(rcell(1, 4)) === 'CAF-41', await txt(rcell(1, 4)));
check('Reporte: alineación de la Grilla', await page.$eval(rcell(1, 2), (x) => getComputedStyle(x).textAlign) === 'center');
check('Reporte: número a la derecha (auto)', await page.$eval(rcell(1, 1), (x) => getComputedStyle(x).textAlign) === 'right');
check('Reporte: 2 decimales', await txt(rcell(1, 1)) === '3,50');
check('Reporte: ajustar texto', await page.$eval(`${rcell(1, 0)} > div`, (x) => getComputedStyle(x).whiteSpace) === 'pre-line');
const dark = await page.$eval(rcell(4, 3), (x) => { const s = getComputedStyle(x); return [s.fontWeight, s.backgroundImage, s.color]; });
check('Reporte oscuro: negrita y velo, sin rojo oscuro', dark[0] === '700' && /rgba\(255, 242, 204, 0\.3/.test(dark[1]) && dark[2] !== 'rgb(192, 0, 0)', dark.join(' | '));
check('Reporte: error en rojo', await page.$eval(rcell(1, 5), (x) => x.classList.contains('err')));
await shot('5-reporte-oscuro');
await page.tap('#rep-tema'); await wait(400);
const light = await page.$eval(rcell(4, 3), (x) => { const s = getComputedStyle(x); return [s.backgroundImage, s.color]; });
check('Reporte claro: relleno y color', /rgb\(255, 242, 204\)/.test(light[0]) && light[1] === 'rgb(192, 0, 0)', light.join(' | '));
await shot('6-reporte-claro');
check('Reporte: total de la columna con fórmulas', /Total/.test(await txt('#rep-total')), await txt('#rep-total'));
// Buscar por lo que se ve
await page.$eval('#rep-q', (x) => { x.value = 'caf-'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(450);
check('buscador encuentra el resultado', await page.$$eval('#rep-table tbody tr[data-r]', (r) => r.length) === 1);
await page.$eval('#rep-q', (x) => { x.value = ''; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(400);

// 6) Ficha: la fórmula se ve (sin editar) y se recalcula al cambiar un campo
await page.tap(`${rcell(1, 1)}`); await wait(400);
check('Ficha abierta', !(await page.$eval('#ficha', (x) => x.hidden)));
check('Ficha: fórmula sin editar', await page.$eval('#ficha-fields [data-c="3"]', (x) => x.readOnly && x.value === '14'), await page.$eval('#ficha-fields [data-c="3"]', (x) => x.value));
check('Ficha: muestra la fórmula', await txt('.f-fx[data-fxc="3"]') === '=B2*C2');
await page.$eval('#ficha-fields [data-c="2"]', (x) => { x.focus(); x.value = '10'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(200);
check('Ficha: recalcula', await page.$eval('#ficha-fields [data-c="3"]', (x) => x.value) === '35');
await page.tap('#ficha-fields [data-c="3"]'); await wait(200);
check('Ficha: aviso al tocar la fórmula', /se cambia en la Grilla/.test(await snackTxt()), await snackTxt());
await shot('7-ficha');

// 7) Se guarda: recargar
await wait(600);
await page.reload({ waitUntil: 'networkidle0' }); await wait(500);
await page.tap('.vb[data-v="tabla"]'); await wait(300);
check('tras recargar: total', await txt(td(4, 3)) === '$ 2.485,00', await txt(td(4, 3)));
check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `HAY ${mal} ERRORES` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
