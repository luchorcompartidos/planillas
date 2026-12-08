// Prueba en Chrome (celular de 360 px con toques) de la Etapa 3b (v0.0.16): encabezado del Reporte en niveles
// (Configurar vista → Filas del encabezado; celdas iguales vecinas unidas; la vacía de arriba toma la de su izquierda;
// cada fila del encabezado fija debajo de la anterior), registros desde la fila siguiente (Reporte, total, Ficha),
// nombre del campo con los niveles unidos («Ventas › Enero»), tipo de dato en la Ficha (Texto, Número, Fecha, Vacío,
// Mixto), ancho de columnas del Reporte (lista de Configurar vista, arrastrar el borde del título con Deshacer, dos
// toques = al contenido, «Anchos automáticos», con zoom), «Ajustar texto» por columna y ventanita con el valor completo
// al tocar un texto cortado (Copiar, Ver ficha), recargar (todo sigue) e insertar una columna en la Grilla (se mueven).
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (3b-*.png).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const LARGO = 'Llamar antes de entregar, el portero no recibe paquetes después de las 18 y hay que dejarlo en la administración del edificio';
let csv = 'Cliente;Ventas;;Total;Fecha;Código;Notas;Vacía\r\n;Enero;Febrero;;;;;\r\n';
for (let i = 1; i <= 8; i++) csv += `Cliente ${i};${i * 10};${i * 5};${i * 15};0${i}/03/2026;${i % 2 ? `A${i}` : i};${i === 2 ? LARGO : `Nota ${i}`};\r\n`;
writeFileSync('/tmp/3b.csv', csv);

const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
await browser.defaultBrowserContext().overridePermissions(URL0, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
const page = await browser.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/3b-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const head = () => page.evaluate(() => [...document.querySelectorAll('#rep-table thead tr')].map((tr) => [...tr.children].map((t) => `${t.textContent.replace(/[▲▼]/g, '')}${t.colSpan > 1 ? `[c${t.colSpan}]` : ''}${t.rowSpan > 1 ? `[r${t.rowSpan}]` : ''}`).join('|')));
const rows = () => page.$$eval('#rep-table tbody tr:not(.grupo)', (t) => t.map((tr) => tr.querySelector('td').textContent));
const total = () => page.$eval('#rep-total', (x) => x.textContent);
const setSel = async (sel, v) => { await page.$eval(`#cfg-body ${sel}`, (s, v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, String(v)); await wait(150); };
const setChk = async (sel, on) => { await page.$eval(`#cfg-body ${sel}`, (i, on) => { i.checked = on; i.dispatchEvent(new Event('change', { bubbles: true })); }, on); await wait(150); };
const menuItem = (t) => page.evaluate((t) => [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)).click(), t);
const center = (sel) => page.$eval(sel, (el) => { el.scrollIntoView({ block: 'center', inline: 'center' }); const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.right, w: b.width }; });
const divW = (c) => page.$eval(`#rep-table td[data-c="${c}"] > div`, (d) => Math.round(d.getBoundingClientRect().width));
const vista = async () => { await wait(450); return page.evaluate(async () => {
  const db = await new Promise((ok) => { const q = indexedDB.open('planillas'); q.onsuccess = () => ok(q.result); });
  const all = await new Promise((ok) => { const q = db.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); });
  const id = localStorage.getItem('planillas-ultimo');
  return (all.find((f) => f.id === id) || {}).vista || {};
}); };
const snackTxt = () => page.$eval('#snackbar', (s) => s.textContent);
const snackUndo = () => page.evaluate(() => { const b = document.querySelector('#snackbar button'); if (b) b.click(); });

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('#btn-file-menu'); await page.waitForSelector('#menu:not([hidden])');
const [chooser] = await Promise.all([page.waitForFileChooser(), menuItem('Importar')]);
await chooser.accept(['/tmp/3b.csv']);
await page.waitForSelector('#rep-table tbody tr', { timeout: 20000 }); await wait(300);

// 1 nivel (como hasta la v0.0.15): la fila 2 es un registro
let h = await head();
check('1 nivel: una fila de títulos', h.length === 1 && h[0].startsWith('Cliente|Ventas|Columna C|Total'), h.join(' / '));
check('1 nivel: 9 registros (la fila 2 cuenta)', (await rows()).length === 9 && (await total()).includes('9 registros'), await total());

// 2 niveles desde Configurar vista
await page.tap('#rep-cfg'); await wait(200);
await setSel('select[data-k="niveles"]', 2);
h = await head();
check('2 niveles: dos filas en el encabezado', h.length === 2, h.join(' / '));
check('arriba: Cliente, Ventas unida (2 columnas), Total, Fecha, Código, Notas (bajan 2 filas)',
  h[0] === 'Cliente[r2]|Ventas[c2]|Total[r2]|Fecha[r2]|Código[r2]|Notas[r2]|Vacía[r2]', h[0]);
check('abajo: Enero y Febrero', h[1] === 'Enero|Febrero', h[1]);
check('registros desde la fila 3 (8) y total de Total', (await rows()).length === 8 && (await rows())[0] === 'Cliente 1' && (await total()).includes('8 registros') && (await total()).includes('Total Total: 540'), await total());
const tops = await page.$$eval('#rep-table thead th', (t) => t.map((x) => `${x.textContent.slice(0, 7)}:${x.style.top || '0'}`));
const h0 = await page.$eval('#rep-table thead tr', (tr) => tr.offsetHeight);
check('la segunda fila del encabezado queda fija debajo de la primera', tops.some((t) => t === `Enero:${h0}px`), `${tops.join(' ')} (alto ${h0})`);
check('nombres con los niveles en Configurar vista', (await page.$eval('#cfg-body', (b) => b.textContent)).includes('Ventas › Enero'));
await shot('1-niveles');
// La celda vacía de arriba toma la de su izquierda solo si las dos tienen algo abajo: «Total» no se estira a Fecha
check('Total no se une con Fecha (sin nada abajo)', !h[0].includes('Total[c'));

// Desplazar: el encabezado de dos filas queda arriba
await page.$eval('#rep-scroll', (s) => { s.scrollTop = 200; }); await wait(150);
const pos = await page.evaluate(() => {
  const sc = document.getElementById('rep-scroll').getBoundingClientRect().top;
  const e = [...document.querySelectorAll('#rep-table thead th')].find((x) => x.textContent.startsWith('Enero'));
  const v = [...document.querySelectorAll('#rep-table thead th')].find((x) => x.textContent.startsWith('Ventas'));
  return { e: Math.round(e.getBoundingClientRect().top - sc), v: Math.round(v.getBoundingClientRect().top - sc), vh: Math.round(v.getBoundingClientRect().height) };
});
check('al desplazar: Ventas arriba y Enero justo debajo', pos.v === 0 && Math.abs(pos.e - pos.vh) <= 1, JSON.stringify(pos));
await page.$eval('#rep-scroll', (s) => { s.scrollTop = 0; }); await wait(100);

// Ancho desde la lista: Notas (columna G = 6) a 120 px
await setSel('select[data-ancho="6"]', 120);
check('ancho de Notas desde la lista: 120 px', (await divW(6)) === 120, String(await divW(6)));
check('guardado en vista.anchos', (await vista()).anchos?.[6] === 120, JSON.stringify((await vista()).anchos));
check('de 1 a 5 filas en la lista', (await page.$$eval('#cfg-body select[data-k="niveles"] option', (o) => o.length)) === 5);
await page.tap('#cfg-ok'); await wait(200);

// Tocar un texto cortado → ventanita con el valor completo
const tdNota = '#rep-table tbody tr:nth-child(2) td[data-c="6"]';
let p = await center(tdNota);
await page.touchscreen.tap(p.x, p.y); await wait(300);
check('texto cortado: ventanita (sin ir a la Ficha)', !(await page.$eval('#dialog', (d) => d.hidden)) && (await page.$eval('.vb.on', (b) => b.dataset.v)) === 'reporte');
check('la ventanita muestra el valor entero y el campo', (await page.$eval('.full-val', (x) => x.textContent)) === LARGO && (await page.$eval('#dialog-title', (x) => x.textContent)) === 'Notas');
await shot('2-completo');
await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].find((b) => b.textContent === 'Copiar').click()); await wait(300);
const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
check('Copiar copia el valor entero', clip === LARGO && (await snackTxt()).includes('Copiado'), (await snackTxt()));
// Un texto que entra: tocar lleva a la Ficha, como siempre
p = await center('#rep-table tbody tr:nth-child(1) td[data-c="6"]');
await page.touchscreen.tap(p.x, p.y); await wait(300);
check('texto que entra: tocar abre la Ficha', (await page.$eval('.vb.on', (b) => b.dataset.v)) === 'ficha');

// Ficha: nombres con niveles, registro 1 de 8 y tipo de dato
const ficha = await page.$$eval('#ficha-fields .field-name', (f) => f.map((x) => `${x.querySelector('.fn').textContent}=${x.querySelector('.ft').textContent}`));
check('Ficha: nombres con los niveles', ficha[1] === 'Ventas › Enero=Número' && ficha[2] === 'Ventas › Febrero=Número', ficha.join(', '));
check('Ficha: tipos Texto, Fecha, Mixto', ficha[0] === 'Cliente=Texto' && ficha[4] === 'Fecha=Fecha' && ficha[5] === 'Código=Mixto' && ficha[6] === 'Notas=Texto' && ficha[7] === 'Vacía=Vacío', ficha.join(', '));
check('Ficha: registro 1 de 8 (fila 3)', (await page.$eval('#f-pos', (x) => x.textContent)) === 'Registro 1 de 8' && (await page.$eval('#ficha-fields .field-name small', (x) => x.textContent)) === 'A3');
const tipoCentro = await page.$eval('#ficha-fields .field-name', (f) => {
  const a = f.getBoundingClientRect(); const t = f.querySelector('.ft').getBoundingClientRect();
  return Math.abs((t.left + t.right) / 2 - (a.left + a.right) / 2);
});
check('el tipo queda centrado entre el nombre y la referencia', tipoCentro <= 2, String(tipoCentro));
await page.tap('#f-prev'); await wait(150);
check('no se puede ir al encabezado (anterior deshabilitado)', await page.$eval('#f-prev', (b) => b.disabled));
// Escribir texto en un campo numérico: pasa a Mixto en el momento
await page.$eval('#ficha-fields [data-c="1"]', (i) => { i.value = 'diez'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
check('el tipo cambia al escribir (Número → Mixto)', (await page.$eval('#ficha-fields [data-ft="1"]', (x) => x.textContent)) === 'Mixto');
await page.$eval('#ficha-fields [data-c="1"]', (i) => { i.value = '10'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
await shot('3-ficha');
await page.tap('.vb[data-v="reporte"]'); await wait(300);

// Arrastrar el borde del título de Cliente: +50 px, con Deshacer
const w0 = await divW(0);
const hd = await page.$eval('#rep-table th[data-c="0"] .rr', (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
await page.touchscreen.touchStart(hd.x, hd.y);
for (let i = 1; i <= 5; i++) { await page.touchscreen.touchMove(hd.x + i * 10, hd.y); await wait(30); }
await page.touchscreen.touchEnd(); await wait(300);
const w1 = await divW(0);
check('arrastrar el borde ensancha la columna (~+50 px)', Math.abs(w1 - w0 - 50) <= 3, `${w0} → ${w1}`);
check('aviso con Deshacer y sin cambiar el orden', (await snackTxt()).startsWith('Ancho de Cliente') && !(await vista()).orden, await snackTxt());
check('guardado', Math.abs(((await vista()).anchos || {})[0] - w1) <= 1, JSON.stringify((await vista()).anchos));
await snackUndo(); await wait(200);
check('Deshacer vuelve al ancho de antes', (await divW(0)) === w0 && (await vista()).anchos?.[0] == null, String(await divW(0)));
// Dos toques seguidos en el borde de Notas: ajustar al contenido (el texto largo → ancho grande)
await page.$eval('#rep-table th[data-c="6"]', (el) => el.scrollIntoView({ block: 'nearest', inline: 'center' })); await wait(150);
const hn2 = await page.$eval('#rep-table th[data-c="6"] .rr', (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
await page.touchscreen.tap(hn2.x, hn2.y); await wait(80); await page.touchscreen.tap(hn2.x, hn2.y); await wait(300);
const wfit = (await vista()).anchos?.[6];
check('dos toques: Notas ajustada al contenido (más de 600 px)', wfit > 600 && (await snackTxt()).includes('ajustado al contenido'), `${wfit} ${await snackTxt()}`);
check('el título no se ordenó con los toques', !(await vista()).orden);
await page.$eval('#rep-scroll', (s) => { s.scrollLeft = 0; }); await wait(100);

// Zoom 150 %: el ancho guardado acompaña
await page.tap('#rep-cfg'); await wait(150);
await setSel('select[data-ancho="6"]', 160);
await page.tap('#cfg-ok'); await wait(150);
await page.tap('#z-in'); await wait(80); await page.tap('#z-in'); await wait(80); await page.tap('#z-in'); await wait(200);
const zp = await page.$eval('#z-pct', (x) => x.textContent);
check(`con zoom (${zp}) el ancho crece igual`, Math.abs((await divW(6)) - 160 * parseInt(zp, 10) / 100) <= 2, `${await divW(6)}`);
const tops2 = await page.$$eval('#rep-table thead th', (t) => t.map((x) => x.style.top).filter((x) => x !== '0px'));
const h0z = await page.$eval('#rep-table thead tr', (tr) => tr.offsetHeight);
check('con zoom la segunda fila del encabezado se vuelve a ubicar', tops2.every((t) => t === `${h0z}px`) && h0z > h0, `${tops2.join(',')} ${h0z}`);
await page.tap('#z-pct'); await wait(200);

// Ajustar texto en Notas: la fila crece y tocar ya no abre la ventanita
await page.tap('#rep-cfg'); await wait(150);
await page.tap('#cfg-ok'); await wait(150);
const hAntes = await page.$eval(tdNota, (x) => x.offsetHeight);
await page.tap('#rep-cfg'); await wait(150);
await setChk('input[data-ajustar="6"]', true);
await page.tap('#cfg-ok'); await wait(150);
const hDespues = await page.$eval(tdNota, (x) => x.offsetHeight);
await page.tap('#rep-cfg'); await wait(150);
check('Ajustar texto: la fila crece', hDespues > hAntes * 2, `${hAntes} → ${hDespues}`);
await page.tap('#cfg-ok'); await wait(150);
p = await center(tdNota);
await page.touchscreen.tap(p.x, p.y); await wait(300);
check('con Ajustar texto tocar abre la Ficha (se ve entero)', (await page.$eval('.vb.on', (b) => b.dataset.v)) === 'ficha' && (await page.$eval('#f-pos', (x) => x.textContent)) === 'Registro 2 de 8');
await page.tap('.vb[data-v="reporte"]'); await wait(300);
await shot('4-ajustar');

// Recargar: niveles, ancho y ajustar siguen
await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('#rep-table tbody tr'); await wait(300);
check('recargar: 2 niveles, ancho de Notas y Ajustar texto', (await head()).length === 2 && (await divW(6)) === 160
  && (await page.$eval(tdNota, (x) => getComputedStyle(x).whiteSpace)) === 'pre-line');

// Grilla: insertar una columna a la izquierda de A → anchos y ajustar se mueven con las columnas
await page.tap('.vb[data-v="tabla"]'); await wait(300);
await page.evaluate(() => document.querySelector('#grid td[data-r="0"][data-c="0"]').click()); await wait(100);
await page.tap('#btn-more'); await page.waitForSelector('#menu:not([hidden])'); await menuItem('Insertar columnas a la izquierda').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(250);
let v = await vista();
check('insertar columna: anchos y ajustar se mueven (G → H)', v.anchos?.[7] === 160 && v.ajustar?.includes(7) && v.niveles === 2, JSON.stringify(v));
await snackUndo(); await wait(200);
await page.tap('.vb[data-v="reporte"]'); await wait(300);

// «Anchos automáticos» con Deshacer
await page.tap('#rep-cfg'); await wait(150);
await page.evaluate(() => document.querySelector('#cfg-body [data-autoall]').click()); await wait(200);
check('Anchos automáticos', !(await vista()).anchos && (await divW(6)) < 160 + 100, String(await divW(6)));
await snackUndo(); await wait(200);
check('Deshacer de Anchos automáticos', (await vista()).anchos?.[6] === 160);
await page.evaluate(() => document.querySelector('#cfg-body [data-fitall]').click()); await wait(200);
v = await vista();
check('Todas al contenido: un ancho por columna visible', Object.keys(v.anchos || {}).length === 8, JSON.stringify(v.anchos));
// Volver a 1 nivel: la fila 2 vuelve a ser registro y la Ficha empieza en la fila 2
await setSel('select[data-k="niveles"]', 1);
check('volver a 1 nivel', (await head()).length === 1 && (await rows()).length === 9 && !(await vista()).niveles);
await page.tap('#cfg-ok'); await wait(150);
await page.tap('.vb[data-v="ficha"]'); await wait(200);
check('Ficha con 1 nivel: 9 registros', /de 9$/.test(await page.$eval('#f-pos', (x) => x.textContent)), await page.$eval('#f-pos', (x) => x.textContent));
await shot('5-fin');

check('sin errores de JavaScript', !errs.length, errs.join(' | '));
console.log(mal ? `${mal} MAL` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
