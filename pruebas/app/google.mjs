// Prueba en Chrome (celular de 360 px con toques) del paso 8 (v0.0.20): «Continuar con Google», con Firebase y el
// plugin nativo simulados (firebase-simulado.mjs y capfb-simulado.mjs, sin red).
// Web: ventana de Google cerrada sin elegir (sin aviso), entrar, resolver de ventanas pasado solo en esa llamada,
// aviso de la Verificación en 2 Pasos («No volver a mostrar»), Mi cuenta de Google, que la nube ande, cerrar sesión.
// APK simulado: Credential Manager y, si falla, el método clásico; cancelar; cerrar sesión llama al signOut nativo.
// Cuenta que pasó a «Contraseña propia» en ANote... (security/{uid}.passwordOnly): la sesión de Google se cierra.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (g-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
await fetch(`${URL0}__fs/reset`, { method: 'POST' });

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, { nativo = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (r.url().includes('api.github.com')) r.abort(); else r.continue(); });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  if (nativo) await page.evaluateOnNewDocument(() => { window.__capsim = { nativo: true }; });
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(600);
  const tap = async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); };
  const txt = (sel) => page.$eval(sel, (x) => x.textContent.trim()).catch(() => '');
  return {
    page, tap, txt,
    title: () => txt('#dialog-title'),
    errTxt: () => page.$eval('#cta-err', (x) => (x.hidden ? '' : x.textContent)).catch(() => ''),
    dialogOpen: () => page.$eval('#dialog', (x) => !x.hidden),
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    btn: () => page.$eval('#btn-cuenta', (x) => x.innerHTML),
    shot: (n) => page.screenshot({ path: `${SHOTS}/g-${n}.png` }),
    ls: (k) => page.evaluate((key) => localStorage.getItem(key), k),
    dialogBtn: async (label) => {
      const ok = await page.$$eval('#dialog-actions button, #dialog-body button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
      await wait(300); return ok;
    },
    setCell: async (r, text) => {
      await page.tap('.vb[data-v="tabla"]'); await wait(300);
      await page.$eval('#name-box', (x) => { x.value = ''; });
      await tap('#name-box'); await page.keyboard.type(r); await page.keyboard.press('Enter'); await wait(150);
      await tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; });
      await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(500);
    },
  };
}
const dump = async () => (await fetch(`${URL0}__fs/dump`)).json();

// ---------- 1. Web ----------
const W = await device('web');
W.page.on('console', (m) => { if (/Planillas|Nube|Cuenta/.test(m.text())) console.log('   consola:', m.text()); });
await W.setCell('A1', 'Hola Google'); // una planilla con datos: al entrar, pregunta si subirla
await W.tap('#btn-cuenta');
check('«Iniciar sesión» con el botón de Google', (await W.txt('#cta-google')) === 'Continuar con Google', await W.txt('#cta-google'));
check('separador «o con correo y contraseña»', (await W.txt('.cta-o')).includes('o con correo'));
check('sin el aviso viejo «llega en una próxima versión»', !(await W.page.$eval('#dialog', (x) => x.textContent)).includes('próxima versión'));
const anchoBoton = await W.page.$eval('#cta-google', (x) => x.getBoundingClientRect().width);
check('el botón de Google ocupa el ancho', anchoBoton > 200, String(anchoBoton));
await W.shot('1-entrar');
// cerrar la ventana de Google sin elegir
await W.tap('#cta-google'); await wait(300);
check('ventana cerrada sin elegir: sin aviso de error', (await W.errTxt()) === '', await W.errTxt());
check('…y el diálogo sigue abierto', (await W.title()) === 'Iniciar sesión');
const pop = await W.page.evaluate(() => window.__fbsim.ultimoPopup);
check('la ventana recibe el resolver y «elegir cuenta»', pop?.resolver === 'resolver-ventanas' && pop?.params?.prompt === 'select_account', JSON.stringify(pop));
// cargar algo en la planilla para ver que se sube
await W.page.evaluate(() => { window.__fbsim.google = { email: 'gus.prueba@gmail.com', name: 'Gus Prueba' }; });
await W.tap('#cta-google'); await wait(500);
check('entró: snack «Sesión iniciada con Google»', (await W.snack()).includes('Sesión iniciada con Google: gus.prueba@gmail.com'), await W.snack());
await wait(2600);
check('primero, «Subir a tu cuenta» (el aviso de Google no lo tapa)', (await W.title()) === 'Subir a tu cuenta', await W.title());
await W.dialogBtn('Subirla'); await wait(1500);
check('después, el aviso de la Verificación en 2 Pasos', (await W.title()) === 'Seguridad de tu cuenta', await W.title());
check('…con link a la página de Google', await W.page.$eval('#cta-2sv-go', (x) => x.href === 'https://myaccount.google.com/signinoptions/twosv' && x.target === '_blank'));
await W.shot('2-aviso');
await W.tap('#cta-never');
check('«No volver a mostrar» se guarda', (await W.ls('planillas-tip-2pasos')) === 'off');
check('botón de cuenta con la inicial G y sin punto de «sin verificar»', (await W.btn()).includes('>G<') && !(await W.btn()).includes('avatar-dot'), await W.btn());
await W.tap('#btn-cuenta');
check('Mi cuenta: «Entrás con Google»', (await W.txt('.cta-ok')).includes('Entrás con Google'));
check('Mi cuenta: sin «Cambiar la contraseña»', !(await W.page.$('#cta-pw')));
check('Mi cuenta: «Seguridad de la cuenta de Google»', !!(await W.page.$('#cta-2sv')));
await W.shot('3-cuenta');
await W.tap('#cta-2sv');
check('desde Mi cuenta se ve el aviso (con Volver)', (await W.title()) === 'Seguridad de tu cuenta' && !!(await W.page.$('#cta-back')));
await W.tap('#cta-go');
await W.setCell('B1', 'otra'); await wait(2500);
const d1 = await dump();
const hoja = Object.entries(d1).find(([p, v]) => /^sheets\/[^/]+$/.test(p) && v.owner);
check('la nube anda con la sesión de Google (planilla subida)', !!hoja, Object.keys(d1).join(', '));
// cerrar sesión
await W.tap('#btn-cuenta'); await W.tap('#cta-out'); await W.tap('#cta-go'); await wait(500);
check('cerrar sesión: snack', (await W.snack()).includes('Sesión cerrada'), await W.snack());
check('cerrar sesión: sin sesión', (await W.btn()).includes('<svg'));
// volver a entrar: el aviso ya no sale
await W.tap('#btn-cuenta'); await W.tap('#cta-google'); await wait(1800);
check('con «No volver a mostrar», el aviso no sale', !(await W.dialogOpen()) || (await W.title()) !== 'Seguridad de tu cuenta', await W.title());

// ---------- 2. Cuenta que pasó a «Contraseña propia» en ANote... ----------
const uidG = (await W.page.evaluate(() => JSON.parse(localStorage.getItem('fb-sim-cuentas'))['gus.prueba@gmail.com'].uid));
await fetch(`${URL0}__fs/put`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: `security/${uidG}`, data: { passwordOnly: true, at: Date.now() } }) });
await W.page.reload({ waitUntil: 'networkidle0' }); await wait(2500);
const elegirGus = () => W.page.evaluate(() => { window.__fbsim = window.__fbsim || { correos: [] }; window.__fbsim.google = { email: 'gus.prueba@gmail.com', name: 'Gus Prueba' }; });
check('sesión de Google abierta en una cuenta con contraseña propia: se cierra', (await W.btn()).includes('<svg'), await W.btn());
check('…con el aviso «Entrá con tu contraseña»', (await W.title()) === 'Entrá con tu contraseña', await W.title());
await W.shot('4-bloqueada');
check('…las planillas de la cuenta quedan en el dispositivo', (await W.page.evaluate((u) => Object.keys(JSON.parse(localStorage.getItem(`planillas-nube-${u}`) || '{}')).length, uidG)) > 0);
await W.tap('#dialog-actions .text-btn');
check('«Iniciar sesión» desde el aviso', (await W.title()) === 'Iniciar sesión');
await elegirGus();
await W.tap('#cta-google'); await wait(1800);
check('entrar de nuevo con Google: se rechaza', (await W.btn()).includes('<svg') && (await W.title()) === 'Entrá con tu contraseña', `${await W.title()} | ${await W.errTxt()}`);

// ---------- 3. APK simulado ----------
const P = await device('apk', { nativo: true });

await P.tap('#btn-cuenta');
await P.page.evaluate(() => { window.__capsim.google = 'ana.tablet@gmail.com'; window.__capsim.sinCredMan = true; window.__fbsim.google = { name: 'Ana Tablet' }; });
await P.tap('#cta-google'); await wait(900);
const ll = await P.page.evaluate(() => window.__capsim.llamadas);
check('APK: Credential Manager y, al fallar, el método clásico', JSON.stringify(ll) === '[true,false]', JSON.stringify(ll));
check('APK: sin ventana del navegador', !(await P.page.evaluate(() => window.__fbsim.popups || 0)));
check('APK: entró con Google', (await P.snack()).includes('ana.tablet@gmail.com') || (await P.btn()).includes('>A<'), `${await P.snack()} | ${await P.errTxt()}`);
await wait(600);
if ((await P.title()) === 'Seguridad de tu cuenta') await P.tap('#cta-go');
await P.tap('#btn-cuenta'); await P.tap('#cta-out'); await P.tap('#cta-go'); await wait(500);
check('APK: cerrar sesión llama al signOut nativo (así vuelve el selector de cuentas)', (await P.page.evaluate(() => window.__capsim.salidas)) === 1);
await P.page.evaluate(() => { window.__capsim.cancela = true; });
await P.tap('#btn-cuenta'); await P.tap('#cta-google'); await wait(500);
check('APK: cancelar no muestra error', (await P.errTxt()) === '' && (await P.title()) === 'Iniciar sesión', await P.errTxt());
await P.page.evaluate(() => { window.__capsim.cancela = false; window.__capsim.google = ''; });
await P.tap('#cta-google'); await wait(500);
check('APK: sin token, aviso claro', (await P.errTxt()).includes('Google no devolvió'), await P.errTxt());
await P.shot('5-apk');

// ---------- 4. Una cuenta con contraseña sigue entrando igual (nada cambió) ----------
await P.page.evaluate(() => {
  const c = JSON.parse(localStorage.getItem('fb-sim-cuentas') || '{}');
  c['pepe@example.com'] = { uid: 'u99', pass: 'Clave2026Pepe', verified: true, name: 'Pepe' };
  localStorage.setItem('fb-sim-cuentas', JSON.stringify(c));
});
await P.page.$eval('#cta-mail', (x) => { x.value = ''; }); await P.tap('#cta-mail'); await P.page.keyboard.type('pepe@example.com');
await P.tap('#cta-pass'); await P.page.keyboard.type('Clave2026Pepe');
await P.tap('#cta-go'); await wait(700);
check('correo y contraseña: entra como siempre', (await P.snack()).includes('pepe@example.com'), await P.snack());
check('correo y contraseña: sin aviso de Google', !(await P.dialogOpen()));
await P.tap('#btn-cuenta');
check('Mi cuenta (contraseña): «Correo verificado» y «Cambiar la contraseña»', (await P.txt('.cta-ok')).includes('Correo verificado') && !!(await P.page.$('#cta-pw')) && !(await P.page.$('#cta-2sv')));

console.log(`errores de la página: ${errs.length ? errs.join(' | ') : 'ninguno'}`);
if (errs.length) mal++;
console.log(mal ? `${mal} MAL` : 'TODO OK');
await browser.close();
process.exit(mal ? 1 : 0);
