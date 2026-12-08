// Prueba en Chrome (celular de 360 px con toques) de la Etapa 3a (v0.0.15): alineación de celdas (panel, rango,
// Ctrl+Mayús+E), ajustar texto, inmovilizar filas y columnas (menú, desplazar, editar una celda fija, Deshacer,
// Movilizar, se guarda al recargar), zoom de la Grilla y del Reporte (botones, pellizco con dos dedos, 100 %, se
// recuerda por planilla al recargar). Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (az-*.png).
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
const cdp = await page.target().createCDPSession();
const shot = (n) => page.screenshot({ path: `${SHOTS}/az-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const menuHas = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).filter((x) => x.startsWith(t)), t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const css = (sel, prop) => page.$eval(sel, (el, p) => getComputedStyle(el)[p], prop);
const rectOf = (sel) => page.$eval(sel, (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
const snackTxt = () => page.$eval('#snack-text', (x) => x.textContent);
const tapSel = async (sel) => { await page.tap(sel); await wait(200); };
// Escribir valores con la barra de fórmula (A1 → abajo)
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(100);
}

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);
check('zoom visible en la Grilla', !(await page.$eval('#zoom', (x) => x.classList.contains('off'))));
for (let r = 1; r <= 40; r++) await typeAt(`A${r}`, r === 1 ? 'Nombre' : `Item ${r}`);
await page.keyboard.press('Escape'); await wait(100);
await typeAt('B1', 'Precio'); await typeAt('B2', '1234'); await typeAt('C1', 'Nota'); await typeAt('C2', 'un texto bastante largo que no entra en la celda');
check('datos cargados (C2)', (await page.$eval(td(1, 2), (x) => x.textContent)).startsWith('un texto'));
for (let c = 4; c <= 11; c++) await typeAt(`${String.fromCharCode(64 + c)}1`, `Col ${c}`);

// 1. Alineación desde Más…
await setName('A1');
await tapSel('#btn-more');
check('menú con «Alineación y ajustar texto…»', (await menuHas('Alineación')).length === 1);
await menuItem('Alineación'); await wait(200);
check('panel de alineación abierto', await page.$eval('#menu', (x) => !x.hidden && !!x.querySelector('.al-panel')));
check('Auto marcado al empezar', await page.$eval('.al-b[data-k="ha"][data-v=""]', (x) => x.classList.contains('on')));
await shot('1-panel');
await page.tap('.al-b[data-k="ha"][data-v="center"]'); await wait(250);
check('A1 al centro', (await css(td(0, 0), 'textAlign')) === 'center');
check('el panel sigue abierto y marca Centro', await page.$eval('.al-b[data-k="ha"][data-v="center"]', (x) => x.classList.contains('on') && !document.getElementById('menu').hidden));
check('aviso con Deshacer', /Alineado al centro/.test(await snackTxt()), await snackTxt());
await page.tap('.al-b[data-k="va"][data-v="top"]'); await wait(250);
check('A1 arriba', (await css(td(0, 0), 'verticalAlign')) === 'top');
await page.tap('[data-k="ok"]'); await wait(200);
check('Listo cierra el panel', await page.$eval('#menu', (x) => x.hidden));

// 2. Ajustar texto en C2: la fila crece
const h0 = (await rectOf(td(1, 2))).h;
await setName('C2'); await tapSel('#btn-more'); await menuItem('Alineación'); await wait(200);
await page.tap('.al-wrap'); await wait(250);
const h1 = (await rectOf(td(1, 2))).h;
check('el aviso no tapa el panel', (await rectOf('#snackbar')).y + (await rectOf('#snackbar')).h <= (await rectOf('#menu')).y + 1);
check('ajustar texto: la fila 2 crece', h1 > h0 + 10, `${h0} → ${h1}`);
check('ajustar texto: botón en Sí', await page.$eval('.al-wrap', (x) => x.classList.contains('on') && /Sí/.test(x.textContent)));
check('fila con ajustar texto: lo demás va abajo', (await css(td(1, 0), 'verticalAlign')) === 'bottom');
await page.tap('#scrim'); await wait(200);
check('tocar afuera cierra el panel', await page.$eval('#menu', (x) => x.hidden));
await shot('2-ajustar');

// 3. Rango y Deshacer
await setName('A2:B4'); await tapSel('#btn-more'); await menuItem('Alineación'); await wait(200);
await page.tap('.al-b[data-k="ha"][data-v="right"]'); await wait(250);
check('rango A2:B4 a la derecha', (await css(td(1, 0), 'textAlign')) === 'right' && (await css(td(3, 1), 'textAlign')) === 'right');
check('el rango sigue elegido', (await page.$eval('#name-box', (x) => x.value)) === 'A2:B4');
await page.tap('#scrim'); await wait(150);
await page.evaluate(() => document.getElementById('snack-btn').click()); await wait(250);
check('Deshacer vuelve a lo de antes', ['left', 'start'].includes(await css(td(1, 0), 'textAlign')) && (await css(td(1, 1), 'textAlign')) === 'right', `${await css(td(1, 0), 'textAlign')} / ${await css(td(1, 1), 'textAlign')}`);
// Auto: un número a la derecha, texto a la izquierda; Ctrl+Mayús+E centra (teclado)
await setName('B2');
await page.focus('#grid-wrap');
await page.keyboard.down('Control'); await page.keyboard.down('Shift'); await page.keyboard.press('KeyE'); await page.keyboard.up('Shift'); await page.keyboard.up('Control');
await wait(250);
check('Ctrl+Mayús+E centra B2', (await css(td(1, 1), 'textAlign')) === 'center');

// 4. Inmovilizar hasta B2 (fila 1 y columna A... con B2: filas 1 a 2 y columnas A a B)
await setName('A1'); await tapSel('#btn-more');
check('menú: primera fila, primera columna', (await menuHas('Inmovilizar la primera')).length === 2);
await page.tap('#scrim'); await wait(150);
await setName('B2'); await tapSel('#btn-more');
const ops = await menuHas('Inmovilizar hasta');
check('menú: «Inmovilizar hasta B2 (las filas 1 a 2 y las columnas A a B)»', ops.length === 1 && /filas 1 a 2/.test(ops[0]) && /columnas A a B/.test(ops[0]), ops.join(' | '));
await menuItem('Inmovilizar hasta'); await wait(300);
check('aviso Inmovilizado', /Inmovilizado: filas 1 a 2 y columnas A a B/.test(await snackTxt()), await snackTxt());
const before = { a1: await rectOf(td(0, 0)), b2: await rectOf(td(1, 1)), a10: await rectOf(td(9, 0)), d10: await rectOf(td(9, 3)) };
await page.$eval('#grid-wrap', (w) => { w.scrollTop = 300; w.scrollLeft = 250; }); await wait(250);
const after = { a1: await rectOf(td(0, 0)), b2: await rectOf(td(1, 1)), a10: await rectOf(td(9, 0)), d10: await rectOf(td(9, 3)) };
check('A1 y B2 quedan quietos al desplazar', Math.abs(after.a1.y - before.a1.y) < 1 && Math.abs(after.a1.x - before.a1.x) < 1 && Math.abs(after.b2.y - before.b2.y) < 1 && Math.abs(after.b2.x - before.b2.x) < 1, JSON.stringify([before.b2, after.b2]));
check('columna A fija, fila 10 se va para arriba', Math.abs(after.a10.x - before.a10.x) < 1 && after.a10.y < before.a10.y - 200);
check('D10 se mueve en los dos sentidos', after.d10.x < before.d10.x - 200 && after.d10.y < before.d10.y - 200);
const hdr = await rectOf('#grid thead th[data-c="0"]');
check('el título de la columna A queda fijo', Math.abs(hdr.x - before.a1.x) < 1);
await shot('3-inmovilizado');
// Elegir una celda tapada por lo fijo la trae a la vista (sin quedar debajo)
await setName('D5'); await wait(200);
const d5 = await rectOf(td(4, 3)); const b2r = await rectOf(td(1, 1));
check('D5 a la vista, debajo y a la derecha de lo fijo', d5.y >= b2r.y + b2r.h - 1 && d5.x >= b2r.x + b2r.w - 1, JSON.stringify({ d5, b2r }));
// Escribir en una celda fija (B1) con la grilla desplazada: el cuadro va sobre la celda
await page.$eval('#grid-wrap', (w) => { w.scrollTop = 400; w.scrollLeft = 300; }); await wait(200);
await setName('B1');
await page.$eval('#grid-wrap', (w) => { w.scrollTop = 400; w.scrollLeft = 300; }); await wait(200);
const b1 = await rectOf(td(0, 1));
await page.touchscreen.tap(b1.x + b1.w / 2, b1.y + b1.h / 2); await wait(250);
const ed = await rectOf('#cell-ed'); const b1b = await rectOf(td(0, 1));
check('cuadro de edición sobre B1 (fija y desplazada)', !(await page.$eval('#cell-ed', (x) => x.hidden)) && Math.abs(ed.x - b1b.x) < 2 && Math.abs(ed.y - b1b.y) < 2, JSON.stringify({ ed, b1b }));
await page.keyboard.press('Escape'); await wait(100);
// Se guarda: recargar
await wait(700);
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);
check('después de recargar sigue inmovilizado', (await page.$eval('#fz-css', (x) => x.textContent)).includes('position:sticky'));
check('y la alineación sigue', (await css(td(0, 0), 'textAlign')) === 'center' && (await css(td(1, 2), 'whiteSpace')) === 'pre-wrap');
// Insertar una fila arriba dentro de lo fijo lo agranda
await setName('A1'); await tapSel('#btn-more'); await menuItem('Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(300);
check('insertar arriba dentro de lo fijo: 3 filas fijas', (await page.$eval('#fz-css', (x) => x.textContent)).includes('tr:nth-child(3)>*{border-bottom'));
await page.evaluate(() => document.getElementById('snack-btn').click()); await wait(250);
check('Deshacer: vuelve a 2 filas fijas', (await page.$eval('#fz-css', (x) => x.textContent)).includes('tr:nth-child(2)>*{border-bottom'));
// Demasiado: no entra
await setName('H30'); await tapSel('#btn-more'); await menuItem('Inmovilizar hasta'); await wait(250);
check('lo que no entra en la pantalla no se inmoviliza', /No entra en la pantalla/.test(await snackTxt()), await snackTxt());
// Movilizar
await setName('A1'); await tapSel('#btn-more'); await menuItem('Movilizar'); await wait(250);
check('Movilizar saca lo fijo', (await page.$eval('#fz-css', (x) => x.textContent)) === '' && /movilizadas/.test(await snackTxt()));
await page.evaluate(() => document.getElementById('snack-btn').click()); await wait(250);
check('Deshacer Movilizar', (await page.$eval('#fz-css', (x) => x.textContent)).includes('position:sticky'));
// Fila 1 y columna A juntas, parado en A1 (v0.0.17)
await setName('A1'); await tapSel('#btn-more'); await menuItem('Inmovilizar la fila 1 y la columna A'); await wait(250);
{
  const fz = await page.$eval('#fz-css', (x) => x.textContent);
  check('A1: fila 1 y columna A juntas', /Inmovilizado: fila 1 y columna A$/.test(await snackTxt()) && fz.includes('left:') && fz.includes('nth-child(1)>*'), await snackTxt());
}
await setName('A1'); await tapSel('#btn-more'); await menuItem('Inmovilizar la primera fila'); await wait(250);
check('primera fila sola', /Inmovilizado: fila 1$/.test(await snackTxt()) && !(await page.$eval('#fz-css', (x) => x.textContent)).includes('left:'), await snackTxt());

// 5. Zoom de la Grilla: botones
await page.$eval('#grid-wrap', (w) => { w.scrollTop = 0; w.scrollLeft = 0; }); await wait(100);
const w0 = (await rectOf(td(5, 3))).w;
await tapSel('#z-in');
const w1 = (await rectOf(td(5, 3))).w;
check('+ : 110 % y celdas más anchas', (await page.$eval('#z-pct', (x) => x.textContent)) === '110 %' && Math.abs(w1 / w0 - 1.1) < 0.03, `${w0} → ${w1}`);
check('la letra también crece', Math.abs(parseFloat(await css(td(5, 3), 'fontSize')) - 15.4) < 0.2, await css(td(5, 3), 'fontSize'));
check('lo fijo sigue bien con zoom', (await page.$eval('#fz-css', (x) => x.textContent)).includes('top:'));
await tapSel('#z-out'); await tapSel('#z-out'); await tapSel('#z-out');
check('− tres veces: 80 %', (await page.$eval('#z-pct', (x) => x.textContent)) === '80 %');
await tapSel('#z-pct');
check('tocar el % vuelve a 100 %', (await page.$eval('#z-pct', (x) => x.textContent)) === '100 %' && Math.abs((await rectOf(td(5, 3))).w - w0) < 1);
// Pellizco con dos dedos (CDP): separar los dedos agranda; el punto entre los dedos queda en su lugar
await page.$eval('#grid-wrap', (w) => { w.scrollTop = 200; w.scrollLeft = 100; }); await wait(150);
const g = await rectOf('#grid-wrap');
const cx = g.x + g.w / 2; const cy = g.y + g.h / 2;
const hit0 = await page.evaluate((x, y) => { const t = document.elementFromPoint(x, y).closest('td'); return t ? `${t.dataset.r},${t.dataset.c}` : ''; }, cx, cy);
const touch = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] });
await touch('touchStart', 40);
for (let d = 45; d <= 80; d += 5) { await touch('touchMove', d); await wait(30); }
await touch('touchEnd'); await wait(300);
const pz = await page.$eval('#z-pct', (x) => x.textContent);
check('pellizco: zoom cerca de 200 %', /^(19\d|200) %$/.test(pz), pz);
const hit1 = await page.evaluate((x, y) => { const t = document.elementFromPoint(x, y).closest('td'); return t ? `${t.dataset.r},${t.dataset.c}` : ''; }, cx, cy);
check('la celda entre los dedos sigue en el mismo lugar', hit0 === hit1, `${hit0} / ${hit1}`);
await shot('4-zoom-grilla');
// Ancho arrastrando con zoom: se guarda sin el zoom
const z = parseInt(pz, 10) / 100;
await page.$eval('#grid-wrap', (w) => { w.scrollLeft = 0; w.scrollTop = 0; }); await wait(100);
const colTh = await rectOf('#grid thead th[data-c="0"]');
const th3 = colTh;
const hx = th3.x + th3.w - 4; const hy = th3.y + th3.h / 2;
await page.touchscreen.touchStart(hx, hy);
for (let i = 1; i <= 4; i++) { await page.touchscreen.touchMove(hx + i * 10, hy); await wait(30); }
await page.touchscreen.touchEnd(); await wait(300);
const msg = await snackTxt();
const px = +(/: (\d+) px/.exec(msg) || [])[1];
check('arrastrar el ancho con zoom: se guarda sin el zoom', Math.abs(px - Math.round((colTh.w + 40) / z)) <= 2, `${msg} (zoom ${z}, th ${colTh.w})`);
await page.evaluate(() => document.getElementById('snack-btn').click()); await wait(200);
// Recargar: el zoom de esta planilla se recuerda
await wait(300);
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(300);
check('zoom recordado al recargar', (await page.$eval('#z-pct', (x) => x.textContent)) === pz);

// 6. Reporte: zoom propio (empieza en 100 %)
await page.tap('.vb[data-v="reporte"]'); await wait(300);
check('Reporte: 100 % (aparte de la Grilla)', (await page.$eval('#z-pct', (x) => x.textContent)) === '100 %');
const f0 = parseFloat(await css('#rep-table', 'fontSize'));
await tapSel('#z-in'); await tapSel('#z-in');
const f1 = parseFloat(await css('#rep-table', 'fontSize'));
check('Reporte: + + → 125 % y letra más grande', (await page.$eval('#z-pct', (x) => x.textContent)) === '125 %' && Math.abs(f1 / f0 - 1.25) < 0.02, `${f0} → ${f1}`);
const thPad = parseFloat(await css('#rep-table tbody td', 'paddingLeft'));
check('Reporte: el espacio interno también crece', Math.abs(thPad - 12 * 1.25) < 0.6, String(thPad));
await shot('5-zoom-reporte');
await page.tap('.vb[data-v="ficha"]'); await wait(250);
check('Ficha: el zoom no se muestra', await page.$eval('#zoom', (x) => x.classList.contains('off')));
await page.tap('.vb[data-v="tabla"]'); await wait(250);
check('Grilla: vuelve con su zoom', (await page.$eval('#z-pct', (x) => x.textContent)) === pz);
// Otra planilla nueva: zoom 100 %
await page.evaluate(() => document.getElementById('btn-files').click()); await wait(300);
await page.evaluate(() => document.getElementById('files-new').click()); await wait(300);
await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].find((b) => b.textContent === 'Crear').click()); await wait(500);
await page.tap('.vb[data-v="tabla"]'); await wait(250);
check('planilla nueva: 100 %', (await page.$eval('#z-pct', (x) => x.textContent)) === '100 %');
check('planilla nueva: sin inmovilizar', (await page.$eval('#fz-css', (x) => x.textContent)) === '');

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
await browser.close();
console.log(mal ? `FALLARON ${mal}` : 'TODO OK');
process.exit(mal ? 1 : 0);
