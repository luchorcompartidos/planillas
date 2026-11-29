// Prueba en Chrome (celular de 360 px con toques) del paso 10 / 4b-1 (v0.0.22): funciones nuevas en la Grilla
// (SUMAR.SI, CONTAR.SI.CONJUNTO, BUSCARV, BUSCARX, INDICE+COINCIDIR, UNIRCADENAS), fechas (=HOY() y =D2+30 se ven como
// fecha sin formato propio; DIA/MES/AÑO), errores con aviso, lista «fx» con los grupos nuevos, Reporte y Ficha con las
// fechas y el recálculo de HOY() al volver a la app. Antes: bash pruebas/app/armar.sh. Capturas /tmp/app-capturas/f4b-*.png.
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/f4b-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const txt = (sel) => page.$eval(sel, (x) => x.textContent);
const at = async (k) => { const m = /^([A-Z])(\d+)$/.exec(k); return txt(td(+m[2] - 1, m[1].charCodeAt(0) - 65)); };
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const snackTxt = () => page.$eval('#snack-text', (x) => x.textContent);
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(100);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(100);
}
const pad = (n) => String(n).padStart(2, '0');
const fmtD = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Datos: categoría, producto, importe, fecha
const data = [['A1', 'Cat'], ['B1', 'Producto'], ['C1', 'Importe'], ['D1', 'Fecha'], ['E1', 'Vence'],
  ['A2', 'Bebidas'], ['B2', 'Agua'], ['C2', '100'], ['D2', '05/01/2026'],
  ['A3', 'Almacén'], ['B3', 'Arroz'], ['C3', '1500'], ['D3', '20/01/2026'],
  ['A4', 'Bebidas'], ['B4', 'Jugo'], ['C4', '800'], ['D4', '03/02/2026']];
for (const [k, v] of data) await typeAt(k, v);
await typeAt('E2', '=D2+30');
await typeAt('G1', '=SUMAR.SI(A2:A4;"Bebidas";C2:C4)');
await typeAt('G2', '=contar.si.conjunto(A2:A4;"B*";C2:C4;">500")');
await typeAt('G3', '=BUSCARV("Jugo";B2:C4;2;FALSO)');
await typeAt('G4', '=BUSCARX("Arroz";B2:B4;A2:A4)');
await typeAt('G5', '=INDICE(C2:C4;COINCIDIR("Agua";B2:B4;0))');
await typeAt('G6', '=UNIRCADENAS(", ";VERDADERO;B2:B4)');
await typeAt('G7', '=HOY()');
await typeAt('G8', '=AÑO(D3)&"-"&MES(D3)&"-"&DIA(D3)');
await typeAt('G9', '=FECHA(2026;12;25)-HOY()');
check('SUMAR.SI', await at('G1') === '900', await at('G1'));
check('CONTAR.SI.CONJUNTO (en minúsculas)', await at('G2') === '1', await at('G2'));
check('BUSCARV', await at('G3') === '800', await at('G3'));
check('BUSCARX', await at('G4') === 'Almacén', await at('G4'));
check('INDICE + COINCIDIR', await at('G5') === '100', await at('G5'));
check('UNIRCADENAS', await at('G6') === 'Agua, Arroz, Jugo', await at('G6'));
check('HOY se ve como fecha', await at('G7') === fmtD(new Date()), await at('G7'));
check('fecha escrita + 30 se ve como fecha', await at('E2') === '04/02/2026', await at('E2'));
check('AÑO/MES/DIA', await at('G8') === '2026-1-20', await at('G8'));
const dias = Math.round((Date.UTC(2026, 11, 25) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86400000);
check('resta de fechas = días (número)', await at('G9') === String(dias), await at('G9'));
await setName('G3'); await wait(100);
check('barra de fórmula en mayúsculas', await page.$eval('#formula', (x) => x.value) === '=BUSCARV("Jugo";B2:C4;2;FALSO)');
await setName('G2'); await wait(100);
check('lo escrito en minúsculas queda como se escribió', /^=contar\.si\.conjunto/i.test(await page.$eval('#formula', (x) => x.value)), await page.$eval('#formula', (x) => x.value));
// Cambiar un dato recalcula
await typeAt('C4', '900');
check('recalcula SUMAR.SI y BUSCARV', await at('G1') === '1000' && await at('G3') === '900', `${await at('G1')} ${await at('G3')}`);
// Errores con aviso
await typeAt('H1', '=BUSCARV("Pan";B2:C4;2;FALSO)');
check('#N/D', await at('H1') === '#N/D' && await page.$eval(td(0, 7), (x) => x.classList.contains('err')));
check('aviso de #N/D', /No se encontró/.test(await snackTxt()), await snackTxt());
await typeAt('H2', '=BUSCARV("Jugo";B2:C4;5;FALSO)');
check('#¡REF! de columna', await at('H2') === '#¡REF!');
await shot('1-grilla');

// 2) Lista «fx»: grupos nuevos y una función nueva
await setName('H3'); await page.tap('#btn-fx'); await wait(250);
const items = await page.$$eval('#menu-items button', (b) => b.map((x) => x.textContent));
check('fx tiene SUMAR.SI', items.some((t) => t.startsWith('SUMAR.SI(')));
check('fx tiene BUSCARX con la nota de Excel', items.some((t) => t.startsWith('BUSCARX(') && /2021\/365/.test(t)));
check('fx tiene HOY() y AÑO', items.some((t) => t.startsWith('HOY()')) && items.some((t) => t.startsWith('AÑO(')));
await shot('2-fx');
await menuItem('BUSCARX('); await wait(200);
check('fx empieza =BUSCARX(', await page.$eval('#formula', (x) => x.value) === '=BUSCARX(', await page.$eval('#formula', (x) => x.value));
await page.keyboard.press('Escape'); await wait(150);

// 3) Reporte: las fechas calculadas se ven como fecha
await page.tap('.vb[data-v="reporte"]'); await wait(400);
const rep = await page.$$eval('#rep-table tbody tr[data-r]', (rs) => rs.map((r) => r.textContent));
check('Reporte: Vence como fecha', rep.some((t) => t.includes('04/02/2026')), rep[0]);
await shot('3-reporte');
// 4) Ficha (tocando la primera fila del Reporte)
await page.tap('#rep-table tbody tr[data-r="1"] td:nth-child(2)'); await wait(400);
check('Ficha: Vence como fecha', await page.$eval('#ficha-fields input[data-c="4"]', (x) => x.value) === '04/02/2026', await page.$eval('#ficha-fields input[data-c="4"]', (x) => x.value));
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 5) Volver a la app otro día: HOY() se recalcula (se simula cambiando la fecha del navegador)
await page.evaluate(() => {
  const D = Date; const plus = 2 * 86400000;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + plus); } static now() { return D.now() + plus; } };
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
  document.dispatchEvent(new Event('visibilitychange'));
});
await wait(200);
const d2 = new Date(Date.now() + 2 * 86400000);
check('HOY recalculado al volver', await at('G7') === fmtD(d2), await at('G7'));

// 6) Recargar: se guardó
await wait(600);
await page.reload({ waitUntil: 'networkidle0' }); await wait(500);
await page.tap('.vb[data-v="tabla"]'); await wait(300);
check('tras recargar', await at('G4') === 'Almacén' && await at('E2') === '04/02/2026');
check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `HAY ${mal} ERRORES` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
