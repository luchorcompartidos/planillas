// Prueba en Chrome de la v0.3.3: Ctrl + clic sobre una celda ya elegida la saca de la selección (como Excel 365).
// Rango contiguo (se parte en pedazos), celdas sueltas, la última que queda, columnas/filas enteras por el encabezado,
// y que Ctrl + clic sobre una celda no elegida siga sumándola. El pie (Recuento) cuenta lo que queda.
// Antes: bash pruebas/app/armar.sh. Capturas: m45-*.png.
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
const put = async (r, t) => { await setName(r); await page.focus('#grid-wrap'); await page.keyboard.type(t); await page.keyboard.press('Enter'); await wait(120); };
const td = (r, c) => `td[data-r="${r}"][data-c="${c}"]`;
const click = async (s, mods = []) => { for (const m of mods) await page.keyboard.down(m); await page.click(s); for (const m of mods.reverse()) await page.keyboard.up(m); await wait(150); };
const ctrl = (s) => click(s, ['Control']);
// Celdas elegidas (todas las pintadas) como "A1 B2 …", ordenadas
const elegidas = () => page.evaluate(() => [...document.querySelectorAll('#grid td[data-r].sel, #grid td[data-r].rng')].map((t) => String.fromCharCode(65 + +t.dataset.c) + (+t.dataset.r + 1)).sort().join(' '));
const pie = () => page.evaluate(() => document.getElementById('statbar')?.textContent || '');

for (let r = 1; r <= 4; r++) for (const c of 'ABC') await put(`${c}${r}`, String(r));

// 1) Rango A1:C3 y Ctrl + clic en B2: quedan las otras 8
await click(td(0, 0)); await click(td(2, 2), ['Shift']);
await ctrl(td(1, 1));
await page.screenshot({ path: `${SHOTS}/m45-1-rango-sin-B2.png` });
check('Rango A1:C3, Ctrl + clic en B2 lo saca', (await elegidas()) === 'A1 A2 A3 B1 B3 C1 C2 C3', await elegidas());
check('El pie cuenta 8', /Recuento\D*8(?!\d)/.test(await pie()), await pie());
// 2) Ctrl + clic de nuevo en B2: vuelve a sumarse
await ctrl(td(1, 1));
check('Ctrl + clic otra vez en B2 lo vuelve a sumar', (await elegidas()) === 'A1 A2 A3 B1 B2 B3 C1 C2 C3', await elegidas());
// 3) Celdas sueltas A1, C1, A3: sacar C1
await click(td(0, 0)); await ctrl(td(0, 2)); await ctrl(td(2, 0));
check('Celdas sueltas A1, C1, A3', (await elegidas()) === 'A1 A3 C1', await elegidas());
await ctrl(td(0, 2));
check('Ctrl + clic en C1 la saca (quedan A1 y A3)', (await elegidas()) === 'A1 A3', await elegidas());
await ctrl(td(0, 0));
check('Ctrl + clic en A1 la saca (queda A3)', (await elegidas()) === 'A3', await elegidas());
await ctrl(td(2, 0));
check('La última que queda no se saca (siempre hay una elegida)', (await elegidas()) === 'A3', await elegidas());
check('La celda activa es A3', (await page.$eval('#name-box', (x) => x.value)) === 'A3', await page.$eval('#name-box', (x) => x.value));
// 4) Columna B entera y Ctrl + clic en B3
await click('th[data-c="1"]');
await ctrl(td(2, 1));
const e4 = await elegidas(); const L4 = e4.split(' ');
check('Columna B, Ctrl + clic en B3 la saca', L4.includes('B2') && L4.includes('B4') && !L4.includes('B3'), e4.slice(0, 60));
// 5) Columnas A y B (Ctrl + encabezado) y Ctrl + clic en el encabezado A: queda solo B
await click('th[data-c="0"]'); await ctrl('th[data-c="1"]');
await ctrl('th[data-c="0"]');
const e5 = await elegidas(); const L5 = e5.split(' ');
check('Columnas A y B, Ctrl + clic en el encabezado A la saca', L5.includes('B1') && !L5.includes('A1') && !L5.includes('A4'), e5.slice(0, 60));
// 6) Fila 2 elegida y Ctrl + clic en su número: era lo único, queda
await click('th[data-r="1"]'); await ctrl('th[data-r="1"]');
const e6 = await elegidas();
check('Fila 2 sola: Ctrl + clic en su número no deja la selección vacía', e6.includes('A2') && e6.includes('C2'), e6.slice(0, 60));
// 7) Ctrl + clic en una celda no elegida sigue sumando (como antes)
await click(td(0, 0)); await ctrl(td(3, 2));
check('Ctrl + clic en una no elegida la suma', (await elegidas()) === 'A1 C4', await elegidas());
await page.screenshot({ path: `${SHOTS}/m45-2-final.png` });
check('Sin errores en la página', errs.length === 0, errs.join(' | '));
console.log(mal ? `${mal} MAL` : 'Todo OK');
await browser.close();
process.exit(mal ? 1 : 0);
