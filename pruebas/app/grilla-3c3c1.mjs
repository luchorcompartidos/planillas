// Prueba en Chrome (celular de 360 px, toques y teclado) del paso 9 / 3c-3c-1 (v0.0.29): la Grilla dibuja solo las filas
// que se ven (con una ventana de más arriba y abajo) cuando la planilla tiene muchas filas. Importa un .csv de 3000 filas
// y revisa: pocas filas en el DOM y espaciadores con el alto del resto, desplazar de a poco sin saltos, ir lejos con el
// cuadro de nombre y con las flechas, escribir allá y volver, inmovilizar la fila 1 estando abajo, rango que pasa por
// filas sin dibujar, zoom, «Ajustar ancho al contenido» con el texto más largo en una fila sin dibujar, una combinada a
// lo alto que entra entera, insertar una fila arriba, recargar (vuelve a la misma planilla) y una planilla chica (como
// antes, sin espaciadores). Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (vg-*.png).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const N = 3000;
const lines = ['Nombre;Cantidad;Precio;Zona;Nota;Código'];
for (let i = 1; i <= N; i++) lines.push(`Item ${i};${i};${(i * 1.5).toFixed(2).replace('.', ',')};Z${i % 7};${i === 2900 ? 'Este es el texto más largo de toda la columna E, bien largo' : 'nota'};C${i}`);
writeFileSync('/tmp/grande.csv', lines.join('\n'));

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/vg-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const td = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(200); };
const dialogBtn = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent === t); if (!b) return false; b.click(); return true; }, t);
const toGrid = async () => { await page.tap('.vb[data-v="tabla"]'); await wait(400); };
const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const scrollTo = async (y) => { await page.$eval('#grid-wrap', (w, y) => { w.scrollTop = y; }, y); await frame(); await wait(30); };
// Info de lo dibujado y de la fila que se ve justo debajo de los títulos
const info = () => page.evaluate(() => {
  const w = document.getElementById('grid-wrap'); const g = document.getElementById('grid');
  const rows = [...g.tBodies[0].rows];
  const drawn = rows.filter((t) => t.className !== 'vsp').map((t) => +t.cells[0].dataset.r);
  const sp = rows.filter((t) => t.className === 'vsp').map((t) => t.offsetHeight);
  const b = w.getBoundingClientRect(); const headH = g.tHead.offsetHeight;
  const els = document.elementsFromPoint(b.left + 120, b.top + headH + 40);
  const cell = els.find((e) => e.matches && e.matches('#grid td[data-r]'));
  return { drawn: drawn.length, first: drawn[0], last: drawn[drawn.length - 1], sp, top: w.scrollTop, sh: w.scrollHeight, atTop: cell ? +cell.dataset.r : null, cellTop: cell ? Math.round(cell.getBoundingClientRect().top - b.top) : null };
});
const visible = (sel) => page.$eval(sel, (el) => { const w = document.getElementById('grid-wrap').getBoundingClientRect(); const q = el.getBoundingClientRect(); return q.top >= w.top && q.bottom <= w.bottom + 1; }).catch(() => false);

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');

// ---------- 0. Planilla chica: como antes ----------
await toGrid();
const chica = await info();
check('planilla chica (50 filas): todas dibujadas, sin espaciadores', chica.drawn === 50 && chica.sp.length === 0, JSON.stringify(chica));

// ---------- 1. Importar 3000 filas ----------
await page.tap('#btn-file-menu');
await page.waitForSelector('#menu:not([hidden])');
const t0 = Date.now();
const [chooser] = await Promise.all([page.waitForFileChooser(), page.evaluate(() => [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith('Importar')).click())]);
await chooser.accept(['/tmp/grande.csv']);
await page.waitForSelector('#rep-table tbody tr', { timeout: 30000 });
await wait(300);
const t1 = Date.now();
await toGrid();
const t2 = Date.now();
let I = await info();
await shot('1-arriba');
console.log(`   importar + Reporte: ${t1 - t0} ms; pasar a la Grilla: ${t2 - t1} ms`);
check('Grilla de 3001 filas: dibuja pocas (menos de 150)', I.drawn > 20 && I.drawn < 150, JSON.stringify(I));
check('arriba: empieza en la fila 1 y hay un espaciador abajo', I.first === 0 && I.sp.length === 1 && I.sp[0] > 50000, JSON.stringify(I.sp));
const rowH0 = await page.$eval(td(1, 0), (x) => x.parentElement.offsetHeight);
check('la barra de desplazamiento es la de todas las filas', Math.abs(I.sh - (3001 * rowH0 + 30)) < 3001 * 2, `${I.sh} ≈ ${3001 * rowH0}`);

// ---------- 2. Desplazar de a poco: sin saltos ----------
let prev = I.atTop; let saltos = 0; let rehizo = 0; let lastFirst = I.first;
for (let i = 1; i <= 40; i++) {
  await scrollTo(i * 150);
  const x = await info();
  const step = x.atTop - prev;
  if (step < 3 || step > 8) saltos++;
  if (x.first !== lastFirst) { rehizo++; lastFirst = x.first; }
  prev = x.atTop;
}
I = await info();
check('desplazar 40 veces 150 px: la fila de arriba avanza parejo (~5 filas cada vez)', saltos === 0, `saltos ${saltos}, fila ${I.atTop}`);
check('al acercarse al borde vuelve a dibujar (la ventana se corre)', rehizo >= 1 && I.first > 0 && I.sp.length === 2, `veces ${rehizo}, ${JSON.stringify({ first: I.first, last: I.last, sp: I.sp })}`);
// Hacia arriba, también parejo
prev = I.atTop; saltos = 0;
for (let i = 39; i >= 20; i--) {
  await scrollTo(i * 150);
  const x = await info();
  const step = prev - x.atTop;
  if (step < 3 || step > 8) saltos++;
  prev = x.atTop;
}
check('hacia arriba también parejo', saltos === 0, `saltos ${saltos}`);
// Salto grande con la barra (al medio) y volver un poco: la fila de arriba es la que corresponde
await scrollTo(rowH0 * 1500);
I = await info();
check('salto al medio: se dibuja lo que se ve', I.atTop >= 1495 && I.atTop <= 1505 && I.first <= I.atTop && I.last > I.atTop + 15, JSON.stringify(I));
await shot('2-medio');

// ---------- 3. Ir lejos: cuadro de nombre y flechas ----------
await scrollTo(0);
await setName('B2500');
check('cuadro de nombre → B2500: la celda está dibujada, elegida y a la vista', await page.$eval(td(2499, 1), (x) => x.classList.contains('sel')).catch(() => false) && await visible(td(2499, 1)));
check('B2500 tiene su valor', await page.$eval(td(2499, 1), (x) => x.textContent).catch(() => '') === '2499');
await page.$eval('#formula', (x) => { x.focus(); x.select(); }); await wait(80);
await page.keyboard.type('nuevo'); await page.keyboard.press('Enter'); await wait(150);
check('Enter baja a B2501', await page.$eval('#name-box', (x) => x.value) === 'B2501');
await page.$eval('#grid-wrap', (w) => w.focus());
for (let i = 0; i < 60; i++) await page.keyboard.press('ArrowDown');
await wait(150);
check('60 flechas abajo: B2561 dibujada y a la vista', await visible(td(2560, 1)) && await page.$eval(td(2560, 1), (x) => x.classList.contains('sel')).catch(() => false));
await scrollTo(0); await wait(100);
check('arriba otra vez: B2500 ya no está dibujada', !(await page.$(td(2499, 1))));
await setName('B2500');
check('volver a B2500: quedó «nuevo»', await page.$eval(td(2499, 1), (x) => x.textContent).catch(() => '') === 'nuevo');
await shot('3-b2500');

// ---------- 4. Inmovilizar la fila 1 estando abajo ----------
await page.$eval(td(2499, 1), (x) => x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
await wait(250);
check('menú → Inmovilizar la primera fila', await menuItem('Inmovilizar la primera fila')); await wait(400);
I = await info();
const fila1 = await page.$eval(td(0, 0), (x) => { const w = document.getElementById('grid-wrap').getBoundingClientRect(); return Math.round(x.getBoundingClientRect().top - w.top); }).catch(() => null);
const headH = await page.$eval('#grid thead', (x) => x.offsetHeight);
check('la fila 1 se dibuja primero y queda fija debajo de los títulos', I.first === 0 && fila1 !== null && Math.abs(fila1 - headH) <= 1, `first ${I.first}, fila1 ${fila1}, títulos ${headH}`);
check('B2500 sigue a la vista', await visible(td(2499, 1)));
await scrollTo(I.top + 3000);
const fila1b = await page.$eval(td(0, 0), (x) => { const w = document.getElementById('grid-wrap').getBoundingClientRect(); return Math.round(x.getBoundingClientRect().top - w.top); }).catch(() => null);
I = await info();
check('desplazando más (vuelve a dibujar): la fila 1 sigue fija', fila1b !== null && Math.abs(fila1b - headH) <= 1 && I.first === 0 && I.sp.length === 2, `${fila1b}, ${JSON.stringify(I.sp)}`);
await shot('4-inmov');
// Candado: movilizar en esta pantalla y volver
const candado = await page.$('#btn-inmov, .inmov-btn, [data-inmov]');
if (candado) {
  await candado.tap(); await wait(300);
  const c1 = await info();
  await candado.tap(); await wait(300);
  const fila1c = await page.$eval(td(0, 0), (x) => { const w = document.getElementById('grid-wrap').getBoundingClientRect(); return Math.round(x.getBoundingClientRect().top - w.top); }).catch(() => null);
  check('candado: movilizar y volver a inmovilizar sin errores (fila 1 fija otra vez)', fila1c !== null && Math.abs(fila1c - headH) <= 1, `${JSON.stringify({ first: c1.first })} ${fila1c}`);
}

// ---------- 5. Rango que pasa por filas sin dibujar ----------
await setName('A10:B2900');
const rng = await page.evaluate(() => ({ n: document.querySelectorAll('#grid td.rng').length, box: document.getElementById('name-box').value }));
check('rango A10:B2900: se marcan solo las dibujadas, sin error', rng.n > 0 && rng.n < 400 && rng.box === 'A10:B2900', JSON.stringify(rng));
await setName('A1');

// ---------- 6. Ajustar ancho al contenido (lo más largo está en la fila 2900) ----------
await scrollTo(0);
const wE0 = await page.$eval('#grid thead th[data-c="4"]', (x) => x.offsetWidth);
await page.$eval('#grid thead th[data-c="4"]', (th) => th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
await wait(250);
check('menú de la columna E → Ajustar ancho al contenido', await menuItem('Ajustar ancho al contenido')); await wait(400);
const wE1 = await page.$eval('#grid thead th[data-c="4"]', (x) => x.offsetWidth);
check('la columna E toma el ancho del texto de la fila 2900 (sin dibujar)', wE1 > wE0 * 2.5, `${wE0} → ${wE1}`);
await page.$eval('#grid-wrap', (w) => w.focus());
await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await wait(300);

// ---------- 7. Combinada a lo alto que entra entera ----------
await setName('F1500:F1530');
await page.tap('#btn-more'); await wait(200);
await menuItem('Combinar celdas'); await wait(300);
await dialogBtn('Combinar'); await wait(400);
const mg = await page.$eval(td(1499, 5), (x) => x.rowSpan).catch(() => 0);
check('F1500:F1530 combinada (rowspan 31)', mg === 31, String(mg));
// Desplazar hasta que arriba se vea la fila 1525: la combinada (que empieza en 1500) tiene que estar dibujada entera
const y1525 = await page.evaluate(() => { const w = document.getElementById('grid-wrap'); const tr = document.querySelector('#grid td[data-r="1524"]').parentElement; return tr.offsetTop - document.getElementById('grid').tHead.offsetHeight - document.querySelector('#grid td[data-r="0"]').parentElement.offsetHeight; });
await scrollTo(0); await scrollTo(y1525 + 5);
I = await info();
const mg2 = await page.$eval(td(1499, 5), (x) => x.rowSpan).catch(() => 0);
check('con la fila 1525 arriba, la combinada se dibuja desde la 1500', mg2 === 31 && I.first === 0, `rowspan ${mg2}, ${JSON.stringify({ atTop: I.atTop })}`);
const vis = await page.$eval(td(1499, 5), (x) => { const q = x.getBoundingClientRect(); const w = document.getElementById('grid-wrap').getBoundingClientRect(); return q.bottom > w.top + 60; }).catch(() => false);
check('la combinada se ve en pantalla', vis);
await shot('7-combinada');

// ---------- 8. Zoom con la ventana ----------
await setName('C2000');
const sh0 = (await info()).sh;
await page.tap('#z-in'); await wait(400);
I = await info();
check('zoom +: la barra crece en proporción y C2000 sigue dibujada', I.sh > sh0 * 1.05 && !!(await page.$(td(1999, 2))), `${sh0} → ${I.sh}`);
await page.tap('#z-pct'); await wait(400);
I = await info();
check('zoom 100 %: vuelve a la altura de antes', Math.abs(I.sh - sh0) < sh0 * 0.01, `${sh0} ↔ ${I.sh}`);

// ---------- 9. Insertar una fila arriba estando abajo ----------
await page.$eval(td(0, 0), (x) => x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
await wait(250);
const ins = await page.evaluate(() => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => /Insertar.*fila.*arriba/i.test(x.textContent)); if (!b) return [...document.querySelectorAll('#menu-items button')].map((x) => x.textContent).join(' | '); b.click(); return true; });
await wait(400);
await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await wait(300); // v0.1.1: cuántas (1)
check('insertar una fila arriba con muchas filas', ins === true, String(ins));
await setName('B2501');
check('lo escrito en B2500 bajó a B2501', await page.$eval(td(2500, 1), (x) => x.textContent).catch(() => '') === 'nuevo');

// ---------- 10. Recargar ----------
await page.reload({ waitUntil: 'networkidle0' }); await wait(800);
I = await info();
check('al recargar: la Grilla sigue dibujando solo lo visible', I.drawn > 20 && I.drawn < 150, JSON.stringify({ drawn: I.drawn, sp: I.sp }));
// Rendimiento: dibujar la ventana entera
const ms = await page.evaluate(() => { const w = document.getElementById('grid-wrap'); const t = performance.now(); w.scrollTop = 40000; w.dispatchEvent(new Event('scroll')); return new Promise((r) => requestAnimationFrame(() => r(Math.round(performance.now() - t)))); });
console.log(`   salto y nuevo dibujo: ${ms} ms`);

check('sin errores de la página', errs.length === 0, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
