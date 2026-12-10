// Prueba en Chrome (celular de 360 px con toques y PC con teclado) de la v0.0.34: recálculo al cambiar o borrar una celda,
// barra de formatos, Copiar formato (brocha), asistente de fórmulas (lista al escribir «=», filtrar, tocar, Tab, ayuda de
// argumentos), pegado especial (valores, formato, fórmulas, transponer, vínculo, anchos, saltar vacías), «Varias hojas» de
// cada planilla y la tira de planillas de arriba. Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (m34-*.png).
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/m34-${n}.png` });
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
// Lo guardado (IndexedDB) de la planilla abierta
const stored = () => page.evaluate(async () => {
  const id = localStorage.getItem('planillas-ultimo');
  const db = await new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => ok(r.result); });
  return new Promise((ok) => { const q = db.transaction('files').objectStore('files').get(id); q.onsuccess = () => ok(q.result); });
});
const cellsNow = async () => { await wait(450); return (await stored()).cells; };
const stylesNow = async () => { await wait(450); return (await stored()).styles || {}; };

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Recálculo: al cambiar y al borrar una celda, las fórmulas que dependen de ella se ven al día
await typeAt('A1', '5'); await typeAt('B1', '=A1*2'); await typeAt('C1', '=B1+1');
check('B1 = 10 y C1 = 11', await txt(td(0, 1)) === '10' && await txt(td(0, 2)) === '11', `${await txt(td(0, 1))} ${await txt(td(0, 2))}`);
await typeAt('A1', '7');
check('al cambiar A1: B1 = 14 y C1 = 15 (en cadena)', await txt(td(0, 1)) === '14' && await txt(td(0, 2)) === '15', `${await txt(td(0, 1))} ${await txt(td(0, 2))}`);
await setName('A1'); await page.tap('#btn-clear'); await wait(200);
check('al borrar A1 (una celda): B1 = 0 y C1 = 1', await txt(td(0, 1)) === '0' && await txt(td(0, 2)) === '1', `${await txt(td(0, 1))} ${await txt(td(0, 2))}`);
await typeAt('A1', '3');
// Enter del celular (salto de renglón) antes de tocar otra celda: no queda el renglón vacío
await setName('A1'); await page.tap('#formula'); await wait(100);
await page.$eval('#formula', (x) => { x.value = '8\n'; x.dispatchEvent(new Event('input', { bubbles: true })); });
await page.tap(td(4, 4)); await wait(300);
// v0.2.4: A1 tenía algo, así que tocar fuera pregunta: Confirmar
await page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent === 'Confirmar')?.click(); }); await wait(300);
check('«8» + salto al final: queda 8 y B1 = 16', (await cellsNow()).A1 === '8' && await txt(td(0, 1)) === '16', `${JSON.stringify((await stored()).cells.A1)} ${await txt(td(0, 1))}`);

// 2) Barra de formatos
check('barra de formatos en la Grilla', await page.$eval('#fmtbar', (x) => !x.hidden && x.querySelectorAll('button').length > 15));
await setName('A1');
await page.tap('#fmtbar [data-q="b"]'); await wait(150);
check('Negrita desde la barra (y queda marcada)', (await stylesNow()).A1?.b === 1 && await page.$eval('#fmtbar [data-q="b"]', (x) => x.classList.contains('on')));
await page.tap('#fmtbar [data-q="bg"]'); await wait(150);
check('relleno: ventanita de colores', await page.$eval('.fb-pop', (x) => !x.hidden && x.querySelectorAll('.sw').length > 5));
await shot('1-relleno');
await page.tap('.fb-pop .sw[data-v="#FFFF00"]'); await wait(150);
check('relleno amarillo (y se cierra)', (await stylesNow()).A1?.bg === '#FFFF00' && await page.$eval('.fb-pop', (x) => x.hidden));
await page.tap('#fmtbar [data-q="center"]'); await wait(120);
await page.tap('#fmtbar [data-q="cur"]'); await wait(150);
let st = await stylesNow();
check('centrado y moneda', st.A1?.ha === 'center' && st.A1?.nf === '"$ "#,##0.00', JSON.stringify(st.A1));
check('se ve como moneda', /\$/.test(await txt(td(0, 0))), await txt(td(0, 0)));
await page.tap('#fmtbar [data-q="cur"]'); await wait(150);
check('moneda otra vez: Automático', !(await stylesNow()).A1?.nf);
await setName('B1');
check('la barra muestra la celda activa (B1 sin negrita)', !(await page.$eval('#fmtbar [data-q="b"]', (x) => x.classList.contains('on'))));
await page.tap('#fmtbar [data-q="bd"]'); await wait(150);
await page.tap('.fb-pop [data-pf="bd"][data-v="all"]'); await wait(150);
check('bordes desde la barra', !!(await stylesNow()).B1?.bd?.t);
await page.tap('#fmtbar [data-q="clr"]'); await wait(150);
check('Borrar formato', !(await stylesNow()).B1);

// 3) Copiar formato (brocha)
await setName('A1');
await page.tap('#fmtbar [data-q="brush"]'); await wait(150);
check('brocha activa (botón marcado y aviso)', await page.$eval('#fmtbar [data-q="brush"]', (x) => x.classList.contains('on')) && /Copiar formato/.test(await snackTxt()), await snackTxt());
await shot('2-brocha');
await page.tap(td(2, 2)); await wait(250);
st = await stylesNow();
check('C3 con el formato de A1', st.C3?.b === 1 && st.C3?.bg === '#FFFF00' && st.C3?.ha === 'center', JSON.stringify(st.C3));
check('la brocha se usa una vez', !(await page.$eval('#fmtbar [data-q="brush"]', (x) => x.classList.contains('on'))));
check('el valor de C3 no cambia', !(await stored()).cells.C3);
await page.tap('#btn-undo'); await wait(250);
check('Deshacer: C3 sin formato', !(await stylesNow()).C3);
// Desde el menú de la celda y sobre un rango (rango elegido con el cuadro de nombre)
await setName('A1'); await page.tap('#btn-more'); await wait(200);
await menuItem('Copiar formato de A1'); await wait(150);
await page.$eval('#name-box', (x) => { x.focus(); x.value = 'D2:E3'; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await wait(150);
await page.evaluate(() => { document.getElementById('grid-wrap').focus(); document.getElementById('grid-wrap').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await wait(250);
st = await stylesNow();
check('brocha sobre el rango D2:E3 (Enter)', ['D2', 'D3', 'E2', 'E3'].every((k) => st[k]?.bg === '#FFFF00'), Object.keys(st).join(','));

// 4) Asistente de fórmulas
await setName('A5'); await page.tap('#formula'); await wait(100);
await page.$eval('#formula', (x) => { x.value = ''; });
await page.keyboard.type('='); await wait(150);
const acN = () => page.evaluate(() => { const b = document.querySelector('.fxa'); return b && !b.hidden ? b.querySelectorAll('.fxa-i').length : 0; });
check('al escribir «=» aparece la lista de funciones', await acN() > 30, String(await acN()));
await shot('3-lista');
await page.keyboard.type('su'); await wait(150);
const names = () => page.evaluate(() => [...document.querySelectorAll('.fxa .fxa-i b')].map((x) => x.textContent));
let ns = await names();
check('con «su»: SUMA primero, sin las que no empiezan así al principio', ns[0] === 'SUMA' && ns.includes('SUMAR.SI') && !ns.includes('PROMEDIO'), ns.join(' '));
await page.keyboard.type('mar.s'); await wait(150);
ns = await names();
check('«sumar.s» acota a SUMAR.SI…', ns.every((n) => n.startsWith('SUMAR.SI')) && ns.length === 2, ns.join(' '));
for (let i = 0; i < 7; i++) await page.keyboard.press('Backspace');
await wait(150);
await page.keyboard.type('pr'); await wait(150); // «=pr»
ns = await names();
check('«pr»: PROMEDIO…', ns[0] && ns[0].startsWith('PROMEDIO'), ns.join(' '));
await page.tap('.fxa .fxa-i[data-i="0"]'); await wait(200);
check('tocar la primera pone «=PROMEDIO(» y el foco sigue en el campo', await page.$eval('#formula', (x) => x.value) === '=PROMEDIO(' && await page.evaluate(() => document.activeElement.id) === 'formula', await page.$eval('#formula', (x) => x.value));
check('ayuda de argumentos (número1 resaltado)', await page.evaluate(() => { const b = document.querySelector('.fxa'); return !b.hidden && b.classList.contains('hint') && b.querySelector('u')?.textContent === 'número1'; }));
await shot('4-ayuda');
await page.keyboard.type('A1;'); await wait(150);
check('después de «;»: el segundo argumento', await page.evaluate(() => document.querySelector('.fxa u')?.textContent) === '[número2]');
await page.keyboard.type('B1)'); await page.keyboard.press('Enter'); await wait(200);
check('PROMEDIO(A1;B1) = 12', await txt(td(4, 0)) === '12', await txt(td(4, 0)));
check('la lista se cierra al terminar', await page.evaluate(() => document.querySelector('.fxa').hidden));
// Una referencia (A1) no muestra la lista; «c» sí
await setName('A6'); await page.tap('#formula'); await wait(100);
await page.$eval('#formula', (x) => { x.value = ''; });
await page.keyboard.type('=A1+c'); await wait(150);
check('«=A1+c»: lista con CONTAR…', (await names()).some((n) => n.startsWith('CONTAR')));
await page.keyboard.type('1'); await wait(150);
check('«c1» es una celda: sin lista', await acN() === 0);
await page.keyboard.press('Escape'); await wait(100);
check('Esc cancela la edición', await page.evaluate(() => document.activeElement.id !== 'formula'));

// 5) Pegado especial
await typeAt('G1', '10'); await typeAt('G2', '=G1*3'); await typeAt('H1', 'texto'); // H2 vacía
await setName('G1:H2'); await page.tap('#fmtbar [data-q="b"]'); await wait(150);
await page.evaluate(() => { const s = window.__dbgSheet; }); // nada
await setName('G1:H2'); await page.tap('#btn-copy'); await wait(200);
check('aviso de copiar menciona el pegado especial', /pegado especial/.test(await snackTxt()), await snackTxt());
const special = async (dest, m) => { await setName(dest); await page.tap('#btn-more'); await wait(200); await menuItem('Pegado especial'); await wait(200); await menuItem(m); await wait(300); };
await special('J1', 'Sólo valores');
let c = await cellsNow(); st = await stylesNow();
check('Sólo valores: el resultado (30), sin fórmula ni formato', c.J1 === '10' && c.J2 === '30' && c.K1 === 'texto' && !st.J1 && !st.J2, JSON.stringify([c.J1, c.J2, c.K1, st.J1]));
await special('J4', 'Sólo formato');
c = await cellsNow(); st = await stylesNow();
check('Sólo formato: negrita sin valores', st.J4?.b === 1 && st.K5?.b === 1 && !c.J4 && !c.J5);
await special('J7', 'Sólo fórmulas');
c = await cellsNow(); st = await stylesNow();
check('Sólo fórmulas: =J7*3 corrida, sin formato', c.J8 === '=J7*3' && !st.J7, JSON.stringify([c.J8, st.J7]));
await special('M1', 'Transponer');
c = await cellsNow();
check('Transponer: G1:H2 → M1:N2 con filas ↔ columnas', c.M1 === '10' && c.N1 === '=M1*3' && c.M2 === 'texto' && !c.N2, JSON.stringify([c.M1, c.N1, c.M2, c.N2]));
await special('P1', 'Pegar vínculo');
c = await cellsNow();
check('Pegar vínculo: =G1, =G2, =H1…', c.P1 === '=G1' && c.P2 === '=G2' && c.Q1 === '=H1', JSON.stringify([c.P1, c.P2, c.Q1]));
check('el vínculo muestra el valor (30)', await txt(td(1, 15)) === '30', await txt(td(1, 15)));
await typeAt('S2', 'queda');
await special('R1', 'Saltar celdas vacías');
c = await cellsNow();
check('Saltar celdas vacías: S2 no se borra', c.S2 === 'queda' && c.R1 === '10', JSON.stringify([c.S2, c.R1]));
// Anchos
await page.evaluate(() => { /* ancho de G con el menú */ });
await setName('G1'); await page.tap('#btn-more'); await wait(200); await menuItem('Ancho de columna G'); await wait(200);
await page.$eval('#dialog input', (x) => { x.value = '30'; }); await page.evaluate(() => { const b = [...document.querySelectorAll('#dialog-actions button')].pop(); b.click(); }); await wait(300);
await setName('G1:H2'); await page.tap('#btn-copy'); await wait(150);
await special('U1', 'Sólo anchos');
const sd = await stored();
check('Sólo anchos de columna: U toma el ancho de G', sd.colW && sd.colW[20] != null && sd.colW[20] === sd.colW[6], JSON.stringify(sd.colW));
// Pegar (largo) y Ctrl+Mayús+V
const lp = await page.evaluate(() => { const b = document.getElementById('btn-paste'); b.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return !document.getElementById('menu').hidden && document.getElementById('menu-title').textContent; });
check('mantener apretado Pegar: menú de pegado especial', /Pegado especial/.test(lp || ''), lp);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await shot('5-pegado');

// 6) Tira de planillas y Varias hojas de cada planilla
check('tira de planillas arriba con la abierta marcada', await page.$eval('#filebar', (x) => !x.hidden && x.querySelectorAll('.fl[data-id]').length === 1 && !!x.querySelector('.fl.on')));
await page.tap('#filebar .fl-add'); await wait(300);
await page.$eval('#dialog input', (x) => { x.value = 'Gastos'; }); await page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await wait(500);
let tabs = await page.$$eval('#filebar .fl[data-id]', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}`));
check('«+» crea «Gastos» y queda abierta en la tira', tabs.length === 2 && tabs[1] === 'Gastos*', tabs.join(' | '));
await shot('6-tira');
await page.tap('#filebar .fl[data-id]:not(.on)'); await wait(400);
tabs = await page.$$eval('#filebar .fl[data-id]', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}`));
check('tocar la otra pestaña la abre', tabs[0].endsWith('*') && await page.$eval('#file-title', (x) => x.textContent) !== 'Gastos', tabs.join(' | '));
// Varias hojas en esta (la primera), no en Gastos
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await shot('7-config');
check('Configuración: por planilla y del dispositivo', await page.$eval('#dialog-body', (x) => /Esta planilla/.test(x.textContent) && !!x.querySelector('[data-area="tira"]') && !!x.querySelector('[data-area="formatos"]')));
await page.$eval('#aj-hojas', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('Varias hojas activado en esta planilla (pestañas abajo)', await page.$eval('#hojabar', (x) => !x.hidden && !!x.querySelector('.hj-add')));
await page.tap('#filebar .fl[data-id]:not(.on)'); await wait(400);
check('en «Gastos» sigue desactivado', await page.$eval('#hojabar', (x) => x.hidden));
await page.tap('#filebar .fl[data-id]:not(.on)'); await wait(400);
check('al volver, la primera sigue con pestañas', await page.$eval('#hojabar', (x) => !x.hidden));
// Renombrar desde la tira (tocar la abierta = menú)
await page.tap('#filebar .fl.on'); await wait(300);
check('tocar la abierta: menú de la planilla', await page.$eval('#menu', (x) => !x.hidden) && await page.evaluate(() => [...document.querySelectorAll('#menu-items button')].some((b) => b.textContent.startsWith('Varias hojas: desactivar'))));
await menuItem('Renombrar'); await wait(200);
await page.$eval('#dialog input', (x) => { x.value = 'Ventas'; }); await page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await wait(600);
await page.evaluate(() => { const c = document.getElementById('files-close'); if (!document.getElementById('files').hidden) c.click(); }); await wait(200);
tabs = await page.$$eval('#filebar .fl[data-id]', (b) => b.map((x) => x.textContent));
check('renombrar se ve en la tira', tabs.includes('Ventas'), tabs.join(' | '));
// Esconder la barra de formatos y la tira
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('[data-area="formatos"]', (x) => x.click()); await page.$eval('[data-area="tira"]', (x) => x.click()); await wait(150);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('sin barra de formatos ni tira', await page.$eval('#fmtbar', (x) => x.hidden) && await page.$eval('#filebar', (x) => x.hidden));
await page.reload({ waitUntil: 'networkidle0' }); await wait(400);
check('al recargar siguen escondidas', await page.$eval('#fmtbar', (x) => x.hidden) && await page.$eval('#filebar', (x) => x.hidden));
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('[data-area="formatos"]', (x) => x.click()); await page.$eval('[data-area="tira"]', (x) => x.click()); await wait(150);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);

// 7) PC: Tab del asistente y Ctrl+Mayús+V
const pc = await ctx.newPage();
await pc.setViewport({ width: 1200, height: 800 });
await pc.setRequestInterception(true);
pc.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
pc.on('pageerror', (e) => errs.push(e.message));
await pc.goto(URL0, { waitUntil: 'networkidle0' }); await wait(400);
await pc.click('.vb[data-v="tabla"]'); await wait(300);
await pc.click(td(9, 0)); await wait(100);
await pc.keyboard.type('=sum'); await wait(200);
check('PC: escribir en la celda abre la lista (cuadro de la celda)', await pc.evaluate(() => !document.querySelector('.fxa').hidden && document.activeElement.id === 'cell-ed'));
await pc.keyboard.press('Tab'); await wait(150);
check('PC: Tab pone «=SUMA(»', await pc.$eval('#cell-ed', (x) => x.value) === '=SUMA(', await pc.$eval('#cell-ed', (x) => x.value));
await pc.keyboard.type('A1:A2'); await pc.keyboard.press('Enter'); await wait(200);
await pc.click(td(10, 0)); await wait(100);
await pc.keyboard.type('=pro'); await wait(150);
await pc.keyboard.press('ArrowDown'); await pc.keyboard.press('ArrowDown'); await wait(100);
const second = await pc.evaluate(() => document.querySelector('.fxa .fxa-i.on b')?.textContent);
await pc.keyboard.press('Enter'); await wait(150);
check('PC: ↓ ↓ y Enter usa la elegida', await pc.$eval('#cell-ed', (x) => x.value) === `=${second}(`, `${second} ${await pc.$eval('#cell-ed', (x) => x.value)}`);
await pc.keyboard.type('su'); await wait(150);
await pc.keyboard.press('Escape'); await wait(100);
check('PC: Esc cierra la lista sin cancelar', await pc.evaluate(() => document.querySelector('.fxa').hidden && document.activeElement.id === 'cell-ed'));
await pc.keyboard.press('Escape'); await wait(100);
await pc.screenshot({ path: `${SHOTS}/m34-8-pc.png` });

console.log(errs.length ? `ERRORES: ${errs.join(' | ')}` : 'sin errores de JavaScript');
console.log(mal ? `${mal} MAL` : 'TODO OK');
await browser.close();
