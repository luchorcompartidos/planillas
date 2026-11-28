// Prueba en Chrome (celular de 360 px) de la Etapa 2b-2b-1 (v0.0.12): link con pedido de acceso. Cinco cuentas en
// "dispositivos" (contextos de Chrome): L = Lucho (dueño), A = Ana, D = Dani y E = Eli (verificadas), B = Beto (sin
// verificar), y un dispositivo sin sesión. La nube simulada de armar.sh aplica la copia en JavaScript de las reglas.
// Puntos: «Copiar link» en Compartir (dueño y miembro), abrir el link sin acceso → «Pedir acceso» (pedido en la nube),
// banda y ⋮ → Pedidos de acceso del dueño, pedidos en «Compartir», sin verificar no pide, las reglas rechazan un pedido
// con otro dueño o a nombre de otro, dar acceso con «Solo puede ver» (llega y avisa «Te dieron acceso»), abrir el link
// siendo miembro, rechazar, y sin sesión: pide iniciarla y sigue después (el link queda guardado).
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (ped-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const PASS = 'clave12345abc';
const L_MAIL = 'lucho@example.com'; const A_MAIL = 'ana@example.com'; const B_MAIL = 'beto@example.com';
const D_MAIL = 'dani@example.com'; const E_MAIL = 'eli@example.com';
const CUENTAS = {
  [L_MAIL]: { uid: 'u1', pass: PASS, verified: true, name: 'Lucho' },
  [A_MAIL]: { uid: 'u2', pass: PASS, verified: true, name: 'Ana' },
  [B_MAIL]: { uid: 'u3', pass: PASS, verified: false, name: 'Beto' },
  [D_MAIL]: { uid: 'u4', pass: PASS, verified: true, name: 'Dani' },
  [E_MAIL]: { uid: 'u5', pass: PASS, verified: true, name: 'Eli' },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const fsApi = (p, body) => fetch(`${URL0}__fs/${p}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).then((r) => r.json());
const dump = () => fsApi('dump');
const sheet = async (id) => (await dump())[`sheets/${id}`];
const HY = await import('/tmp/hoja-y-lib.mjs'); // lo arma armar.sh (v0.0.14: las partes guardan el estado Yjs)
const content = async (id) => {
  const d = await dump();
  const ps = Object.keys(d).filter((k) => k.startsWith(`sheets/${id}/parts/`)).sort((a, b) => +a.split('/').pop() - +b.split('/').pop()).map((k) => d[k]);
  const text = ps.map((p) => p.d).join('');
  return ps[0] && ps[0].f === 'y' ? HY.toFile(HY.fromBytes(HY.fromB64(text))) : JSON.parse(text);
};
const invitesIn = async () => { const d = await dump(); return Object.keys(d).filter((k) => k.startsWith('sheetInvites/')).map((k) => ({ id: k.split('/')[1], ...d[k] })); };

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, mail, startUrl = URL0) {
  const ctx = await browser.createBrowserContext();
  await ctx.overridePermissions(URL0, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (r.url().includes('api.github.com')) r.abort(); else r.continue(); });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  // Sesión iniciada desde antes (y ya se preguntó si subir las locales: la vacía no cuenta)
  await page.evaluate((c, m, u) => {
    localStorage.clear(); localStorage.setItem('fb-sim-cuentas', JSON.stringify(c));
    if (!m) return;
    localStorage.setItem('fb-sim-sesion', JSON.stringify(m)); localStorage.setItem('fb-sim-sesion-t', String(Date.now()));
    localStorage.setItem('planillas-cuenta', m); localStorage.setItem(`planillas-nube-preguntado-${u}`, '1');
  }, CUENTAS, mail, mail ? CUENTAS[mail].uid : '');
  await page.goto('about:blank'); // abrir el link es una carga nueva (no un cambio de # en la misma página)
  await page.goto(startUrl, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(1200);
  const d = {
    page,
    shot: (n) => page.screenshot({ path: `${SHOTS}/ped-${name}-${n}.png` }),
    tap: async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); },
    txt: (sel) => page.$eval(sel, (x) => x.textContent.replace(/\s+/g, ' ').trim()).catch(() => ''),
    visible: (sel) => page.$eval(sel, (x) => !x.hidden && x.offsetParent !== null).catch(() => false),
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    title: () => page.$eval('#dialog-title', (x) => x.textContent.trim()).catch(() => ''),
    dialogOpen: () => page.$eval('#dialog', (x) => !x.hidden),
    files: () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => { const q = r.result.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }; })),
    file: async (id) => (await d.files()).find((f) => f.id === id),
    open: () => page.$eval('#file-title', (x) => x.textContent.trim()),
    meta: () => page.evaluate((u) => JSON.parse(localStorage.getItem(`planillas-nube-${u}`) || 'null'), mail ? CUENTAS[mail].uid : ''),
  };
  d.waitFor = async (fn, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await wait(250); } return false; };
  d.grid = async () => { if (!(await page.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')))) await d.tap('.vb[data-v="tabla"]'); };
  d.goto = async (r) => { await d.grid(); await page.$eval('#name-box', (x) => { x.value = ''; }); await d.tap('#name-box'); await page.keyboard.type(r); await page.keyboard.press('Enter'); await wait(150); };
  d.setCell = async (r, text) => {
    await d.goto(r);
    await d.tap('#formula');
    await page.$eval('#formula', (x) => { x.value = ''; });
    await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(500);
  };
  d.menu = async (label) => {
    await d.tap('#btn-file-menu');
    return page.$$eval('#menu-items button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); const all = bs.map((x) => x.textContent.trim()); if (b) b.click(); return all; }, label);
  };
  d.dialogBtn = async (label) => {
    const ok = await page.$$eval('#dialog-actions button, #dialog-body button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
    await wait(400); return ok;
  };
  d.closeDialog = async () => { if (await d.dialogOpen()) await d.dialogBtn('Cerrar'); };
  d.filesOpen = async () => { await d.tap('#btn-files'); await wait(400); };
  d.filesClose = async () => { await d.tap('#files-close'); };
  d.fileItems = () => page.$$eval('#file-list li', (ls) => ls.map((l) => (l.classList.contains('file-sec') ? `## ${l.textContent.trim()}` : l.textContent.replace(/\s+/g, ' ').trim())));
  d.fileMenu = async (id, label) => {
    await page.$eval(`#file-list .file-item[data-id="${id}"] .file-more`, (b) => b.click());
    await wait(300);
    return page.$$eval('#menu-items button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); const all = bs.map((x) => x.textContent.trim()); if (b) b.click(); return all; }, label);
  };
  d.openId = async (id) => { await page.evaluate((x) => localStorage.setItem('planillas-ultimo', x), id); await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('.vb.on'); await wait(1500); };
  d.invite = async (mail2, role) => {
    await page.waitForSelector('#sh-mail', { visible: true });
    await page.$eval('#sh-mail', (x) => { x.value = ''; });
    await d.tap('#sh-mail'); await page.keyboard.type(mail2);
    await page.select('#sh-role', role);
    await d.tap('#sh-go'); await wait(600);
  };
  return d;
}


await fsApi('reset', {});
const reqs = async () => { const d = await dump(); return Object.keys(d).filter((k) => k.startsWith('sheetRequests/')).map((k) => ({ id: k.split('/')[1], ...d[k] })); };

// ---------- 1. Lucho arma una planilla, la sube y copia el link ----------
const L = await device('L', L_MAIL);
await L.setCell('A1', 'Producto'); await L.setCell('B1', 'Precio'); await L.setCell('A2', 'Yerba'); await L.setCell('B2', '1500');
const id = (await L.files())[0].id;
await L.page.evaluate(() => { document.querySelector('#file-title').dataset.x = '1'; });
await L.filesOpen(); await L.fileMenu(id, 'Subir a mi cuenta'); await L.filesClose();
check('L: la planilla está en su cuenta', await L.waitFor(async () => (await sheet(id))?.ver >= 1 && (await L.meta())[id]?.d === false));
const name = await L.open();
const LINK = `https://luchorcompartidos.github.io/planillas/#/planilla/${id}?o=u1`;
await L.menu('Compartir…');
check('L: «Compartir» tiene «Copiar link»', await L.visible('#sh-copy'), await L.txt('#sh-body'));
await L.tap('#sh-copy');
const clip = await L.page.evaluate(() => navigator.clipboard.readText()).catch((e) => `error ${e.message}`);
check('L: link copiado con el id y el dueño', clip === LINK, clip);
check('L: aviso «Link copiado»', (await L.snack()).includes('Link copiado'), await L.snack());
check('L: «Enviar link…» en el celular (navigator.share)', await L.visible('#sh-send') === (await L.page.evaluate(() => typeof navigator.share === 'function')));
await L.shot('1-link');
await L.closeDialog();
const LOCAL_LINK = `${URL0}#/planilla/${id}?o=u1`;

// ---------- 2. Ana abre el link sin acceso y pide acceso ----------
const A = await device('A', A_MAIL, LOCAL_LINK);
check('A: «No tenés acceso a esta planilla»', await A.waitFor(async () => (await A.title()) === 'No tenés acceso a esta planilla'), await A.title());
check('A: se limpió el link de la barra de direcciones', !(await A.page.evaluate(() => location.hash)));
await A.shot('2-sin-acceso');
await A.dialogBtn('Pedir acceso');
check('nube: pedido de Ana', await A.waitFor(async () => (await reqs()).some((r) => r.id === `${id}_u2` && r.owner === 'u1' && r.email === A_MAIL && r.name === 'Ana' && r.sheetId === id)), JSON.stringify(await reqs()));
check('A: aviso «Pedido enviado»', (await A.snack()).includes('Pedido enviado'), await A.snack());
check('A: no se agregó como miembro', JSON.stringify((await sheet(id)).memberIds) === '["u1"]');

// ---------- 3. Lucho ve el pedido (banda, ⋮ y Compartir) ----------
check('L: banda «Ana pidió acceso a «…»»', await L.waitFor(async () => (await L.visible('#requests-banner')) && (await L.txt('#requests-text')).includes(`Ana pidió acceso a «${name}»`)), await L.txt('#requests-text'));
await L.shot('3-banda');
const menu = await L.menu('Compartir…');
check('L: ⋮ tiene «Pedidos de acceso (1)»', menu.includes('Pedidos de acceso (1)'), JSON.stringify(menu.slice(0, 4)));
check('L: «Compartir» muestra el pedido de Ana', (await L.txt('#sh-body')).includes('Pedidos de acceso') && (await L.txt('#sh-body')).includes(A_MAIL), await L.txt('#sh-body'));
await L.shot('3-compartir');
await L.closeDialog();

// ---------- 4. Beto (sin verificar) no puede pedir ----------
const B = await device('B', B_MAIL, LOCAL_LINK);
check('B: pide verificar el correo', await B.waitFor(async () => (await B.title()) === 'No tenés acceso a esta planilla' && (await B.txt('#dialog-body')).includes('verificá tu correo')), await B.txt('#dialog-body'));
check('nube: sin pedido de Beto', !(await reqs()).some((r) => r.uid === 'u3'));
await B.closeDialog();

// ---------- 5. Reglas: un pedido con otro dueño o a nombre de otro se rechaza ----------
const commit = (page, writes) => page.evaluate(async (w) => {
  const m = JSON.parse(localStorage.getItem('fb-sim-sesion'));
  const a = JSON.parse(localStorage.getItem('fb-sim-cuentas'))[m];
  const r = await fetch('/__fs/commit', { method: 'POST', headers: { 'content-type': 'application/json', 'x-auth': JSON.stringify({ uid: a.uid, email: m, verified: !!a.verified }) }, body: JSON.stringify({ writes: w, checks: [] }) });
  return (await r.json()).error || 'ok';
}, writes);
const base = { sheetId: id, owner: 'u1', uid: 'u2', name: 'Ana', email: A_MAIL, created: 1 };
check('reglas: otro dueño → rechazado', (await commit(A.page, [{ op: 'set', path: `sheetRequests/${id}_u2`, data: { ...base, owner: 'u9' } }])) === 'permission-denied');
check('reglas: a nombre de otro uid → rechazado', (await commit(A.page, [{ op: 'set', path: `sheetRequests/${id}_u4`, data: { ...base, uid: 'u4' } }])) === 'permission-denied');
check('reglas: con otro correo → rechazado', (await commit(A.page, [{ op: 'set', path: `sheetRequests/${id}_u2`, data: { ...base, email: 'otro@example.com' } }])) === 'permission-denied');
check('reglas: sin verificar → rechazado', (await commit(B.page, [{ op: 'set', path: `sheetRequests/${id}_u3`, data: { ...base, uid: 'u3', name: 'Beto', email: B_MAIL } }])) === 'permission-denied');
check('reglas: Ana no puede agregarse sola a la planilla', (await commit(A.page, [{ op: 'update', path: `sheets/${id}`, data: { memberIds: { __op: 'union', v: ['u2'] } } }])) === 'permission-denied');

// ---------- 6. Lucho le da acceso con «Solo puede ver» ----------
await L.tap('#requests-action');
check('L: «Pedidos de acceso» con Ana y la planilla', (await L.title()) === 'Pedidos de acceso' && (await L.txt('#req-body')).includes(`«${name}»`), await L.txt('#req-body'));
await L.page.select('#req-body select', 'view');
await L.page.$eval('#req-body [data-req-si]', (b) => b.click());
check('nube: Ana es miembro con «view» y el pedido se borró', await L.waitFor(async () => { const s = await sheet(id); return s.memberIds.includes('u2') && s.roles?.u2 === 'view' && s.members?.u2?.email === A_MAIL && !(await reqs()).length; }), JSON.stringify(await sheet(id)));
check('L: sin pedidos («No hay pedidos pendientes»)', (await L.txt('#req-body')).includes('No hay pedidos'), await L.txt('#req-body'));
check('L: la banda de pedidos se fue', !(await L.visible('#requests-banner')));
await L.closeDialog();
check('A: aviso «Te dieron acceso»', await A.waitFor(async () => (await A.snack()).includes('Te dieron acceso')), await A.snack());
check('A: la planilla llegó, solo para ver', await A.waitFor(async () => !!(await A.file(id)) && (await A.meta())?.[id]?.r === 'view'));
await A.page.$$eval('#snack-btn', (b) => b[0].click()); await wait(600);
check('A: «Abrir» la abre, con «Solo podés ver»', (await A.page.evaluate(() => localStorage.getItem('planillas-ultimo'))) === id && (await A.txt('#share-banner')).includes('Solo podés ver'), await A.txt('#share-banner'));
// Ana (miembro) también tiene «Copiar link» en «Personas con acceso»
await A.menu('Personas con acceso…');
check('A: «Personas con acceso» con «Copiar link»', await A.visible('#sh-copy'));
await A.closeDialog();

// ---------- 7. Ana abre el link siendo miembro: se abre ----------
const otra = (await A.files()).find((f) => f.id !== id).id;
await A.openId(otra);
check('A: abrió otra planilla', (await A.page.evaluate(() => localStorage.getItem('planillas-ultimo'))) === otra);
await A.page.goto(`${URL0}#/planilla/${id}?o=u1`, { waitUntil: 'networkidle0' }); await wait(1500); // cambio de # en la misma página
check('A: el link abre la planilla', await A.waitFor(async () => (await A.page.evaluate(() => localStorage.getItem('planillas-ultimo'))) === id && !(await A.dialogOpen())), `${await A.title()} / ${await A.open()}`);

// ---------- 8. Dani pide y Lucho rechaza (desde «Compartir») ----------
const D = await device('D', D_MAIL, LOCAL_LINK);
await D.waitFor(async () => (await D.title()) === 'No tenés acceso a esta planilla');
await D.dialogBtn('Pedir acceso');
check('L: le llega el pedido de Dani', await L.waitFor(async () => (await L.txt('#requests-text')).includes('Dani pidió acceso')), await L.txt('#requests-text'));
await L.menu('Compartir…');
await L.page.$eval('#sh-body [data-req-no]', (b) => b.click());
check('nube: pedido de Dani borrado y Dani sin acceso', await L.waitFor(async () => !(await reqs()).length && !(await sheet(id)).memberIds.includes('u4')));
check('L: «Compartir» sin la sección de pedidos', await L.waitFor(async () => !(await L.txt('#sh-body')).includes('Pedidos de acceso')), await L.txt('#sh-body'));
await L.closeDialog();
// Dani vuelve a abrir el link: «Ya pediste acceso…»
await D.page.goto('about:blank'); await D.page.goto(LOCAL_LINK, { waitUntil: 'networkidle0' });
check('D: «Ya pediste acceso»', await D.waitFor(async () => (await D.txt('#dialog-body')).includes('Ya pediste acceso')), await D.txt('#dialog-body'));
await D.dialogBtn('Cancelar');

// ---------- 9. Sin sesión: pide iniciarla y el link sigue después ----------
const E = await device('E', null, LOCAL_LINK);
check('E (sin sesión): «Planilla compartida» con «Iniciar sesión»', await E.waitFor(async () => (await E.title()) === 'Planilla compartida' && (await E.txt('#dialog-actions')).includes('Iniciar sesión')), await E.title());
check('E: el link queda guardado', !!(await E.page.evaluate(() => localStorage.getItem('planillas-link'))));
await E.shot('9-sin-sesion');
await E.page.evaluate((m) => {
  localStorage.setItem('fb-sim-sesion', JSON.stringify(m)); localStorage.setItem('fb-sim-sesion-t', String(Date.now()));
  localStorage.setItem('planillas-cuenta', m); localStorage.setItem('planillas-nube-preguntado-u5', '1');
}, E_MAIL);
await E.page.goto('about:blank'); await E.page.goto(URL0, { waitUntil: 'networkidle0' });
check('E: con la sesión iniciada sigue el link → «No tenés acceso»', await E.waitFor(async () => (await E.title()) === 'No tenés acceso a esta planilla'), await E.title());
await E.dialogBtn('Pedir acceso');
check('nube: pedido de Eli', await E.waitFor(async () => (await reqs()).some((r) => r.uid === 'u5')));
check('E: el link guardado se borró', !(await E.page.evaluate(() => localStorage.getItem('planillas-link'))));
// Lucho le manda una invitación a Eli y ella la acepta: el pedido sobra y se borra solo
await L.menu('Compartir…'); await L.invite(E_MAIL, 'edit'); await L.closeDialog();
await E.waitFor(async () => E.visible('#invites-banner'));
await E.tap('#invites-action'); await E.page.$eval('#inv-body [data-si]', (b) => b.click());
check('nube: Eli entró por la invitación y su pedido se borró solo', await L.waitFor(async () => (await sheet(id)).memberIds.includes('u5') && !(await reqs()).length, 12000), JSON.stringify(await reqs()));
check('L: sin banda de pedidos', await L.waitFor(async () => !(await L.visible('#requests-banner'))));

console.log(`errores de la página: ${errs.length ? errs.join(' | ') : 'ninguno'}`);
console.log(mal || errs.length ? `${mal} MAL` : 'todo OK');
await browser.close();
process.exit(mal || errs.length ? 1 : 0);
