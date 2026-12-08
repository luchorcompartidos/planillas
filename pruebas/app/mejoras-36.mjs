// Prueba en Chrome (celular de 360 px con toques) de la v0.1.1 (etapa 1 de las mejoras del 2026-12-08): pie con
// porcentajes (en % y en decimal), Largo y fechas en varios formatos; flechas Anterior / Siguiente en las pestañas de
// hojas y en la tira de planillas; volver al mismo lugar (celda o rango elegido) al cambiar de hoja, de planilla o
// ir al Índice; Eliminar filas y columnas (también las vacías del final: la grilla se achica) y varias de una vez;
// insertar y agregar preguntando cuántas. Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (m36-*.png).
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/m36-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const menuTexts = () => page.$$eval('#menu-items button', (b) => b.map((x) => x.textContent));
const okDialog = () => page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); });
const dialogIn = (v) => page.$eval('#dialog-input', (x, v) => { x.value = v; }, v);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const nameBox = () => page.$eval('#name-box', (x) => x.value);
const noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(120);
}
const pie = () => page.$eval('#statbar', (x) => (x.hidden ? '(oculto)' : x.querySelector('#st-btn').textContent.trim()));
const hojas = () => page.$$eval('#hojabar .hj', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}`).join(' | '));
const tira = () => page.$$eval('#filebar .fl', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}`).join(' | '));
const size = () => page.evaluate(() => ({ r: document.querySelectorAll('#grid tbody th[data-r]').length, c: document.querySelectorAll('#grid thead th[data-c]').length }));
const cellTxt = (r, c) => page.$eval(`#grid tbody tr td[data-r="${r}"][data-c="${c}"]`, (x) => x.textContent).catch(() => null);
const more = async (t) => { await page.tap('#btn-more'); await wait(250); return menuItem(t); };

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Pie: porcentajes, Largo, texto solo, fechas
await typeAt('A1', '25%'); await typeAt('A2', '12,5%'); await typeAt('A3', 'hola mundo'); await typeAt('A4', '08/12/2026');
await typeAt('B1', '0,5');
await setName('A1:A2'); await wait(100);
check('porcentajes: % y al lado el decimal', await pie() === 'Suma: 37,5 % 0,375Recuento: 2Promedio: 18,75 % 0,1875Largo (total): 8', await pie());
await setName('A1'); await wait(100);
check('un porcentaje', await pie() === 'Suma: 25 % 0,25Recuento: 1Promedio: 25 % 0,25Largo: 3', await pie());
await setName('A1:B1'); await wait(100);
check('porcentaje y número común: sin %', await pie() === 'Suma: 0,75Recuento: 2Promedio: 0,38Largo (total): 6', await pie());
await setName('A3'); await wait(100);
check('texto: solo el Largo', await pie() === 'Largo: 10', await pie());
await setName('A4'); await wait(100);
check('fecha: varios formatos y el Largo', await pie() === 'Fecha: 08/12/2026 · 8/12/26 · 08-dic-26 · 8 dic 2026 · dic-26 · mar 8/12/2026 · 2026-12-08Largo: 10', await pie());
await shot('1-pie-fecha');
await setName('C1'); await wait(100);
check('celda vacía: Σ', await pie() === 'Σ', await pie());
const fs = await page.$eval('#st-btn', (x) => parseFloat(getComputedStyle(x).fontSize));
check('pie más grande (14,5 px)', fs >= 14, String(fs));
await page.tap('#st-btn'); await wait(200);
check('Largo se puede apagar', await page.$$eval('#dialog-body [data-st="largo"]', (x) => x.length === 1 && x[0].checked));
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);

// 2) Eliminar e insertar varias
let s0 = await size();
check('planilla nueva: 50 filas y 12 columnas', s0.r === 50 && s0.c === 12, JSON.stringify(s0));
await setName('A30:A50'); await page.tap('#btn-more'); await wait(250);
const tx = await menuTexts();
check('el menú dice Eliminar (y Borrar contenido aparte)', tx.some((t) => t.startsWith('Eliminar filas 30:50')) && tx.some((t) => t.startsWith('Borrar contenido')) && !tx.some((t) => t.startsWith('Borrar fila')), tx.filter((t) => /Eliminar|Borrar/.test(t)).join(' | '));
await menuItem('Eliminar filas 30:50'); await wait(300);
s0 = await size();
check('eliminar filas vacías del final: quedan 29', s0.r === 29, JSON.stringify(s0));
check('aviso', (await page.$eval('#snack-text', (x) => x.textContent)) === '21 filas eliminadas (30:50)');
await setName('J1:L1'); await more('Eliminar columnas J:L'); await wait(300);
s0 = await size();
check('eliminar columnas vacías del final: quedan 9', s0.c === 9, JSON.stringify(s0));
await page.tap('#btn-undo'); await wait(300);
check('Deshacer vuelve a 12 columnas', (await size()).c === 12, JSON.stringify(await size()));
// Volver a abrir la app: el tamaño se respeta (antes volvía a 50 filas)
await page.reload({ waitUntil: 'networkidle0' }); await wait(500);
check('al volver a abrir: 29 filas', (await size()).r === 29, JSON.stringify(await size()));
// Insertar varias preguntando cuántas
await setName('A2'); await more('Insertar filas arriba');
await page.waitForSelector('#dialog-input'); await wait(100);
check('pregunta cuántas (propone 1)', await page.$eval('#dialog-input', (x) => x.value) === '1' && await page.$eval('#dialog-title', (x) => x.textContent) === 'Insertar filas arriba de la 2');
await dialogIn('3'); await okDialog(); await wait(300);
check('3 filas insertadas: «12,5%» de A2 bajó a A5', await cellTxt(4, 0) === '12,5%' && (await size()).r === 32, `${await cellTxt(4, 0)} ${JSON.stringify(await size())}`);
// Eliminar las 3 elegidas de una vez
await setName('A2:A4'); await more('Eliminar filas 2:4'); await wait(300);
check('3 filas eliminadas de una vez: vuelve a A2', await cellTxt(1, 0) === '12,5%' && (await size()).r === 29);
// Columnas: insertar 2 a la izquierda de B con lo elegido (B1:C1 → propone 2)
await setName('B1:C1'); await more('Insertar columnas a la izquierda');
await page.waitForSelector('#dialog-input'); await wait(100);
check('propone 2 (las elegidas)', await page.$eval('#dialog-input', (x) => x.value) === '2');
await okDialog(); await wait(300);
check('B1 pasó a D1', await cellTxt(0, 3) === '0,5', String(await cellTxt(0, 3)));
await setName('A1'); await more('Agregar filas al final'); await page.waitForSelector('#dialog-input'); await dialogIn('4'); await okDialog(); await wait(300);
check('agregar 4 filas al final', (await size()).r === 33, JSON.stringify(await size()));
await shot('2-eliminar');

// 3) Hojas: flechas y volver al mismo lugar
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('#aj-hojas', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await setName('B3:C6'); await wait(100);
await noSnack(); await page.tap('#hojabar .hj-add'); await wait(300);
await noSnack(); await page.tap('#hojabar .hj-add'); await wait(300);
check('tres hojas, en la 3', await hojas() === 'Hoja1 | Hoja2 | Hoja3*', await hojas());
check('flecha ▶ apagada en la última', await page.$eval('#hojabar [data-act="next"]', (x) => x.disabled));
await setName('D7'); await wait(100);
await noSnack(); await page.tap('#hojabar [data-act="prev"]'); await wait(300);
check('◀: Hoja2', await hojas() === 'Hoja1 | Hoja2* | Hoja3', await hojas());
await noSnack(); await page.tap('#hojabar [data-act="prev"]'); await wait(300);
check('◀: Hoja1, con B3:C6 elegido como se dejó', await hojas() === 'Hoja1* | Hoja2 | Hoja3' && await nameBox() === 'B3:C6', `${await hojas()} ${await nameBox()}`);
check('◀ apagada en la primera', await page.$eval('#hojabar [data-act="prev"]', (x) => x.disabled));
await noSnack(); await page.tap('#hojabar [data-act="next"]'); await wait(300);
await noSnack(); await page.tap('#hojabar [data-act="next"]'); await wait(300);
check('▶ ▶: Hoja3 con D7', await hojas() === 'Hoja1 | Hoja2 | Hoja3*' && await nameBox() === 'D7', `${await hojas()} ${await nameBox()}`);
await shot('3-hojas-flechas');

// 4) Planillas: flechas, Índice y volver al mismo lugar (con desplazamiento)
await noSnack(); await page.tap('#hojabar [data-act="prev"]'); await page.tap('#hojabar [data-act="prev"]'); await wait(300);
await setName('E20:F25'); await wait(150);
const top1 = await page.$eval('#grid-wrap', (x) => x.scrollTop);
await page.tap('#filebar .fl-add'); await wait(300);
await page.$eval('#dialog input', (x) => { x.value = 'Segunda'; }); await okDialog(); await wait(500);
await page.tap('.vb[data-v="tabla"]'); await wait(300);
check('tira: Índice | Planilla 1 | Segunda*', await tira() === 'Índice | Planilla 1 | Segunda*', await tira());
await setName('C2'); await wait(100);
await page.tap('#filebar [data-act="prev"]'); await wait(500);
check('◀: Planilla 1 en la Hoja1, con E20:F25 y el mismo desplazamiento', await tira() === 'Índice | Planilla 1* | Segunda' && await nameBox() === 'E20:F25' && Math.abs(await page.$eval('#grid-wrap', (x) => x.scrollTop) - top1) < 3,
  `${await tira()} ${await nameBox()} ${top1}/${await page.$eval('#grid-wrap', (x) => x.scrollTop)}`);
await page.tap('#filebar [data-act="prev"]'); await wait(500);
check('◀: el Índice', await tira() === 'Índice* | Planilla 1 | Segunda' && !(await page.$eval('#indice', (x) => x.hidden)), await tira());
check('◀ apagada en el Índice', await page.$eval('#filebar [data-act="prev"]', (x) => x.disabled));
await page.tap('#filebar [data-act="next"]'); await wait(500);
check('▶: vuelve a Planilla 1 igual', await tira() === 'Índice | Planilla 1* | Segunda' && await nameBox() === 'E20:F25', `${await tira()} ${await nameBox()}`);
await page.tap('#filebar [data-act="next"]'); await wait(500);
check('▶: Segunda con C2', await tira() === 'Índice | Planilla 1 | Segunda*' && await nameBox() === 'C2', `${await tira()} ${await nameBox()}`);
check('▶ apagada en la última', await page.$eval('#filebar [data-act="next"]', (x) => x.disabled));
await shot('4-tira-flechas');
// Al volver a abrir la app, también
await page.tap('#filebar [data-act="prev"]'); await wait(500);
await page.reload({ waitUntil: 'networkidle0' }); await wait(600);
check('al volver a abrir la app: E20:F25', await nameBox() === 'E20:F25', await nameBox());

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
await browser.close();
