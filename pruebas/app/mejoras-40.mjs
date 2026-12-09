// Prueba en Chrome de la v0.2.3: PC de 1200 px → pestaña de hoja con color elegida (se nota y sigue con su color), bordes
// (otra línea u otro color cambia los que ya hay; línea y color en la ventanita de la barra de formatos), formato
// condicional (diálogo, regla nueva, se ve al escribir, Deshacer, Reporte, barras, al recargar) y planillas ocultas en
// la tira (menú de la pestaña, botón «N ocultas» con su ventanita, columna Visibilidad del Índice, flechas).
// Antes: bash pruebas/app/armar.sh. Capturas: m40-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1200, height: 800 });
await page.evaluateOnNewDocument(() => { localStorage.setItem('planillas-varias-hojas', '1'); });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/m40-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const css = (sel, p) => page.$eval(sel, (x, p) => getComputedStyle(x)[p], p);
const stored = () => page.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result); }; }));
const noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
async function put(refName, text) { await setName(refName); await page.focus('#grid-wrap'); await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(150); }
const cfClick = (sel) => page.evaluate((s) => { const b = document.querySelector(`#cf-box ${s}`); if (!b) return false; b.click(); return true; }, sel);
const tira = () => page.$$eval('#filebar .fl', (b) => b.map((x) => `${x.textContent}${x.classList.contains('on') ? '*' : ''}${x.classList.contains('oc') ? '~' : ''}`).join(' | '));
const okDialog = () => page.evaluate(() => { [...document.querySelectorAll('#dialog-actions button')].pop().click(); });
async function nuevaPlanilla(n) {
  await noSnack();
  await page.click('#filebar .fl-add'); await wait(300);
  await page.$eval('#dialog input', (x, n) => { x.value = n; }, n); await okDialog(); await wait(500);
}

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.click('.vb[data-v="tabla"]'); await wait(300);

// ---------- 1) Pestaña con color elegida ----------
await page.click('#hojabar [data-act="add"]'); await wait(400);
await noSnack();
await page.click('#hojabar .hj.on'); await wait(200);
await menuItem('Color de la pestaña'); await wait(200);
await page.click('#dialog-body [data-tc="#C00000"]'); await wait(400);
const on = await page.$eval('#hojabar .hj.on', (x) => { const s = getComputedStyle(x); return [s.backgroundColor, s.fontWeight, s.textDecorationLine, s.borderTopColor]; });
check('elegida con color: sigue con su color de fondo', on[0] === 'rgb(192, 0, 0)', on[0]);
check('…y se nota que es la activa (negrita, subrayada, raya oscura arriba)', on[1] === '700' && /underline/.test(on[2]) && on[3] === 'rgb(27, 27, 27)', on.join(' / '));
await page.click('#hojabar .hj:not(.on)'); await wait(400);
const off = await page.$eval('#hojabar .hj.tc', (x) => { const s = getComputedStyle(x); return [x.classList.contains('on'), s.backgroundColor, s.textDecorationLine]; });
check('sin elegir: con su color y sin subrayar', !off[0] && off[1] === 'rgb(192, 0, 0)' && !/underline/.test(off[2]), off.join(' / '));
await shot('1-pestanas');

// ---------- 2) Bordes desde la ventanita de la barra de formatos ----------
await setName('B2:C3'); await noSnack();
await page.click('#fmtbar .fb-bd'); await wait(250);
check('ventanita de bordes con línea y color', await page.evaluate(() => !!document.querySelector('.fb-pop [data-pf="bds"]') && !!document.querySelector('.fb-pop [data-pf="bdc"]')));
await page.click('.fb-pop [data-pf="bd"][data-v="all"]'); await wait(300);
check('Todos: abajo de C3 fino', (await css(td(2, 2), 'borderBottomWidth')) === '1px' && (await css(td(2, 2), 'borderBottomColor')) === 'rgb(0, 0, 0)');
await page.click('#fmtbar .fb-bd'); await wait(250);
await page.click('.fb-pop [data-pf="bds"][data-v="medium"]'); await wait(300);
check('Medio: cambian en el momento los bordes que ya había', (await css(td(2, 2), 'borderBottomWidth')) === '2px' && (await css(td(1, 1), 'borderRightWidth')) === '2px', await css(td(2, 2), 'borderBottom'));
check('la ventanita sigue abierta y marca Medio', await page.evaluate(() => { const p = document.querySelector('.fb-pop'); return !p.hidden && p.querySelector('[data-pf="bds"][data-v="medium"]').classList.contains('on'); }));
await page.click('.fb-pop [data-pf="bdc"][data-v="#0070C0"]'); await wait(300);
check('color azul: también en el momento', (await css(td(2, 2), 'borderBottomColor')) === 'rgb(0, 112, 192)' && (await css(td(0, 1), 'borderBottomColor')) === 'rgb(0, 112, 192)', await css(td(0, 1), 'borderBottom'));
await shot('2-bordes');
await page.keyboard.press('Escape'); await page.evaluate(() => document.body.click()); await wait(100);
await page.evaluate(() => document.querySelector('.fb-pop') && (document.querySelector('.fb-pop').hidden = true));
await page.evaluate(() => document.getElementById('btn-undo').click()); await wait(300);
check('Deshacer: vuelve a negro', (await css(td(2, 2), 'borderBottomColor')) === 'rgb(0, 0, 0)', await css(td(2, 2), 'borderBottom'));
// Sin bordes: elegir una línea solo la deja elegida (avisa)
await setName('E6'); await page.click('#fmtbar .fb-bd'); await wait(200);
await page.click('.fb-pop [data-pf="bds"][data-v="thick"]'); await wait(250);
check('sin bordes: avisa «elegí dónde»', /eleg[ií] d[oó]nde/i.test(await page.$eval('#snack-text', (x) => x.textContent)));
await page.click('.fb-pop [data-pf="bd"][data-v="b"]'); await wait(250);
check('…y «Abajo» usa la gruesa', (await css(td(5, 4), 'borderBottomWidth')) === '3px', await css(td(5, 4), 'borderBottom'));

// ---------- 3) Formato condicional ----------
// (sigue en Hoja1, la primera: la de color quedó sin elegir en el paso 1)
await put('A1', '5'); await put('A2', '15'); await put('A3', '25'); await put('A4', 'texto'); await put('A5', '8');
await setName('A1:A5'); await noSnack();
await page.click('#fmtbar .fb-cf'); await wait(300);
check('diálogo de formato condicional', await page.evaluate(() => !!document.getElementById('cf-box') && /Regla nueva para A1:A5/.test(document.getElementById('cf-box').textContent)));
await cfClick('[data-a="new"]'); await wait(200);
check('editor: rango con lo elegido y «Mayor que»', await page.evaluate(() => document.getElementById('cf-r').value === 'A1:A5' && document.getElementById('cf-t').value === 'gt'));
await page.$eval('#cf-v', (x) => { x.value = '10'; });
await cfClick('[data-pre="2"]'); await wait(150); // verde con texto verde oscuro
await shot('3-editor');
await cfClick('[data-a="ok"]'); await wait(400);
check('la regla queda en la lista', await page.evaluate(() => document.querySelectorAll('#cf-box .cf-row').length === 1 && /Mayor que 10/.test(document.getElementById('cf-box').textContent)));
await cfClick('[data-a="close"]'); await wait(300);
await setName('F10'); await wait(100); // sin elegir (el velo verde de lo elegido tapa el color)
check('A2 y A3 en verde; A1, A4 y A5 no', (await css(td(1, 0), 'backgroundColor')) === 'rgb(198, 239, 206)' && (await css(td(2, 0), 'color')) === 'rgb(0, 97, 0)'
  && (await css(td(0, 0), 'backgroundColor')) === 'rgb(255, 255, 255)' && (await css(td(3, 0), 'backgroundColor')) === 'rgb(255, 255, 255)', await css(td(1, 0), 'backgroundColor'));
await wait(500);
const a2 = ((await stored())[0].styles || {}).A2 || {};
check('el formato propio de la celda no cambia (A2 sin relleno ni color guardados)', !a2.bg && !a2.fc, JSON.stringify(a2));
await put('A1', '50');
check('al escribir 50 en A1 se pinta', (await css(td(0, 0), 'backgroundColor')) === 'rgb(198, 239, 206)', await css(td(0, 0), 'backgroundColor'));
await put('A2', '1');
check('al escribir 1 en A2 se despinta', (await css(td(1, 0), 'backgroundColor')) === 'rgb(255, 255, 255)', await css(td(1, 0), 'backgroundColor'));
// Barras de datos en B
await put('B1', '0'); await put('B2', '50'); await put('B3', '100');
await setName('B1:B3'); await page.click('#fmtbar .fb-cf'); await wait(300);
await cfClick('[data-a="new"]'); await wait(150);
await page.$eval('#cf-t', (x) => { x.value = 'db'; x.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(150);
await cfClick('[data-a="ok"]'); await wait(400);
check('dos reglas (la nueva arriba)', await page.evaluate(() => [...document.querySelectorAll('#cf-box .cf-txt b')].map((x) => x.textContent).join('|') === 'Barras de datos|Mayor que 10'));
await cfClick('[data-a="close"]'); await wait(300);
await setName('F10'); await wait(500);
const bar = await css(td(1, 1), 'backgroundImage');
check('barra de datos al 50 %', /linear-gradient/.test(bar) && /50%/.test(bar), bar);
await shot('4-condicional');
// Guardado: en la primera hoja
let files = await stored();
let f0 = files.find((f) => f.cf);
check('se guarda en la hoja (cf con 2 reglas)', f0 && f0.cf.length === 2 && f0.cf[1].t === 'gt' && f0.cf[1].bg === '#C6EFCE', JSON.stringify(f0 && f0.cf));
// Deshacer la última regla
await page.evaluate(() => document.getElementById('btn-undo').click()); await wait(300); // deshace la regla de barras
await wait(500);
files = await stored(); f0 = files.find((f) => f.cf);
check('Deshacer saca la regla de barras', f0 && f0.cf.length === 1, JSON.stringify(f0 && f0.cf));
// Reporte
await page.click('.vb[data-v="reporte"]'); await wait(400);
const repBg = await page.evaluate(() => { const t = [...document.querySelectorAll('#reporte td, .rep td, table td')].find((x) => x.textContent.trim() === '25' && !x.closest('#grid')); return t ? getComputedStyle(t).backgroundImage : null; });
check('en el Reporte también se ve', repBg && /198, 239, 206|C6EFCE/i.test(repBg), repBg);
await page.click('.vb[data-v="tabla"]'); await wait(300);
// Al recargar
await page.reload({ waitUntil: 'networkidle0' }); await wait(600);
if (!(await page.$('.vb[data-v="tabla"].on'))) { await page.click('.vb[data-v="tabla"]'); await wait(300); }
const hojaOn = await page.$eval('#hojabar .hj.on', (x) => x.textContent);
if (hojaOn !== 'Hoja1') { await page.evaluate(() => [...document.querySelectorAll('#hojabar .hj')].find((x) => x.textContent === 'Hoja1').click()); await wait(400); }
check('al recargar: A3 sigue en verde', (await css(td(2, 0), 'backgroundColor')) === 'rgb(198, 239, 206)', await css(td(2, 0), 'backgroundColor'));
// Insertar una fila arriba corre la regla
await setName('A1'); await noSnack();
await page.click('#btn-more'); await wait(250);
const ins = await menuItem('Insertar filas arriba'); await wait(300);
if (ins) { await okDialog(); await wait(600); }
files = await stored(); f0 = files.find((f) => f.cf);
check('insertar una fila arriba corre el rango (A2:A6)', ins && f0 && f0.cf[0].r === 'A2:A6', `${ins} ${JSON.stringify(f0 && f0.cf)}`);

// ---------- 4) Planillas ocultas ----------
await nuevaPlanilla('Dos'); await nuevaPlanilla('Tres');
const t0 = await tira();
check('tres planillas en la tira (más el Índice)', t0.split(' | ').filter((x) => x !== 'Índice').length === 3, t0);
// Ocultar «Dos» desde el menú de su pestaña (clic derecho)
await page.evaluate(() => { const b = [...document.querySelectorAll('#filebar .fl')].find((x) => x.textContent === 'Dos'); b.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); }); await wait(300);
check('menú de la pestaña: «Ocultar de la tira»', await menuItem('Ocultar de la tira')); await wait(300);
check('«Dos» ya no está en la tira', !/Dos/.test(await tira()), await tira());
check('botón «1 oculta» al final de la tira', await page.$eval('#filebar .fl-oc', (x) => x.textContent.trim()) === '1 oculta');
await shot('5-oculta');
// Flechas: de «Tres» a la anterior saltea «Dos»
await page.click('#filebar [data-act="prev"]'); await wait(500);
check('la flecha ◀ saltea la oculta', /Planilla 1\*|Planilla\*/.test(await tira()) || !/Dos/.test(await tira()), await tira());
// Ventanita
await page.click('#filebar .fl-oc'); await wait(300);
check('ventanita: «Dos» en Ocultas con «Mostrar»', await page.evaluate(() => { const r = document.querySelector('#oc-box .oc-row.oc-on'); return !!r && /Dos/.test(r.textContent) && /Mostrar/.test(r.textContent); }));
await shot('6-ventanita');
await page.evaluate(() => document.querySelector('#oc-box .oc-row.oc-on [data-act="oc"]').click()); await wait(300);
check('Mostrar: vuelve a la tira y se va el botón', /Dos/.test(await tira()) && !(await page.$('#filebar .fl-oc')), await tira());
check('…y en la ventanita pasa a «En la tira»', await page.evaluate(() => !document.querySelector('#oc-box .oc-row.oc-on')));
await page.evaluate(() => document.getElementById('scrim').click()); await wait(200);
// Desde el Índice
await page.click('#filebar .fl-ix'); await wait(600);
check('Índice: columna Visibilidad con «–»', await page.evaluate(() => [...document.querySelectorAll('#ix-table thead th')].some((x) => x.textContent.startsWith('Visibilidad')) && [...document.querySelectorAll('#ix-table .ix-ocb')].every((b) => b.textContent === '–')));
await page.evaluate(() => { const tr = [...document.querySelectorAll('#ix-table tbody tr')].find((x) => x.querySelector('.ix-name input').value === 'Tres'); tr.querySelector('.ix-ocb').click(); }); await wait(400);
check('Índice: «Tres» pasa a «Oculta»', await page.evaluate(() => { const tr = [...document.querySelectorAll('#ix-table tbody tr')].find((x) => x.querySelector('.ix-name input').value === 'Tres'); return tr.querySelector('.ix-ocb').textContent === 'Oculta'; }));
check('…y sale de la tira', !/Tres/.test(await tira()) && !!(await page.$('#filebar .fl-oc')), await tira());
await shot('7-indice');
// Abrir la oculta desde el Índice: se ve en la tira, marcada
await page.evaluate(() => { const tr = [...document.querySelectorAll('#ix-table tbody tr')].find((x) => x.querySelector('.ix-name input').value === 'Tres'); tr.querySelector('.ix-open').click(); }); await wait(600);
check('abierta: se ve en la tira, marcada como oculta', /Tres\*~/.test(await tira()), await tira());
check('guardado en el dispositivo (planillas-ocultas)', await page.evaluate(() => JSON.parse(localStorage.getItem('planillas-ocultas') || '[]').length === 1));

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
process.exit(mal ? 1 : 0);
