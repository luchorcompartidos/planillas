// Prueba en Chrome (celular de 360 px con toques) del paso 9, parte 3c-3b-2 (v0.0.28): completar Varias hojas.
// Fórmulas que usan otra hoja (=Hoja1!A1, rangos, nombre con espacio), que se recalculan al cambiar la otra hoja;
// renombrar una hoja cambia las fórmulas que la nombran; insertar una fila en una hoja corre las referencias desde la
// otra; Duplicar (copia a la derecha, «Hoja2 (2)») y Mover a la izquierda / derecha (también recargando); borrar una
// hoja deja #¡REF! en lo que la usaba; exportar a .xlsx con todas las hojas (ExcelJS lo lee) y el CSV con la que se ve;
// importar un .xlsx de 3 hojas con la opción apagada: la pregunta (Cancelar, Importar solo la primera, Activar Varias
// hojas). Con la nube simulada (C y D): duplicar, mover y una fórmula con otra hoja llegan al otro dispositivo.
// Antes: bash pruebas/xlsx/correr.sh pruebas/xlsx/hojas.mjs (deja /tmp/xlsx-salida/hojas.xlsx) y bash pruebas/app/armar.sh.
// Capturas en /tmp/app-capturas (h2-*.png).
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
  d.shot = (n) => page.screenshot({ path: `${SHOTS}/h2-${name}-${n}.png` });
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


const DL = '/tmp/app-descargas-h2'; mkdirSync(DL, { recursive: true });
// ================= Parte 1: sin cuenta =================
const A = await device('A');
const P = A.page;
const cdp = await browser.target().createCDPSession();
await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL, browserContextId: P.browserContext().id });
const raw = async (k) => { await A.grid(); await A.go(k); return P.$eval('#formula', (x) => x.value); };
await A.ajustes(true);
await A.type('A1', '10'); await A.type('A2', '20'); await A.type('A3', '30');
await A.tap('#hojabar .hj-add'); await wait(300);
await A.type('A1', '=Hoja1!A1*2');
check('=Hoja1!A1*2 en la Hoja2', (await A.td(0, 0)) === '20', await A.td(0, 0));
await A.type('A2', '=SUMA(Hoja1!A1:A3)');
check('=SUMA(Hoja1!A1:A3)', (await A.td(1, 0)) === '60', await A.td(1, 0));
await A.type('A3', '=hoja1!A9+Nada!A1');
check('hoja que no está: #¡REF! con aviso', (await A.td(2, 0)) === '#¡REF!' && /No hay una hoja «Nada»/.test(await A.snack()), await A.snack());
await A.type('A3', '=CONTAR.SI(Hoja1!A1:A3;">15")');
check('CONTAR.SI con otra hoja', (await A.td(2, 0)) === '2');
await A.shot('1-formulas');
await A.tab('Hoja1'); await A.type('A1', '5'); await A.tab('Hoja2');
check('cambiar la Hoja1 recalcula la Hoja2', (await A.td(0, 0)) === '10' && (await A.td(1, 0)) === '55', `${await A.td(0, 0)} ${await A.td(1, 0)}`);
// Renombrar la Hoja1 → «Mis datos»: las fórmulas de la Hoja2 cambian
await A.tab('Hoja1'); await A.tab('Hoja1'); await A.menuItem('Renombrar'); await P.waitForSelector('#dialog-input'); await A.input('Mis datos');
check('renombrar avisa las fórmulas cambiadas', /se cambiaron 3 fórmulas/.test(await A.snack()), await A.snack());
await A.tab('Hoja2');
check("la fórmula dice 'Mis datos'!A1", (await raw('A1')) === "='Mis datos'!A1*2" && (await A.td(0, 0)) === '10', await raw('A1'));
// Insertar una fila arriba de la 1 en «Mis datos»: la Hoja2 sigue apuntando a lo mismo
await A.tab('Mis datos'); await A.go('A1'); await A.tap('#btn-more'); await A.menuItem('Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await P.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(300);
await A.tab('Hoja2');
check("insertar fila en la otra hoja corre la referencia", (await raw('A1')) === "='Mis datos'!A2*2" && (await raw('A2')) === "=SUMA('Mis datos'!A2:A4)" && (await A.td(1, 0)) === '55', `${await raw('A1')} ${await raw('A2')}`);
// Duplicar la Hoja2
await A.tab('Hoja2');
const m1 = await A.menuTxt();
check('menú de la pestaña: Duplicar y Mover', m1.join('|').includes('Duplicar') && m1.some((t) => /Mover a la izquierda/.test(t) && !/apagado/.test(t)) && m1.some((t) => /Mover a la derecha/.test(t) && /apagado/.test(t)), m1.join('|'));
await A.menuItem('Duplicar'); await wait(300);
check('Duplicar: «Hoja2 (2)» a la derecha, mostrándose', (await A.tabs()) === 'Mis datos Hoja2 [Hoja2 (2)]' && (await A.td(1, 0)) === '55', await A.tabs());
// Mover a la izquierda dos veces
await A.tab('Hoja2 (2)'); await A.menuItem('← Mover'); await wait(250);
await A.tab('Hoja2 (2)'); await A.menuItem('← Mover'); await wait(250);
check('Mover a la izquierda (2 veces)', (await A.tabs()) === '[Hoja2 (2)] Mis datos Hoja2', await A.tabs());
await A.shot("2-movida"); await wait(600); // v0.0.31: con 250 ms la recarga a veces perdía el último movimiento (tiempos de la prueba)
await P.reload({ waitUntil: 'networkidle0' }); await P.waitForSelector('.vb.on'); await wait(600);
check('recargar: el orden queda', (await A.tabs()) === '[Hoja2 (2)] Mis datos Hoja2', await A.tabs());
let f = await A.file();
check('guardado: lo de arriba sigue siendo la primera creada (Mis datos), con su orden', f.hn === 'Mis datos' && f.ho === 1 && f.hojas.find((h) => h.n === 'Hoja2 (2)').o === 0, JSON.stringify({ hn: f.hn, ho: f.ho, o: f.hojas.map((h) => [h.n, h.o]) }));
// Mover a la derecha
await A.tab('Hoja2 (2)'); await A.menuItem('Mover a la derecha'); await wait(250);
check('Mover a la derecha', (await A.tabs()) === 'Mis datos [Hoja2 (2)] Hoja2', await A.tabs());
// Exportar a .xlsx: todas las hojas, en orden
await A.tap('#btn-file-menu'); await A.menuItem('Exportar a Excel'); await wait(2500);
const { readdirSync, readFileSync } = await import('node:fs');
const xl = readdirSync(DL).find((x) => x.endsWith('.xlsx') || x === 'download');
check('exportar avisa «con sus 3 hojas»', /con sus 3 hojas/.test(await A.snack()), await A.snack());
let names = '';
if (xl) {
  const ExcelJS = (await import('/tmp/xb/exceljs.mjs')).default;
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(readFileSync(`${DL}/${xl}`));
  names = wb.worksheets.map((w) => w.name).join('|');
  const h2 = wb.getWorksheet('Hoja2');
  check('el .xlsx: 3 hojas en orden, fórmula con otra hoja y su resultado', names === 'Mis datos|Hoja2 (2)|Hoja2' && h2.getCell('A2').value.formula === "SUM('Mis datos'!A2:A4)" && h2.getCell('A2').value.result === 55, `${names} ${JSON.stringify(h2.getCell('A2').value)}`);
} else check('se descargó el .xlsx', false, readdirSync(DL).join(','));
// CSV: la que se ve
await A.tap('#btn-file-menu'); await A.menuItem('Exportar a CSV con ;'); await wait(800);
check('CSV: avisa que lleva solo la hoja que se ve', /solo la hoja «Hoja2 \(2\)»/.test(await A.snack()), await A.snack());
// Borrar «Mis datos»: lo que la usaba queda con #¡REF!
await A.tab('Mis datos'); await A.tab('Mis datos'); await A.menuItem('Borrar la hoja'); await A.dlg('Borrar'); await wait(400);
check('borrar la hoja avisa las fórmulas con #¡REF!', /6 fórmulas la usaban: quedaron con #¡REF!/.test(await A.snack()), await A.snack());
check('quedan 2 hojas', (await A.tabs()).replace(/[[\]]/g, '') === 'Hoja2 (2) Hoja2', await A.tabs());
await A.tab('Hoja2');
check('la fórmula quedó con #¡REF!', (await raw('A1')) === '=#¡REF!*2' && (await A.td(0, 0)) === '#¡REF!', await raw('A1'));

// Importar un .xlsx de 3 hojas con la opción apagada
await A.ajustes(false);
const importar = async (boton) => {
  await A.tap('#btn-file-menu');
  const [ch] = await Promise.all([P.waitForFileChooser(), A.menuItem('Importar')]);
  await ch.accept(['/tmp/xlsx-salida/hojas.xlsx']);
  await A.waitFor(async () => P.$eval('#dialog', (x) => !x.hidden && document.querySelector('#dialog-title').textContent === 'El libro tiene varias hojas').catch(() => false), 8000);
  const txt = await A.dlgText();
  const bs = await P.$$eval('#dialog-actions button', (b) => b.map((x) => x.textContent.trim()));
  if (boton === 'shot') { await A.shot('3-pregunta'); boton = 'Cancelar'; }
  await A.dlg(boton); await wait(1200);
  return { txt, bs };
};
const q = await importar('shot');
check('la pregunta: 3 hojas y sus nombres; Cancelar / Importar solo la primera / Activar Varias hojas', /3 hojas: «Resumen», «Mis datos», «Precios»/.test(q.txt) && q.bs.join('|') === 'Cancelar|Importar solo la primera|Activar Varias hojas', `${q.txt} / ${q.bs}`);
const nFiles = (await A.files()).length;
check('Cancelar: no importa nada', nFiles === 1, String(nFiles));
await importar('Importar solo la primera');
f = await A.file();
check('solo la primera: una hoja con los valores de las otras', f.name === 'hojas' && !f.hojas && f.cells.B1 === '13.5' && (await A.bar()) === null, JSON.stringify(f.cells));
check('…y el aviso', /se importó solo la primera/.test(await A.dlgText()), await A.dlgText());
await A.dlg('Cerrar'); await wait(200);
await importar('Activar Varias hojas');
f = await A.file();
check('Activar Varias hojas: un archivo con las 3 hojas', f.hn === 'Resumen' && f.hojas.length === 2 && f.cells.B1 === "=SUMA('Mis datos'!B2:B3)", JSON.stringify({ hn: f.hn, n: (f.hojas || []).map((h) => h.n) }));
const t3 = await A.tabs();
const msg = await A.snack() || await A.dlgText();
check('…quedó activada la opción, con las pestañas', t3 === '[Resumen] Mis datos Precios' && /Varias hojas: activado/.test(msg), `${t3} / ${msg}`);
await A.dlg('Cerrar');
await A.grid();
check('…y calcula con las otras hojas', (await A.td(0, 1)) === '13,5' && (await A.td(1, 1)) === '20', `${await A.td(0, 1)} ${await A.td(1, 1)}`);
await A.shot('4-importada');

// ================= Parte 2: dos dispositivos =================
await fsApi('reset', {});
const C = await device('C');
await C.ajustes(true);
await C.type('A1', '7');
await C.tap('#hojabar .hj-add'); await C.type('A1', '=Hoja1!A1+1');
await C.tap('#btn-cuenta'); await C.page.waitForSelector('#cta-mail', { visible: true });
await C.tap('#cta-mail'); await C.page.keyboard.type(MAIL); await C.tap('#cta-pass'); await C.page.keyboard.type(PASS); await C.tap('#cta-go');
await C.waitFor(async () => (await C.page.$eval('#dialog-title', (x) => x.textContent.trim()).catch(() => '')) === 'Subir a tu cuenta', 10000);
await C.page.$$eval('#dialog-actions button', (bs) => bs.find((b) => b.textContent.trim() === 'Subirla').click()); await wait(500);
const idC = (await C.files()).find((x) => x.cells.A1 === '7')?.id;
check('C: sube a la nube', await C.waitFor(async () => !!(await fsApi('dump'))[`sheets/${idC}`], 10000));
await C.tab('Hoja2'); await C.menuItem('Duplicar'); await wait(300);
await C.tab('Hoja2 (2)'); await C.menuItem('← Mover'); await wait(300);
const D = await device('D', { session: true });
await D.ajustes(true);
check('D: llegan las 3 hojas en el orden de C', await D.waitFor(async () => { const x = (await D.files()).find((y) => y.id === idC); return !!x && (x.hojas || []).length === 2; }, 12000));
await D.page.evaluate((id) => localStorage.setItem('planillas-ultimo', id), idC);
await D.page.reload({ waitUntil: 'networkidle0' }); await wait(1000);
await D.ajustes(true); // v0.0.34: «Varias hojas» es de cada planilla (se activa en la que llegó)
check('D: orden', (await D.tabs()).replace(/[[\]]/g, '') === 'Hoja1 Hoja2 (2) Hoja2', await D.tabs());
await D.tab('Hoja2 (2)'); await D.grid();
check('D: la copia calcula con la Hoja1', (await D.td(0, 0)) === '8', await D.td(0, 0));
// C cambia la Hoja1: D (viendo la copia) recalcula
await C.tab('Hoja1'); await C.type('A1', '100');
check('D recalcula lo que llega de la otra hoja', await D.waitFor(async () => (await D.td(0, 0)) === '101', 12000), await D.td(0, 0));
await D.shot('5-nube');

check('sin errores de página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `${mal} MAL` : 'TODO OK');
process.exit(mal ? 1 : 0);
