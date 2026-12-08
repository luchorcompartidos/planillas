// Prueba en Chrome de la v0.2.2: PC de 1200 px (mouse y teclado) → Supr pregunta Eliminar o Borrar, Mayús+flechas sin
// mover el otro eje, varios rangos con Ctrl (pie, formato, Borrar), color de la pestaña de la hoja (Deshacer, al recargar)
// y «Pegar vínculo» desde otra hoja (sin el «!» de más); celular de 360 px → esconder cada área desde su botón ▴/▾,
// el botoncito para volver a verla (encima de la planilla, sin ocupar lugar) y el acceso directo a Vista.
// Antes: bash pruebas/app/armar.sh. Capturas: m39-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.createBrowserContext();
await ctx.overridePermissions('http://localhost:8765', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
const page = await ctx.newPage();
await page.setViewport({ width: 1200, height: 800 });
await page.evaluateOnNewDocument(() => { localStorage.setItem('planillas-varias-hojas', '1'); });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
let P = page;
const shot = (n) => P.screenshot({ path: `${SHOTS}/m39-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => P.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await P.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const stored = () => P.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result[0]); }; }));
const noSnack = () => P.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
async function put(refName, text) { await setName(refName); await P.focus('#grid-wrap'); await P.keyboard.type(text); await P.keyboard.press('Enter'); await wait(120); }
const stat = () => P.$eval('#st-btn', (x) => x.textContent);
const nameBox = () => P.$eval('#name-box', (x) => x.value);
const dialogBtns = () => P.$$eval('#dialog-actions button', (b) => b.map((x) => x.textContent));
const dialogClick = (t) => P.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.click('.vb[data-v="tabla"]'); await wait(300);

// ---------- 1) «Pegar vínculo» desde otra hoja ----------
await put('A1', '1'); await put('A2', '2'); await put('B1', '10'); await put('C3', '100');
await setName('A1'); await page.focus('#grid-wrap'); await page.keyboard.down('Shift'); await page.keyboard.press('ArrowDown'); await page.keyboard.up('Shift');
await page.evaluate(() => document.getElementById('btn-copy').click()); await wait(200);
await page.click('#hojabar [data-act="add"]'); await wait(400);
await setName('B2'); await noSnack();
await page.evaluate(() => document.getElementById('btn-paste').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))); await wait(200);
check('pegado especial → Pegar vínculo', await menuItem('Pegar vínculo')); await wait(400);
let f = await stored();
const h2 = (f.hojas || [])[0] || {};
check('fórmula =Hoja1!A1 (sin «!!»)', h2.cells && h2.cells.B2 === '=Hoja1!A1' && h2.cells.B3 === '=Hoja1!A2', JSON.stringify(h2.cells));
check('muestra el valor (sin error)', await page.$eval(td(1, 1), (x) => x.textContent) === '1' && await page.$eval(td(2, 1), (x) => x.textContent) === '2', await page.$eval(td(1, 1), (x) => x.textContent));

// ---------- 2) Color de la pestaña ----------
await noSnack();
await page.click('#hojabar .hj.on'); await wait(200); // tocar la que se ve = su menú
check('menú de la hoja: «Color de la pestaña…»', await menuItem('Color de la pestaña')); await wait(200);
check('diálogo con colores', (await page.$$('#dialog-body [data-tc]')).length === 15);
await page.click('#dialog-body [data-tc="#00B050"]'); await wait(400);
let tab = await page.$eval('#hojabar .hj.on', (x) => [x.classList.contains('tc'), x.style.getPropertyValue('--tc')]);
check('la pestaña tiene el color', tab[0] && tab[1] === '#00B050', JSON.stringify(tab));
f = await stored();
check('guardado en la hoja (tc)', f.hojas[0].tc === '#00B050' && !f.tc, JSON.stringify([f.tc, f.hojas[0].tc]));
await page.click('#hojabar .hj:not(.on)'); await wait(400); // a la Hoja1: la otra, pintada entera
tab = await page.$eval('#hojabar .hj:not(.on)', (x) => [getComputedStyle(x).backgroundColor, getComputedStyle(x).color]);
check('la que no se ve: fondo del color y letra clara', tab[0] === 'rgb(0, 176, 80)' && tab[1] === 'rgb(255, 255, 255)', JSON.stringify(tab));
await shot('1-pestana');
await noSnack(); await page.click('#btn-undo'); await wait(400);
f = await stored();
check('Deshacer saca el color', !f.hojas[0].tc && !(await page.$('#hojabar .hj.tc')), JSON.stringify(f.hojas[0]));
await page.click('#btn-redo'); await wait(400);
await page.reload({ waitUntil: 'networkidle0' }); await wait(400);
check('al recargar sigue el color', !!(await page.$('#hojabar .hj.tc')));
if (await page.$eval('#grid-wrap', (x) => x.hidden)) { await page.click('.vb[data-v="tabla"]'); await wait(300); }
if (await page.$eval('#hojabar .hj.on', (x) => x.textContent) !== 'Hoja1') { await page.click('#hojabar .hj:not(.on)'); await wait(400); }

// ---------- 3) Varios rangos con Ctrl ----------
await setName('A1'); await page.click(td(0, 0)); await wait(100);
await page.keyboard.down('Control'); await page.click(td(2, 2)); await page.keyboard.up('Control'); await wait(200);
check('Ctrl + clic: dos celdas elegidas', await nameBox() === 'A1; C3' && (await page.$$('#grid td.rng')).length === 2, await nameBox());
check('pie: Suma de las dos (101)', /Suma: 101(?!\d)/.test(await stat()), await stat());
// Ctrl + arrastrar B1:B2
const b1 = await page.$eval(td(0, 1), (x) => { const q = x.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, q.height]; });
await page.keyboard.down('Control');
await page.mouse.move(b1[0], b1[1]); await page.mouse.down(); await page.mouse.move(b1[0], b1[1] + b1[2] * 1.2, { steps: 5 }); await page.mouse.up();
await page.keyboard.up('Control'); await wait(250);
check('Ctrl + arrastrar suma un rango', await nameBox() === 'A1; C3; B1:B2', await nameBox());
check('pie: 1 + 100 + 10 = 111 y Recuento 3', /Suma: 111(?!\d)/.test(await stat()) && /Recuento: 3(?!\d)/.test(await stat()), await stat());
// Ctrl + Mayús + clic agranda el último
await page.keyboard.down('Control'); await page.keyboard.down('Shift'); await page.click(td(1, 2)); await page.keyboard.up('Shift'); await page.keyboard.up('Control'); await wait(200);
check('Ctrl + Mayús + clic agranda el último rango', await nameBox() === 'A1; C3; B1:C2', await nameBox());
await put('C2', '5'); // escribir: vuelve a una celda sola
check('escribir deja una sola celda', await nameBox() === 'C3' || await nameBox() === 'C2', await nameBox());
await setName('A1'); await page.click(td(0, 0));
await page.keyboard.down('Control'); await page.click(td(2, 2)); await page.click(td(1, 2)); await page.keyboard.up('Control'); await wait(150);
check('pie con 1 + 100 + 5 (recalcula lo nuevo)', /Suma: 106(?!\d)/.test(await stat()), await stat());
await shot('2-varios');
// Formato a todos (Ctrl+B)
await page.keyboard.down('Control'); await page.keyboard.press('b'); await page.keyboard.up('Control'); await wait(700);
f = await stored();
check('Ctrl+B pone negrita en los tres', [f.styles.A1, f.styles.C3, f.styles.C2].every((s) => s && s.b) && !(f.styles.B1 && f.styles.B1.b), JSON.stringify(f.styles));
// Retroceso borra todos (sin preguntar)
await page.keyboard.press('Backspace'); await wait(700);
f = await stored();
check('Retroceso borra los tres', !f.cells.A1 && !f.cells.C3 && !f.cells.C2 && f.cells.B1 === '10', JSON.stringify(f.cells));
await noSnack(); await page.click('#btn-undo'); await wait(300);
f = await stored();
check('Deshacer los devuelve', f.cells.A1 === '1' && f.cells.C3 === '100' && f.cells.C2 === '5', JSON.stringify(f.cells));
await page.focus('#grid-wrap'); await page.keyboard.press('Escape'); await wait(100);
check('Esc deja la celda activa sola', !(await nameBox()).includes(';'), await nameBox());
// Supr con varios rangos: solo «Borrar»
await page.click(td(0, 0)); await page.keyboard.down('Control'); await page.click(td(2, 2)); await page.keyboard.up('Control'); await wait(100);
await page.keyboard.press('Delete'); await wait(200);
check('Supr con varios rangos: solo Borrar', JSON.stringify(await dialogBtns()) === JSON.stringify(['Cancelar', 'Borrar el contenido']), JSON.stringify(await dialogBtns()));
await dialogClick('Cancelar'); await wait(150);

// ---------- 4) Supr: Eliminar o Borrar ----------
await page.click('#grid thead th[data-c="1"]'); await wait(150); // columna B
await page.focus('#grid-wrap'); await page.keyboard.press('Delete'); await wait(200);
check('columna entera: Eliminar la columna B o Borrar', JSON.stringify(await dialogBtns()) === JSON.stringify(['Cancelar', 'Eliminar la columna B', 'Borrar el contenido']), JSON.stringify(await dialogBtns()));
check('Enter = Borrar (botón enfocado)', await page.evaluate(() => document.activeElement && document.activeElement.textContent) === 'Borrar el contenido');
await shot('3-supr');
await page.keyboard.press('Enter'); await wait(300);
f = await stored();
check('Borrar vació la columna B', !f.cells.B1 && f.cols >= 3, JSON.stringify(f.cells));
await noSnack(); await page.click('#btn-undo'); await wait(300);
await page.click('#grid thead th[data-c="1"]'); await page.focus('#grid-wrap'); await page.keyboard.press('Delete'); await wait(200);
await dialogClick('Eliminar la columna'); await wait(400);
f = await stored();
check('Eliminar sacó la columna B (C pasa a B)', f.cells.B3 === '100' && !f.cells.C3, JSON.stringify(f.cells));
await noSnack(); await page.click('#btn-undo'); await wait(300);
await page.click('#grid tbody th[data-r="2"]').catch(() => {}); await wait(150);
const rowHead = await page.$('#grid tbody tr th[data-r="2"], #grid tbody td.rn[data-r="2"]');
if (!rowHead) { await page.evaluate(() => { const th = document.querySelector('#grid tbody th[data-r="2"]') || [...document.querySelectorAll('#grid tbody tr')][2].cells[0]; th.click(); }); await wait(150); }
await page.focus('#grid-wrap'); await page.keyboard.press('Delete'); await wait(200);
check('fila entera: Eliminar la fila 3 o Borrar', JSON.stringify(await dialogBtns()) === JSON.stringify(['Cancelar', 'Eliminar la fila 3', 'Borrar el contenido']), JSON.stringify(await dialogBtns()));
await page.keyboard.press('Escape'); await dialogClick('Cancelar'); await wait(150);
await page.click(td(0, 0)); await page.focus('#grid-wrap'); await page.keyboard.press('Delete'); await wait(200);
check('una celda: las dos Eliminar y Borrar', JSON.stringify(await dialogBtns()) === JSON.stringify(['Cancelar', 'Eliminar la fila 1', 'Eliminar la columna A', 'Borrar el contenido']), JSON.stringify(await dialogBtns()));
await dialogClick('Cancelar'); await wait(150);

// ---------- 5) Mayús + flechas: no se mueve el otro eje ----------
await put('A300', 'fin'); await put('AD1', 'ancho');
await setName('AD1'); await wait(200);
await page.click('#grid thead th[data-c="29"]'); await wait(200); // columna AD entera
await page.$eval('#grid-wrap', (x) => { x.scrollTop = 0; }); await wait(250);
const left0 = await page.$eval('#grid-wrap', (x) => x.scrollLeft);
await page.focus('#grid-wrap');
await page.keyboard.down('Shift'); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft'); await page.keyboard.up('Shift'); await wait(250);
check('columna entera + Mayús+←: la pantalla sigue arriba', await page.$eval('#grid-wrap', (x) => x.scrollTop) === 0, String(await page.$eval('#grid-wrap', (x) => x.scrollTop)));
check('…y lo elegido son las columnas AA:AD', /^AA1:AD30\d$/.test(await nameBox()), await nameBox());
await shot('4-mayus-columnas');
// Fila entera: Mayús+↓ no lleva la pantalla a la última columna
await page.$eval('#grid-wrap', (x) => { x.scrollLeft = 0; x.scrollTop = 0; }); await wait(250);
await page.evaluate(() => [...document.querySelectorAll('#grid tbody tr')][4].cells[0].click()); await wait(150); // fila 5
await page.$eval('#grid-wrap', (x) => { x.scrollLeft = 0; }); await wait(200);
await page.focus('#grid-wrap');
await page.keyboard.down('Shift'); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown'); await page.keyboard.up('Shift'); await wait(250);
check('fila entera + Mayús+↓: la pantalla sigue a la izquierda', await page.$eval('#grid-wrap', (x) => x.scrollLeft) === 0, String(await page.$eval('#grid-wrap', (x) => x.scrollLeft)));
check('…y lo elegido son las filas 5:8', await nameBox() === 'A5:AD8', await nameBox());
// Un rango común sigue desplazándose para mostrar la punta (las dos direcciones)
await setName('A1'); await page.focus('#grid-wrap');
await page.keyboard.down('Shift'); for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowDown'); await page.keyboard.up('Shift'); await wait(250);
check('rango común: Mayús+↓ desplaza hasta la punta', await page.$eval('#grid-wrap', (x) => x.scrollTop) > 0);
void left0;

// ---------- 6) Celular: áreas ----------
const m = await ctx.newPage(); P = m;
await m.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await m.setRequestInterception(true);
m.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
m.on('pageerror', (e) => errs.push(e.message));
await m.goto(URL0, { waitUntil: 'networkidle0' }); await wait(300);
if (await m.$eval('#grid-wrap', (x) => x.hidden)) { await m.tap('.vb[data-v="tabla"]'); await wait(300); }
const ids = await m.$$eval('.ar-x', (b) => b.filter((x) => x.offsetParent).map((x) => x.dataset.ax));
check('cada área visible tiene su ▴/▾', ['vistas', 'formula', 'formatos', 'hojas', 'pie', 'botones'].every((k) => ids.includes(k)), ids.join(','));
const h0 = await m.$eval('#grid-wrap', (x) => x.getBoundingClientRect().height);
await m.tap('.ar-x[data-ax="formula"]'); await wait(300);
check('▴ esconde la barra de fórmula', await m.$eval('#formula-bar', (x) => getComputedStyle(x).display) === 'none');
const h1 = await m.$eval('#grid-wrap', (x) => x.getBoundingClientRect().height);
check('el espacio queda para la planilla', h1 > h0 + 20, `${h0} → ${h1}`);
await m.tap('.ar-x[data-ax="botones"]'); await wait(300);
const chips = await m.$$eval('.ar-chip', (b) => b.filter((x) => x.offsetParent).map((x) => x.textContent));
check('botoncitos para volver: arriba «▾ Fórmula», abajo «▴ Botones»', chips.join('|') === '▾ Fórmula|▴ Botones', chips.join('|'));
const pos = await m.evaluate(() => { const g = document.getElementById('grid-wrap').getBoundingClientRect(); const t = document.querySelector('.ar-dock.top').getBoundingClientRect(); const b = document.querySelector('.ar-dock.bot').getBoundingClientRect(); return [Math.round(t.top - g.top), Math.round(g.bottom - b.bottom), Math.round(g.right - t.right)]; });
check('encima de la planilla, arriba y abajo a la derecha', pos[0] >= 0 && pos[0] <= 4 && pos[1] >= 0 && pos[1] <= 4 && pos[2] <= 6, JSON.stringify(pos));
await shot('5-areas');
await m.tap('.ar-chip[data-ar="formula"]'); await wait(300);
check('tocar «▾ Fórmula» la vuelve a mostrar', await m.$eval('#formula-bar', (x) => getComputedStyle(x).display) !== 'none' && (await m.$$('.ar-dock.top:not([hidden]) .ar-chip')).length === 0);
await m.reload({ waitUntil: 'networkidle0' }); await wait(400);
check('al recargar: Botones sigue escondido, con su botoncito', await m.$eval('#grid-bar', (x) => getComputedStyle(x).display) === 'none' && !!(await m.$('.ar-dock.bot:not([hidden]) .ar-chip[data-ar="botones"]')));
await m.tap('.vb[data-v="reporte"]'); await wait(300);
check('en el Reporte no aparece «Botones» (no se usa ahí)', !(await m.$('.ar-dock.bot:not([hidden])')));
await m.tap('.vb[data-v="tabla"]'); await wait(300);
await m.tap('#btn-vista'); await wait(250);
check('acceso directo «Vista»: casillas de las áreas', await m.$eval('#dialog-title', (x) => x.textContent) === 'Vista: áreas de la pantalla' && (await m.$$('#dialog-body [data-area]')).length === 7);
await shot('6-vista');
await m.$eval('#ar-todas', (x) => x.click()); await wait(300);
check('«Mostrar todas» vuelve todo y no quedan botoncitos', await m.$eval('#grid-bar', (x) => getComputedStyle(x).display) !== 'none' && !(await m.$('.ar-dock:not([hidden])')));
await m.evaluate(() => { document.getElementById('scrim').click(); });
// Despejar esconde también los botoncitos
await m.tap('.ar-x[data-ax="pie"]'); await wait(200);
await m.tap('#btn-despejar'); await wait(250);
check('con Despejar no se ven los botoncitos', !(await m.$('.ar-dock:not([hidden])')));
await m.tap('#despejar-off'); await wait(250);
check('al volver, el del Pie otra vez', !!(await m.$('.ar-dock.bot:not([hidden]) .ar-chip[data-ar="pie"]')));

check('sin errores en la página', !errs.length, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
await browser.close();
