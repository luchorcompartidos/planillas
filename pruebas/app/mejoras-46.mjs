// Prueba en Chrome de la v0.3.4: pegar una tabla que viene en la versión «con formato» (HTML) del portapapeles y cuyo
// texto común trae una celda por renglón (ANote... viejo, páginas web, Word, Google Docs) la arma en celdas contiguas.
// Si el texto ya trae la tabla (Excel, Sheets, ANote... v0.8.3), se usa el texto como siempre. También el botón Pegar
// (navigator.clipboard.read de mentira) y lo copiado en la misma app.
// Antes: bash pruebas/app/armar.sh. Capturas: m46-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const page = await (await browser.createBrowserContext()).newPage();
await page.setViewport({ width: 1200, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
if (await page.$eval('.vb.on', (x) => x.dataset.v) !== 'tabla') { await page.click('.vb[data-v="tabla"]'); await wait(300); }
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
const paste = async (at, text, html) => {
  await setName(at); await page.focus('#grid-wrap');
  await page.evaluate((t, h) => { const dt = new DataTransfer(); dt.setData('text/plain', t); if (h) dt.setData('text/html', h); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, text, html);
  await wait(300);
};
// Valores de un rango como filas separadas por «|» y celdas por «,»
const vals = (r1, c1, r2, c2) => page.evaluate((r1, c1, r2, c2) => { const o = []; for (let r = r1; r <= r2; r++) { const f = []; for (let c = c1; c <= c2; c++) f.push((document.querySelector(`td[data-r="${r}"][data-c="${c}"]`)?.textContent || '').trim()); o.push(f.join(',')); } return o.join('|'); }, r1, c1, r2, c2);
const TABLA = '<meta charset="utf-8"><table><tbody><tr><td><p>Ana</p></td><td><p>30</p></td><td><p>Rosario</p></td></tr><tr><td><p>Luis</p></td><td><p>41</p></td><td><p>Salta</p></td></tr></tbody></table>';

// 1) ANote... viejo: texto con una celda por renglón + HTML con la tabla
await paste('A1', 'Ana\n\n30\n\nRosario\n\nLuis\n\n41\n\nSalta', TABLA);
await page.screenshot({ path: `${SHOTS}/m46-1-anote-viejo.png` });
check('ANote viejo: arma la tabla de 2 × 3', (await vals(0, 0, 2, 2)) === 'Ana,30,Rosario|Luis,41,Salta|,,', await vals(0, 0, 2, 2));
// 2) ANote... v0.8.3 / Excel: el texto ya trae la tabla (se usa el texto)
await paste('E1', 'Ana\t30\tRosario\nLuis\t41\tSalta', TABLA);
check('Texto con tabulaciones + HTML: igual', (await vals(0, 4, 1, 6)) === 'Ana,30,Rosario|Luis,41,Salta', await vals(0, 4, 1, 6));
// 3) Excel con números: el texto manda (el HTML tendría otro formato)
await paste('A5', '1,5\t2\n3\t4', '<table><tr><td>1.50 $</td><td>2</td></tr><tr><td>3</td><td>4</td></tr></table>');
check('Mismas medidas: se usa el texto (Excel/Sheets)', (await vals(4, 0, 5, 1)) === '1,5,2|3,4', await vals(4, 0, 5, 1));
// 4) Sin HTML: texto de una columna sigue siendo una columna
await paste('A8', 'uno\ndos', '');
check('Sin HTML: como antes (una columna)', (await vals(7, 0, 8, 1)) === 'uno,|dos,', await vals(7, 0, 8, 1));
// 5) HTML sin tabla: el texto
await paste('A11', 'hola\nchau', '<p>hola</p><p>chau</p>');
check('HTML sin tabla: el texto', (await vals(10, 0, 11, 0)) === 'hola|chau', await vals(10, 0, 11, 0));
// 6) Combinadas, encabezado <th>, salto de línea dentro de una celda y espacios del HTML
await paste('E5', 'x', '<table><thead><tr><th colspan="2">Título   largo</th><th>C</th></tr></thead><tbody><tr><td rowspan="2">R</td><td>a<br>b</td><td>\n  c  \n</td></tr><tr><td>d</td><td>e</td></tr></tbody></table>');
const v6 = await page.evaluate(() => [...'E5 F5 G5 E6 F6 G6 E7 F7 G7'.split(' ')].map((k) => { const c = k.charCodeAt(0) - 65; const r = +k.slice(1) - 1; return document.querySelector(`td[data-r="${r}"][data-c="${c}"]`)?.textContent ?? '?'; }).join('|'));
check('Combinadas, <th>, <br> y espacios', v6 === 'Título largo||C|R|a\nb|c||d|e' || v6.replace(/\s*\n\s*/g, '\n') === 'Título largo||C|R|a\nb|c||d|e', JSON.stringify(v6));
// 7) Botón Pegar con el portapapeles de mentira (texto de ANote viejo + HTML)
await page.evaluate((h) => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    readText: async () => 'Ana\n\n30\n\nLuis\n\n41',
    read: async () => [{ types: ['text/plain', 'text/html'], getType: async (t) => new Blob([t === 'text/html' ? h : ''], { type: t }) }],
    writeText: async () => {},
  } });
}, '<table><tr><td>Ana</td><td>30</td></tr><tr><td>Luis</td><td>41</td></tr></table>');
await setName('J1'); await page.click('#btn-paste'); await wait(400);
check('Botón Pegar: arma la tabla desde el HTML', (await vals(0, 9, 1, 10)) === 'Ana,30|Luis,41', await vals(0, 9, 1, 10));
// 8) Lo copiado en la app (Ctrl+C) se sigue pegando desde la app aunque venga HTML (fórmula que corre la referencia)
await setName('L1'); await page.focus('#grid-wrap'); await page.keyboard.type('=J1'); await page.keyboard.press('Enter'); await wait(150);
await setName('L1'); await page.focus('#grid-wrap');
const copiado = await page.evaluate(() => { const dt = new DataTransfer(); document.dispatchEvent(new ClipboardEvent('copy', { clipboardData: dt, bubbles: true, cancelable: true })); return dt.getData('text/plain'); });
await paste('L2', copiado, '<table><tr><td>otra cosa</td><td>x</td></tr></table>');
const f = await page.evaluate(() => { document.querySelector('td[data-r="1"][data-c="11"]').click(); return document.getElementById('formula').value; });
check('Copiado en la app: la fórmula corre (=J2)', f === '=J2', f);
check('Sin errores de la página', !errs.length, errs.join(' / '));
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
await browser.close();
