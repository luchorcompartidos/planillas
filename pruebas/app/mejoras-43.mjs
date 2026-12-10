// Prueba en Chrome de la v0.2.6: (1) fórmulas con otra planilla que siguen andando y se corrigen solas al renombrar la
// planilla o la hoja de destino (también la propia), y un nombre viejo que hoy tiene otra planilla va a esa; (2) mover
// celdas arrastrando desde el borde de lo elegido (las fórmulas siguen a lo movido, Deshacer, pregunta antes de
// reemplazar, Ctrl = copiar), en la PC con el mouse y en el celular manteniendo apretado el borde (deslizar enseguida
// desliza la planilla). Antes: bash pruebas/app/armar.sh. Capturas: m43-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };

async function abrir(mobile) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  if (mobile) await page.setViewport({ width: 360, height: 740, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  else await page.setViewport({ width: 1200, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument(() => { localStorage.setItem('planillas-varias-hojas', '1'); });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on');
  return { page, errs };
}
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
function helpers(page) {
  const h = {};
  h.setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
  h.noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));
  h.dlg = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent.startsWith(t)); if (b) b.click(); return !!b; }, t);
  h.dlgOpen = () => page.evaluate(() => !document.getElementById('dialog').hidden);
  h.dlgText = () => page.evaluate(() => document.getElementById('dialog').textContent);
  h.put = async (r, t) => { await h.setName(r); await page.focus('#grid-wrap'); await page.keyboard.type(t); await page.keyboard.press('Enter'); await wait(150); if (await h.dlgOpen()) { await h.dlg('Confirmar'); await wait(150); } };
  h.txt = (r, c) => page.$eval(td(r, c), (x) => x.textContent);
  h.raw = (r, c) => page.evaluate(async (r, c) => { const b = document.getElementById('name-box'); b.focus(); b.value = String.fromCharCode(65 + c) + (r + 1); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise((x) => setTimeout(x, 100)); return document.getElementById('formula').value; }, r, c);
  h.hoja = () => page.$eval('#hojabar .hj.on', (x) => x.textContent.replace(/^⮐ /, ''));
  h.planilla = () => page.$eval('#filebar .fl.on', (x) => x.textContent.replace(/^⮐ /, ''));
  h.tabH = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll('#hojabar .hj')].find((x) => x.textContent.replace(/^⮐ /, '') === n); if (!b) return false; b.click(); return true; }, n);
  h.tabF = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll('#filebar .fl')].find((x) => x.textContent.replace(/^⮐ /, '') === n); if (!b) return false; b.click(); return true; }, n);
  h.menuF = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll('#filebar .fl')].find((x) => x.textContent.replace(/^⮐ /, '') === n); if (!b) return false; b.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return true; }, n);
  h.menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b || b.disabled) return false; b.click(); return true; }, t);
  h.input = async (v) => { await page.waitForSelector('#dialog-input'); await page.$eval('#dialog-input', (x, v) => { x.value = v; }, v); await h.dlg('Guardar'); await wait(400); };
  h.stored = () => page.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result); }; }));
  h.fileNamed = async (n) => { await wait(800); return (await h.stored()).find((f) => f.name === n); };
  h.closeFiles = () => page.evaluate(() => { const v = document.querySelector('#files:not([hidden]) .close, #files-close, [data-act="files-close"]'); if (v) v.click(); });
  h.grid = async () => { if (await page.$eval('.vb.on', (x) => x.dataset.v) !== 'tabla') { await page.click('.vb[data-v="tabla"]'); await wait(300); } };
  // Borde de lo elegido (para mover): centro de la banda de la izquierda / de arriba
  h.edge = (w) => page.evaluate((w) => { const e = document.querySelector(`#move-f:not([hidden]) .mv-${w}`); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + Math.min(q.height / 2, 12)]; }, w);
  h.center = (r, c) => page.$eval(td(r, c), (x) => { const q = x.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  return h;
}

// ---------- PC: vínculos con otra planilla ----------
{
  const { page, errs } = await abrir(false);
  const H = helpers(page);
  const shot = (n) => page.screenshot({ path: `${SHOTS}/m43-${n}.png` });
  await H.grid();
  const p1 = await H.planilla();
  await H.put('A1', '5');
  // Otra planilla con dos hojas
  await H.noSnack();
  await page.click('#filebar .fl-add'); await wait(300);
  await page.$eval('#dialog input', (x) => { x.value = 'Ventas 2026'; }); await H.dlg('Crear') || await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].pop().click()); await wait(600);
  await H.grid();
  await H.put('A1', '100'); await H.put('A2', '50');
  await page.click('#hojabar [data-act="add"]'); await wait(400); await H.noSnack();
  await H.put('B1', '7');
  await H.tabH('Hoja1'); await wait(300);
  await H.tabF(p1); await wait(700); await H.grid();
  await H.put('D1', "=SUMA('[Ventas 2026]Hoja1'!A1:A2)");
  await H.put('D2', "='[Ventas 2026]Hoja2'!B1");
  await wait(600);
  check('D1 = 150 y D2 = 7', (await H.txt(0, 3)) === '150' && (await H.txt(1, 3)) === '7', `${await H.txt(0, 3)} ${await H.txt(1, 3)}`);
  await wait(800);
  let f = await H.fileNamed(p1);
  const vid = (await H.stored()).find((x) => x.name === 'Ventas 2026').id;
  check('anotado el vínculo (xl) con la planilla y sus dos hojas', f.xl && f.xl[vid] && f.xl[vid].n === 'Ventas 2026' && Object.keys(f.xl[vid].h || {}).length === 2, JSON.stringify(f.xl));

  // Renombrar la otra planilla (menú de su pestaña)
  await H.menuF('Ventas 2026'); await wait(300); await H.menuItem('Renombrar'); await H.input('Ventas 2027');
  await H.closeFiles(); await page.keyboard.press('Escape'); await wait(1500);
  check('renombrada la otra planilla: D1 sigue en 150', (await H.txt(0, 3)) === '150', await H.txt(0, 3));
  check('…y la fórmula se corrigió sola', (await H.raw(0, 3)) === "=SUMA('[Ventas 2027]Hoja1'!A1:A2)", await H.raw(0, 3));
  f = await H.fileNamed(p1);
  check('guardada corregida (D1 y D2)', f.cells.D1 === "=SUMA('[Ventas 2027]Hoja1'!A1:A2)" && f.cells.D2 === "='[Ventas 2027]Hoja2'!B1", `${f.cells.D1} ${f.cells.D2}`);
  check('xl: nombre nuevo y el de antes', f.xl[vid].n === 'Ventas 2027' && (f.xl[vid].a || []).includes('Ventas 2026'), JSON.stringify(f.xl[vid]));
  await shot('1-renombrada');

  // Renombrar la hoja de destino (en la otra planilla)
  await H.tabF('Ventas 2027'); await wait(700);
  await H.tabH('Hoja2'); await wait(300); await H.tabH('Hoja2'); await wait(300);
  await H.menuItem('Renombrar'); await H.input('Febrero');
  check('hoja renombrada en la otra planilla', (await H.hoja()) === 'Febrero');
  await H.put('B1', '9');
  await H.tabF(p1); await wait(1500);
  check('hoja de destino renombrada: D2 = 9 (sigue y se pone al día)', (await H.txt(1, 3)) === '9', await H.txt(1, 3));
  check('…fórmula corregida', (await H.raw(1, 3)) === "='[Ventas 2027]Febrero'!B1", await H.raw(1, 3));

  // Un nombre viejo que hoy tiene otra planilla: lo nuevo escrito con ese nombre va a esa (D1 no se toca)
  await H.noSnack();
  await page.click('#filebar .fl-add'); await wait(300);
  await page.$eval('#dialog input', (x) => { x.value = 'Ventas 2026'; }); await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].pop().click()); await wait(600);
  await H.grid(); await H.put('A1', '1');
  await H.tabF(p1); await wait(800);
  await H.put('D3', "='[Ventas 2026]Hoja1'!A1");
  await wait(1200);
  check('nombre viejo con otra planilla nueva: D3 = 1 (la nueva)', (await H.txt(2, 3)) === '1', await H.txt(2, 3));
  check('…D3 no se cambió a la renombrada', (await H.raw(2, 3)) === "='[Ventas 2026]Hoja1'!A1", await H.raw(2, 3));
  check('…D1 sigue en 150', (await H.txt(0, 3)) === '150', await H.txt(0, 3));

  // La propia planilla por su nombre: renombrarla corrige la fórmula
  await H.put('D4', `='[${p1}]Hoja1'!A1*3`);
  await wait(900);
  check('la propia planilla por nombre: D4 = 15', (await H.txt(3, 3)) === '15', await H.txt(3, 3));
  await H.menuF(p1); await wait(300); await H.menuItem('Renombrar'); await H.input('Mi planilla');
  await H.closeFiles(); await page.keyboard.press('Escape'); await wait(1500);
  check('renombrada la propia: D4 = 15 y corregida', (await H.txt(3, 3)) === '15' && (await H.raw(3, 3)) === "='[Mi planilla]Hoja1'!A1*3", `${await H.txt(3, 3)} ${await H.raw(3, 3)}`);

  // Al recargar
  await page.reload({ waitUntil: 'networkidle0' }); await wait(1800);
  check('al recargar: D1 = 150, D2 = 9', (await H.txt(0, 3)) === '150' && (await H.txt(1, 3)) === '9', `${await H.txt(0, 3)} ${await H.txt(1, 3)}`);
  await shot('2-recargar');
  check('sin errores de la página (vínculos)', !errs.length, errs.join(' | '));
}

// ---------- PC: mover arrastrando con el mouse ----------
{
  const { page, errs } = await abrir(false);
  const H = helpers(page);
  const shot = (n) => page.screenshot({ path: `${SHOTS}/m43-${n}.png` });
  await H.grid();
  await H.put('A1', '1'); await H.put('A2', '2'); await H.put('B1', '=A1+A2'); await H.put('C5', 'x');
  await page.click(td(0, 0)); await page.keyboard.down('Shift'); await page.click(td(1, 0)); await page.keyboard.up('Shift'); await wait(200);
  check('aparece el borde para mover', await page.evaluate(() => !document.getElementById('move-f').hidden));
  check('cursor «mover» sobre el borde', await page.$eval('#move-f .mv-l', (x) => getComputedStyle(x).cursor) === 'move');
  let e = await H.edge('l'); let to = await H.center(0, 3);
  await page.mouse.move(e[0], e[1]); await page.mouse.down();
  await page.mouse.move(e[0] + 30, e[1], { steps: 3 }); await page.mouse.move(to[0], to[1], { steps: 6 }); await wait(150);
  check('mientras arrastra: destino marcado y «A1:A2 → D1:D2»', await page.evaluate(() => document.querySelectorAll('#grid td.mv').length === 2) && (await page.$eval('#name-box', (x) => x.value)) === 'A1:A2 → D1:D2', await page.$eval('#name-box', (x) => x.value));
  await shot('3-arrastrando');
  await page.mouse.up(); await wait(400);
  check('movido: D1 = 1, D2 = 2, A1 y A2 vacías', (await H.txt(0, 3)) === '1' && (await H.txt(1, 3)) === '2' && (await H.txt(0, 0)) === '' && (await H.txt(1, 0)) === '');
  check('queda elegido el destino', (await page.$eval('#name-box', (x) => x.value)) === 'D1:D2', await page.$eval('#name-box', (x) => x.value));
  check('la fórmula que apuntaba sigue a lo movido: B1 = =D1+D2 (3)', (await H.raw(0, 1)) === '=D1+D2' && (await H.txt(0, 1)) === '3', await H.raw(0, 1));
  await page.focus('#grid-wrap'); await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await wait(400);
  check('Deshacer: vuelve todo (A1 = 1, B1 = =A1+A2)', (await H.txt(0, 0)) === '1' && (await H.txt(1, 3)) === '' && (await H.raw(0, 1)) === '=A1+A2', await H.raw(0, 1));
  // Sobre datos: pregunta
  await page.click(td(0, 0)); await page.keyboard.down('Shift'); await page.click(td(1, 0)); await page.keyboard.up('Shift'); await wait(200);
  e = await H.edge('t'); to = await H.center(3, 2);
  await page.mouse.move(e[0], e[1]); await page.mouse.down(); await page.mouse.move(to[0], to[1], { steps: 8 }); await wait(100); await page.mouse.up(); await wait(400);
  check('sobre datos: pregunta «Ya hay datos en C4:C5»', (await H.dlgOpen()) && /Ya hay datos en C4:C5/.test(await H.dlgText()), await H.dlgText());
  await H.dlg('Cancelar'); await wait(300);
  check('Cancelar: nada cambió', (await H.txt(0, 0)) === '1' && (await H.txt(4, 2)) === 'x');
  e = await H.edge('t');
  await page.mouse.move(e[0], e[1]); await page.mouse.down(); await page.mouse.move(to[0], to[1], { steps: 8 }); await wait(100); await page.mouse.up(); await wait(400);
  await H.dlg('Reemplazar'); await wait(400);
  check('Reemplazar: C4 = 1, C5 = 2 (la «x» se reemplazó)', (await H.txt(3, 2)) === '1' && (await H.txt(4, 2)) === '2' && (await H.txt(0, 0)) === '', `${await H.txt(3, 2)} ${await H.txt(4, 2)}`);
  check('…y B1 = =C4+C5', (await H.raw(0, 1)) === '=C4+C5', await H.raw(0, 1));
  // Ctrl al soltar: copia
  await page.click(td(3, 2)); await wait(150);
  e = await H.edge('l'); to = await H.center(7, 4);
  await page.mouse.move(e[0], e[1]); await page.mouse.down(); await page.mouse.move(to[0], to[1], { steps: 8 }); await page.keyboard.down('Control'); await page.mouse.up(); await page.keyboard.up('Control'); await wait(400);
  check('Ctrl al soltar: copia (E8 = 1 y C4 sigue)', (await H.txt(7, 4)) === '1' && (await H.txt(3, 2)) === '1');
  // Un clic en el borde sin mover = tocar la celda de abajo
  await page.click(td(0, 0)); await wait(150);
  e = await H.edge('r');
  await page.mouse.click(e[0] + 2, e[1]); await wait(250);
  check('clic en el borde sin mover: elige la celda de al lado (B1)', (await page.$eval('#name-box', (x) => x.value)) === 'B1', await page.$eval('#name-box', (x) => x.value));
  // Escribiendo: no aparece
  await page.keyboard.type('9'); await wait(150);
  check('escribiendo en una celda: no hay borde para mover', await page.evaluate(() => document.getElementById('move-f').hidden));
  await page.keyboard.press('Escape'); await wait(200);
  check('sin errores de la página (mover)', !errs.length, errs.join(' | '));
}

// ---------- Celular: mantener apretado el borde y arrastrar ----------
{
  const { page, errs } = await abrir(true);
  const H = helpers(page);
  const shot = (n) => page.screenshot({ path: `${SHOTS}/m43-${n}.png` });
  const cdp = await page.createCDPSession();
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await page.tap('.vb[data-v="tabla"]'); await wait(300);
  await H.put('A2', '4'); await H.put('B2', '=A2*2');
  await page.tap(td(1, 0)); await wait(300);
  const e = await H.edge('t'); const to = await H.center(4, 2);
  check('celular: borde para mover (banda más ancha)', !!e && await page.$eval('#move-f .mv-t', (x) => x.getBoundingClientRect().height) >= 12);
  // Deslizar enseguida desde el borde: desliza la planilla, no mueve
  const top0 = await page.$eval('#grid-wrap', (x) => x.scrollTop);
  await page.evaluate(() => { const w = document.getElementById('grid-wrap'); w.scrollTop = 0; });
  await touch('touchStart', e[0], e[1]); await wait(40);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', e[0], e[1] - i * 2); await wait(16); }
  await touch('touchEnd'); await wait(300);
  check('deslizar enseguida: no movió (A2 sigue)', (await H.txt(1, 0)) === '4', String(top0));
  // Mantener y arrastrar
  const e2 = await H.edge('t');
  await touch('touchStart', e2[0], e2[1]); await wait(450);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', e2[0] + ((to[0] - e2[0]) * i) / 8, e2[1] + ((to[1] - e2[1]) * i) / 8); await wait(30); }
  await wait(150);
  check('mantener y arrastrar: destino marcado', await page.evaluate(() => document.querySelectorAll('#grid td.mv').length === 1));
  await shot('4-celular-arrastrando');
  await touch('touchEnd'); await wait(500);
  check('celular: movido A2 → C5 y B2 = =C5*2 (8)', (await H.txt(4, 2)) === '4' && (await H.txt(1, 0)) === '' && (await H.raw(1, 1)) === '=C5*2' && (await H.txt(1, 1)) === '8', `${await H.txt(4, 2)} ${await H.raw(1, 1)}`);
  // Un toque en el borde = tocar la celda
  await page.tap(td(4, 2)); await wait(300);
  const e3 = await H.edge('b');
  await touch('touchStart', e3[0], e3[1] + 4); await wait(60); await touch('touchEnd'); await wait(400);
  check('toque en el borde sin mover: elige la celda de abajo (C6)', (await page.$eval('#name-box', (x) => x.value)) === 'C6', await page.$eval('#name-box', (x) => x.value));
  const e4 = await H.edge('t');
  await touch('touchStart', e4[0], e4[1]); await wait(600); await touch('touchEnd'); await wait(400);
  check('mantener el borde y soltar sin mover: menú de la celda (como siempre)', await page.evaluate(() => !document.getElementById('menu').hidden));
  await page.keyboard.press('Escape'); await wait(200);
  check('sin errores de la página (celular)', !errs.length, errs.join(' | '));
}

await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
process.exit(mal ? 1 : 0);
