// Prueba en Chrome (celular de 360 px con toques) del paso 9, parte 3c-3b-1 (v0.0.27): varias hojas por archivo,
// opcional (⋮ → Configuración…, viene desactivada). Parte 1, sin cuenta: sin la opción no hay pestañas; activarla,
// agregar hojas, escribir en cada una (cada hoja con su contenido, su vista y su Deshacer), renombrar (nombres
// repetidos o con «:» no), cortar en una hoja y pegar en otra (el original queda), recargar (sigue en la misma hoja),
// Mis planillas («2 hojas»), desactivar (no borra: aviso «Este archivo tiene N hojas» y «Ver todas»), borrar una hoja
// y borrar la primera (la siguiente ocupa su lugar). Parte 2, con la nube simulada (dos dispositivos, misma cuenta):
// las hojas llegan al otro, escribir a la vez en hojas distintas se fusiona, renombrar llega, borrar la hoja que el
// otro está viendo (pasa a la primera con aviso).
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (hj-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const MAIL = 'lucho@ejemplo.com'; const PASS = 'clave1234';
const CUENTAS = { [MAIL]: { uid: 'u1', pass: PASS, verified: true, name: 'Lucho' } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const fsApi = (p, body) => fetch(`${URL0}__fs/${p}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).then((r) => r.json());

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, { session = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.evaluate((c, s, m) => { localStorage.clear(); localStorage.setItem('fb-sim-cuentas', JSON.stringify(c)); if (s) { localStorage.setItem('fb-sim-sesion', JSON.stringify(m)); localStorage.setItem('planillas-cuenta', m); } }, CUENTAS, session, MAIL);
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(500);
  const d = { page };
  d.shot = (n) => page.screenshot({ path: `${SHOTS}/hj-${name}-${n}.png` });
  d.tap = async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); };
  d.td = (r, c) => page.$eval(`#grid td[data-r="${r}"][data-c="${c}"]`, (x) => x.textContent).catch(() => null);
  d.snack = () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.querySelector('#snack-text').textContent : ''));
  d.grid = async () => { if (!(await page.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')))) await d.tap('.vb[data-v="tabla"]'); };
  d.go = async (k) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, k); await wait(150); };
  d.type = async (k, text) => {
    await d.grid(); await d.go(k);
    await d.tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; });
    await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(200);
  };
  d.menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b || b.disabled) return false; b.click(); return true; }, t);
  d.menuTxt = () => page.$$eval('#menu-items button', (bs) => bs.map((b) => b.textContent + (b.disabled ? ' (apagado)' : '')));
  d.dlg = (t) => page.$$eval('#dialog-actions button', (bs, t) => { const b = bs.find((x) => x.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  d.dlgText = () => page.$eval('#dialog-body', (x) => x.textContent).catch(() => '');
  d.input = async (v) => { await page.$eval('#dialog-input', (x, v) => { x.value = v; }, v); await d.dlg('Guardar'); await wait(250); };
  d.waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await wait(250); } return false; };
  d.files = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => { const q = r.result.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }; }));
  d.file = async () => { await wait(450); const id = await page.evaluate(() => localStorage.getItem('planillas-ultimo')); return (await d.files()).find((f) => f.id === id); };
  d.tabs = () => page.$$eval('#hojabar .hj', (bs) => bs.map((b) => (b.classList.contains('on') ? `[${b.textContent}]` : b.textContent)).join(' ')).catch(() => '');
  d.bar = () => page.$eval('#hojabar', (x) => (x.hidden ? null : { cls: x.className, txt: x.textContent })).catch(() => null);
  d.tab = async (n) => { await page.$$eval('#hojabar .hj', (bs, n) => { const b = bs.find((x) => x.textContent === n); b.scrollIntoView(); }, n); const h = await page.$$('#hojabar .hj'); for (const b of h) if ((await b.evaluate((x) => x.textContent)) === n) { await b.tap(); break; } await wait(350); };
  d.ajustes = async (on) => {
    await d.tap('#btn-file-menu'); await d.menuItem('Configuración');
    await page.waitForSelector('#aj-hojas');
    await page.$eval('#aj-hojas', (i, on) => { if (i.checked !== on) i.click(); }, on); await wait(300);
    await d.dlg('Cerrar'); await wait(200);
  };
  return d;
}

// ================= Parte 1: sin cuenta =================
const A = await device('A');
const P = A.page;
await A.type('A1', 'Producto'); await A.type('A2', 'Yerba');
check('sin la opción: no hay pestañas', (await A.bar()) === null);
await A.tap('#btn-file-menu');
check('⋮ tiene Configuración…', (await A.menuTxt()).some((t) => t.startsWith('Configuración')));
await A.menuItem('Configuración'); await P.waitForSelector('#aj-hojas');
check('viene desactivada', !(await P.$eval('#aj-hojas', (i) => i.checked)));
await A.shot('1-config');
await P.$eval('#aj-hojas', (i) => i.click()); await wait(300); await A.dlg('Cerrar'); await wait(200);
check('activada: pestaña «Hoja1» y «+»', (await A.tabs()) === '[Hoja1]' && !!(await P.$('#hojabar .hj-add')), await A.tabs());
await A.tap('#hojabar .hj-add'); await wait(300);
check('«+» agrega Hoja2 y la muestra (en la Grilla, vacía)', (await A.tabs()) === 'Hoja1 [Hoja2]' && (await A.td(0, 0)) === '' && await P.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')), await A.tabs());
await A.type('A1', 'Mes'); await A.type('B1', 'Total');
await A.shot('2-hoja2');
let f = await A.file();
check('guardado: la primera arriba, la segunda en hojas', f.cells.A1 === 'Producto' && f.hojas.length === 1 && f.hojas[0].n === 'Hoja2' && f.hojas[0].cells.A1 === 'Mes' && !('ha' in f), JSON.stringify(f.hojas && f.hojas[0].cells));
// Deshacer de cada hoja
await A.tap('#btn-undo');
check('Deshacer en la Hoja2: saca B1 (no toca la Hoja1)', (await A.td(0, 1)) === '' && (await A.td(0, 0)) === 'Mes');
await A.tap('#btn-redo');
await A.tab('Hoja1');
check('volver a la Hoja1: su contenido y su vista', (await A.tabs()) === '[Hoja1] Hoja2' && (await A.td(1, 0)) === 'Yerba');
await A.tap('#btn-undo');
check('Deshacer en la Hoja1: saca A2 (lo suyo)', (await A.td(1, 0)) === '' && (await A.td(0, 0)) === 'Producto');
await A.tap('#btn-redo');
// Reporte en una, Grilla en la otra
await A.tap('.vb[data-v="reporte"]');
await A.tab('Hoja2');
check('cada hoja recuerda su vista (Hoja2 en la Grilla)', await P.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')));
await A.tab('Hoja1');
check('…y la Hoja1 en el Reporte', await P.$eval('.vb[data-v="reporte"]', (x) => x.classList.contains('on')));
await A.grid();
// Renombrar: tocar la pestaña que se ve
await A.tab('Hoja1');
check('tocar la que se ve: menú Renombrar / Borrar', (await A.menuTxt()).join('|').includes('Renombrar') && (await A.menuTxt()).join('|').includes('Borrar la hoja'), (await A.menuTxt()).join('|'));
await A.menuItem('Renombrar'); await P.waitForSelector('#dialog-input');
await A.input('hoja2');
check('nombre repetido (sin importar mayúsculas): avisa', /Ya hay una hoja/.test(await A.dlgText()), await A.dlgText());
await A.input('Ene:ro');
check('con «:»: avisa', /Sin estos caracteres/.test(await A.dlgText()));
await A.input('Productos');
check('renombrada', (await A.tabs()) === '[Productos] Hoja2');
f = await A.file();
check('nombre de la primera guardado (hn)', f.hn === 'Productos');
// Cortar en una hoja y pegar en otra: el original queda
await A.go('A2'); await A.tap('#btn-cut');
await A.tab('Hoja2'); await A.go('C3'); await A.tap('#btn-paste'); await wait(300);
check('cortar en una hoja y pegar en otra: pega y avisa', (await A.td(2, 2)) === 'Yerba' && /otra hoja/.test(await A.snack()), await A.snack());
await A.tab('Productos');
check('…el original queda', (await A.td(1, 0)) === 'Yerba');
// Recargar: sigue en la misma hoja
await A.tab('Hoja2');
await P.reload({ waitUntil: 'networkidle0' }); await P.waitForSelector('.vb.on'); await wait(600);
check('recargar: sigue en la Hoja2', (await A.tabs()) === 'Productos [Hoja2]' && (await A.td(0, 0)) === 'Mes', await A.tabs());
// Mis planillas
await A.tap('#btn-files'); await wait(300);
check('Mis planillas: «2 hojas»', /2 hojas/.test(await P.$eval('#file-list .file-item.current', (x) => x.textContent)));
await P.$eval('#files-close', (b) => b.click()); await wait(200);
// Tercera hoja y mantener apretada una pestaña
await A.tap('#hojabar .hj-add'); await A.type('A1', 'tres');
check('tres hojas', (await A.tabs()) === 'Productos Hoja2 [Hoja3]');
// Desactivar: no borra
await A.ajustes(false);
let bar = await A.bar();
check('desactivada: se ve la primera con el aviso de 3 hojas', !!bar && /aviso/.test(bar.cls) && /3 hojas/.test(bar.txt) && (await A.td(0, 0)) === 'Producto', bar && bar.txt);
f = await A.file();
check('…y no se borró ninguna hoja', f.hojas.length === 2);
await A.shot('3-aviso');
await P.reload({ waitUntil: 'networkidle0' }); await P.waitForSelector('.vb.on'); await wait(600);
check('desactivada y recargada: la primera', (await A.td(0, 0)) === 'Producto' && /3 hojas/.test((await A.bar() || {}).txt || ''));
await A.tap('#hojabar [data-act="on"]'); await wait(300);
check('«Ver todas» la activa y vuelve a la última hoja vista', (await A.tabs()) === 'Productos Hoja2 [Hoja3]', await A.tabs());
// Borrar una hoja del medio
await A.tab('Hoja2'); await A.tab('Hoja2'); await A.menuItem('Borrar la hoja');
check('borrar pregunta (con cuántas celdas)', /Borrar la hoja «Hoja2» con sus 3 celdas con datos/.test(await A.dlgText()), await A.dlgText());
await A.dlg('Borrar'); await wait(400);
check('borrada: pasa a la siguiente', (await A.tabs()) === 'Productos [Hoja3]' && (await A.td(0, 0)) === 'tres', await A.tabs());
// Borrar la primera: la siguiente ocupa su lugar
await A.tab('Productos'); await A.tab('Productos'); await A.menuItem('Borrar la hoja'); await A.dlg('Borrar'); await wait(400);
f = await A.file();
check('borrar la primera: queda la Hoja3 arriba', (await A.tabs()) === '[Hoja3]' && f.cells.A1 === 'tres' && f.hn === 'Hoja3' && !(f.hojas && f.hojas.length), JSON.stringify({ hn: f.hn, h: f.hojas }));
await A.tab('Hoja3');
check('con una sola hoja, Borrar apagado', (await A.menuTxt()).some((t) => t.startsWith('Borrar la hoja') && t.endsWith('(apagado)')));
await P.keyboard.press('Escape');
await A.shot('4-una');

// ================= Parte 2: nube (dos dispositivos, misma cuenta) =================
await fsApi('reset', {});
const C = await device('C');
await C.ajustes(true);
await C.type('A1', 'Lista'); await C.type('A2', 'uno');
await C.tap('#hojabar .hj-add'); await C.type('A1', 'Otra');
await C.tap('#btn-cuenta'); await C.page.waitForSelector('#cta-mail', { visible: true });
await C.tap('#cta-mail'); await C.page.keyboard.type(MAIL); await C.tap('#cta-pass'); await C.page.keyboard.type(PASS); await C.tap('#cta-go');
await C.waitFor(async () => (await C.page.$eval('#dialog-title', (x) => x.textContent.trim()).catch(() => '')) === 'Subir a tu cuenta', 10000);
await C.page.$$eval('#dialog-actions button', (bs) => bs.find((b) => b.textContent.trim() === 'Subirla').click()); await wait(500);
const idC = (await C.files()).find((x) => x.cells.A1 === 'Lista')?.id;
check('C: sube a la nube', await C.waitFor(async () => !!(await fsApi('dump'))[`sheets/${idC}`], 10000));
const D = await device('D', { session: true });
check('D: la baja con sus 2 hojas', await D.waitFor(async () => { const x = (await D.files()).find((y) => y.id === idC); return !!x && (x.hojas || []).length === 1 && x.hojas[0].cells.A1 === 'Otra'; }, 10000));
await D.page.evaluate((id) => localStorage.setItem('planillas-ultimo', id), idC);
await D.page.reload({ waitUntil: 'networkidle0' }); await wait(1000);
check('D sin la opción: aviso de 2 hojas', /2 hojas/.test((await D.bar() || {}).txt || ''));
await D.ajustes(true);
await D.tab('Hoja2');
check('D ve la Hoja2', (await D.td(0, 0)) === 'Otra');
// A la vez: C escribe en la Hoja1, D en la Hoja2
await C.tab('Hoja1');
await C.type('B1', 'de C'); await D.type('B1', 'de D');
check('C recibe lo de D en la Hoja2', await C.waitFor(async () => { const x = (await C.files()).find((y) => y.id === idC); return x.hojas && x.hojas[0].cells.B1 === 'de D' && x.cells.B1 === 'de C'; }, 12000));
check('D recibe lo de C en la Hoja1', await D.waitFor(async () => { const x = (await D.files()).find((y) => y.id === idC); return x.cells.B1 === 'de C'; }, 12000));
check('D sigue viendo su Hoja2', (await D.tabs()) === 'Hoja1 [Hoja2]' && (await D.td(0, 1)) === 'de D');
// Renombrar en C llega a D
await C.tab('Hoja1'); await C.menuItem('Renombrar'); await C.page.waitForSelector('#dialog-input'); await C.input('Principal');
check('el nombre llega a D', await D.waitFor(async () => (await D.tabs()) === 'Principal [Hoja2]', 12000), await D.tabs());
// C borra la Hoja2, que D está viendo
await C.tab('Hoja2'); await C.tab('Hoja2'); await C.menuItem('Borrar la hoja'); await C.dlg('Borrar');
check('D: la hoja que veía se borró → la primera, con aviso', await D.waitFor(async () => (await D.tabs()) === '[Principal]', 12000) && /se borró/.test(await D.snack()), `${await D.tabs()} / ${await D.snack()}`);
await D.shot('5-borrada');

check('sin errores de página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `${mal} MAL` : 'TODO OK');
process.exit(mal ? 1 : 0);
