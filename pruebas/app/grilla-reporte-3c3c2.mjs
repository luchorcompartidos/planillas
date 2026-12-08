// Prueba en Chrome (celular de 360 px, toques y teclado) del paso 9 / 3c-3c-2 (v0.0.30): dibujar solo lo visible, resto.
// A) Grilla ancha (300 filas × 80 columnas, hasta CB): pocas columnas en el DOM con celdas espaciadoras a los costados,
//    desplazar de costado sin saltos, ir lejos (cuadro de nombre, flechas), escribir allá y volver, inmovilizar la columna
//    A estando a la derecha, rango que pasa por columnas sin dibujar, combinada a lo ancho que entra entera, zoom e
//    insertar una columna.
// B) Reporte de 3000 registros: pocas filas en el DOM con espaciadores, anchos de columna que no cambian al desplazar,
//    desplazar sin saltos, filtro rápido, buscador (pocos resultados = todo dibujado), agrupar con grupos plegables,
//    filas fijas, encabezado de 2 filas, zoom e ir a la Ficha y volver al mismo lugar.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (vr-*.png).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const NC = 80; const NR = 300;
const ancho = [Array.from({ length: NC }, (_, j) => `T${j + 1}`).join(';')];
for (let i = 1; i <= NR; i++) ancho.push(Array.from({ length: NC }, (_, j) => `v${i}_${j + 1}`).join(';'));
writeFileSync('/tmp/ancha.csv', ancho.join('\n'));
const N = 3000;
const largo = ['Nombre;Categoría;Cantidad;Nota'];
for (let i = 1; i <= N; i++) largo.push(`Item ${i};Cat${i % 5};${i};${i === 2900 ? 'Texto bastante más largo que todos los demás de la columna' : 'nota'}`);
writeFileSync('/tmp/reporte-largo.csv', largo.join('\n'));

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/vr-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => (t instanceof RegExp ? t.test(x.textContent) : x.textContent.startsWith(t))); if (!b) return [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).join(' | '); b.click(); return true; }, t);
const menuRe = (src) => page.evaluate((src) => { const re = new RegExp(src, 'i'); const b = [...document.querySelectorAll('#menu-items button')].find((x) => re.test(x.textContent)); if (!b) return [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).join(' | '); b.click(); return true; }, src);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(200); };
const dialogBtn = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent === t); if (!b) return false; b.click(); return true; }, t);
const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const ctxMenu = (sel) => page.$eval(sel, (x) => x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
const importar = async (file) => {
  await page.tap('#btn-file-menu'); await page.waitForSelector('#menu:not([hidden])');
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.evaluate(() => [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith('Importar')).click())]);
  await chooser.accept([file]);
  await wait(1200);
};

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');

// ===================== A) Grilla ancha =====================
await importar('/tmp/ancha.csv');
await page.tap('.vb[data-v="tabla"]'); await wait(500);
const gInfo = () => page.evaluate(() => {
  const w = document.getElementById('grid-wrap'); const g = document.getElementById('grid');
  const head = [...g.tHead.rows[0].cells];
  const cols = head.filter((x) => x.dataset.c != null).map((x) => +x.dataset.c);
  const sp = head.filter((x) => x.classList.contains('vsc')).map((x) => Math.round(x.getBoundingClientRect().width));
  const badRow = [...g.tBodies[0].rows].filter((tr) => tr.className !== 'vsp').some((tr) => tr.cells.length !== head.length);
  return { n: cols.length, first: cols[0], last: cols[cols.length - 1], cols, sp, sw: w.scrollWidth, left: w.scrollLeft, badRow };
});
let G = await gInfo();
const colW = await page.$eval('#grid thead th[data-c="1"]', (x) => x.getBoundingClientRect().width);
const numW = await page.$eval('#grid thead th.corner', (x) => x.getBoundingClientRect().width);
check('80 columnas: se dibujan pocas (menos de 30) y hay un espaciador a la derecha', G.n > 3 && G.n < 30 && G.first === 0 && G.sp.length === 1, JSON.stringify({ n: G.n, sp: G.sp }));
check('cada fila tiene tantas celdas como el encabezado', !G.badRow);
check('la barra de costado es la de todas las columnas', Math.abs(G.sw - (numW + NC * colW)) < 4, `${G.sw} ≈ ${Math.round(numW + NC * colW)}`);
await shot('1-ancha');

// Desplazar de costado de a 120 px: la columna que se ve se corre exactamente 120 px (sin saltos), y la ventana se corre
let saltos = 0; let rehizo = 0; let lastFirst = G.cols.find((c) => c > 0) ?? 0;
for (let i = 1; i <= 45; i++) {
  const before = await page.evaluate(() => {
    const w = document.getElementById('grid-wrap'); const b = w.getBoundingClientRect();
    const el = document.elementsFromPoint(b.left + 200, b.top + 120).find((e) => e.matches && e.matches('#grid td[data-r]'));
    return el ? { r: +el.dataset.r, c: +el.dataset.c, x: el.getBoundingClientRect().left } : null;
  });
  await page.$eval('#grid-wrap', (w, i) => { w.scrollLeft = i * 120; }, i); await frame(); await wait(20);
  const after = await page.evaluate((p) => { const el = p && document.querySelector(`#grid td[data-r="${p.r}"][data-c="${p.c}"]`); return el ? el.getBoundingClientRect().left : null; }, before);
  if (!before || after == null || Math.abs(before.x - 120 - after) > 1.5) saltos++;
  const x = await gInfo();
  const f = x.cols.find((c) => c > 0) ?? 0;
  if (f !== lastFirst) { rehizo++; lastFirst = f; }
}
G = await gInfo();
check('desplazar 45 veces 120 px de costado: sin saltos', saltos === 0, `saltos ${saltos}`);
check('la ventana de columnas se corrió (espaciador a cada lado)', rehizo >= 1 && G.sp.length === 2 && G.first === Math.min(...G.cols), `veces ${rehizo}, ${JSON.stringify({ first: G.first, last: G.last, sp: G.sp })}`);
await shot('2-derecha');

// Ir lejos con el cuadro de nombre: BZ250 (columna 78, fila 250)
await page.$eval('#grid-wrap', (w) => { w.scrollLeft = 0; w.scrollTop = 0; }); await frame(); await wait(80);
await setName('BZ250');
const vis = (sel) => page.$eval(sel, (el) => { const w = document.getElementById('grid-wrap').getBoundingClientRect(); const q = el.getBoundingClientRect(); return q.top >= w.top && q.bottom <= w.bottom + 1 && q.left >= w.left && q.right <= w.right + 1; }).catch(() => false);
check('cuadro de nombre → BZ250: dibujada, elegida y a la vista', await page.$eval(td(249, 77), (x) => x.classList.contains('sel')).catch(() => false) && await vis(td(249, 77)));
check('BZ250 tiene su valor y su título de columna está dibujado', await page.$eval(td(249, 77), (x) => x.textContent).catch(() => '') === 'v249_78' && !!(await page.$('#grid thead th[data-c="77"].on')));
await page.$eval('#formula', (x) => { x.focus(); x.select(); }); await wait(80);
await page.keyboard.type('nuevo'); await page.keyboard.press('Tab'); await wait(150);
check('Tab pasa a CA250', await page.$eval('#name-box', (x) => x.value) === 'CA250');
await setName('A5');
check('en A5: BZ250 ya no está dibujada', !(await page.$(td(249, 77))));
await page.$eval('#grid-wrap', (w) => w.focus());
for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowRight');
await wait(150);
check('50 flechas a la derecha: AY5 dibujada, elegida y a la vista', await vis(td(4, 50)) && await page.$eval(td(4, 50), (x) => x.classList.contains('sel')).catch(() => false));
await setName('BZ250');
check('volver a BZ250: quedó «nuevo»', await page.$eval(td(249, 77), (x) => x.textContent).catch(() => '') === 'nuevo');

// Inmovilizar la columna A estando a la derecha
await setName('BA20');
await ctxMenu(td(19, 52)); await wait(250);
const inm = await menuRe('Inmovilizar la primera columna');
check('menú → Inmovilizar la primera columna', inm === true, String(inm)); await wait(400);
const aLeft = () => page.$eval(td(19, 0), (x) => Math.round(x.getBoundingClientRect().left - document.getElementById('grid-wrap').getBoundingClientRect().left)).catch(() => null);
G = await gInfo();
check('la columna A se dibuja primero y queda fija al lado de los números', G.cols[0] === 0 && Math.abs((await aLeft()) - numW) <= 1.5 && G.cols[1] > 1, JSON.stringify({ cols: G.cols.slice(0, 4), aLeft: await aLeft() }));
check('BA20 sigue a la vista', await vis(td(19, 52)));
await page.$eval('#grid-wrap', (w) => { w.scrollLeft += 2500; }); await frame(); await wait(80);
G = await gInfo();
check('desplazando más (vuelve a dibujar): la A sigue fija', Math.abs((await aLeft()) - numW) <= 1.5 && G.cols[0] === 0 && G.sp.length >= 1, JSON.stringify({ cols: G.cols.slice(0, 3), sp: G.sp }));
await shot('3-inmov');
await ctxMenu(td(19, 0)); await wait(250);
await menuRe('^Movilizar'); await wait(300);

// Rango que pasa por columnas sin dibujar
await setName('A3:CB5');
const rng = await page.evaluate(() => ({ n: document.querySelectorAll('#grid td.rng').length, box: document.getElementById('name-box').value }));
check('rango A3:CB5: se marcan solo las dibujadas, sin error', rng.n > 0 && rng.n < 3 * 40 && rng.box === 'A3:CB5', JSON.stringify(rng));

// Combinada a lo ancho (AM10:AR10) que entra entera aunque la ventana empiece en el medio
await setName('AM10:AR10');
await page.tap('#btn-more'); await wait(200);
await menuItem('Combinar celdas'); await wait(300);
await dialogBtn('Combinar'); await wait(400);
const cs1 = await page.$eval(td(9, 38), (x) => x.colSpan).catch(() => 0);
check('AM10:AR10 combinada (colspan 6)', cs1 === 6, String(cs1));
// Que la AP (en el medio de la combinada) quede a la izquierda
const xAP = await page.evaluate(() => { const th = document.querySelector('#grid thead th[data-c="41"]'); return th.getBoundingClientRect().left - document.getElementById('grid').getBoundingClientRect().left; });
await page.$eval('#grid-wrap', (w) => { w.scrollLeft = 0; }); await frame(); await wait(50);
await page.$eval('#grid-wrap', (w, x) => { w.scrollLeft = x - 50; }, xAP); await frame(); await wait(80);
const cs2 = await page.$eval(td(9, 38), (x) => x.colSpan).catch(() => 0);
const rowOk = await page.evaluate(() => { const g = document.getElementById('grid'); const n = g.tHead.rows[0].cells.length; return [...g.tBodies[0].rows].filter((tr) => tr.className !== 'vsp').every((tr) => tr.cells.length === n); });
check('con AP a la izquierda, la combinada se dibuja desde AM', cs2 === 6 && rowOk, `colspan ${cs2}, filas parejas ${rowOk}`);
await shot('4-combinada');

// Zoom con la ventana de columnas
await setName('BA100');
const sw0 = (await gInfo()).sw;
await page.tap('#z-in'); await wait(400);
G = await gInfo();
check('zoom +: la barra de costado crece en proporción y BA100 sigue dibujada', G.sw > sw0 * 1.05 && !!(await page.$(td(99, 52))), `${sw0} → ${G.sw}`);
await page.tap('#z-pct'); await wait(400);
G = await gInfo();
check('zoom 100 %: vuelve al ancho de antes', Math.abs(G.sw - sw0) < sw0 * 0.01, `${sw0} ↔ ${G.sw}`);

// Insertar una columna a la izquierda de A
await setName('A1');
await page.$eval('#grid thead th[data-c="0"]', (x) => x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))); await wait(250);
const ins = await menuRe('Insertar.*columna.*izquierda');
await wait(200); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await wait(300); // v0.1.1: cuántas (1)
await wait(400);
check('insertar una columna con muchas columnas', ins === true, String(ins));
await setName('CA250');
check('lo escrito en BZ250 pasó a CA250', await page.$eval(td(249, 78), (x) => x.textContent).catch(() => '') === 'nuevo');

// ===================== B) Reporte de 3000 registros =====================
await importar('/tmp/reporte-largo.csv');
await page.waitForSelector('#rep-table tbody tr', { timeout: 30000 }); await wait(300);
const rInfo = () => page.evaluate(() => {
  const s = document.getElementById('rep-scroll'); const t = document.getElementById('rep-table');
  const rows = [...t.tBodies[0].rows];
  const drawn = rows.filter((tr) => !tr.classList.contains('vsp') && !tr.classList.contains('grupo'));
  const b = s.getBoundingClientRect(); const headH = t.tHead.offsetHeight;
  const el = document.elementsFromPoint(b.left + 60, b.top + headH + 30).find((e) => e.closest && e.closest('#rep-table tbody tr[data-r]'));
  const tr = el && el.closest('tr');
  return {
    drawn: drawn.length, grupos: rows.filter((tr) => tr.classList.contains('grupo')).length,
    sp: rows.filter((tr) => tr.classList.contains('vsp')).map((tr) => tr.offsetHeight),
    first: drawn.length ? +drawn[0].dataset.r : null, sh: s.scrollHeight, top: s.scrollTop,
    atTop: tr ? +tr.dataset.r : null,
    widths: [...t.tHead.rows[t.tHead.rows.length - 1].cells].map((x) => Math.round(x.getBoundingClientRect().width)),
    total: document.getElementById('rep-total').textContent,
  };
});
let R = await rInfo();
const rowH = await page.$eval('#rep-table tbody tr[data-r]', (x) => x.offsetHeight);
check('Reporte de 3000: se dibujan pocas filas y hay un espaciador abajo', R.drawn > 20 && R.drawn < 200 && R.sp.length === 1 && R.first === 1, JSON.stringify({ drawn: R.drawn, sp: R.sp, first: R.first }));
check('la barra es la de todos los registros', Math.abs(R.sh - (3000 * rowH + 45)) < 3000 * 2, `${R.sh} ≈ ${3000 * rowH}`);
check('el total cuenta los 3000', R.total.includes('3000'), R.total);
const w0 = R.widths;
// Desplazar de a 200 px: la fila que se ve se corre 200 px exactos
saltos = 0; rehizo = 0; let lf = R.first;
for (let i = 1; i <= 40; i++) {
  const before = await page.evaluate(() => {
    const s = document.getElementById('rep-scroll'); const b = s.getBoundingClientRect();
    const el = document.elementsFromPoint(b.left + 60, b.top + 300).find((e) => e.closest && e.closest('#rep-table tbody tr[data-r]'));
    const tr = el && el.closest('tr'); return tr ? { r: +tr.dataset.r, y: tr.getBoundingClientRect().top } : null;
  });
  await page.$eval('#rep-scroll', (s, i) => { s.scrollTop = i * 200; }, i); await frame(); await wait(20);
  const after = await page.evaluate((p) => { const tr = p && document.querySelector(`#rep-table tbody tr[data-r="${p.r}"]`); return tr ? tr.getBoundingClientRect().top : null; }, before);
  if (!before || after == null || Math.abs(before.y - 200 - after) > 1.5) saltos++;
  const x = await rInfo();
  if (x.first !== lf) { rehizo++; lf = x.first; }
}
R = await rInfo();
check('desplazar 40 veces 200 px: sin saltos', saltos === 0, `saltos ${saltos}`);
check('la ventana se corrió (espaciador arriba y abajo)', rehizo >= 1 && R.sp.length === 2, `veces ${rehizo}, ${JSON.stringify(R.sp)}`);
await page.$eval('#rep-scroll', (s) => { s.scrollTop = s.scrollHeight; }); await frame(); await wait(100);
R = await rInfo();
check('al final: se ve el último registro y los anchos de columna no cambiaron', !!(await page.$('#rep-table tbody tr[data-r="3000"]')) && JSON.stringify(R.widths) === JSON.stringify(w0), `${w0} → ${R.widths}`);
await page.$eval('#rep-scroll', (s, y) => { s.scrollTop = y; }, rowH * 2895); await frame(); await wait(100);
const notaW = await page.$eval('#rep-table thead th[data-c="3"] > div', (x) => x.getBoundingClientRect().width);
const notaTd = await page.$eval('#rep-table tbody tr[data-r="2900"] td[data-c="3"] > div', (x) => x.getBoundingClientRect().width);
check('la columna Nota ya tenía el ancho del texto largo de la fila 2900', Math.abs(notaW - notaTd) < 1 && notaW > 150, `${Math.round(notaW)} / ${Math.round(notaTd)}`);
await shot('5-reporte-final');

// Ir a la Ficha desde el medio y volver al mismo lugar
await page.$eval('#rep-scroll', (s, y) => { s.scrollTop = y; }, rowH * 1500); await frame(); await wait(100);
R = await rInfo();
const atMid = R.atTop;
await page.tap(`#rep-table tbody tr[data-r="${atMid + 2}"] td`); await wait(400);
const fichaOn = await page.$eval('.vb.on', (b) => b.dataset.v);
await page.tap('.vb[data-v="reporte"]'); await wait(400);
R = await rInfo();
check('tocar una fila del medio abre la Ficha; al volver, el mismo lugar', fichaOn === 'ficha' && Math.abs(R.atTop - atMid) <= 1 && R.drawn < 200, `${atMid} → ${R.atTop} (${fichaOn})`);

// Filtro rápido (Categoría) y buscador
await page.tap('#rep-cfg'); await wait(200);
const setSel = async (sel, v) => { await page.$eval(`#cfg-body ${sel}`, (s, v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, String(v)); await wait(200); };
const setChk = async (sel, on) => { await page.$eval(`#cfg-body ${sel}`, (i, on) => { i.checked = on; i.dispatchEvent(new Event('change', { bubbles: true })); }, on); await wait(200); };
await setSel('select[data-k="filtroCol"]', 1);
await setChk('input[data-k="buscador"]', true);
await page.tap('#cfg-ok'); await wait(200);
await page.evaluate(() => [...document.querySelectorAll('#rep-chips .chip')].find((b) => b.dataset.v === 'Cat2').click()); await wait(300);
R = await rInfo();
const cats = await page.$$eval('#rep-table tbody tr[data-r] td[data-c="1"]', (x) => [...new Set(x.map((t) => t.textContent))]);
check('filtro Cat2: 600 registros, desde arriba, con ventana y solo Cat2', R.total.includes('600') && R.top === 0 && R.sp.length === 1 && cats.join() === 'Cat2', `${R.total} top ${R.top} ${cats}`);
await page.evaluate(() => document.querySelector('#rep-chips .chip[data-v=""]').click()); await wait(300);
await page.$eval('#rep-q', (x) => { x.value = 'Item 29'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(500);
R = await rInfo();
check('buscar «Item 29»: 111 registros, todos dibujados (sin espaciadores)', R.drawn === 111 && R.sp.length === 0, JSON.stringify({ drawn: R.drawn, sp: R.sp, total: R.total }));
await page.$eval('#rep-q', (x) => { x.value = ''; x.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(500);

// Agrupar por Categoría con grupos plegables
await page.tap('#rep-cfg'); await wait(200);
await setSel('select[data-k="filtroCol"]', '');
await setSel('select[data-k="agruparCol"]', 1);
await setChk('input[data-k="plegables"]', true);
await page.tap('#cfg-ok'); await wait(300);
R = await rInfo();
check('agrupado: 5 grupos (aparece el primero) y ventana', R.grupos >= 1 && R.sp.length === 1 && R.drawn < 200, JSON.stringify({ g: R.grupos, sp: R.sp, d: R.drawn }));
await page.$eval('#rep-scroll', (s, y) => { s.scrollTop = y; }, rowH * 1210); await frame(); await wait(120);
const grupoMedio = await page.$$eval('#rep-table tbody tr.grupo', (x) => x.map((t) => t.textContent));
R = await rInfo();
check('por el medio: se ve el título de otro grupo entre las filas', grupoMedio.some((t) => t.includes('Cat2')) && R.sp.length === 2, grupoMedio.join(' | '));
await page.$eval('#rep-scroll', (s) => { s.scrollTop = 0; }); await frame(); await wait(120);
await page.tap('#rep-table tbody tr.grupo'); await wait(400);
R = await rInfo();
const plegado = await page.$eval('#rep-table tbody tr.grupo .g-tog', (x) => x.textContent);
check('tocar el primer grupo lo pliega (sus 600 filas no están)', plegado === '▸' && R.first !== 5, `${plegado} first ${R.first}`);
await page.tap('#rep-table tbody tr.grupo'); await wait(400);
await page.tap('#rep-cfg'); await wait(200);
await setSel('select[data-k="agruparCol"]', '');
// Filas fijas: las 2 primeras, y encabezado de 2 filas
await setSel('select[data-frz="r"]', 2);
await setSel('select[data-k="niveles"]', 2);
await page.tap('#cfg-ok'); await wait(300);
await page.$eval('#rep-scroll', (s, y) => { s.scrollTop = y; }, rowH * 2000); await frame(); await wait(150);
const fijas = () => page.evaluate(() => {
  const s = document.getElementById('rep-scroll').getBoundingClientRect(); const t = document.getElementById('rep-table');
  const tr = t.tBodies[0].rows;
  return { head: t.tHead.rows.length, hh: Math.round(t.tHead.getBoundingClientRect().height), r0: tr[0].dataset.r, y0: Math.round(tr[0].cells[0].getBoundingClientRect().top - s.top), r1: tr[1].dataset.r };
});
let FX = await fijas();
check('2 filas de encabezado y las 2 primeras filas fijas debajo, estando por la fila 2000', FX.head === 2 && FX.r0 === '2' && FX.r1 === '3' && Math.abs(FX.y0 - FX.hh) <= 1.5, JSON.stringify(FX));
await page.$eval('#rep-scroll', (s) => { s.scrollTop += 3000; }); await frame(); await wait(150);
FX = await fijas(); R = await rInfo();
check('desplazando más (vuelve a dibujar): siguen fijas', FX.r0 === '2' && Math.abs(FX.y0 - FX.hh) <= 1.5 && R.sp.length === 2, JSON.stringify(FX));
await shot('6-fijas');

// Zoom del Reporte con ventana
const sh0 = (await rInfo()).sh;
await page.tap('#z-in'); await wait(400);
R = await rInfo();
check('zoom + en el Reporte: la barra crece y hay filas a la vista', R.sh > sh0 * 1.05 && R.atTop != null, `${sh0} → ${R.sh}, arriba ${R.atTop}`);
await page.tap('#z-pct'); await wait(400);

console.log(errs.length ? `errores de la página: ${errs.join(' | ')}` : 'errores de la página: ninguno');
await browser.close();
console.log(mal || errs.length ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal || errs.length ? 1 : 0);
