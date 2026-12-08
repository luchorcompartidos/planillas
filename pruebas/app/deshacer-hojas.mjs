// Prueba en Chrome (celular de 360 px con toques) del Deshacer de las hojas (v0.0.31): agregar, renombrar (con las
// fórmulas que la nombran), mover, duplicar, borrar una del medio (con #¡REF!) y borrar la primera, con ↶ / ↷ y el
// botón del aviso; ↶ en una hoja sigue deshaciendo lo de esa hoja (lo de las hojas, solo cuando es lo último del
// archivo); insertar una fila en una hoja y deshacerlo vuelve atrás las fórmulas de la otra hoja; recargar.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (dh-*.png).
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
  d.shot = (n) => page.screenshot({ path: `${SHOTS}/dh-${name}-${n}.png` });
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

const A = await device('A');
const P = A.page;
A.undo = async () => { await A.tap('#btn-undo'); await wait(300); };
A.redo = async () => { await A.tap('#btn-redo'); await wait(300); };
A.cell = async (hn, k) => { const f = await A.file(); const l = [{ n: f.hn || 'Hoja1', cells: f.cells }, ...(f.hojas || [])]; const h = l.find((x) => x.n === hn); return h ? (h.cells || {})[k] : 'SIN HOJA'; };
A.menuTab = async (n) => { await A.tab(n); if (!(await P.$('#menu-items button'))) await A.tab(n); };

await A.ajustes(true);
await A.type('A1', 'Total'); await A.type('A2', '=Hoja2!B1*2');
// 1) Agregar y deshacer
await A.tap('#hojabar .hj-add'); await wait(300);
check('agregar: Hoja2', (await A.tabs()) === 'Hoja1 [Hoja2]', await A.tabs());
check('↶ activo con «Hoja nueva»', await P.$eval('#btn-undo', (b) => !b.disabled && b.title.includes('Hoja nueva')), await P.$eval('#btn-undo', (b) => b.title));
await A.undo();
check('↶: la Hoja2 se va y se ve la Hoja1', (await A.tabs()) === '[Hoja1]', await A.tabs());
check('aviso «Deshecho: Hoja nueva «Hoja2»»', (await A.snack()).startsWith('Deshecho: Hoja nueva «Hoja2»'), await A.snack());
await A.redo();
check('↷: vuelve la Hoja2 y se ve', (await A.tabs()) === 'Hoja1 [Hoja2]', await A.tabs());
await A.type('B1', '5');
check('la fórmula de la Hoja1 usa la Hoja2 (=Hoja2!B1*2 → 10)', await A.cell('Hoja1', 'A2') === '=Hoja2!B1*2');
// 2) ↶ en la Hoja1 deshace lo de la Hoja1 (lo de las hojas no es lo último del archivo)
await A.tab('Hoja1'); await A.type('A3', 'nota');
await A.undo();
check('↶ en la Hoja1: saca A3 (no la Hoja2)', (await A.td(2, 0)) === '' && (await A.tabs()) === '[Hoja1] Hoja2', await A.tabs());
let nu = 0;
while (nu < 6) { await A.undo(); if (/primero/.test(await A.snack())) break; nu++; }
check('↶ con lo de la Hoja1 terminado: avisa que primero va lo de la otra hoja', /primero deshacé lo de las otras hojas/.test(await A.snack()) && (await A.tabs()) === '[Hoja1] Hoja2', `${nu} pasos | ${await A.snack()}`);
for (let i = 0; i < nu; i++) await A.redo();
check('↷ ↷: A1 y A2 vuelven', (await A.td(0, 0)) === 'Total' && (await A.cell('Hoja1', 'A2')) === '=Hoja2!B1*2');
// 3) Renombrar con fórmulas
await A.menuTab('Hoja2'); await A.menuTab('Hoja2'); await A.menuItem('Renombrar'); await wait(250); await A.input('Ventas');
check('renombrar: Ventas y la fórmula de la Hoja1 cambia', (await A.tabs()) === 'Hoja1 [Ventas]' && (await A.cell('Hoja1', 'A2')) === '=Ventas!B1*2', `${await A.tabs()} ${await A.cell('Hoja1', 'A2')}`);
await A.shot('1-renombrada');
await A.undo();
check('↶: vuelve «Hoja2» y la fórmula', (await A.tabs()) === 'Hoja1 [Hoja2]' && (await A.cell('Hoja1', 'A2')) === '=Hoja2!B1*2', `${await A.tabs()} ${await A.cell('Hoja1', 'A2')}`);
await A.redo();
check('↷: otra vez Ventas', (await A.tabs()) === 'Hoja1 [Ventas]' && (await A.cell('Hoja1', 'A2')) === '=Ventas!B1*2');
// 4) Mover
await A.menuTab('Ventas'); await A.menuItem('← Mover'); await wait(300);
check('mover a la izquierda', (await A.tabs()) === '[Ventas] Hoja1', await A.tabs());
const sn = await A.snack();
await P.$eval('#snack-btn', (b) => b.click()).catch(() => {}); await wait(300);
check('«Deshacer» del aviso: vuelve el orden', (await A.tabs()) === 'Hoja1 [Ventas]' && sn.startsWith('Mover hoja'), `${sn} | ${await A.tabs()}`);
// 5) Duplicar
await A.menuTab('Ventas'); await A.menuItem('Duplicar'); await wait(300);
check('duplicar', (await A.tabs()) === 'Hoja1 Ventas [Ventas (2)]' && (await A.td(0, 1)) === '5', await A.tabs());
await A.undo();
check('↶: la copia se va (se vuelve a Ventas)', (await A.tabs()) === 'Hoja1 [Ventas]', await A.tabs());
// 6) Insertar una fila en Ventas: la fórmula de la Hoja1 se corre; ↶ en Ventas la vuelve (v0.0.31)
await A.go('A1'); await A.tap('#btn-more'); await A.menuItem('Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await P.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(300);
check('insertar arriba en Ventas: la Hoja1 apunta a B2', (await A.cell('Hoja1', 'A2')) === '=Ventas!B2*2', await A.cell('Hoja1', 'A2'));
await A.undo();
check('↶: la fórmula de la Hoja1 vuelve a B1', (await A.cell('Hoja1', 'A2')) === '=Ventas!B1*2' && (await A.td(0, 1)) === '5', await A.cell('Hoja1', 'A2'));
await A.redo();
check('↷: otra vez B2', (await A.cell('Hoja1', 'A2')) === '=Ventas!B2*2');
await A.undo();
// 7) Borrar una hoja (no la primera)
await A.menuTab('Ventas'); await A.menuItem('Borrar la hoja'); await wait(300);
check('el aviso de borrar dice que se puede deshacer', /Se puede deshacer/.test(await A.dlgText()), await A.dlgText());
await A.dlg('Borrar'); await wait(400);
check('borrar Ventas: queda la Hoja1 con #¡REF!', (await A.tabs()) === '[Hoja1]' && /REF/.test(await A.cell('Hoja1', 'A2')), `${await A.tabs()} ${await A.cell('Hoja1', 'A2')}`);
await A.shot('2-borrada');
await A.undo();
check('↶: Ventas vuelve con su contenido, se ve y la fórmula también', (await A.tabs()) === 'Hoja1 [Ventas]' && (await A.td(0, 1)) === '5' && (await A.cell('Hoja1', 'A2')) === '=Ventas!B1*2', `${await A.tabs()} ${await A.cell('Hoja1', 'A2')}`);
await A.redo();
check('↷: se borra otra vez', (await A.tabs()) === '[Hoja1]');
await A.undo();
// 8) Borrar la primera (la siguiente pasa a su lugar) y deshacer
await A.menuTab('Hoja1'); await A.menuTab('Hoja1');
await A.menuItem('Borrar la hoja'); await wait(300); await A.dlg('Borrar'); await wait(400);
let f = await A.file();
check('borrar la Hoja1: Ventas queda arriba del archivo', (await A.tabs()) === '[Ventas]' && f.hn === 'Ventas' && !f.hojas && f.cells.B1 === '5', `${await A.tabs()} ${JSON.stringify({ hn: f.hn, h: !!f.hojas })}`);
await A.type('C1', 'después');
await A.undo(); // C1
await A.undo(); // borrar la Hoja1
f = await A.file();
check('↶: vuelve la Hoja1 arriba (con A1) y Ventas aparte', (await A.tabs()) === '[Hoja1] Ventas' && !f.hn && f.cells.A1 === 'Total' && f.hojas.length === 1 && f.hojas[0].n === 'Ventas' && f.hojas[0].cells.B1 === '5', `${await A.tabs()} ${JSON.stringify({ hn: f.hn })}`);
await A.tab('Ventas');
await A.redo();
check('↷ (en Ventas): primero vuelve a borrar la Hoja1 (fue antes que C1)', (await A.tabs()) === '[Ventas]', await A.tabs());
await A.redo();
check('↷: después C1', (await A.td(0, 2)) === 'después', await A.td(0, 2));
await A.undo(); await A.undo();
check('↶ ↶: Hoja1 otra vez', (await A.tabs()) === '[Hoja1] Ventas', await A.tabs());
// 9) Recargar
await wait(600);
await P.reload({ waitUntil: 'networkidle0' }); await P.waitForSelector('.vb.on'); await wait(600);
f = await A.file();
check('recargar: las dos hojas y la fórmula', /Hoja1/.test(await A.tabs()) && /Ventas/.test(await A.tabs()) && f.cells.A2 === '=Ventas!B1*2', `${await A.tabs()} ${f.cells.A2}`);
check('sin errores de la página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal ? 1 : 0);
