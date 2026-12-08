// Prueba en Chrome de la Etapa 2c-2 (v0.0.19): Deshacer / Rehacer general. Parte 1, sin cuenta, celular de 360 px
// (toques) y PC (teclado): botones ↶ ↷ de la barra verde (apagados sin nada), escribir celdas (un paso cada una),
// Rehacer, un cambio nuevo vacía Rehacer, insertar fila (aviso con Deshacer y después Rehacer), pegar, formato
// (Ctrl+B), inmovilizar, ancho, Ctrl+Z / Ctrl+Y / Ctrl+Mayús+Z con la grilla elegida, Ctrl+Z escribiendo en la celda
// (deshace las letras, no la planilla), ↶ escribiendo (descarta lo escrito), Ficha (una palabra = un paso; el registro
// nuevo vuelve), Reporte (editar con mantener apretado y ↶), historial por planilla. Parte 2, con la nube simulada (dos
// dispositivos, misma cuenta): lo que llega de B no se deshace en A, y si B cambió después la misma celda, A la saltea
// con aviso. Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (dh-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const MAIL = 'lucho@example.com'; const PASS = 'clave12345abc';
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
  d.tap = async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(200); };
  d.td = (r, c) => page.$eval(`#grid td[data-r="${r}"][data-c="${c}"]`, (x) => x.textContent).catch(() => null);
  d.snack = () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.querySelector('#snack-text').textContent : ''));
  d.dis = (id) => page.$eval(`#${id}`, (x) => x.disabled);
  d.grid = async () => { if (!(await page.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')))) await d.tap('.vb[data-v="tabla"]'); };
  d.go = async (k) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, k); await wait(150); };
  d.type = async (k, text) => {
    await d.grid(); await d.go(k);
    await d.tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; });
    await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(200);
  };
  d.menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
  d.waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await wait(250); } return false; };
  d.file = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => { const q = r.result.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }; }));
  return d;
}

// ================= Parte 1: sin cuenta =================
const A = await device('A');
const P = A.page;
await A.grid();
check('↶ y ↷ apagados al empezar', await A.dis('btn-undo') && await A.dis('btn-redo'));
await A.type('A1', 'Producto'); await A.type('B1', 'Precio'); await A.type('A2', 'Yerba'); await A.type('B2', '1500');
check('↶ prendido', !(await A.dis('btn-undo')));
await A.shot('1-barra');
await A.tap('#btn-undo');
check('↶: B2 vuelve a vacía (solo la última celda)', (await A.td(1, 1)) === '' && (await A.td(1, 0)) === 'Yerba');
check('aviso «Deshecho: Celda B2» con Rehacer', /Deshecho: Celda B2/.test(await A.snack()) && await P.$eval('#snack-btn', (b) => b.textContent === 'Rehacer'), await A.snack());
check('la celda activa va a B2', (await P.$eval('#name-box', (x) => x.value)) === 'B2');
await A.tap('#btn-undo');
check('↶ otra vez: A2 vacía', (await A.td(1, 0)) === '');
check('↷ prendido', !(await A.dis('btn-redo')));
await A.tap('#btn-redo');
check('↷: vuelve Yerba', (await A.td(1, 0)) === 'Yerba');
await A.tap('#snack-btn'); // el aviso de Rehacer ofrece Deshacer
check('Deshacer desde el aviso', (await A.td(1, 0)) === '');
await A.tap('#btn-redo'); await A.tap('#btn-redo');
check('↷ dos veces: Yerba y 1500', (await A.td(1, 0)) === 'Yerba' && (await A.td(1, 1)) === '1500');
check('↷ apagado al final', await A.dis('btn-redo'));
await A.tap('#btn-undo');
await A.type('C1', 'Stock');
check('un cambio nuevo vacía Rehacer', await A.dis('btn-redo'));
await A.type('B2', '1500');

// Insertar fila arriba de la 2
await A.go('A2'); await P.$eval('#btn-more', (b) => b.click()); await wait(200);
await A.menuItem('Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await P.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(250);
check('insertada: Yerba en A3', (await A.td(2, 0)) === 'Yerba' && (await A.td(1, 0)) === '');
check('aviso con Deshacer', /Fila insertada/.test(await A.snack()) && await P.$eval('#snack-btn', (b) => b.textContent === 'Deshacer'));
await A.tap('#snack-btn');
check('Deshacer del aviso: Yerba vuelve a A2', (await A.td(1, 0)) === 'Yerba' && (await A.td(2, 0)) === '');
await A.tap('#btn-redo');
check('↷: la fila vuelve a insertarse', (await A.td(2, 0)) === 'Yerba');
await A.tap('#btn-undo');
check('↶: sin la fila', (await A.td(1, 0)) === 'Yerba');

// Aviso de una operación vieja: si después hubo otro cambio, el aviso se va (no deshace otra cosa)
await A.go('C2'); await P.$eval('#btn-more', (b) => b.click()); await wait(200);
await A.menuItem('Insertar columnas a la izquierda').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await P.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(250);
await A.type('E5', 'x');
check('aviso viejo se cierra con un cambio nuevo', (await A.snack()) === '', await A.snack());
await A.tap('#btn-undo'); await A.tap('#btn-undo');
check('↶ ↶: sin E5 y sin la columna', (await A.td(4, 4)) === '' && (await A.td(0, 2)) === 'Stock');

// Formato con Ctrl+B (PC: la grilla con el foco) y Ctrl+Z / Ctrl+Y
await A.go('A1'); await P.focus('#grid-wrap');
await P.keyboard.down('Control'); await P.keyboard.press('b'); await P.keyboard.up('Control'); await wait(200);
const bold = () => P.$eval('#grid td[data-r="0"][data-c="0"]', (x) => x.style.fontWeight === '700');
check('Ctrl+B: negrita', await bold());
await P.focus('#grid-wrap');
await P.keyboard.down('Control'); await P.keyboard.press('z'); await P.keyboard.up('Control'); await wait(200);
check('Ctrl+Z: sin negrita', !(await bold()));
await P.keyboard.down('Control'); await P.keyboard.press('y'); await P.keyboard.up('Control'); await wait(200);
check('Ctrl+Y: negrita otra vez', await bold());
await P.keyboard.down('Control'); await P.keyboard.press('z'); await P.keyboard.up('Control'); await wait(150);
await P.keyboard.down('Control'); await P.keyboard.down('Shift'); await P.keyboard.press('Z'); await P.keyboard.up('Shift'); await P.keyboard.up('Control'); await wait(200);
check('Ctrl+Mayús+Z: rehacer', await bold());

// Ctrl+Z escribiendo en la celda: deshace las letras (el campo), no la planilla
await A.go('D1'); await A.tap('#formula'); await P.keyboard.type('abc');
await P.keyboard.down('Control'); await P.keyboard.press('z'); await P.keyboard.up('Control'); await wait(150);
check('Ctrl+Z en el campo: la negrita sigue', await bold());
await P.keyboard.press('Escape'); await wait(150);
// ↶ escribiendo: descarta lo escrito y nada más
await A.go('D1'); await A.tap('#formula'); await P.keyboard.type('xyz'); await wait(100);
await A.tap('#btn-undo');
check('↶ escribiendo: descarta lo escrito', (await A.td(0, 3)) === '' && await bold());

// Copiar y pegar un rango
await A.go('A1:B2'); await A.tap('#btn-copy'); await A.go('E10'); await A.tap('#btn-paste'); await wait(300);
check('pegado en E10:F11', (await A.td(10, 4)) === 'Yerba' && (await A.td(9, 5)) === 'Precio');
await A.tap('#btn-undo');
check('↶: el pegado se va entero', (await A.td(10, 4)) === '' && (await A.td(9, 5)) === '');

// Inmovilizar la primera fila y deshacer
await A.go('A1'); await P.$eval('#btn-more', (b) => b.click()); await wait(200);
const frz = await A.menuItem('Inmovilizar la primera fila') || await A.menuItem('Inmovilizar la fila 1'); await wait(250);
const frzOf = async () => (await A.file()).find((f) => f.name === 'Planilla 1')?.frz;
await wait(500);
check('inmovilizada la fila 1', frz && (await frzOf())?.r === 1, JSON.stringify(await frzOf()));
await A.tap('#btn-undo'); await wait(500);
check('↶: movilizada', (await frzOf())?.r === 0, JSON.stringify(await frzOf()));

// Ancho de columna desde el menú (doble toque en el borde = ajustar al contenido)
await A.go('A2'); await P.$eval('#btn-more', (b) => b.click()); await wait(200);
const anyFit = await A.menuItem('Ajustar ancho') || await A.menuItem('Ancho al contenido') || await A.menuItem('Ajustar al contenido'); await wait(300);
if (anyFit) {
  const w1 = (await A.file()).find((f) => f.name === 'Planilla 1').colW[0];
  await A.tap('#btn-undo'); await wait(500);
  const w2 = (await A.file()).find((f) => f.name === 'Planilla 1').colW[0];
  check('ancho: ↶ vuelve al normal', w1 != null && w2 == null, `${w1} → ${w2}`);
} else check('opción de ancho en el menú', false);
await A.shot('2-grilla');

// Ficha: escribir una palabra en un campo = un paso; registro nuevo
await A.tap('.vb[data-v="ficha"]'); await wait(300);
await A.tap('#f-new'); await wait(250);
await P.focus('#ficha-fields [data-c="0"]'); await P.keyboard.type('Mate', { delay: 60 });
await P.focus('#ficha-fields [data-c="1"]'); await wait(700); await P.keyboard.type('900', { delay: 60 }); await wait(700);
await P.$eval('#ficha-fields [data-c="1"]', (x) => x.blur()); await wait(100);
const fA3 = async () => (await A.file()).find((f) => f.name === 'Planilla 1').cells;
await wait(400);
check('Ficha: guardado Mate / 900 en la fila 3', (await fA3()).A3 === 'Mate' && (await fA3()).B3 === '900', JSON.stringify(await fA3()));
await A.tap('#btn-undo'); await wait(400);
check('Ficha ↶: 900 se va entero (una palabra = un paso)', (await fA3()).A3 === 'Mate' && !(await fA3()).B3, JSON.stringify(await fA3()));
await A.tap('#btn-undo'); await wait(400);
check('Ficha ↶: Mate se va entero', !(await fA3()).A3, JSON.stringify(await fA3()));
check('Ficha: sin el registro nuevo, muestra el último que tiene datos', (await P.$eval('#ficha-fields [data-c="0"]', (x) => x.value).catch(() => 'x')) === 'Yerba');
await A.shot('3-ficha');
await A.tap('#btn-redo'); await A.tap('#btn-redo'); await wait(400);
check('Ficha ↷ ↷: vuelven los dos', (await fA3()).A3 === 'Mate' && (await fA3()).B3 === '900');

// Reporte: editar manteniendo apretada una celda (diálogo) y ↶
await A.tap('.vb[data-v="reporte"]'); await wait(400);
const repCell = '#rep-table tbody tr[data-r="2"] td[data-c="1"]';
await P.$eval(repCell, (x) => x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))).catch(() => {});
if (await P.waitForSelector('#dialog-input', { timeout: 3000 }).catch(() => null)) {
  await P.$eval('#dialog-input', (x) => { x.value = '950'; });
  await P.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].find((b) => b.textContent === 'Guardar').click()); await wait(400);
  check('Reporte: guardado 950', (await fA3()).B3 === '950');
  await A.tap('#btn-undo'); await wait(400);
  check('Reporte ↶: vuelve 900', (await fA3()).B3 === '900', JSON.stringify(await fA3()));
  check('Reporte: la tabla muestra 900', (await P.$eval(repCell, (x) => x.textContent)) === '900');
} else check('Reporte: diálogo al mantener apretado', false);
await A.shot('3b-reporte');

// Historial por planilla: otra planilla nueva empieza sin nada para deshacer
await A.tap('#btn-files'); await wait(300);
await P.$eval('#files-new', (b) => b.click()).catch(() => {}); await wait(400);
if (await P.$eval('#dialog', (x) => !x.hidden)) { await P.evaluate(() => { const bs = [...document.querySelectorAll('#dialog-actions button')]; bs[bs.length - 1].click(); }); await wait(500); }
const newOpen = (await P.$eval('#file-title', (x) => x.textContent.trim())) !== 'Planilla 1';
if (newOpen) check('planilla nueva: ↶ apagado', await A.dis('btn-undo'));
else { console.log('  (no se encontró «Nueva» en Mis planillas: se saltea)'); await P.$eval('#files-close', (b) => b.click()).catch(() => {}); }

// ================= Parte 2: nube (dos dispositivos, misma cuenta) =================
await fsApi('reset', {});
const C = await device('C');
await C.type('A1', 'Producto'); await C.type('A2', 'Yerba'); await C.type('B2', '1500');
await C.tap('#btn-cuenta'); await C.page.waitForSelector('#cta-mail', { visible: true });
await C.tap('#cta-mail'); await C.page.keyboard.type(MAIL); await C.tap('#cta-pass'); await C.page.keyboard.type(PASS); await C.tap('#cta-go');
await C.waitFor(async () => (await C.page.$eval('#dialog-title', (x) => x.textContent.trim()).catch(() => '')) === 'Subir a tu cuenta', 10000);
await C.page.$$eval('#dialog-actions button', (bs) => bs.find((b) => b.textContent.trim() === 'Subirla').click()); await wait(500);
await C.grid();
const idC = (await C.file()).find((f) => f.cells.A1 === 'Producto')?.id;
const cloudHas = async () => { const d = await fsApi('dump'); return !!d[`sheets/${idC}`]; };
check('C: la planilla sube a la nube', await C.waitFor(cloudHas, 10000));
const D = await device('D', { session: true });
check('D: la baja', await D.waitFor(async () => (await D.file()).some((f) => f.id === idC), 10000));
await D.page.evaluate((id) => localStorage.setItem('planillas-ultimo', id), idC);
await D.page.reload({ waitUntil: 'networkidle0' }); await wait(1200);
// D cambia C1 → llega a C; C deshace: lo de D queda
await D.type('C1', 'Stock (D)');
check('C recibe C1 de D', await C.waitFor(async () => (await C.td(0, 2)) === 'Stock (D)', 10000));
await C.tap('#btn-undo'); await wait(300);
check('C ↶: deshace lo suyo (B2), no lo de D', (await C.td(1, 1)) === '' && (await C.td(0, 2)) === 'Stock (D)', `${await C.td(1, 1)} / ${await C.td(0, 2)}`);
await C.tap('#btn-redo'); await wait(300);
check('C ↷: B2 vuelve', (await C.td(1, 1)) === '1500');
// C cambia A2; D la cambia después; C deshace → se saltea con aviso
await C.type('A2', 'Yerba suave');
check('D recibe A2 de C', await D.waitFor(async () => (await D.td(1, 0)) === 'Yerba suave', 10000));
await D.type('A2', 'Yerba (D)');
check('C recibe A2 de D', await C.waitFor(async () => (await C.td(1, 0)) === 'Yerba (D)', 10000));
await C.tap('#btn-undo'); await wait(300);
check('C ↶: A2 queda la de D', (await C.td(1, 0)) === 'Yerba (D)');
check('C: aviso de que cambió en otro lado', /otro dispositivo|otra persona|otro lado/.test(await C.snack()), await C.snack());
await C.shot('4-saltea');

check('sin errores de página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `${mal} MAL` : 'TODO OK');
process.exit(mal ? 1 : 0);
