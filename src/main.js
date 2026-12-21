// Planillas — Paso 9, parte 3c-3a (v0.0.26): Inmovilizar del Reporte independiente del de la Grilla (sheet.vista.frz:
// encabezado fijo, primeras filas y primeras columnas; Configurar vista → Inmovilizar o mantener apretado un título) y
// candado en la barra de vistas (Grilla y Reporte): Movilizar / Volver a inmovilizar solo en esta pantalla (planillas-inmov).
// Parte 3c-2 (v0.0.25): combinar y separar celdas (sheet.merges: Más… o Ctrl+M; sincronizado, con
// Deshacer y con el .xlsx) y ordenar las filas por una columna (A → Z / Z → A, desde el menú de la columna).
// Parte 3c-1 (v0.0.24): bordes editables (Formato de celda: dónde, línea y color; la línea entre dos
// celdas se dibuja una sola vez), fuente y tamaño de letra, y tipo de cada columna para la Ficha (sheet.tipos: número,
// fecha con calendario, Sí/No, lista de opciones; con el .xlsx como validación de datos).
// Paso 8 (v0.0.20): inicio de sesión con Google (cuenta.js, cuenta-ui.js). Antes, Etapa 2c-2 (v0.0.19): Deshacer / Rehacer general (historial.js): cada edición propia (celdas, formato,
// anchos, altos, inmovilizar, insertar/borrar, pegar, Ficha, Reporte) con ↶ ↷ en la barra verde y Ctrl+Z / Ctrl+Y;
// lo que llega de otro dispositivo o persona no se deshace (y si cambió después lo mismo, se saltea con aviso).
// Etapa 4a (v0.0.18): fórmulas (motor propio en formulas.js: texto que empieza con «=», nombres en castellano
// y «;», referencias y rangos, recálculo, errores; funciones de texto, numéricas y lógicas; botón «fx» con la lista),
// formatos de número/fecha/moneda (nf, formato.js) a la vista, panel «Formato de celda» (negrita, cursiva, subrayado,
// tachado, colores de texto y de relleno, formato de número; Ctrl+B/I/U) y el Reporte respeta la alineación horizontal,
// «Ajustar texto», negrita/cursiva y los colores de cada celda. Al insertar/borrar filas o columnas y al copiar y pegar
// se ajustan las referencias de las fórmulas.
// v0.0.17: «Inmovilizar la fila 1 y la columna A» juntas desde cualquier celda (también A1).
// Etapa 3b (v0.0.16): Reporte con ancho de columnas (vista.anchos: arrastrar el borde del título o desde
// Configurar vista, con «Ajustar al contenido»), «Ajustar texto» por columna (vista.ajustar), ventanita con el valor
// completo al tocar un texto cortado, encabezado de 1 a 5 filas en niveles (vista.niveles: celdas iguales vecinas
// unidas; registros desde la fila siguiente, también en la Ficha) y tipo de dato de cada campo en la Ficha.
// Etapa 3a (v0.0.15): alineación de celdas (horizontal, vertical y ajustar texto), inmovilizar filas y
// columnas en la Grilla (sheet.frz, sincronizado y con el .xlsx) y zoom de la Grilla y del Reporte (pellizcar, − / +;
// de cada dispositivo, por planilla). Etapa 2b-2a (v0.0.11): compartir planillas de la cuenta con otras personas (invitar por correo, con
// «Puede editar» o «Solo puede ver»), «Compartidas conmigo», modo solo lectura y salir de una compartida; datos en nube.js.
// Etapa 2b-1 (v0.0.10): planillas propias en la nube. Etapa 2a: cuenta opcional con correo y contraseña (la misma de ANote..., ver cuenta.js y cuenta-ui.js),
// todavía sin nube. Sobre la Etapa 1e: edición más cómoda. Grilla: escribir en la celda misma (segundo toque o doble toque),
// ancho de columnas y alto de filas arrastrando el borde del encabezado (doble toque = ajustar), elegir rangos
// (mantener apretado y arrastrar, encabezados, Mayús) y copiar / cortar / pegar (también desde y hacia Excel o
// Sheets, como texto con tabuladores). Reporte: mantener apretada una celda para cambiar su valor.
// Sobre la 1d-2: en el Reporte, agrupar (subtotales y grupos plegables) y "Configurar vista" completa
// (apariencia, columnas, etiquetas y sus colores, filtros, orden, grupos y total), guardada en sheet.vista.
// Pestañas: Reporte (por defecto), Ficha, Grilla.
// Sobre la 1d-1b: en el Reporte, etiquetas de color, buscador, filtros rápidos y ordenar por columna.
// Sobre la 1d-1a: vista Reporte (tabla presentable) y selector Grilla / Reporte / Ficha.
// Sobre lo de la 1c (importar y exportar .xlsx y .csv) y la 1b (grilla completa, Ficha, archivos).
// Grilla: tocar para seleccionar y otra vez para escribir (desde la 1e, en la celda misma); insertar y borrar
// filas/columnas en el medio (menú de celda: mantener apretado, clic derecho o "Más…").
// Ficha: un registro por pantalla (fila 1 = nombres de campo; desde la 3b, las filas del encabezado del Reporte). Archivos guardados en IndexedDB.
// Formato (de lo importado): negrita, colores, alineación, bordes, anchos y altos; desde la 1e se editan anchos y altos.
// Reporte: solo hasta la última fila y columna con datos, franjas, encabezado (fila 1) destacado, primera
// columna fija, barra de total y tema oscuro (por defecto) / claro / sistema. Tocar una fila abre la Ficha.
// Cada planilla recuerda su vista (sheet.view); las importadas abren en Reporte.
import './styles.css';
import { APP_VERSION, CHANGELOG_URL, getLatestRelease, isNewer, formatDate } from './version.js';
import {
  initNative, isNative, setStatusBar, minimizeApp, deviceInfo, deliverFile, clipboardWrite, clipboardRead, clipboardReadHtml, canShareText, shareText, onAppLink,
  apkUpdater, onAppResume,
} from './native.js';
import { createUpdater, UPDATE_PREF_KEY, UPDATE_MODES, INTERVAL as UPDATE_INTERVAL } from './actualizar.js';
import { colName, parseRef, ref, isNum, parseRange, rangeName, dateSerial, serialDate } from './refs.js';
import {
  makeBook, isFormula, displayValue, valueText, shiftRefs, offsetRefs, FUNCS, FErr, autoNf, dateLook, moveRefs, scopeFor, renameSheetRefs, dropSheetRefs,
  quoteSheet, transposeRefs, quoteFileSheet, relinkFileRefs,
} from './formulas.js';
import { fillLine } from './relleno.js';
import { richHtml, setRun, clearRuns, shiftRuns, allHave } from './texto-rico.js';
import { CF_TIPOS, CF_PRESETS, CF_SCALE, cfTipo, cfCompute, cfDesc, cfShift, cfRangeOk, cfRanges, cfHasFmt } from './condicional.js';
import { formatRaw, formatNumber, isDateNf } from './formato.js';
import { takeBase, diff as histDiff, advance as histAdvance, apply as histApply, autoLabel, makeHistory } from './historial.js';
import { initPwa, canOfferInstall, installApp } from './pwa.js';
import { initCuenta, cuentaUser, nubeInfo, nubeAdopt, nubeIsAccount, nubeMod, openAccount } from './cuenta-ui.js';
import { importAny, ImportError, toXlsx, toCsv, safeName, toNumber, toDate } from './transfer.js';
import {
  toWork, toStored, hojasOf, countHojas, checkName, nextName as nextHojaName, nextOrder, H0, NAME0, HF, hojasData, dupName, ordersOf,
  applyBook, applyCells,
} from './hojas.js';
import {
  listFiles, getFile, putFile, deleteFile, newId, savePending, clearPending, recoverPending, storageKind, setStoreWatch,
} from './store.js';

const OLD_DRAFT_KEY = 'planillas-borrador-v1'; // borrador único de la v0.0.1/v0.0.2
const LAST_KEY = 'planillas-ultimo';
const VIEW_KEY = 'planillas-vista'; // vista única de la v0.0.3/v0.0.4 (solo se lee, para archivos sin vista propia)
const TEMA_KEY = 'planillas-tema-reporte';
const VIEWS = ['tabla', 'reporte', 'ficha'];
const MIN_ROWS = 50;
const MIN_COLS = 12;

const $ = (id) => document.getElementById(id);
const grid = $('grid');
const wrap = $('grid-wrap');
const formula = $('formula');
const nameBox = $('name-box');
const ficha = $('ficha');
const fields = $('ficha-fields');
const reporte = $('reporte');
const repScroll = $('rep-scroll');

// ---------- Modelo ----------
// sheet = archivo abierto = { id, name, created, updated, rows, cols, cells: { "A1": "texto" },
//   styles: { "A1": { b, i, fc, bg, ha, bd, nf, … } }, colW: { 0: ancho Excel }, rowH: { 0: alto en puntos },
//   view: 'tabla' | 'reporte' | 'ficha', vista: { ajustes del Reporte, ver "Configurar vista" },
//   frz: { r, c } filas y columnas inmovilizadas en la Grilla (v0.0.15; { r: 0, c: 0 } = ninguna),
//   tipos: { "2": { t: 'n' }, "4": { t: 'l', o: ['Alta', 'Baja'] } } tipo elegido de cada columna para la Ficha
//     (v0.0.24; t = 't' texto, 'n' número, 'd' fecha, 'b' Sí/No, 'l' lista; sin clave = automático; {} = ninguno),
//   merges: ['A1:C1', 'B3:B5'] celdas combinadas (v0.0.25; se ve la de arriba a la izquierda; [] = ninguna) }
//   (lo inmovilizado del Reporte va en vista.frz = { e, r, c }, v0.0.26)
// (detalle del formato en transfer.js)
// Varias hojas (v0.0.27, hojas.js): lo de arriba de «sheet» es la hoja que se ve (sheet.ha); las demás esperan en
// sheet.hojas. Al guardar, toStored() deja arriba la primera hoja (así se guarda y se sincroniza). Lo que es de cada
// hoja y de este dispositivo (Deshacer, zoom, candado, buscador del Reporte) usa hkey() en vez de sheet.id.
let sheet = null;
let sel = { r: 0, c: 0 };
let editing = false;
let original = '';
let release = null;
let view = 'tabla';
let legacyView = 'tabla'; // vista para archivos de antes de la v0.0.5 (sin "view")
let repPos = null; // posición del reporte al irse a otra vista (para volver al mismo lugar)
let rec = 1; // fila (índice desde 0) del registro que muestra la Ficha; la fila 0 son los nombres de campo
// Zoom (v0.0.15): de cada dispositivo y por planilla (no se sincroniza: cada pantalla es distinta). zg = Grilla, zr = Reporte.
// Se aplica con las variables CSS --zg / --zr (todos los tamaños de la grilla y del reporte las usan): cambiar el zoom
// no vuelve a dibujar la tabla, por eso el pellizco va fluido también en las tablets.
const ZOOM_KEY = 'planillas-zoom';
const ZMIN = 0.5; const ZMAX = 2;
const ZSTEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
let zg = 1; let zr = 1;
// Candado de la barra de vistas (v0.0.26): Movilizar / Volver a inmovilizar, de cada dispositivo y por planilla y vista
// (como el zoom: no se sincroniza ni va al Deshacer; lo configurado no cambia). inm = { g: Grilla, r: Reporte }, cada una
// { off: true = movilizado en esta pantalla, last: última configuración con algo inmovilizado (para volver a ella si se
// movilizó desde el menú o desde Configurar vista) }. En localStorage: planillas-inmov = { [id]: inm }.
const INMOV_KEY = 'planillas-inmov';
let inm = {};

// Clave de la hoja que se ve (la primera: el id de la planilla, como antes de la v0.0.27)
const hkey = () => (!sheet ? null : sheet.ha && sheet.ha !== H0 ? `${sheet.id}#${sheet.ha}` : sheet.id);
const bkey = () => (!sheet ? null : `${sheet.id}@hojas`); // Deshacer de las hojas del archivo (v0.0.31)
const getCell = (r, c) => sheet.cells[ref(r, c)] || '';
function setCell(r, c, v) {
  const k = ref(r, c);
  rtFollow(k, v); // v0.2.1: el formato de una parte del texto sigue a sus letras
  if (v === '' || v == null) delete sheet.cells[k]; else sheet.cells[k] = v;
  save();
}
// ---------- Formato en una parte del texto (v0.2.1; tramos en styles[k].rt, ver texto-rico.js) ----------
// Texto que admite formato por partes: escrito a mano, no fórmula ni número
const rtOk = (raw) => typeof raw === 'string' && raw !== '' && !isFormula(raw) && !toNumber(raw);
function rtFollow(k, v) {
  const st = sheet.styles && sheet.styles[k];
  if (!st || !st.rt) return;
  const nt = v == null ? '' : String(v);
  const rt = rtOk(nt) ? shiftRuns(st.rt, sheet.cells[k] || '', nt) : null;
  const ns = { ...st };
  if (rt) ns.rt = rt; else delete ns.rt;
  if (Object.keys(ns).length) sheet.styles[k] = ns; else delete sheet.styles[k];
}
// Contenido de una celda dibujada: con tramos, en partes; si no, el texto (v: lo que se ve; raw: lo escrito)
const cellInner = (v, raw, st) => (st && st.rt && v === raw && rtOk(raw) ? richHtml(raw, st.rt, esc, st) : esc(v));
// ---------- Fórmulas y formatos (v0.0.18) ----------
// sheet.cells guarda lo escrito (también «=SUMA(A1:A3)»); el resultado se calcula con makeCalc (una vez por cambio).
let calc = null; let calcGen = 0; let calcAt = -1; let dLook = null;
// Varias hojas (v0.0.28): las fórmulas ven las otras hojas del archivo (=Hoja2!A1) con un «libro» de calculadoras
function calcNow() {
  if (!calc || calc.cells !== sheet.cells || calcAt !== calcGen) {
    const list = sheet.hojas ? hojasData(sheet).map((h) => ({ id: h.id, n: h.n, cells: h.data.cells })) : [{ id: H0, n: NAME0, cells: sheet.cells }];
    const book = makeBook(list, xfExt(() => book)); // v0.2.5: con las otras planillas ('[Planilla]Hoja1'!A1)
    calc = book.calc(sheet.ha || H0);
    if (sheet.xl) xlSoon(); // v0.2.6: ¿cambió el nombre de alguna planilla u hoja vinculada?
    calcAt = calcGen; dLook = dateLook(sheet.cells, sheet.styles);
  }
  return calc;
}
// ---------- Fórmulas con otra planilla (v0.2.5) ----------
// ='[Ventas 2026]Hoja1'!B3: la planilla se busca por su nombre (sin importar mayúsculas) entre las del dispositivo
// (flFiles, la lista de la tira); su contenido se lee de lo guardado (getFile, una vez) y queda en xfData, que se pone al
// día con cada guardado de esa planilla (también lo que baja de la nube: setStoreWatch). Mientras se lee: #¡REF!
// «Leyendo…» y, al llegar, se vuelve a calcular. Cada cálculo arma sus «libros» de nuevo (así una cadena A → B → A ve
// lo último y las referencias circulares entre planillas se detectan como dentro de una).
const xfData = new Map(); // id → planilla guardada
const xfLoading = new Set();
// v0.2.6: vínculos que no se cortan al renombrar. Cada planilla anota en sheet.xl las planillas (por id) y sus hojas
// (por id) que usan sus fórmulas, con el nombre que tenían: { [id planilla]: { n: nombre, a: [nombres de antes],
// h: { [id hoja]: nombre } } }. Se sincroniza con la planilla (hoja-y.js, meta 'xl'). Al calcular, «[Ventas]Hoja1»
// se busca primero por lo anotado (así sigue andando aunque la planilla o la hoja tengan otro nombre) y, si no, por el
// nombre de hoy (y se anota). xlFix (un rato después, sin estar escribiendo) corrige el texto de las fórmulas con los
// nombres de hoy: renombrar la planilla o la hoja de destino deja la fórmula andando y al día, como Excel.
const lowS = (x) => String(x == null ? '' : x).toLowerCase();
const xlOf = () => (sheet && sheet.xl && typeof sheet.xl === 'object' ? sheet.xl : {});
const xfNow = (id) => { if (sheet && id === sheet.id) return sheet.name; let fl = null; try { fl = flFiles; } catch { fl = null; } const x = fl && fl.get(id); return x ? x.n : null; };
function xfCurId(name) {
  const low = lowS(name);
  if (sheet && lowS(sheet.name) === low) return sheet.id;
  let fl = null; try { fl = flFiles; } catch { fl = null; }
  for (const [id, x] of fl || []) if (lowS(x.n) === low) return id;
  return null;
}
const xfFileOf = (id) => (sheet && id === sheet.id ? sheet : xfData.get(id) || null);
function xfIdOf(name) {
  const low = lowS(name);
  const xl = Object.entries(xlOf());
  for (const [id, e] of xl) if (lowS(e.n) === low && xfNow(id) != null) return id; // 1) lo anotado
  if (sheet && lowS(sheet.name) === low) { xlNote(sheet.id, sheet.name); return sheet.id; } // 2) el nombre de hoy
  let fl = null; try { fl = flFiles; } catch { fl = null; } // (se declara más abajo, con la tira)
  for (const [id, x] of fl || []) if (lowS(x.n) === low) { xlNote(id, x.n); return id; }
  for (const [id, e] of xl) if ((e.a || []).some((a) => lowS(a) === low) && xfNow(id) != null) return id; // 3) un nombre de antes
  return null;
}
// Nombre de hoy de la hoja «name» de la planilla id (por lo anotado; si no, el mismo, y se anota)
function xfSheetName(id, name, f) {
  const list = hojasOf(f); const low = lowS(name);
  const e = xlOf()[id];
  if (e && e.h) for (const [hid, hn] of Object.entries(e.h)) if (lowS(hn) === low) { const h = list.find((x) => x.id === hid); if (h) return h.n; }
  const h = list.find((x) => lowS(x.n) === low);
  if (h) xlNote(id, null, h.id, h.n);
  return name;
}
const xlPend = new Map(); // id → { n, h: { id hoja: nombre } } por anotar
function xlNote(id, n, hid = null, hn = null) {
  if (!sheet || id == null) return;
  const e = xlOf()[id];
  if (e && (hid == null || (e.h && e.h[hid] != null))) return; // ya anotado
  const p = xlPend.get(id) || { n: n || xfNow(id), h: {} };
  if (hid != null) p.h[hid] = hn;
  xlPend.set(id, p);
  xlSoon();
}
let xlT = 0;
const xlSoon = () => { clearTimeout(xlT); xlT = setTimeout(xlFix, 400); };
function xlFix() {
  if (!sheet || sheet.g) { xlPend.clear(); return; }
  if (isRO()) { xlPend.clear(); return; } // solo puede ver: no se guarda nada (lo anotado queda en memoria para calcular)
  if (editing || xr || fd || md) { xlSoon(); return; } // escribiendo, eligiendo o arrastrando: después
  const xl = JSON.parse(JSON.stringify(xlOf()));
  let ch = false;
  for (const [id, p] of xlPend) {
    const e = xl[id] || (xl[id] = { n: p.n || xfNow(id) || '', a: [], h: {} });
    if (!xl[id].h) xl[id].h = {};
    for (const [hid, hn] of Object.entries(p.h)) if (e.h[hid] == null) e.h[hid] = hn;
    ch = true;
  }
  xlPend.clear();
  // Nombres de hoy: planilla (y sus nombres de antes) → nombre nuevo; hoja anotada → nombre nuevo
  const fileMap = new Map(); const sheetMap = new Map(); // 'planilla' → nombre; 'planilla\u0000hoja' → { f, sn }
  for (const [id, e] of Object.entries(xl)) {
    const now = xfNow(id);
    if (now == null) continue; // borrada o no está en este dispositivo: queda como está
    // Un nombre de antes que hoy tiene otra planilla ya no es de esta (la fórmula nueva con ese nombre va a la otra)
    const olds = [e.n, ...(e.a || [])].filter((x) => x != null && x !== '' && [null, id].includes(xfCurId(x)));
    if (lowS(e.n) !== lowS(now) || e.n !== now) { e.a = [...new Set([...(e.a || []), e.n].filter(Boolean))].filter((x) => x !== now).slice(-5); e.n = now; ch = true; }
    for (const o of olds) fileMap.set(lowS(o), now);
    const f = xfFileOf(id);
    if (!f) { if (e.h && Object.keys(e.h).length) xfLoad(id); continue; }
    const list = hojasOf(f);
    for (const [hid, hn] of Object.entries(e.h || {})) {
      const h = list.find((x) => x.id === hid);
      if (!h) continue; // hoja borrada: la fórmula queda en #¡REF!
      for (const o of olds) sheetMap.set(`${lowS(o)}\u0000${lowS(hn)}`, { f: now, sn: h.n });
      if (h.n !== hn) { e.h[hid] = h.n; ch = true; }
    }
  }
  const fn = (f, sn) => {
    const k = `${lowS(f)}\u0000${lowS(sn)}`;
    if (sheetMap.has(k)) return sheetMap.get(k);
    if (fileMap.has(lowS(f))) return { f: fileMap.get(lowS(f)), sn };
    return null;
  };
  const ops = fixAllFormulas((v) => relinkFileRefs(v, fn));
  if (ops.length) ch = true;
  if (!ch) return;
  sheet.xl = xl;
  calcGen++;
  save();
  if (ops.length && view === 'tabla') { repaintFormulas(); if (!editing) formula.value = getCell(sel.r, sel.c); }
}
function xfExt(cur) {
  const books = new Map();
  const ext = (file, name) => {
    const id = xfIdOf(file);
    if (!id) return new FErr('#¡REF!', `No hay una planilla «${file}» en este dispositivo`);
    if (sheet && id === sheet.id) return cur().byName(xfSheetName(id, name, sheet));
    let b = books.get(id);
    const f = xfData.get(id);
    if (!b) {
      if (!f) { xfLoad(id); return new FErr('#¡REF!', `Leyendo la planilla «${file}»…`); }
      b = makeBook(hojasData(f).map((h) => ({ id: h.id, n: h.n, cells: (h.data && h.data.cells) || {} })), ext);
      books.set(id, b);
    }
    return b.byName(xfSheetName(id, name, f));
  };
  return ext;
}
function xfLoad(id) {
  if (xfLoading.has(id)) return;
  xfLoading.add(id);
  getFile(id).then((f) => { xfLoading.delete(id); if (f) { xfData.set(id, f); xfChanged(); } }, () => xfLoading.delete(id));
}
// ¿La planilla que se ve usa otras planillas? (para no recalcular de más)
const xfUses = () => !!sheet && [sheet.cells, ...((sheet.hojas || []).map((h) => h.cells || {}))].some((cs) => Object.values(cs).some((v) => isFormula(v) && v.indexOf('[') >= 0));
let xfT = 0;
function xfChanged() {
  clearTimeout(xfT);
  xfT = setTimeout(() => {
    if (!sheet || !xfUses()) return;
    if (editing) { xfChanged(); return; } // escribiendo: después
    calcGen++;
    if (view === 'tabla') { repaintFormulas(); cfAfterEdit(); statSoon(); } else refresh();
  }, 120);
}
// Guardado o borrado de una planilla (store.js): si alguna fórmula la usa, lo nuevo
function xfStored(file, id) {
  if (sheet && (sheet.xl || xfUses())) xlSoon(); // v0.2.6: ¿otro nombre? las fórmulas se corrigen solas
  if (sheet && id === sheet.id) { if (file && xfData.has(id)) xfData.set(id, file); return; } // la que se ve: para después
  if (!file) { if (xfData.delete(id)) xfChanged(); return; }
  if (xfData.has(id)) { xfData.set(id, file); xfChanged(); } else if (xfUses()) xfChanged(); // nombre nuevo: puede empezar a coincidir
}
// Nombre de la hoja que se ve y fórmulas de las demás hojas (v0.0.28: insertar/borrar, mover, renombrar, borrar hoja)
const hojaName = () => (sheet && sheet.hojas ? (hojasOf(sheet).find((h) => h.id === sheet.ha) || {}).n : null) || NAME0;
// Cada cambio queda anotado en xLog (v0.0.31) para que el Deshacer de ese paso también lo vuelva atrás (histRecord / bookDo)
let xLog = [];
const xTake = () => { const x = xLog; xLog = []; return x; };
function otherFormulas(fn) {
  let n = 0;
  for (const h of (sheet && sheet.hojas) || []) {
    if (h.id === sheet.ha || !h.cells) continue;
    for (const [k, v] of Object.entries(h.cells)) if (isFormula(v)) { const nv = fn(v); if (nv !== v) { h.cells[k] = nv; n++; xLog.push({ t: 'cell', id: h.id, k, b: v, a: nv }); } }
  }
  return n;
}
// Las fórmulas de la hoja que se ve y las de las demás (renombrar o borrar una hoja): devuelve los pasos para el Deshacer
function fixAllFormulas(fn) {
  const ops = [];
  for (const [k, v] of Object.entries(sheet.cells)) if (isFormula(v)) { const nv = fn(v); if (nv !== v) { sheet.cells[k] = nv; ops.push({ t: 'cell', id: sheet.ha || H0, k, b: v, a: nv }); } }
  otherFormulas(fn);
  return ops.concat(xTake());
}
// Celdas de otra hoja (no la que se ve) en memoria, para aplicar pasos 'cell'
const otherCells = (id) => { const h = (sheet.hojas || []).find((x) => x.id === id && x.id !== sheet.ha); if (!h) return null; if (!h.cells) h.cells = {}; return h.cells; };
const resultAt = (r, c) => calcNow().get(ref(r, c));
// Valor «lógico» como texto (Reporte, Ficha, buscador, totales): lo escrito o el resultado de la fórmula, sin formato
function val(r, c) { const raw = getCell(r, c); return isFormula(raw) ? valueText(resultAt(r, c)) : raw; }
// Lo que se ve: el resultado de la fórmula y el formato de número/fecha/moneda (styles.nf), si tiene
function shown(r, c) {
  const k = ref(r, c); const raw = sheet.cells[k] || '';
  const st = sheet.styles && sheet.styles[k]; const nf = st && st.nf;
  if (isFormula(raw)) return displayValue(calcNow().get(k), nf || autoNf(raw, dLook)); // =HOY() sin formato: se ve como fecha (v0.0.22)
  return nf && raw ? formatRaw(raw, nf) : raw;
}
// Clases de la celda: número (a la derecha) y error de fórmula (en rojo)
function cellCls(r, c, raw = getCell(r, c)) {
  if (!isFormula(raw)) return isNum(raw) ? 'num' : '';
  const v = resultAt(r, c);
  return v instanceof FErr ? 'err' : typeof v === 'number' ? 'num' : '';
}
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// Última fila y columna con datos (-1 si la planilla está vacía)
function lastUsed() {
  let mr = -1; let mc = -1;
  for (const k of Object.keys(sheet.cells)) {
    const p = parseRef(k);
    if (!p) continue;
    if (p.r > mr) mr = p.r;
    if (p.c > mc) mc = p.c;
  }
  return { mr, mc };
}

// ---------- Guardado ----------
let saveTimer = 0;
let dirty = false;
let saving = Promise.resolve();
let gs = null; // gsheets.js, hojas de Google (v0.0.32), cargado al usarlo
let gsLoading = null;
function save() {
  if (!sheet) return;
  calcGen++; // las fórmulas se vuelven a calcular
  statSoon(); // cálculos al pie (v0.0.35)
  if (isRO()) { roNotice(); setTimeout(reloadOpen, 0); return; } // por las dudas: lo cambiado en memoria se descarta
  sheet.updated = Date.now();
  histSchedule();
  saveQuiet();
}
// Compartida conmigo con «Solo puede ver» (v0.0.11): no se edita (la vista del Reporte sí, solo en este dispositivo)
const myRole = (id = sheet && sheet.id) => { const N = nubeMod(); return N && id ? N.role(id) : null; };
const isRO = () => myRole() === 'view';
let roTold = 0;
function roNotice() {
  if (Date.now() - roTold < 1500) return;
  roTold = Date.now();
  snack('Solo podés ver esta planilla (te la compartieron con «Solo puede ver»)');
}
// Guarda sin cambiar la fecha de modificación (por ejemplo, al cambiar de vista)
function saveQuiet() {
  if (!sheet) return;
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushNow, 300);
}
function flushNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (!dirty || !sheet) return saving;
  dirty = false;
  const copy = toStored(JSON.parse(JSON.stringify(sheet)));
  saving = saving.then(() => putFile(copy)).then(clearPending).then(() => { if (copy.g && gs) gs.localSaved(copy); }).catch(() => { dirty = true; snack('No se pudo guardar'); });
  return saving;
}
// Al salir de la app o cerrar la pestaña: copia sincrónica (por si IndexedDB no llega) y guardado
function onLeave() {
  posSave(); // v0.1.1
  commit('soft'); // v0.2.4: un cambio sin confirmar (✓) no se guarda solo; la edición sigue al volver
  if (dirty && sheet) savePending(toStored(sheet));
  flushNow();
}
window.addEventListener('pagehide', onLeave);
document.addEventListener('visibilitychange', () => { if (document.hidden) onLeave(); else refreshVolatile(); });
// HOY() y AHORA() (v0.0.22): como en Excel, se recalculan con cada cambio; además, al volver a la app (otro día u otra hora)
function refreshVolatile() {
  if (!sheet || editing || !calcNow().hasVolatile()) return;
  calcGen++;
  if (view === 'tabla') { repaintFormulas(); cfAfterEdit(); } else if (view === 'reporte') renderReport();
}

// ---------- Deshacer / Rehacer general (Etapa 2c-2, v0.0.19) ----------
// Cada guardado (save) registra qué claves cambiaron desde el anterior (historial.js): celdas, formato, anchos, altos,
// tamaño e inmovilizado; los ajustes del Reporte solo dentro de una operación grande (insertar/borrar columnas).
// Lo de un mismo gesto queda junto: las operaciones con nombre (pegar, insertar una fila…) se registran con
// histRecord(texto); lo demás (escribir en una celda o en la Ficha), medio segundo después del último cambio o antes
// de la próxima operación, de deshacer, de cambiar de planilla o de tomar lo que llegó de la nube. Así escribir de a
// una letra en la Ficha no compara la planilla entera en cada letra (en una de 60.000 celdas, ~11 ms en una PC). Lo que llega de la nube no se registra (la base se pone al día al
// recargar): Deshacer solo deshace lo propio y saltea lo que otra persona u otro dispositivo cambió después.
// En memoria, por planilla: al cerrar la app se pierde (como en Excel).
const hist = makeHistory();
let hBase = null; let hId = null; let hQueued = false; let hTimer = 0;
let snackUndoN = null; // entrada que deshace el botón del aviso que está a la vista (-1 = Rehacer)
function histReset() { hBase = sheet ? takeBase(sheet) : null; hId = hkey(); paintUndo(); }
function histSchedule() {
  const was = hQueued;
  hQueued = true;
  clearTimeout(hTimer);
  hTimer = setTimeout(() => { if (hQueued) histRecord(); }, 500);
  if (!was) paintUndo();
}
// Registra lo cambiado desde la última vez (label: nombre de la operación; vista: incluir los ajustes del Reporte)
function histRecord(label, opts = {}) {
  hQueued = false; clearTimeout(hTimer);
  if (!sheet) { hBase = null; hId = null; return null; }
  if (!hBase || hId !== hkey() || isRO()) { histReset(); return null; }
  const ch = histDiff(hBase, sheet, opts);
  // La grilla que solo creció (ir a un registro nuevo, elegir una celda más allá del borde) no es un paso propio:
  // va junto con el próximo cambio (deshacer lo escrito ahí también la vuelve a achicar)
  if (!label && ch.length && ch.every((x) => x[0] === 'm' && (x[1] === 'rows' || x[1] === 'cols') && x[3] > x[2])) { paintUndo(); return null; }
  histAdvance(hBase, ch, sheet);
  const e = ch.length ? hist.push(hkey(), ch, label) : null;
  // Fórmulas de otras hojas que corrió este paso (insertar/borrar, cortar/pegar): van con él (v0.0.31)
  const x = xTake();
  if (e && x.length) e.x = (e.x || []).concat(x);
  if (e) hist.of(bkey()).redo = []; // un cambio nuevo: lo deshecho de las hojas ya no se rehace
  if (e && snackUndoN != null && snackUndoN !== e.n) { hideSnack(); snackUndoN = null; }
  paintUndo();
  return e;
}
// Operación con nombre y Deshacer en el aviso (insertar/borrar filas o columnas, pegar, borrar un rango, formato…)
function withUndo(text, fn) {
  commit();
  if (isRO()) { roNotice(); return; }
  histRecord();
  fn();
  save();
  const e = histRecord(text, { vista: true });
  refresh();
  undoSnack(text, e);
  return e;
}
function undoSnack(text, e) {
  snack(text, 'Deshacer', () => stepHist(true));
  snackUndoN = e ? e.n : null;
}
const undo = () => stepHist(true);
const redo = () => stepHist(false);
function stepHist(back) {
  if (!sheet) return;
  if (isRO()) { roNotice(); return; }
  // Escribiendo en una celda: Deshacer primero descarta lo escrito (como Excel)
  if (editing) { const typed = formula.value !== original; cancel(); if (typed && back) return; }
  histRecord();
  const nx = nextStep(back);
  if (nx && nx.book) { stepBook(back, nx.h); return; }
  const h = hist.of(hkey());
  const from = back ? h.undo : h.redo;
  const e = from.pop();
  if (!e) {
    // Hay algo de las hojas, pero después se hizo algo en otra hoja: primero eso (v0.0.31)
    const hb = hist.of(bkey()); const lb = back ? hb.undo : hb.redo; const eb = lb[lb.length - 1];
    snack(eb ? `Para ${back ? 'deshacer' : 'rehacer'} «${eb.label}», primero ${back ? 'deshacé' : 'rehacé'} lo de las otras hojas` : back ? 'No hay nada para deshacer' : 'No hay nada para rehacer');
    paintUndo(); return;
  }
  const what = e.label || autoLabel(e.ch);
  // Insertar/borrar en una hoja de Google (v0.0.33): deshacer hace la operación contraria también en Google
  const gid = e.gop && sheet.g && gs ? sheet.id : null;
  if (gid) gs.holdOn(gid);
  let { done, skipped } = histApply(sheet, e.ch, back);
  if (gid && (!done || skipped)) gs.holdOff(gid); // a medias: lo cambiado va como cambios de celdas
  if (e.x) { const r = applyCells(otherCells, e.x, back); done += r.done; skipped += r.skipped; }
  hBase = takeBase(sheet); hId = hkey();
  if (!done) {
    paintUndo();
    snack(skipped ? `No se pudo ${back ? 'deshacer' : 'rehacer'} «${what}»: ${skipped === 1 ? 'eso cambió' : 'todo eso cambió'} después en otro dispositivo o por otra persona` : `Ya estaba así: «${what}»`);
    return;
  }
  (back ? h.redo : h.undo).push(e);
  save(); hQueued = false; clearTimeout(hTimer); // lo deshecho no es un cambio nuevo para el historial
  if (gid && !skipped) {
    const L = Array.isArray(e.gop) ? e.gop : [e.gop];
    for (const o of back ? L.slice().reverse().map((x) => ({ ...x, delta: -x.delta })) : L) gStruct(gid, o);
  }
  refresh();
  // En la Grilla, la celda activa va a lo deshecho (la primera celda tocada)
  if (view === 'tabla') {
    let best = null;
    for (const [kind, k] of e.ch) {
      if (kind !== 'c' && kind !== 's') continue;
      const p = parseRef(k);
      if (p && p.r < sheet.rows && p.c < sheet.cols && (!best || p.r < best.r || (p.r === best.r && p.c < best.c))) best = p;
    }
    if (best) select(best.r, best.c);
  }
  let msg = `${back ? 'Deshecho' : 'Rehecho'}: ${what}`;
  if (skipped) msg += ` (${skipped === 1 ? '1 cambio quedó' : `${skipped} cambios quedaron`} como está${skipped === 1 ? '' : 'n'}: ${skipped === 1 ? 'cambió' : 'cambiaron'} después en otro lado)`;
  snack(msg, back ? 'Rehacer' : 'Deshacer', () => stepHist(!back));
  snackUndoN = -1;
  paintUndo();
}
// Lo próximo para deshacer (back) o rehacer: de la hoja que se ve o de las hojas (agregar, renombrar…; v0.0.31). Lo de
// las hojas solo cuando es lo más nuevo de todo el archivo (al rehacer, lo más viejo de lo deshecho): así ↶ en una hoja
// sigue deshaciendo lo de esa hoja, y una hoja agregada se deshace recién cuando no queda nada escrito en ella después.
// Las entradas van numeradas en el orden en que se hicieron (n).
function nextStep(back) {
  if (!sheet) return null;
  const a = hist.of(hkey()); const b = hist.of(bkey());
  const top = (h) => { const l = back ? h.undo : h.redo; return l[l.length - 1]; };
  const ea = top(a); const eb = top(b);
  if (eb && hist.ofFile(sheet.id).every((h) => { const x = top(h); return !x || (back ? eb.n > x.n : eb.n < x.n); })) return { e: eb, book: true, h: b };
  return ea ? { e: ea, book: false, h: a } : null;
}
function paintUndo() {
  const u = $('btn-undo'); const r = $('btn-redo');
  if (!u || !r) return;
  const nu = nextStep(true); const nr = nextStep(false);
  const lu = nu && nu.e; const lr = nr && nr.e;
  // Algo de las hojas que espera a lo hecho después en otra hoja: el botón queda activo y, al tocarlo, lo explica
  const hb = sheet ? hist.of(bkey()) : { undo: [], redo: [] };
  const wu = !lu && hb.undo[hb.undo.length - 1]; const wr = !lr && hb.redo[hb.redo.length - 1];
  u.disabled = !lu && !hQueued && !wu; r.disabled = !lr && !wr;
  u.title = lu ? `Deshacer: ${lu.label || autoLabel(lu.ch)} (Ctrl+Z)` : wu ? `Deshacer: primero lo de las otras hojas (Ctrl+Z)` : 'Deshacer (Ctrl+Z)';
  r.title = lr ? `Rehacer: ${lr.label || autoLabel(lr.ch)} (Ctrl+Y)` : wr ? `Rehacer: primero lo de las otras hojas (Ctrl+Y)` : 'Rehacer (Ctrl+Y)';
}
// Ctrl+Z / Ctrl+Y (y Ctrl+Mayús+Z). Escribiendo en un campo, lo maneja el campo (deshace las letras).
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  const isUndo = k === 'z' && !e.shiftKey; const isRedo = k === 'y' || (k === 'z' && e.shiftKey);
  if (!isUndo && !isRedo) return;
  if (!$('dialog').hidden || !$('files').hidden || !sheet || ixOpen) return;
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
  e.preventDefault();
  stepHist(isUndo);
});

// ---------- Filas y columnas en el medio ----------
// Inserta (delta > 0: esa cantidad antes de «at») o elimina (delta < 0: esa cantidad desde «at») en el eje 'r' (filas)
// o 'c' (columnas). El contenido, el formato y los anchos/altos se mueven juntos.
// v0.1.1: varias de una vez, y Eliminar achica la grilla (antes el tamaño quedaba igual, como en Excel, y eliminar filas
// o columnas vacías del final no hacía nada visible). Al insertar crece en la cantidad insertada.
function shift(axis, at, delta) {
  const n = Math.abs(delta) || 1; const d = delta < 0 ? -1 : 1;
  const move = (x) => (d < 0 ? (x < at ? x : x < at + n ? null : x - n) : (x >= at ? x + n : x));
  const byCell = (obj) => {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
      const p = parseRef(k);
      if (!p) continue;
      const x = move(axis === 'r' ? p.r : p.c);
      if (x == null) continue;
      out[axis === 'r' ? ref(x, p.c) : ref(p.r, x)] = v;
    }
    return out;
  };
  const byIndex = (obj) => {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) { const x = move(+k); if (x != null) out[x] = v; }
    return out;
  };
  // Referencias de fórmulas: de a una (insertar o eliminar «at» n veces da lo mismo que n de una vez)
  const refs = (v, sc) => { let x = v; for (let i = 0; i < n; i++) x = shiftRefs(x, axis, at, d, sc); return x; };
  sheet.cells = byCell(sheet.cells);
  // Las fórmulas siguen a sus celdas (v0.0.18): A5 pasa a A6 al insertar arriba; la de una fila eliminada da #¡REF!
  const hn = hojaName();
  for (const [k, v] of Object.entries(sheet.cells)) if (isFormula(v)) sheet.cells[k] = refs(v, scopeFor(hn));
  otherFormulas((v) => refs(v, scopeFor(hn, true))); // =Hoja1!A5 desde otra hoja (v0.0.28)
  sheet.styles = byCell(sheet.styles);
  if (axis === 'r') { sheet.rowH = byIndex(sheet.rowH); shiftFilas(move); } else { sheet.colW = byIndex(sheet.colW); shiftVista(move); if (sheet.tipos) sheet.tipos = byIndex(sheet.tipos); }
  // Celdas combinadas (v0.0.25): insertar dentro agranda, eliminar achica; la que queda de una sola celda se va
  if (mergesOf().length) {
    const k1 = axis === 'r' ? 'r1' : 'c1'; const k2 = axis === 'r' ? 'r2' : 'c2';
    let list = mergesOf().map((M) => ({ ...M }));
    for (let i = 0; i < n; i++) {
      const out = [];
      for (const M of list) {
        let a = M[k1]; let b = M[k2];
        if (d > 0) { if (at <= a) { a++; b++; } else if (at <= b) b++; } else if (at < a) { a--; b--; } else if (at <= b) b--;
        if (a <= b) out.push({ ...M, [k1]: a, [k2]: b });
      }
      list = out;
    }
    sheet.merges = list.filter((N) => N.r2 > N.r1 || N.c2 > N.c1).map(rangeName);
  }
  // Formato condicional (v0.2.3): los rangos se corren, agrandan o achican como las combinadas; las fórmulas de las reglas, como las de las celdas
  if (Array.isArray(sheet.cf) && sheet.cf.length) sheet.cf = cfShift(sheet.cf, axis, at, d, n, (v) => refs(v, scopeFor(hn)));
  // Insertar o eliminar dentro de lo inmovilizado lo agranda o achica (como Excel)
  const fz = sheet.frz && (sheet.frz[axis] | 0);
  if (fz && at < fz) sheet.frz = { ...sheet.frz, [axis]: Math.max(0, d > 0 ? fz + n : fz - (Math.min(fz, at + n) - at)) };
  const k = axis === 'r' ? 'rows' : 'cols';
  sheet[k] = Math.max(1, sheet[k] + d * n);
}
// Insertar o eliminar con Deshacer (v0.0.33: en una hoja de Google, también se inserta o elimina en Google, así allá se
// corre todo, hasta lo que la app no ve; el paso guarda las operaciones para hacer las contrarias al deshacer). Google
// recibe operaciones de a una fila o columna (v0.1.1: «n» seguidas).
function structOp(text, axis, at, delta) {
  extra = []; // los rangos sumados con Ctrl ya no quedarían en su lugar (v0.2.2)
  const gid = sheet && sheet.g && gs ? sheet.id : null;
  const n = Math.abs(delta) || 1; const d = delta < 0 ? -1 : 1;
  if (gid) gs.holdOn(gid);
  let did = false;
  const e = withUndo(text, () => { shift(axis, at, d * n); did = true; });
  const ops = Array.from({ length: n }, () => ({ axis, at, delta: d }));
  if (did && e) e.gop = n === 1 ? ops[0] : ops;
  if (gid) { if (did) for (const o of ops) gStruct(gid, o); else gs.holdOff(gid); }
}
// Cuántas filas o columnas insertar (v0.1.1): se pregunta, con lo elegido como cantidad propuesta (como Excel)
const MAX_INS = 1000;
async function askCount(title, def) {
  const v = await ask({ title, text: `Cantidad (de 1 a ${MAX_INS}).`, input: String(def), ok: 'Insertar', numeric: true });
  if (v == null) return 0;
  const k = Math.round(parseFloat(String(v).replace(',', '.')));
  if (!(k >= 1)) { snack('Escribí una cantidad (1 o más)'); return 0; }
  return Math.min(k, MAX_INS);
}
async function insertRows(at, def = 1, title = 'Insertar filas') {
  const n = await askCount(title, def);
  if (n) structOp(n === 1 ? `Fila insertada (${at + 1})` : `${n} filas insertadas (${at + 1}:${at + n})`, 'r', at, n);
}
async function insertCols(at, def = 1, title = 'Insertar columnas') {
  const n = await askCount(title, def);
  if (n) structOp(n === 1 ? `Columna insertada (${colName(at)})` : `${n} columnas insertadas (${colName(at)}:${colName(at + n - 1)})`, 'c', at, n);
}
// Eliminar = sacar las filas o columnas de la hoja (lo de abajo o a la derecha se corre). Borrar = vaciar el contenido.
const deleteRows = (a, n = 1) => structOp(n === 1 ? `Fila ${a + 1} eliminada` : `${n} filas eliminadas (${a + 1}:${a + n})`, 'r', a, -n);
const deleteCols = (a, n = 1) => structOp(n === 1 ? `Columna ${colName(a)} eliminada` : `${n} columnas eliminadas (${colName(a)}:${colName(a + n - 1)})`, 'c', a, -n);

// ---------- Dibujo de la grilla ----------
// Formato de una celda → CSS en línea (anchos de Excel en caracteres → px; altos en puntos → px)
const BORDER = {
  thin: '1px solid', hair: '1px dotted', dotted: '1px dotted', dashed: '1px dashed', dashDot: '1px dashed', dashDotDot: '1px dotted',
  medium: '2px solid', mediumDashed: '2px dashed', mediumDashDot: '2px dashed', mediumDashDotDot: '2px dotted', slantDashDot: '2px dashed',
  thick: '3px solid', double: '3px double',
};
const H_ALIGN = { left: 'left', center: 'center', right: 'right', justify: 'justify', fill: 'left', centerContinuous: 'center', distributed: 'justify' };
const V_ALIGN = { top: 'top', middle: 'middle', center: 'middle', bottom: 'bottom', justify: 'middle', distributed: 'middle' };
const SIDE = { t: 'top', r: 'right', b: 'bottom', l: 'left' };
const HEX = /^#[0-9A-F]{6}$/i;
const colPx = (w) => Math.max(16, Math.round(w * 7 + 5));
const rowPx = (h) => Math.max(14, Math.round((h * 4) / 3));
// Fuente con un respaldo del mismo tipo (v0.0.24): en Android no están Times New Roman ni Courier New
function fontStack(n) {
  const f = String(n).replace(/['"\\<>;&]/g, '');
  const g = /mono|courier|consol|menlo/i.test(f) ? 'monospace' : /times|georgia|garamond|cambria|book|serif/i.test(f) && !/sans/i.test(f) ? 'serif' : 'system-ui,sans-serif';
  return `'${f}',${g}`;
}
// nb (v0.0.24): bordes ya resueltos con las vecinas (render): cada línea se dibuja una sola vez, como abajo o a la derecha
// de una celda; arriba y a la izquierda solo en la fila 1 y en la columna A.
function cellCss(st, tall, nb) {
  let s = '';
  if (st) {
    if (st.b) s += 'font-weight:700;';
    if (st.i) s += 'font-style:italic;';
    if (st.u || st.s) s += `text-decoration:${st.u ? 'underline' : ''}${st.s ? ' line-through' : ''};${/double/.test(st.u) ? 'text-decoration-style:double;' : ''}`;
    if (HEX.test(st.fc)) s += `color:${st.fc};`;
    if (HEX.test(st.bg)) s += `background:${st.bg};`;
    if (st.fn) s += `font-family:${fontStack(st.fn)};`;
    if (st.fs) s += `font-size:calc(${+st.fs}pt * var(--zg));`;
    if (st.ha && H_ALIGN[st.ha]) s += `text-align:${H_ALIGN[st.ha]};`;
    if (st.va && V_ALIGN[st.va]) s += `vertical-align:${V_ALIGN[st.va]};`;
    if (st.wr) s += 'white-space:pre-wrap;word-break:break-word;';
  }
  const bd = nb !== undefined ? nb : st && st.bd;
  if (bd) {
    for (const [k, side] of Object.entries(SIDE)) {
      const b = bd[k];
      // v0.2.3: las líneas medias y gruesas siguen al zoom (a 50 % una gruesa ya no tapa la celda; a 200 % se nota)
      if (b && BORDER[b.st]) s += `border-${side}:${BORDER[b.st].replace(/^([23])px/, (m, n) => `max(1px, calc(${n}px * var(--zg, 1)))`)} ${HEX.test(b.c) ? b.c : '#000'};`;
    }
  }
  if (tall && !(st && st.va)) s += 'vertical-align:bottom;'; // fila con alto propio: abajo, como en Excel
  if (st && st.db) s += cfBarCss(st.db); // v0.2.3: barra de datos del formato condicional
  return s;
}
// v0.2.3: barra de datos (formato condicional) como imagen de fondo, encima del relleno
const cfBarCss = (db) => (db && HEX.test(db.c) && db.p > 0 ? `background-image:linear-gradient(90deg,${db.c}B3 ${db.p}%,transparent ${db.p}%);` : '');

// Medida que sigue al zoom de la Grilla (v0.0.15)
const zc = (px) => `calc(${px}px * var(--zg))`;
function render() {
  if (!sheet) return;
  const styles0 = sheet.styles || {};
  // v0.2.3: formato condicional encima del formato de cada celda (solo para dibujar: no se guarda en styles)
  const cfm = cfMapNow();
  const styles = cfm.size ? cfStyles(styles0, cfm) : styles0;
  const colW = sheet.colW || {};
  const rowH = sheet.rowH || {};
  // Filas con «Ajustar texto» en alguna celda: crecen en alto y, sin alineación vertical, van abajo (como Excel)
  const wrapRows = new Set();
  for (const [k, st] of Object.entries(styles)) { if (st && st.wr) { const p = parseRef(k); if (p) wrapRows.add(p.r); } }
  for (const [k, v] of Object.entries(sheet.cells)) { if (isMl(v)) { const p = parseRef(k); if (p) wrapRows.add(p.r); } } // con renglones (v0.0.33)
  const wCss = [];
  // Bordes (v0.0.24): la línea entre dos celdas es la de abajo/derecha de una o la de arriba/izquierda de la otra
  const anyBd = Object.values(styles).some((st) => st && st.bd);
  const bdAt = (r, c) => { const st = styles[ref(r, c)]; return st && st.bd; };
  const edges = (r, c) => {
    const own = bdAt(r, c); const dn = r + 1 < sheet.rows ? bdAt(r + 1, c) : null; const rt = c + 1 < sheet.cols ? bdAt(r, c + 1) : null;
    if (!own && !dn && !rt) return null;
    const nb = {};
    if (own && own.t && r === 0) nb.t = own.t;
    if (own && own.l && c === 0) nb.l = own.l;
    const b = (own && own.b) || (dn && dn.t); if (b) nb.b = b;
    const x = (own && own.r) || (rt && rt.l); if (x) nb.r = x;
    return nb;
  };
  // Celdas combinadas (v0.0.25): la de arriba a la izquierda con colspan/rowspan; las tapadas quedan en la tabla
  // pero escondidas, así cada fila sigue teniendo una celda por columna (cellEl, inmovilizar y demás no cambian)
  const mgTop = new Map(); const mgHid = new Set();
  for (const M of mergesOf()) {
    if (M.r1 >= sheet.rows || M.c1 >= sheet.cols) continue;
    const R = { ...M, r2: Math.min(M.r2, sheet.rows - 1), c2: Math.min(M.c2, sheet.cols - 1) };
    mgTop.set(ref(R.r1, R.c1), R);
    for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) if (r !== R.r1 || c !== R.c1) mgHid.add(ref(r, c));
  }
  // Bordes de una combinada: abajo, los de su última fila; a la derecha, los de su última columna
  const mgEdges = (R) => {
    const own = bdAt(R.r1, R.c1); const nb = {};
    if (own && own.t && R.r1 === 0) nb.t = own.t;
    if (own && own.l && R.c1 === 0) nb.l = own.l;
    const lb = bdAt(R.r2, R.c1); const dn = R.r2 + 1 < sheet.rows ? bdAt(R.r2 + 1, R.c1) : null;
    const b = (lb && lb.b) || (dn && dn.t); if (b) nb.b = b;
    const lr = bdAt(R.r1, R.c2); const rt = R.c2 + 1 < sheet.cols ? bdAt(R.r1, R.c2 + 1) : null;
    const x = (lr && lr.r) || (rt && rt.l); if (x) nb.r = x;
    return nb.t || nb.l || nb.b || nb.r ? nb : null;
  };
  // Dibujar solo lo visible (v0.0.29): con muchas filas, las inmovilizadas + una ventana alrededor de lo que se ve, y
  // un espaciador arriba y otro abajo con el alto de las que faltan (así la barra de desplazamiento es la de siempre)
  const F = frzOf();
  const parts = [];
  const anchor = vAnchor(); const cAnchorAt = cAnchor();
  vSync();
  if (sheet.rows >= VIRT_MIN) {
    const T = vWantTop != null ? vWantTop : wrap.scrollTop;
    const W = vWindow(F, T, wrap.clientHeight || window.innerHeight);
    vw = { f: F.r, a: W.a, b: W.b, n: sheet.rows };
    parts.push([0, F.r], [W.a, W.b]);
  } else { vw = null; parts.push([0, sheet.rows]); }
  // Lo mismo con las columnas (v0.0.30): las inmovilizadas + una ventana, y una celda espaciadora a cada lado por fila
  const cparts = [];
  if (sheet.cols >= CVIRT_MIN) {
    const L = cWantLeft != null ? cWantLeft : wrap.scrollLeft;
    const W = cWindow(F, L, wrap.clientWidth || window.innerWidth, parts);
    cw = { f: F.c, a: W.a, b: W.b, n: sheet.cols };
    cparts.push([0, F.c], [W.a, W.b]);
  } else { cw = null; cparts.push([0, sheet.cols]); }
  const lpx = cw ? cSum(F.c, cw.a) : 0; const rpx = cw ? cSum(cw.b, sheet.cols) : 0;
  const cspc = (tag, px) => (px > 0 ? `<${tag} class="vsc" aria-hidden="true" style="width:${px}px;min-width:${px}px;max-width:${px}px"></${tag}>` : '');
  const nCols = 1 + (cw ? F.c + (cw.b - cw.a) + (lpx > 0) + (rpx > 0) : sheet.cols);
  const spacer = (px) => (px > 0 ? `<tr class="vsp" aria-hidden="true"><td class="vsp" colspan="${nCols}" style="height:${px}px"></td></tr>` : '');
  let h = '<thead><tr><th class="corner"></th>';
  for (let qi = 0; qi < cparts.length; qi++) {
    if (cw && qi === 1) h += cspc('th', lpx);
    for (let c = cparts[qi][0]; c < cparts[qi][1]; c++) {
      const w = colW[c] != null ? colPx(colW[c]) : 0;
      wCss[c] = w ? `width:${zc(w)};min-width:${zc(w)};max-width:${zc(w)};` : '';
      h += `<th data-c="${c}"${w ? ` style="${wCss[c]}"` : ''}>${colName(c)}<span class="rz rz-c" data-rzc="${c}" aria-hidden="true"></span></th>`;
    }
    if (cw && qi === 1) h += cspc('th', rpx);
  }
  h += '</tr></thead><tbody>';
  for (let pi = 0; pi < parts.length; pi++) {
   const [p0, p1] = parts[pi];
   if (vw && pi === 1) h += spacer(vSum(F.r, p0));
   for (let r = p0; r < p1; r++) {
    const hp = rowH[r] != null ? rowPx(rowH[r]) : 0;
    const hCss = hp ? `height:${zc(hp)};max-height:${zc(hp)};` : '';
    h += `<tr><th data-r="${r}"${hp ? ` style="${hCss}"` : ''}>${r + 1}<span class="rz rz-r" data-rzr="${r}" aria-hidden="true"></span></th>`;
    for (let qi = 0; qi < cparts.length; qi++) {
     if (cw && qi === 1) h += cspc('td', lpx);
     for (let c = cparts[qi][0]; c < cparts[qi][1]; c++) {
      const k = ref(r, c);
      if (mgHid.size && mgHid.has(k)) { h += `<td data-r="${r}" data-c="${c}" class="mgh"></td>`; continue; }
      const M = mgTop.size ? mgTop.get(k) : null;
      const raw = sheet.cells[k] || '';
      const v = raw && (isFormula(raw) || (styles[k] && styles[k].nf)) ? shown(r, c) : raw;
      let cls = raw ? cellCls(r, c, raw) : '';
      if (raw && isMl(raw)) cls = `${cls} ml`.trim(); // con renglones (v0.0.33)
      let css; let span = '';
      if (M) {
        // Sin ancho ni alto propios: ocupa las columnas y filas que abarca
        const tall = (!!hp || wrapRows.has(r)) && M.r2 === M.r1;
        css = cellCss(styles[k], tall, anyBd ? mgEdges(M) : undefined);
        if (M.c2 > M.c1) span += ` colspan="${M.c2 - M.c1 + 1}"`;
        if (M.r2 > M.r1) span += ` rowspan="${M.r2 - M.r1 + 1}"`;
        cls = `${cls} mg`.trim();
      } else css = wCss[c] + hCss + cellCss(styles[k], !!hp || wrapRows.has(r), anyBd ? edges(r, c) : undefined);
      h += `<td data-r="${r}" data-c="${c}"${span}${cls ? ` class="${cls}"` : ''}${css ? ` style="${css}"` : ''}>${cellInner(v, raw, styles[k])}</td>`;
     }
     if (cw && qi === 1) h += cspc('td', rpx);
    }
    h += '</tr>';
   }
   if (vw && pi === 1) h += spacer(vSum(p1, sheet.rows));
  }
  grid.innerHTML = h + '</tbody>';
  vMeasure(wrapRows); cMeasure();
  if (vWantTop != null) { wrap.scrollTop = vWantTop; vWantTop = null; } else vRestore(anchor);
  if (cWantLeft != null) { wrap.scrollLeft = cWantLeft; cWantLeft = null; } else cRestore(cAnchorAt);
  applyFreezeAll();
  paintSelection();
}

// ---------- Dibujar solo lo visible (paso 9 / 3c-3c-1, v0.0.29) ----------
// Desde VIRT_MIN filas, render() dibuja las filas inmovilizadas y una ventana de filas alrededor de lo que se ve (con
// VBUF de más arriba y abajo); el resto lo ocupan dos filas espaciadoras (tr.vsp, sin data-r) con el alto de las que
// faltan. El alto de cada fila dibujada se mide y se guarda (vH); las que nunca se dibujaron usan su alto propio o el
// normal. Al desplazar, si lo que se ve se acerca al borde de la ventana (VEDGE filas), se vuelve a dibujar dejando
// quieta la primera fila que se veía. Las combinadas que tocan la ventana entran enteras. Con menos filas, todo como antes.
const VIRT_MIN = 150; const VBUF = 40; const VEDGE = 10;
let vw = null; // { f: filas inmovilizadas dibujadas, a, b: ventana [a, b), n: filas } o null = todas dibujadas
let vRowEls = null; // fila → <tr> (solo con ventana)
const vH = new Map(); let vDef = 0; let vKey = ''; let vZg = 1;
let vWantTop = null; // desplazamiento que se quiere después de dibujar (ir a una celda lejos, zoom)
const rowEl = (r) => (vRowEls ? vRowEls.get(r) || null : grid.tBodies[0]?.rows[r] || null);
const vDrawn = (r) => !vw || r < vw.f || (r >= vw.a && r < vw.b);
// Otra planilla u otra hoja: altos de cero; otro zoom: los guardados se escalan
function vSync() {
  const k = sheet ? `${sheet.id}|${sheet.ha || ''}` : '';
  if (k !== vKey) { vH.clear(); vDef = 0; vKey = k; vZg = zg; cW.clear(); cDef = 0; cExtra = -1; }
  if (vZg !== zg) { const f = zg / vZg; for (const [r, x] of vH) vH.set(r, x * f); vDef *= f; vZg = zg; cW.clear(); cDef = 0; cExtra = -1; }
}
function vEst(r) {
  const x = vH.get(r);
  if (x != null) return x;
  const def = vDef || Math.round(DEF_H * zg) + 1;
  const rh = sheet.rowH && sheet.rowH[r];
  return rh != null ? Math.max(Math.round(rowPx(rh) * zg) + 1, 4) : def;
}
function vSum(a, b) { let s = 0; for (let r = a; r < b; r++) s += vEst(r); return s; }
const vHeadH = () => (grid.tHead ? grid.tHead.offsetHeight : 0) || Math.round(DEF_H * zg) + 1;
// Filas que se ven entre T y T + V (en px del contenido de la grilla), sin las de más
function vVisible(T, V) {
  const n = sheet.rows;
  let y = vHeadH(); let r = 0;
  for (; r < n - 1 && y + vEst(r) <= T; r++) y += vEst(r);
  const a = r;
  for (; r < n && y < T + V; r++) y += vEst(r);
  return { a, b: Math.max(a + 1, r) };
}
function vWindow(F, T, V) {
  const n = sheet.rows; const vis = vVisible(T, V);
  let a = Math.max(F.r, vis.a - VBUF); let b = Math.min(n, vis.b + VBUF);
  if (b <= a) { a = Math.max(F.r, Math.min(a, n - 1)); b = Math.min(n, a + 1); }
  // Las combinadas que tocan la ventana (o que salen de lo inmovilizado) entran enteras
  const list = mergesOf();
  for (let grew = true; grew && list.length;) {
    grew = false;
    for (const M of list) {
      if (M.r1 < F.r && M.r2 >= F.r && a > F.r) { a = F.r; grew = true; }
      if (M.r1 < b && M.r2 >= a) {
        if (M.r1 < a) { a = Math.max(F.r, M.r1); grew = true; }
        if (M.r2 + 1 > b) { b = Math.min(n, M.r2 + 1); grew = true; }
      }
    }
  }
  return { a, b };
}
// Después de dibujar: qué <tr> es cada fila y cuánto mide
function vMeasure(wrapRows) {
  if (!vw) { vRowEls = null; return; }
  vRowEls = new Map();
  const rowH = sheet.rowH || {};
  let min = 0;
  for (const tr of grid.tBodies[0].rows) {
    if (tr.className === 'vsp') continue;
    const r = +tr.cells[0].dataset.r;
    vRowEls.set(r, tr);
    const x = tr.offsetHeight;
    if (!x) continue; // grilla escondida (otra vista): no se mide
    vH.set(r, x);
    if (rowH[r] == null && !wrapRows.has(r) && (!min || x < min)) min = x;
  }
  if (min) vDef = min;
}
// La primera fila que se ve (no inmovilizada) y dónde estaba, para dejarla quieta al volver a dibujar
function vAnchor() {
  if (!vw || !vRowEls || !sheet || `${sheet.id}|${sheet.ha || ''}` !== vKey || !grid.tBodies[0]) return null;
  const T = wrap.scrollTop;
  for (const [r, tr] of vRowEls) {
    if (r < vw.f) continue;
    if (tr.offsetTop + tr.offsetHeight > T) return { r, d: tr.offsetTop - T };
  }
  return null;
}
function vRestore(an) {
  if (!an || !vRowEls) return;
  const tr = vRowEls.get(an.r);
  if (tr) { const t = tr.offsetTop - an.d; if (Math.abs(t - wrap.scrollTop) >= 1) wrap.scrollTop = t; }
}
// Al desplazar: ¿lo que se ve se acerca al borde de lo dibujado?
function vCheck() {
  if ((!vw && !cw) || !sheet || view !== 'tabla') return;
  let need = false;
  const V = wrap.clientHeight; const Wd = wrap.clientWidth;
  if (vw && V && sheet.rows === vw.n) {
    const vis = vVisible(wrap.scrollTop, V);
    const a = Math.max(vis.a, vw.f); const b = Math.max(vis.b, a + 1);
    const lo = vw.a > vw.f ? vw.a + VEDGE : vw.a; const hi = vw.b < vw.n ? vw.b - VEDGE : vw.b;
    if (a < lo || b > hi) need = true;
  }
  if (cw && Wd && sheet.cols === cw.n) {
    const vis = cVisible(wrap.scrollLeft, Wd);
    const a = Math.max(vis.a, cw.f); const b = Math.max(vis.b, a + 1);
    const lo = cw.a > cw.f ? cw.a + CEDGE : cw.a; const hi = cw.b < cw.n ? cw.b - CEDGE : cw.b;
    if (a < lo || b > hi) need = true;
  }
  if (need) {
    render();
    if (editing && !cellEd.hidden) placeEditor();
  }
}
let vRaf = 0;
wrap.addEventListener('scroll', () => { if ((vw || cw) && !vRaf) vRaf = requestAnimationFrame(() => { vRaf = 0; vCheck(); }); }, { passive: true });
// Lleva la fila r y/o la columna c (que no están dibujadas) a la mitad de la pantalla y las dibuja
function vBring(r, c) {
  if (vw && r != null && !vDrawn(r)) {
    const top = vHeadH() + vSum(0, r);
    vWantTop = Math.max(0, Math.round(top - (wrap.clientHeight - vEst(r)) / 2));
  }
  if (cw && c != null && !cDrawn(c)) {
    const left = cNumW() + cSum(0, c);
    cWantLeft = Math.max(0, Math.round(left - (wrap.clientWidth - cEst(c)) / 2));
  }
  render();
}

// ---------- Dibujar solo las columnas visibles (paso 9 / 3c-3c-2, v0.0.30) ----------
// Desde CVIRT_MIN columnas, render() dibuja las columnas inmovilizadas y una ventana de columnas alrededor de lo que se
// ve (CBUF de más a cada lado); en cada fila (y en el encabezado) una celda espaciadora (.vsc, sin data-c) a la izquierda
// y otra a la derecha ocupan el ancho de las que faltan. Cada fila sigue teniendo una celda por columna dibujada
// (las tapadas por una combinada siguen escondidas), así que la celda de la columna c es la número colIdx(c) de la fila.
// Los anchos dibujados se miden y se guardan (cW, junto con el ancho propio de ese momento); los demás se estiman.
// Las combinadas que tocan la ventana en las filas dibujadas entran enteras. Con menos columnas, todo como antes.
const CVIRT_MIN = 30; const CBUF = 8; const CEDGE = 2;
let cw = null; // { f: columnas inmovilizadas, a, b: ventana [a, b), n: columnas } o null = todas dibujadas
const cW = new Map(); let cDef = 0; let cExtra = -1; // medido: columna → [ancho, colW de ese momento]
let cWantLeft = null;
function colIdx(c) {
  if (!cw || c < cw.f) return c + 1;
  if (c >= cw.a && c < cw.b) return 1 + cw.f + (cw.a > cw.f ? 1 : 0) + (c - cw.a);
  return -1;
}
const cDrawn = (c) => !cw || c < cw.f || (c >= cw.a && c < cw.b);
const headCell = (c) => { const i = colIdx(c); return i < 0 ? null : grid.tHead?.rows[0]?.cells[i] || null; };
const cExtraNow = () => (cExtra >= 0 ? cExtra : 0); // lo que mide de más cada celda (con border-box, nada)
function cEst(c) {
  const w = sheet.colW ? sheet.colW[c] : undefined;
  const m = cW.get(c);
  if (m && m[1] === w) return m[0];
  return w != null ? colPx(w) * zg + cExtraNow() : cDef || DEF_W * zg + cExtraNow();
}
function cSum(a, b) { let s = 0; for (let c = a; c < b; c++) s += cEst(c); return s; }
const cNumW = () => grid.tHead?.rows[0]?.cells[0]?.getBoundingClientRect().width || 44 * zg;
// Columnas que se ven entre L y L + W (en px del contenido de la grilla), sin las de más
function cVisible(L, W) {
  const n = sheet.cols;
  let x = cNumW(); let c = 0;
  for (; c < n - 1 && x + cEst(c) <= L; c++) x += cEst(c);
  const a = c;
  for (; c < n && x < L + W; c++) x += cEst(c);
  return { a, b: Math.max(a + 1, c) };
}
// rparts: los tramos de filas que se dibujan (las combinadas de otras filas no cuentan)
function cWindow(F, L, W, rparts) {
  const n = sheet.cols; const vis = cVisible(L, W);
  let a = Math.max(F.c, vis.a - CBUF); let b = Math.min(n, vis.b + CBUF);
  if (b <= a) { a = Math.max(F.c, Math.min(a, n - 1)); b = Math.min(n, a + 1); }
  const list = mergesOf().filter((M) => rparts.some(([p0, p1]) => M.r1 < p1 && M.r2 >= p0));
  for (let grew = true; grew && list.length;) {
    grew = false;
    for (const M of list) {
      if (M.c1 < F.c && M.c2 >= F.c && a > F.c) { a = F.c; grew = true; }
      if (M.c1 < b && M.c2 >= a) {
        if (M.c1 < a) { a = Math.max(F.c, M.c1); grew = true; }
        if (M.c2 + 1 > b) { b = Math.min(n, M.c2 + 1); grew = true; }
      }
    }
  }
  return { a, b };
}
// Después de dibujar: cuánto mide cada columna dibujada (y el relleno de las celdas, para estimar las demás)
function cMeasure() {
  if (!cw) return;
  const head = grid.tHead && grid.tHead.rows[0]; if (!head) return;
  for (let c = 0; c < sheet.cols; c++) {
    if (!cDrawn(c)) continue;
    const th = headCell(c); const x = th ? th.getBoundingClientRect().width : 0;
    if (!x) return; // grilla escondida (otra vista): no se mide
    const w = sheet.colW ? sheet.colW[c] : undefined;
    cW.set(c, [x, w]);
    if (w == null) { cDef = x; cExtra = Math.max(0, x - DEF_W * zg); }
  }
}
// Posición de la columna c (dibujada) en px del contenido de la grilla
const cX = (c) => { const th = headCell(c); return th ? th.getBoundingClientRect().left - grid.getBoundingClientRect().left : cNumW() + cSum(0, c); };
// La primera columna que se ve (no inmovilizada) y dónde estaba, para dejarla quieta al volver a dibujar
function cAnchor() {
  if (!cw || !sheet || `${sheet.id}|${sheet.ha || ''}` !== vKey || !grid.tHead) return null;
  const L = wrap.scrollLeft;
  for (let c = cw.a; c < cw.b; c++) {
    const th = headCell(c); if (!th) return null;
    const x = cX(c);
    if (x + th.getBoundingClientRect().width > L) return { c, d: x - L };
  }
  return null;
}
function cRestore(an) {
  if (!an || !cw || !cDrawn(an.c)) return;
  const t = cX(an.c) - an.d;
  if (Math.abs(t - wrap.scrollLeft) >= 1) wrap.scrollLeft = t;
}

// ---------- Inmovilizar filas y columnas (v0.0.15) ----------
// sheet.frz = { r, c }: las primeras r filas y c columnas quedan fijas al desplazar (position: sticky). Las medidas
// salen de la grilla ya dibujada (anchos, altos, «Ajustar texto», zoom) y van a una hoja de estilos propia, así no hay
// que tocar cada celda. Se vuelve a calcular al dibujar, al cambiar un ancho o un alto y con el zoom.
let fzStyle = null;
// Lo configurado (sheet.frz) y lo que se ve: el botón del candado (v0.0.26) lo puede apagar solo en esta pantalla
function frzCfg() {
  const f = sheet && sheet.frz;
  if (!f) return { r: 0, c: 0 };
  return { r: Math.max(0, Math.min(f.r | 0, sheet.rows)), c: Math.max(0, Math.min(f.c | 0, sheet.cols)) };
}
const frzOf = () => (inm.g && inm.g.off ? { r: 0, c: 0 } : frzCfg());
// Alto de las primeras n filas y ancho de las primeras n columnas (en px de pantalla, con el zoom)
function frozenSize(F = frzOf()) {
  const body = grid.tBodies[0]; const head = grid.tHead && grid.tHead.rows[0];
  if (!body || !head) return { h: 0, w: 0 };
  let h = 0; let w = 0;
  for (let r = 0; r < F.r && r < sheet.rows; r++) { const tr = rowEl(r); h += tr ? tr.offsetHeight : vEst(r); }
  for (let c = 0; c < F.c && c < sheet.cols; c++) { const th = headCell(c); w += th ? th.offsetWidth : cEst(c); }
  return { h, w };
}
function applyFreeze() {
  if (!fzStyle) { fzStyle = document.createElement('style'); fzStyle.id = 'fz-css'; document.head.appendChild(fzStyle); }
  const F = sheet ? frzOf() : { r: 0, c: 0 };
  const body = grid.tBodies[0]; const head = grid.tHead && grid.tHead.rows[0];
  if ((!F.r && !F.c) || !body || !head) { fzStyle.textContent = ''; return; }
  // Con ventana (v0.0.29), las inmovilizadas tienen que ser las primeras filas dibujadas
  if ((vw && vw.f !== F.r) || (cw && cw.f !== F.c)) { render(); return; }
  const LINE = '2px solid #7E9C8A';
  let css = '';
  let left = head.cells[0].offsetWidth;
  for (let c = 0; c < F.c && c + 1 < head.cells.length; c++) {
    css += `#grid td[data-c="${c}"],#grid thead th[data-c="${c}"]{position:-webkit-sticky;position:sticky;left:${left}px}`
      + `#grid td[data-c="${c}"]{z-index:1}#grid thead th[data-c="${c}"]{z-index:6}`
      + (F.r ? `#grid tbody tr:nth-child(-n+${F.r})>td[data-c="${c}"]{z-index:3}` : '');
    left += head.cells[c + 1].offsetWidth;
  }
  if (F.c) css += `#grid td[data-c="${F.c - 1}"],#grid thead th[data-c="${F.c - 1}"]{border-right:${LINE}}`;
  let top = grid.tHead.offsetHeight;
  for (let r = 0; r < F.r && r < body.rows.length; r++) {
    css += `#grid tbody tr:nth-child(${r + 1})>*{position:-webkit-sticky;position:sticky;top:${top}px}`;
    top += rowEl(r).offsetHeight;
  }
  if (F.r) {
    css += `#grid tbody tr:nth-child(-n+${F.r})>td{z-index:2}#grid tbody tr:nth-child(-n+${F.r})>th{z-index:3}`
      + `#grid tbody tr:nth-child(${F.r})>*{border-bottom:${LINE}}`;
  }
  fzStyle.textContent = css;
}
function applyFreezeAll() { applyFreeze(); paintInmov(); }
// Fija las primeras r filas y c columnas (0 y 0 = «Movilizar»)
function setFreeze(r, c) {
  commit();
  if (isRO()) { roNotice(); return; }
  if (r || c) {
    // Lo fijo tiene que dejar lugar para desplazar el resto
    const { h, w } = frozenSize({ r, c });
    const headH = grid.tHead.offsetHeight; const numW = grid.tHead.rows[0].cells[0].offsetWidth;
    if (h > (wrap.clientHeight - headH) * 0.75 || w > (wrap.clientWidth - numW) * 0.75) {
      snack('No entra en la pantalla: elegí menos filas o columnas (o achicá el zoom)');
      return;
    }
  }
  histRecord();
  sheet.frz = { r, c };
  save();
  const e = histRecord(r || c ? 'Inmovilizar' : 'Movilizar');
  // Elegir desde el menú vuelve a inmovilizar también en esta pantalla; «Movilizar» del menú guarda la última para el candado
  inmovSet('g', r || c ? { off: false, last: { r, c } } : { off: false });
  applyFreezeAll();
  if (editing && !cellEd.hidden) placeEditor();
  placeFill();
  undoSnack(r || c ? `Inmovilizado: ${frzText({ r, c })}` : 'Filas y columnas movilizadas', e);
}
function frzText({ r, c }) {
  const t = [];
  if (r) t.push(r === 1 ? 'fila 1' : `filas 1 a ${r}`);
  if (c) t.push(c === 1 ? 'columna A' : `columnas A a ${colName(c - 1)}`);
  return t.join(' y ');
}
const cellEl = (r, c) => { const i = colIdx(c); return i < 0 ? null : rowEl(r)?.cells[i] || null; };

function paintCell(r, c) {
  const td = cellEl(r, c);
  if (!td) return;
  const raw = getCell(r, c);
  const st = sheet.styles[ref(r, c)];
  if (st && st.rt) td.innerHTML = cellInner(shown(r, c), raw, st); else td.textContent = shown(r, c);
  const cls = cellCls(r, c, raw);
  td.classList.toggle('num', cls === 'num');
  td.classList.toggle('err', cls === 'err');
  td.classList.toggle('ml', isMl(raw));
}
// Después de cambiar una celda: las fórmulas que dependen de ella cambian de resultado
function repaintFormulas() {
  if (!sheet || view !== 'tabla' || !calcNow().hasFormulas()) return;
  for (const [k, v] of Object.entries(sheet.cells)) {
    if (!isFormula(v)) continue;
    const p = parseRef(k);
    if (p) paintCell(p.r, p.c);
  }
}

// ---------- Selección: celda activa (sel) y rango hasta "far" (1e-2) ----------
// sel = celda activa (la que se edita y muestra la barra de fórmula); far = la otra punta del rango.
// Con una sola celda, far = sel. El rango es el rectángulo entre las dos.
let far = { r: 0, c: 0 };
// Con celdas combinadas (v0.0.25) el rango se agranda hasta abarcarlas enteras (como Excel)
const rect = () => expandRect({ r1: Math.min(sel.r, far.r), r2: Math.max(sel.r, far.r), c1: Math.min(sel.c, far.c), c2: Math.max(sel.c, far.c) });
const isRange = () => sel.r !== far.r || sel.c !== far.c;
const rectName = (R = rect()) => (R.r1 === R.r2 && R.c1 === R.c2 ? ref(R.r1, R.c1) : `${ref(R.r1, R.c1)}:${ref(R.r2, R.c2)}`);
const inRect = (r, c, R = rect()) => r >= R.r1 && r <= R.r2 && c >= R.c1 && c <= R.c2;
// Varios rangos a la vez (v0.2.2, Ctrl + clic / Ctrl + arrastrar en la PC, como Excel): «extra» guarda los rangos
// elegidos antes; el que se está eligiendo sigue siendo sel/far (rect()). Lo que no sabe de varios rangos (copiar,
// pegar, insertar…) usa solo el último, como antes; el pie, el formato (eachInRect) y Borrar usan todos.
let extra = []; let extraKey = '';
const hkNow = () => hkey() || '';
function extraOk() { if (extra.length && extraKey !== hkNow()) extra = []; return extra; }
const rects = () => [...extraOk(), rect()];
const multiSel = () => extraOk().length > 0;
function addExtra() {
  const R = rect();
  if (extraKey !== hkNow()) { extra = []; extraKey = hkNow(); }
  if (!extra.some((X) => sameRect(X, R))) extra.push(R);
}
// v0.3.3: Ctrl + clic sobre algo que ya está elegido lo saca de la selección (como Excel 365). Cada rango que lo toca se
// parte en los pedazos que quedan alrededor (arriba, abajo, izquierda, derecha); el último pasa a ser el rango activo.
function subRect(A, B) {
  if (!overlaps(A, B)) return [A];
  const out = [];
  if (A.r1 < B.r1) out.push({ r1: A.r1, r2: B.r1 - 1, c1: A.c1, c2: A.c2 });
  if (A.r2 > B.r2) out.push({ r1: B.r2 + 1, r2: A.r2, c1: A.c1, c2: A.c2 });
  const r1 = Math.max(A.r1, B.r1); const r2 = Math.min(A.r2, B.r2);
  if (A.c1 < B.c1) out.push({ r1, r2, c1: A.c1, c2: B.c1 - 1 });
  if (A.c2 > B.c2) out.push({ r1, r2, c1: B.c2 + 1, c2: A.c2 });
  return out;
}
// B entero dentro de lo elegido (una celda, una combinada, una columna o fila entera)
const covered = (B) => rects().reduce((rem, R) => rem.flatMap((X) => subRect(X, R)), [B]).length === 0;
// Saca B de la selección; false si B no estaba elegido entero (entonces Ctrl + clic suma, como siempre).
// Si no queda nada (era lo único elegido), la celda sigue elegida: siempre hay una.
function unselect(B) {
  if (!covered(B)) return false;
  if (editing) commit();
  const list = [];
  for (const R of rects()) for (const X of subRect(R, B)) if (!list.some((Y) => sameRect(X, Y))) list.push(X);
  if (!list.length) return true;
  const last = list.pop();
  extra = list; extraKey = hkNow();
  sel = { r: last.r1, c: last.c1 }; far = { r: last.r2, c: last.c2 };
  paintSelection();
  return true;
}

// ---------- Celdas combinadas (paso 9 / 3c-2, v0.0.25) ----------
// sheet.merges = ['A1:C1', 'B3:B5']: cada rango se ve como una sola celda (la de arriba a la izquierda, con su valor y su
// formato); las tapadas no tienen valor y guardan su formato (los bordes del contorno salen de ellas, como en Excel).
// Se sincroniza entero (hoja-y.js, «merges»), va al Deshacer (m:merges) y va y viene con el .xlsx.
let mgCache = { src: null, list: [] };
function mergesOf() {
  const src = sheet && sheet.merges;
  if (mgCache.src !== src) {
    const list = [];
    for (const x of Array.isArray(src) ? src : []) { const R = parseRange(x); if (R && (R.r2 > R.r1 || R.c2 > R.c1)) list.push(R); }
    mgCache = { src, list };
  }
  return mgCache.list;
}
const mergeAt = (r, c) => { for (const M of mergesOf()) if (r >= M.r1 && r <= M.r2 && c >= M.c1 && c <= M.c2) return M; return null; };
const overlaps = (A, B) => A.r1 <= B.r2 && B.r1 <= A.r2 && A.c1 <= B.c2 && B.c1 <= A.c2;
const sameRect = (A, B) => A.r1 === B.r1 && A.r2 === B.r2 && A.c1 === B.c1 && A.c2 === B.c2;
// El rango agrandado hasta abarcar enteras las combinadas que toca
function expandRect(R) {
  const list = mergesOf();
  if (!list.length) return R;
  const X = { ...R };
  for (let grew = true; grew;) {
    grew = false;
    for (const M of list) {
      if (!overlaps(M, X)) continue;
      if (M.r1 < X.r1) { X.r1 = M.r1; grew = true; }
      if (M.c1 < X.c1) { X.c1 = M.c1; grew = true; }
      if (M.r2 > X.r2) { X.r2 = M.r2; grew = true; }
      if (M.c2 > X.c2) { X.c2 = M.c2; grew = true; }
    }
  }
  return X;
}
// ¿Qué se puede hacer con la selección? { canMerge, canSplit, R, inside: combinadas que toca }
function mergeInfo(R = rect()) {
  const inside = mergesOf().filter((M) => overlaps(M, R));
  const one = R.r1 === R.r2 && R.c1 === R.c2;
  return { R, inside, canSplit: inside.length > 0, canMerge: !one && !(inside.length === 1 && sameRect(inside[0], R)) };
}
async function mergeSel() {
  commit();
  if (isRO()) { roNotice(); return; }
  const { R, canMerge } = mergeInfo();
  if (!canMerge) { snack(R.r1 === R.r2 && R.c1 === R.c2 ? 'Elegí dos celdas o más para combinarlas' : 'Ya están combinadas'); return; }
  if ((R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1) > 20000) { snack('Es demasiado grande para combinar'); return; }
  // Como Excel y Google Sheets: queda el valor de la celda de arriba a la izquierda
  let lost = 0;
  for (const k of Object.keys(sheet.cells)) {
    const p = parseRef(k);
    if (p && inRect(p.r, p.c, R) && !(p.r === R.r1 && p.c === R.c1) && sheet.cells[k] !== '') lost++;
  }
  if (lost) {
    const ok = await ask({
      title: 'Combinar celdas',
      text: `Queda solo el valor de ${ref(R.r1, R.c1)} (arriba a la izquierda); se ${lost === 1 ? 'borra 1 celda' : `borran ${lost} celdas`} con datos. Se puede deshacer.`,
      ok: 'Combinar',
    });
    if (!ok) return;
  }
  withUndo(`Combinadas ${rangeName(R)}`, () => {
    for (const k of Object.keys(sheet.cells)) {
      const p = parseRef(k);
      if (p && inRect(p.r, p.c, R) && !(p.r === R.r1 && p.c === R.c1)) delete sheet.cells[k];
    }
    sheet.merges = [...mergesOf().filter((M) => !overlaps(M, R)).map(rangeName), rangeName(R)];
  });
  select(R.r1, R.c1, { scroll: false });
  tipOnce('planillas-tip-combinar', 'Para separarlas: Más… → Separar celdas (en la PC, Ctrl+M otra vez).');
}
function splitSel() {
  commit();
  if (isRO()) { roNotice(); return; }
  const { R, inside } = mergeInfo();
  if (!inside.length) { snack('No hay celdas combinadas en la selección'); return; }
  const keep = { sel, far };
  withUndo(inside.length === 1 ? `Separadas ${rangeName(inside[0])}` : `${inside.length} grupos de celdas separados`, () => {
    sheet.merges = mergesOf().filter((M) => !overlaps(M, R)).map(rangeName);
  });
  sel = keep.sel; far = keep.far; paintSelection();
}
// Ctrl+M: combina; si no hay nada para combinar, separa (como en ANote...)
function toggleMerge() { const m = mergeInfo(); if (m.canMerge) mergeSel(); else if (m.canSplit) splitSel(); else snack('Elegí dos celdas o más para combinarlas'); }

// ---------- Ordenar filas por una columna (paso 9 / 3c-2, v0.0.25) ----------
// Como Excel: se mueven las filas enteras (valor y formato; el alto de las filas queda en su lugar), números y fechas
// antes que el texto, Sí/No (VERDADERO/FALSO) después y los errores al final; las vacías siempre al final; a igual valor
// queda el orden que tenían. Las fórmulas se corren con su fila (sus referencias relativas, como al copiar). Las filas
// del encabezado (las del Reporte) no se mueven. Con un rango de varias filas elegido, se ordenan solo esas filas; si
// no, el bloque de filas seguidas con datos donde está la celda activa (hasta una fila vacía, como Excel).
// Con combinadas a lo alto (de varias filas) no se ordena; las de una fila se mueven con ella.
// (cmpText: el mismo orden de texto que el Reporte, más abajo)
// Clave de orden de una celda: [clase, valor] (0 número/fecha, 1 texto, 2 lógico, 3 error; null = vacía)
function sortKey(r, c) {
  const raw = getCell(r, c);
  if (raw === '') return null;
  if (isFormula(raw)) {
    const v = resultAt(r, c);
    if (v instanceof FErr) return [3, v.code];
    if (typeof v === 'number') return [0, v];
    if (typeof v === 'boolean') return [2, v ? 1 : 0];
    if (v == null || v === '') return null;
    return [1, String(v)];
  }
  const n = isNum(raw) ? toNumber(raw) : null; // «00123» queda como texto (como al importar)
  if (n) return [0, n.n];
  const d = toDate(raw);
  if (d && d.date) return [0, dateSerial(d.date)];
  return [1, String(raw).trim()];
}
function sortBy(c, desc) {
  commit();
  if (isRO()) { roNotice(); return; }
  const H = nivelesOf(); const { mr } = lastUsed();
  const R = rect();
  const many = R.r2 > R.r1 && !(R.r1 === 0 && R.r2 >= sheet.rows - 1);
  let r1; let r2;
  if (many) { r1 = Math.max(R.r1, H); r2 = Math.min(R.r2, mr); } else {
    const used = new Set();
    for (const k of Object.keys(sheet.cells)) { const p = parseRef(k); if (p && sheet.cells[k] !== '') used.add(p.r); }
    let at = Math.max(sel.r, H);
    if (!used.has(at)) { at = H; while (at <= mr && !used.has(at)) at++; }
    r1 = at; r2 = at;
    while (r1 - 1 >= H && used.has(r1 - 1)) r1--;
    while (r2 + 1 <= mr && used.has(r2 + 1)) r2++;
  }
  if (r2 - r1 < 1) { snack('No hay filas suficientes para ordenar'); return; }
  const tall = mergesOf().find((M) => M.r2 > M.r1 && M.r2 >= r1 && M.r1 <= r2);
  if (tall) { snack(`No se puede ordenar: ${rangeName(tall)} está combinada en varias filas (separala primero)`); return; }
  const rows = [];
  for (let r = r1; r <= r2; r++) rows.push({ r, k: sortKey(r, c) });
  const sign = desc ? -1 : 1;
  const sorted = rows.slice().sort((a, b) => {
    if (!a.k || !b.k) return !a.k && !b.k ? a.r - b.r : !a.k ? 1 : -1;
    let d = a.k[0] - b.k[0];
    if (!d) d = a.k[0] === 1 || a.k[0] === 3 ? cmpText(a.k[1], b.k[1]) : a.k[1] - b.k[1];
    return d ? d * sign : a.r - b.r;
  });
  const to = new Map(); sorted.forEach((x, i) => { if (x.r !== r1 + i) to.set(x.r, r1 + i); });
  const what = `${colTitle(c)} (${desc ? 'Z → A' : 'A → Z'})`;
  if (!to.size) { snack(`Ya estaba ordenado por ${what}`); return; }
  withUndo(`Ordenado por ${what}`, () => {
    // Las filas que se mueven van a lugares que dejan libres otras que también se mueven (es una permutación)
    const fixedFirst = (obj, fn) => {
      const out = {};
      for (const [k, v] of Object.entries(obj || {})) {
        const p = parseRef(k);
        const nr = p ? to.get(p.r) : undefined;
        if (nr === undefined) out[k] = v; else out[ref(nr, p.c)] = fn ? fn(v, nr - p.r) : v;
      }
      return out;
    };
    sheet.cells = fixedFirst(sheet.cells, (v, dr) => (isFormula(v) ? offsetRefs(v, dr, 0) : v));
    sheet.styles = fixedFirst(sheet.styles);
    if (mergesOf().length) {
      sheet.merges = mergesOf().map((M) => { const nr = to.get(M.r1); return rangeName(nr === undefined ? M : { ...M, r1: nr, r2: nr }); });
    }
  });
  select(r1, c, { scroll: false });
}

function paintSelection() {
  grid.querySelectorAll('.sel, .on, .on-r, .editing, .rng').forEach((el) => el.classList.remove('sel', 'on', 'on-r', 'editing', 'rng', 'e-t', 'e-b', 'e-l', 'e-r'));
  const R = rect();
  const body = grid.tBodies[0];
  const head = grid.tHead?.rows[0];
  const all = (isRange() || multiSel()) && body ? rects() : [];
  for (const R of all) {
    // Solo las filas dibujadas (v0.0.29: con muchas filas no están todas)
    const rows = vRowEls ? [...vRowEls.keys()].filter((r) => r >= R.r1 && r <= R.r2) : null;
    for (let i = rows ? 0 : R.r1; rows ? i < rows.length : i <= Math.min(R.r2, sheet.rows - 1); i++) {
      const r = rows ? rows[i] : i;
      const tr = rowEl(r);
      if (!tr) continue;
      tr.cells[0]?.classList.add('on-r');
      for (let c = R.c1; c <= R.c2; c++) {
        const i = colIdx(c); const el = i >= 0 ? tr.cells[i] : null;
        if (!el) continue;
        el.classList.add('rng');
        // Borde alrededor de todo lo elegido (v0.1.2), para que se vea claro qué está elegido
        if (r === R.r1) el.classList.add('e-t');
        if (r === R.r2 || r + el.rowSpan - 1 >= R.r2) el.classList.add('e-b');
        if (c === R.c1) el.classList.add('e-l');
        if (c === R.c2 || c + el.colSpan - 1 >= R.c2) el.classList.add('e-r');
      }
    }
    for (let c = R.c1; c <= R.c2; c++) headCell(c)?.classList.add('on-r');
  }
  const td = cellEl(sel.r, sel.c);
  if (td) { td.classList.add('sel'); td.classList.toggle('editing', editing && !xr); }
  headCell(sel.c)?.classList.add('on');
  rowEl(sel.r)?.cells[0]?.classList.add('on');
  if (document.activeElement !== nameBox) nameBox.value = multiSel() ? multiName() : isRange() ? rectName(R) : ref(sel.r, sel.c);
  if (!editing) formula.value = getCell(sel.r, sel.c);
  placeFill();
  paintFmtBar(); // cómo está la celda activa (v0.0.34)
  statSoon(); // cálculos al pie (v0.0.35)
}

// Varios rangos (v0.2.2): «A1:B3; D5» en el cuadro de la celda (si es muy largo, el último y cuántos más)
function multiName() {
  const t = rects().map((X) => rectName(X)).join('; ');
  return t.length <= 40 ? t : `${rectName()} (+${extra.length})`;
}
// Lleva una celda (por defecto la activa) a la vista, sin que la tapen los encabezados fijos.
// v0.2.2: v / h = desplazar en vertical / en horizontal. Al agrandar lo elegido con Mayús solo se desplaza en el sentido
// que cambió (con una columna entera elegida, Mayús+← ya no lleva la pantalla a la última fila).
function scrollToSel(t = sel, { v = true, h = true } = {}) {
  if (!v && !h) return;
  if (!(t.r < sheet.rows && t.c < sheet.cols)) return;
  // Fila (v0.0.29) o columna (v0.0.30) sin dibujar (solo en el sentido que se desplaza)
  const needR = v && vw && !vDrawn(t.r); const needC = h && cw && !cDrawn(t.c);
  if (needR || needC) vBring(needR ? t.r : null, needC ? t.c : null);
  // Lo inmovilizado (v0.0.15) siempre se ve: no hace falta desplazar en ese sentido, y tapa lo de abajo/derecha
  const F = frzOf(); const fz = frozenSize(F);
  const headH = grid.tHead.offsetHeight + fz.h;
  const numW = grid.tHead.rows[0].cells[0].offsetWidth + fz.w;
  if (v && t.r >= F.r) {
    const tr = rowEl(t.r);
    if (tr) {
      const top = tr.offsetTop; // tr no se corre con lo fijo
      if (top - headH < wrap.scrollTop) wrap.scrollTop = top - headH;
      else if (top + tr.offsetHeight > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = top + tr.offsetHeight - wrap.clientHeight;
    }
  }
  if (h && t.c >= F.c) {
    const el = cellEl(t.r, t.c) || headCell(t.c);
    if (el) {
      const left = cX(t.c); const w = el.offsetWidth; // el encabezado no se corre con lo fijo
      if (left - numW < wrap.scrollLeft) wrap.scrollLeft = left - numW;
      else if (left + w > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = left + w - wrap.clientWidth;
    }
  }
}

// extend: mueve solo la otra punta del rango (Mayús + flechas, arrastrar); si no, una sola celda.
// add (v0.2.2, Ctrl + clic): lo elegido hasta ahora queda (en «extra») y se empieza otro rango en (r, c).
function select(r, c, { scroll = true, extend = false, add = false, keep = false } = {}) {
  if (editing) commit();
  const was = { r: far.r, c: far.c };
  r = Math.max(0, r); c = Math.max(0, c);
  // Celda tapada por una combinada (v0.0.25): se va a la combinada; con un paso desde la combinada misma (flechas,
  // Enter, Tab), se la saltea en ese sentido
  if (!extend && mergesOf().length) {
    for (let i = 0; i < 8; i++) {
      const M = mergeAt(r, c);
      if (!M || (M.r1 === r && M.c1 === c)) break;
      if (M === mergeAt(sel.r, sel.c) && Math.abs(r - sel.r) <= 1 && Math.abs(c - sel.c) <= 1) {
        if (r > sel.r) r = M.r2 + 1; else if (r < sel.r) r = M.r1 - 1;
        if (c > sel.c) c = M.c2 + 1; else if (c < sel.c) c = M.c1 - 1;
        if (r < 0 || c < 0) { r = M.r1; c = M.c1; break; }
      } else { r = M.r1; c = M.c1; }
    }
  }
  // Ir más allá del final agrega filas/columnas (como en una planilla)
  let grow = false;
  if (r >= sheet.rows) { sheet.rows = r + 1; grow = true; }
  if (c >= sheet.cols) { sheet.cols = c + 1; grow = true; }
  if (grow) { save(); render(); }
  if (add) addExtra(); else if (!extend && !keep) extra = []; // keep: volver a dibujar sin perder los rangos sumados
  if (extend) far = { r, c }; else { sel = { r, c }; far = { r, c }; }
  paintSelection();
  if (scroll) scrollToSel(extend ? far : sel, extend ? { v: r !== was.r, h: c !== was.c } : undefined);
}
// Rango completo (activa arriba a la izquierda), por ejemplo una columna o una fila entera
function selectRect(r1, c1, r2, c2, { add = false } = {}) {
  if (editing) commit();
  if (add) addExtra(); else extra = [];
  sel = { r: r1, c: c1 }; far = { r: Math.min(r2, sheet.rows - 1), c: Math.min(c2, sheet.cols - 1) };
  paintSelection();
}
const selectCol = (c, o) => selectRect(0, c, sheet.rows - 1, c, o);
const selectRow = (r, o) => selectRect(r, 0, r, sheet.cols - 1, o);
const selectAll = () => selectRect(0, 0, sheet.rows - 1, sheet.cols - 1);

// ---------- Edición en la grilla ----------
// Se escribe en la celda misma (cuadro "cell-ed" encima de la celda, 1e-1) o en la barra de fórmula;
// los dos quedan sincronizados. formula.value tiene siempre el texto en edición.
const cellEd = $('cell-ed');
function focusEnd(el) {
  el.focus({ preventScroll: el === cellEd });
  const n = el.value.length;
  try { el.setSelectionRange(n, n); } catch { /* tipo de campo sin selección */ }
}
function placeEditor() {
  const td = cellEl(sel.r, sel.c);
  if (!td) return;
  // v0.1.2: del tamaño de la celda, sin tapar ninguna otra (todo el contenido se ve en la barra de fórmula, que crece)
  // (Sin barra de fórmula a la vista, como antes: más ancho y crece con los renglones)
  const w = formulaHidden() ? Math.max(td.offsetWidth, Math.min(180, wrap.clientWidth - 60)) : td.offsetWidth;
  cellEd.classList.toggle('libre', formulaHidden());
  // Por la posición en pantalla (no offsetTop/offsetLeft): así también va bien en una celda inmovilizada (v0.0.15)
  const b = wrap.getBoundingClientRect(); const q = td.getBoundingClientRect();
  cellEd.style.left = `${q.left - b.left - wrap.clientLeft + wrap.scrollLeft}px`;
  cellEd.style.top = `${q.top - b.top - wrap.clientTop + wrap.scrollTop}px`;
  cellEd.style.width = `${w}px`;
  const h0 = Math.max(td.offsetHeight, Math.round(28 * Math.min(1, zg)));
  cellEd.dataset.h0 = String(h0);
  cellEd.style.height = `${h0}px`;
  fitCellEd();
  const st = sheet.styles[ref(sel.r, sel.c)];
  const ha = st && H_ALIGN[st.ha];
  cellEd.style.textAlign = ha === 'center' || ha === 'right' ? ha : td.classList.contains('num') && !cellEd.value ? 'right' : 'left';
  paintEdActs();
}
function startEdit(initial, where = 'cell') {
  if (isRO()) { roNotice(); return; }
  if (!editing) { editing = true; original = getCell(sel.r, sel.c); formula.value = original; }
  if (typeof initial === 'string') { formula.value = initial; liveUpdate(); }
  cellEd.value = formula.value;
  setEnterHint();
  paintSelection();
  if (where === 'cell') {
    scrollToSel();
    cellEd.hidden = false;
    placeEditor();
    focusEnd(cellEd);
  } else focusEnd(formula);
  fitFormula();
  paintEdActs();
}
function liveUpdate() {
  if (xr) { acSoon(); paintXr(); return; } // eligiendo en otra hoja (v0.2.5): la celda de acá no es la que se escribe
  const td = cellEl(sel.r, sel.c);
  if (td) { td.textContent = formula.value; td.classList.toggle('num', isNum(formula.value)); td.classList.toggle('ml', isMl(formula.value)); td.classList.remove('err'); }
  acSoon(); // asistente de fórmulas (v0.0.34)
}
// ---------- Salto de línea dentro de la celda (v0.0.33) ----------
// Celular o tablet (teclado de la pantalla): Enter = salto de línea (en una fórmula, Enter sigue confirmando).
// PC (teclado físico): Enter confirma y baja; Alt+Enter = salto de línea, como Excel y Google Sheets.
// La celda muestra los renglones siempre (como Google Sheets); al .xlsx va con «Ajustar texto» para que Excel también.
const coarseMq = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
const touchKb = () => (coarseMq && coarseMq.media !== 'not all' ? coarseMq.matches : isTouch);
const isMl = (v) => typeof v === 'string' && v.indexOf('\n') >= 0 && !isFormula(v);
const nlPc = (e) => e.key === 'Enter' && e.altKey && !e.ctrlKey && !e.metaKey;
const nlTouch = (e, el) => e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && touchKb() && !isFormula(el.value);
function insertNl(el) {
  const v = el.value; const a = el.selectionStart ?? v.length; const z = el.selectionEnd ?? a;
  el.value = `${v.slice(0, a)}\n${v.slice(z)}`;
  try { el.setSelectionRange(a + 1, a + 1); } catch { /* nada */ }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
// La tecla Enter del teclado de la pantalla dice «salto» o «listo» según lo que se escribe
function setEnterHint() {
  const h = touchKb() && !isFormula(formula.value) ? 'enter' : 'done';
  if (cellEd.getAttribute('enterkeyhint') !== h) cellEd.setAttribute('enterkeyhint', h);
  if (formula.getAttribute('enterkeyhint') !== h) formula.setAttribute('enterkeyhint', h);
}
// El cuadro de la celda crece con los renglones; la barra de fórmula muestra hasta 4 mientras se escribe en ella
// v0.1.2: el cuadro de la celda ya no crece (no tapa otras celdas: se puede tocar la de al lado para la fórmula); mientras
// se edita, la barra de fórmula muestra todo, ajustado al ancho y con renglones, hasta un tercio de la pantalla
function fitCellEd() {
  if (cellEd.hidden) return;
  const h0 = +cellEd.dataset.h0 || 0;
  cellEd.style.height = `${h0}px`;
  if (formulaHidden() && cellEd.scrollHeight > cellEd.clientHeight + 1) cellEd.style.height = `${Math.min(cellEd.scrollHeight + (cellEd.offsetHeight - cellEd.clientHeight), Math.max(h0, wrap.clientHeight - 8))}px`;
  fitFormula();
}
let fxH = 0;
function fitFormula() {
  const exp = editing && !formulaHidden();
  formula.classList.toggle('exp', exp);
  if (!exp) {
    if (formula.rows !== 1) formula.rows = 1;
    if (formula.style.height) { formula.style.height = ''; formula.style.overflowY = ''; }
    fxH = 0;
    return;
  }
  formula.rows = 1; formula.style.height = 'auto';
  const extra = formula.offsetHeight - formula.clientHeight;
  const max = Math.max(64, Math.round(window.innerHeight * 0.33));
  const want = formula.scrollHeight + extra;
  const h = Math.min(want, max);
  formula.style.height = `${h}px`;
  formula.style.overflowY = want > max ? 'auto' : 'hidden';
  if (h !== fxH) { const grew = h > fxH; fxH = h; if (grew && !cellEd.hidden) requestAnimationFrame(() => { if (editing && !cellEd.hidden) scrollToSel(); }); }
}
function hideEditor() { clearPoint(); acHide(); partOff(); if (!cellEd.hidden) { cellEd.hidden = true; cellEd.value = ''; } setTimeout(fitFormula, 0); paintEdActs(); }
// ---------- Confirmar lo escrito con ✓ (v0.2.4) ----------
// Una celda que ya tenía algo y cambió se guarda solo con ✓ (o Enter/Tab del teclado de la PC). Salir de otra forma
// (tocar fuera, otra celda, un botón) no guarda: pregunta Confirmar o Cancelar. Una celda vacía se guarda como antes.
// commit(): 'force' = guardar sin preguntar (✓, Enter, Ctrl+S, formato de una parte); 'soft' = si haría falta preguntar,
// no hace nada y la edición sigue (al salir de la app, sincronizar, pellizcar); sin modo = pregunta si hace falta.
const edTyped = () => (isFormula(formula.value) ? formula.value : formula.value.replace(/\n+$/, ''));
const edGuard = () => editing && !xr && original !== '' && edTyped() !== original;
const edActs = $('ed-acts');
function paintEdActs() {
  if (!edActs) return;
  const on = editing && !!sheet && view === 'tabla';
  edActs.hidden = !on;
  if (!on) return;
  // Con la barra de fórmula a la vista, los botones van en ella; si no, al lado del cuadro de la celda
  if (formulaHidden() && !cellEd.hidden) {
    if (edActs.parentElement !== wrap) wrap.appendChild(edActs);
    edActs.classList.add('flota');
    const l = parseFloat(cellEd.style.left) || 0; const t = parseFloat(cellEd.style.top) || 0;
    const w = cellEd.offsetWidth; const aw = edActs.offsetWidth || 84;
    const roomR = l + w + aw + 4 <= wrap.scrollLeft + wrap.clientWidth;
    edActs.style.left = `${roomR ? l + w + 2 : Math.max(wrap.scrollLeft, l - aw - 2)}px`;
    edActs.style.top = `${t}px`;
  } else {
    const fb = $('formula-bar');
    if (edActs.parentElement !== fb) fb.appendChild(edActs);
    edActs.classList.remove('flota'); edActs.style.left = ''; edActs.style.top = '';
  }
}
let edAsking = null;
function edAsk() {
  const p = { sh: sheet, hk: hkey(), r: sel.r, c: sel.c, v: edTyped(), old: original };
  cancel(); // lo de la celda vuelve a como estaba mientras se decide
  edAsking = p;
  const corto = (s) => { const x = String(s).replace(/\n/g, ' ⏎ '); return x.length > 60 ? `${x.slice(0, 60)}…` : x; };
  const show = () => ask({
    title: `¿Guardar el cambio en ${ref(p.r, p.c)}?`,
    text: `Antes: «${corto(p.old)}». Ahora: «${corto(p.v) || '(vacía)'}». Para guardar sin esta pregunta, tocá ✓ (en la PC, Enter).`,
    ok: 'Confirmar', cancel: 'Cancelar',
  }).then((ok) => {
    // Otra ventana tapó esta (por ejemplo, la de la acción que se tocó): se vuelve a preguntar cuando se cierre
    if (ok === undefined && !$('dialog').hidden) { const wait = () => { if ($('dialog').hidden) show(); else setTimeout(wait, 250); }; setTimeout(wait, 250); return; }
    edAsking = null;
    if (ok) edApply(p); else snack(`Cambio en ${ref(p.r, p.c)} descartado`);
  });
  show();
}
function edApply(p) {
  if (!sheet || sheet !== p.sh || hkey() !== p.hk) { snack(`No se guardó: ya no está abierta la hoja de ${ref(p.r, p.c)}`); return; }
  if (isRO()) { roNotice(); return; }
  if (p.v === getCell(p.r, p.c)) return;
  histRecord(); setCell(p.r, p.c, p.v); histRecord();
  if (view === 'tabla') { paintCell(p.r, p.c); repaintFormulas(); cfAfterEdit(); paintSelection(); } else refresh();
  const v = isFormula(p.v) ? resultAt(p.r, p.c) : null;
  snack(v instanceof FErr ? `${v.code} ${v.msg || 'en la fórmula'}` : `Guardado en ${ref(p.r, p.c)}`);
}
function commit(mode) {
  if (!editing) return true;
  // Eligiendo una referencia en otra hoja o planilla (v0.2.5): ✓/Enter guarda en la celda de origen (y vuelve); otra
  // acción cualquiera deja de elegir (la fórmula queda sin guardar, con «Retomar» en el aviso)
  if (xr) { if (mode === 'soft') return false; if (mode === 'force') xrDone('save'); else xrAbandon(); return true; }
  if (mode !== 'force' && edGuard()) {
    if (mode === 'soft') return false;
    edAsk();
    return false;
  }
  editing = false;
  hideEditor();
  // Renglones vacíos al final (Enter del celular antes de tocar otra celda, v0.0.34): no quedan en la celda, así un
  // número sigue siendo número y las fórmulas que lo usan lo calculan bien
  const typed = isFormula(formula.value) ? formula.value : formula.value.replace(/\n+$/, '');
  // Sin cambios no se guarda (no cambia la fecha ni cuenta como cambio para la nube, v0.0.10)
  const changed = typed !== original || typed !== getCell(sel.r, sel.c);
  if (changed) { histRecord(); setCell(sel.r, sel.c, typed); histRecord(); } // cada celda, un paso
  paintCell(sel.r, sel.c);
  if (changed) repaintFormulas(); // las fórmulas que dependen de la celda (de la hoja que se ve) muestran el resultado nuevo
  if (changed) cfAfterEdit(); // v0.2.3: el formato condicional que cambió con el valor nuevo
  paintSelection();
  // Fórmula con error: el aviso dice qué pasa (v0.0.18)
  if (changed && isFormula(typed)) {
    const v = resultAt(sel.r, sel.c);
    if (v instanceof FErr) snack(`${v.code} ${v.msg || 'en la fórmula'}`);
  }
  return true;
}
function cancel() {
  if (!editing) return;
  if (xr) { xrDone('cancel'); return; } // v0.2.5
  editing = false;
  hideEditor();
  formula.value = original;
  paintCell(sel.r, sel.c);
  paintSelection();
}

let ignoreClick = 0; // después de arrastrar (rango o ancho), el clic que sigue no cuenta
grid.addEventListener('click', (e) => {
  if (Date.now() < ignoreClick || e.target.closest('.rz')) return;
  if (xr) { xrHint(); return; } // v0.2.5: eligiendo una referencia, tocar no cambia la celda elegida
  const td = e.target.closest('td[data-r]');
  if (td) {
    const r = +td.dataset.r; const c = +td.dataset.c;
    if (brush && !e.shiftKey) { select(r, c, { scroll: false }); brushApply(); return; } // Copiar formato (v0.0.34)
    if (e.shiftKey) { select(r, c, { scroll: false, extend: true }); return; }
    // Ctrl + clic (v0.2.2): lo elegido queda y se suma esta celda (Ctrl + Mayús + clic agranda el último rango)
    // v0.3.3: Ctrl + clic sobre una celda ya elegida la saca de la selección
    if ((e.ctrlKey || e.metaKey) && !(editing && isFormula(formula.value))) {
      if (!unselect(mergeAt(r, c) || { r1: r, r2: r, c1: c, c2: c })) select(r, c, { scroll: false, add: true });
      wrap.focus({ preventScroll: true }); return;
    }
    const same = r === sel.r && c === sel.c && !editing && !isRange();
    select(r, c, { scroll: false });
    if (same) startEdit(); // segundo toque en la misma celda: escribir en la celda
    else if (!isTouch) wrap.focus({ preventScroll: true });
    return;
  }
  const th = e.target.closest('th');
  if (!th) return;
  // Tocar el encabezado elige la columna o la fila entera; la esquina, toda la planilla
  const add = (e.ctrlKey || e.metaKey) ? { add: true } : undefined; // Ctrl + clic: se suma la columna o la fila (v0.2.2)
  // v0.3.3: Ctrl + clic en el encabezado de una columna o fila ya elegida entera la saca
  const unB = !add || th.classList.contains('corner') ? null : th.dataset.c != null ? { r1: 0, r2: sheet.rows - 1, c1: +th.dataset.c, c2: +th.dataset.c } : th.dataset.r != null ? { r1: +th.dataset.r, r2: +th.dataset.r, c1: 0, c2: sheet.cols - 1 } : null;
  if (unB && unselect(unB)) { if (!isTouch) wrap.focus({ preventScroll: true }); return; }
  if (th.classList.contains('corner')) selectAll();
  else if (th.dataset.c != null) { if (e.shiftKey && !add && far.r >= sheet.rows - 1 && sel.r === 0) { far = { r: far.r, c: +th.dataset.c }; paintSelection(); } else selectCol(+th.dataset.c, add); } else if (th.dataset.r != null) { if (e.shiftKey && !add && far.c >= sheet.cols - 1 && sel.c === 0) { far = { r: +th.dataset.r, c: far.c }; paintSelection(); } else selectRow(+th.dataset.r, add); }
  if (!isTouch) wrap.focus({ preventScroll: true });
});
// Escribiendo en una celda inmovilizada, el cuadro la sigue al desplazar (v0.0.15)
wrap.addEventListener('scroll', () => { if (frzOf().r || frzOf().c) { if (editing && !cellEd.hidden) placeEditor(); placeFill(); } }, { passive: true });
grid.addEventListener('dblclick', (e) => { if (Date.now() < ignoreClick) return; if (e.target.closest('td[data-r]') && !editing) startEdit(); }); // v0.2.6: no después de tocar el borde para mover
// Menú de celda: mantener apretado (celular) o clic derecho (PC), sobre una celda o un encabezado
let menuAt = 0;
grid.addEventListener('contextmenu', (e) => {
  const cell = e.target.closest('td[data-r], th');
  if (!cell) return;
  e.preventDefault();
  if (xr) return; // v0.2.5
  if (pt || drag || rz || e.target.closest('.rz')) return; // arrastrando (o armando una fórmula): no hay menú
  if (brush) return; // Copiar formato en curso (v0.0.34): mantener apretado elige el rango de destino
  if (cell.classList.contains('corner') || cell.classList.contains('vsc')) return;
  menuAt = Date.now();
  const isTh = cell.tagName === 'TH';
  const r = cell.dataset.r != null ? +cell.dataset.r : sel.r;
  const c = cell.dataset.c != null ? +cell.dataset.c : sel.c;
  const R = rect();
  // Dentro del rango elegido, el menú actúa sobre el rango; si no, sobre lo tocado
  if (isTh && cell.dataset.c != null) { if (!(R.c1 <= c && c <= R.c2 && R.r1 === 0 && R.r2 === sheet.rows - 1)) selectCol(c); } else if (isTh) { if (!(R.r1 <= r && r <= R.r2 && R.c1 === 0 && R.c2 === sheet.cols - 1)) selectRow(r); } else if (!inRect(r, c, R)) select(r, c, { scroll: false });
  openCellMenu(isTh ? (cell.dataset.r != null ? 'fila' : 'columna') : 'celda');
});
let isTouch = false;
window.addEventListener('touchstart', () => { isTouch = true; }, { passive: true, once: true });

// Teclas compartidas por la barra de fórmula y el cuadro de la celda
function editKeys(e) {
  if (acKey(e)) return; // lista del asistente de fórmulas abierta (v0.0.34)
  if (nlPc(e)) { e.preventDefault(); insertNl(e.target); return; }
  if (nlTouch(e, e.target)) return; // el salto lo pone el cuadro de texto (y el evento input lo copia)
  if (xr && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); xrDone('save'); return; } // v0.2.5
  if (e.key === 'Enter') {
    e.preventDefault(); commit('force'); select(sel.r + 1, sel.c);
    if (isTouch) startEdit(undefined, e.target === formula ? 'formula' : 'cell'); else wrap.focus({ preventScroll: true });
  } else if (e.key === 'Tab') { e.preventDefault(); commit('force'); select(sel.r, sel.c + (e.shiftKey ? -1 : 1)); wrap.focus({ preventScroll: true }); } else if (e.key === 'Escape') { e.preventDefault(); cancel(); wrap.focus({ preventScroll: true }); }
}
// Al salir de los dos campos (no al pasar de uno al otro) se guarda
const editBlur = () => setTimeout(() => {
  const a = document.activeElement;
  if (fxHold) return; // eligiendo una función de la lista «fx»: la edición sigue
  if (xr || xrHold) return; // v0.2.5: eligiendo (o por elegir) una referencia en otra hoja o planilla
  if (editing && a !== formula && a !== cellEd) commit();
}, 0);
formula.addEventListener('focus', () => {
  if (xr) { paintEdActs(); return; } // v0.2.5
  if (isRO()) { roNotice(); return; }
  if (!editing) { editing = true; original = getCell(sel.r, sel.c); formula.value = original; paintSelection(); }
  paintEdActs();
});
formula.addEventListener('input', () => { if (!cellEd.hidden) { cellEd.value = formula.value; fitCellEd(); } liveUpdate(); fitFormula(); setEnterHint(); });
formula.addEventListener('focus', fitFormula);
formula.addEventListener('blur', () => setTimeout(fitFormula, 0));
formula.addEventListener('keydown', editKeys);
formula.addEventListener('blur', editBlur);
cellEd.addEventListener('input', () => { formula.value = cellEd.value; liveUpdate(); fitCellEd(); setEnterHint(); });
cellEd.addEventListener('keydown', editKeys);
cellEd.addEventListener('blur', editBlur);
// ✓ y ✕ (v0.2.4): no le sacan el foco al campo (no se cierra el teclado antes de tiempo)
edActs.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
$('ed-ok').addEventListener('click', () => { if (!editing) return; commit('force'); if (!isTouch) wrap.focus({ preventScroll: true }); else { formula.blur(); cellEd.blur(); } });
$('ed-no').addEventListener('click', () => { if (!editing) return; cancel(); if (!isTouch) wrap.focus({ preventScroll: true }); else { formula.blur(); cellEd.blur(); } });

// ---------- Tocar celdas para armar la fórmula (paso 4b-2, v0.0.23) ----------
// Escribiendo una fórmula, si lo último es «=», «(», «;», un operador o «:», tocar una celda (o arrastrar: rango) mete
// su referencia donde está el cursor, sin cerrar la edición; tocar otra enseguida reemplaza la que se acaba de meter
// (como Excel y Google Sheets). Celular: tocar = celda; mantener un instante y arrastrar = rango. PC: clic o arrastrar.
const POINT_AFTER = /[=(;,+\-*/^&<>:]$/;
let lastPoint = null; // { el, start, end, txt }: lo último metido (para reemplazarlo)
let pt = null; // toque o arrastre en curso: { a: { r, c }, mouse?, sx, sy, armedAt, active, timer }
// v0.2.5: eligiendo en otra hoja o planilla, el campo es siempre la barra de fórmula (aunque no tenga el foco: en el
// celular, así el teclado queda cerrado y se ve más de la hoja)
const pointField = () => { const a = document.activeElement; return editing && (xr || a === formula || a === cellEd) ? (xr ? formula : a) : null; };
function canPoint() {
  if (!editing || (xr ? myRole(xr.fid) === 'view' : isRO())) return false;
  const el = pointField();
  if (!el) return false;
  const v = el.value; const at = el.selectionStart ?? v.length;
  if (v[0] !== '=' || el.selectionEnd !== at) return false;
  if (lastPoint && lastPoint.el === el && lastPoint.end === at && v.slice(lastPoint.start, lastPoint.end) === lastPoint.txt) return true;
  const before = v.slice(0, at);
  if ((before.match(/"/g) || []).length % 2) return false; // dentro de un texto entre comillas
  return POINT_AFTER.test(before.replace(/\s+$/, ''));
}
const pointable = (td) => !!td && (!!xr || !(+td.dataset.r === sel.r && +td.dataset.c === sel.c)) && canPoint();
function paintPoint(R) {
  grid.querySelectorAll('td.pt').forEach((x) => x.classList.remove('pt'));
  if (!R) return;
  for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) cellEl(r, c)?.classList.add('pt');
}
function clearPoint() { lastPoint = null; if (pt && pt.timer) clearTimeout(pt.timer); pt = null; paintPoint(null); }
function pointSet(a, b) {
  const el = pointField();
  if (!el) return;
  const R = { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
  const txt = (xr ? xrPrefix() : '') + rectName(R); // v0.2.5: Hoja2!A1 o '[Planilla]Hoja1'!A1
  let v = el.value; let start; let end;
  const at = el.selectionStart ?? v.length;
  if (lastPoint && lastPoint.el === el && lastPoint.end === at && v.slice(lastPoint.start, lastPoint.end) === lastPoint.txt) { start = lastPoint.start; end = lastPoint.end; } else { start = at; end = at; }
  if (lastPoint && lastPoint.txt === txt && start === lastPoint.start) { paintPoint(R); return; }
  v = v.slice(0, start) + txt + v.slice(end);
  el.value = v; formula.value = v;
  if (!cellEd.hidden) cellEd.value = v;
  const pos = start + txt.length;
  try { el.setSelectionRange(pos, pos); } catch { /* nada */ }
  lastPoint = { el, start, end: pos, txt };
  liveUpdate();
  paintPoint(R);
}
function ptEnd() { if (pt && pt.timer) clearTimeout(pt.timer); pt = null; ignoreClick = Date.now() + 300; }
// Consejo una vez: al empezar una fórmula
const TIP_POINT = 'planillas-tip-tocar';
function tipPoint() {
  if (formula.value !== '=') return;
  try { if (localStorage.getItem(TIP_POINT)) return; localStorage.setItem(TIP_POINT, '1'); } catch { return; }
  snack(isTouch ? 'Tocá una celda para meterla en la fórmula (mantené y arrastrá para un rango)' : 'Hacé clic en una celda para meterla en la fórmula (arrastrá para un rango)');
}
formula.addEventListener('input', tipPoint);
cellEd.addEventListener('input', tipPoint);

// ---------- Referencia a otra hoja u otra planilla al armar una fórmula (v0.2.5) ----------
// Escribiendo una fórmula, en un lugar donde va una referencia (después de «=», «(», «;», un operador…), tocar otra
// pestaña de hoja (abajo) u otra planilla de la tira (arriba) no cierra la edición: se pasa a esa hoja en «modo
// referencia» (xr) y la celda o el rango que se toque ahí entra en la fórmula como Hoja2!A1 o '[Planilla]Hoja1'!A1 (como
// Excel). Una franja arriba de la hoja lo acompaña: para qué celda se elige, la fórmula con lo recién metido resaltado y
// los botones Volver (seguir escribiendo en la celda de origen), ✕ (cancelar) y ✓ (guardar en la celda de origen; en la
// PC también Enter). La pestaña de origen queda marcada con una raya punteada. Se puede pasar a otra hoja u otra
// planilla y elegir ahí (lo último metido se reemplaza, como al tocar otra celda); tocar la pestaña de origen = Volver.
// Mientras tanto la edición vive en la barra de fórmula (editing = true, sin el cuadro de la celda) y la hoja que se ve
// no se toca. Cualquier otra acción (menús, vistas, buscar una celda…) deja de elegir: la fórmula queda sin guardar y
// el aviso ofrece «Retomar».
let xr = null; // { fid, fname, ha, hname, r, c, orig, v, at, lp }
let xrSnap = null; // la fórmula al apoyar el dedo o el mouse en una pestaña (el campo puede perder el foco antes del clic)
let xrHold = false; let xrHoldT = 0; let xrBusy = false;
const xrBar = document.createElement('div');
xrBar.className = 'xr-bar'; xrBar.id = 'xr-bar'; xrBar.hidden = true; xrBar.setAttribute('role', 'status');
$('formula-bar').before(xrBar);
const xrWhere = (x) => `${x.hname ? `«${x.hname}» ` : ''}${ref(x.r, x.c)}`;
// Lo que va antes de la celda: la hoja (misma planilla) o la planilla y la hoja
const xrPrefix = () => (sheet.id === xr.fid ? quoteSheet(hojaName(), 'es') : quoteFileSheet(sheet.name, hojaName()));
function xrKeep() {
  if (!xr) return;
  xr.v = formula.value;
  xr.at = formula.selectionStart ?? formula.value.length;
  xr.lp = lastPoint && lastPoint.el === formula ? { start: lastPoint.start, end: lastPoint.end, txt: lastPoint.txt } : null;
}
function paintXr() {
  document.body.classList.toggle('xr-on', !!xr);
  if (!xr) { xrBar.hidden = true; xrBar.innerHTML = ''; return; }
  const v = formula.value;
  const lp = lastPoint && lastPoint.el === formula && v.slice(lastPoint.start, lastPoint.end) === lastPoint.txt ? lastPoint : null;
  const f = lp ? `${esc(v.slice(0, lp.start))}<mark>${esc(lp.txt)}</mark>${esc(v.slice(lp.end))}` : esc(v);
  const otra = sheet.id !== xr.fid;
  xrBar.hidden = false;
  xrBar.innerHTML = `<div class="xr-t"><b>Referencia para ${esc(xrWhere(xr))}</b>${otra ? ` <span class="xr-p">de «${esc(xr.fname)}»</span>` : ''}`
    + `<span class="xr-h">${canPoint() ? `Tocá una celda de «${esc(hojaName())}»${otra ? ` («${esc(sheet.name)}»)` : ''} (${isTouch ? 'mantené y arrastrá' : 'arrastrá'} para un rango)` : 'Para meter otra celda, escribí antes un operador o «;»'}</span></div>`
    + `<div class="xr-f" title="La fórmula que se está armando">${f}</div>`
    + '<div class="xr-b"><button type="button" class="text-btn" data-x="edit" title="Volver a la celda de origen y seguir escribiendo">⮐ Volver</button>'
    + '<button type="button" class="ed-btn ed-no" data-x="cancel" aria-label="Cancelar la fórmula (Esc)" title="Cancelar (Esc)">✕</button>'
    + '<button type="button" class="ed-btn ed-ok" data-x="save" aria-label="Guardar la fórmula en la celda de origen" title="Guardar en la celda de origen (Enter)">✓</button></div>';
}
xrBar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // no saca el foco
xrBar.addEventListener('click', (e) => { const b = e.target.closest('button[data-x]'); if (b && xr) xrDone(b.dataset.x); });
function xrHint() { if (xr && !canPoint()) snack('Para meter otra celda en la fórmula, escribí antes un operador (+, -, *, /) o «;». O tocá ⮐ Volver.'); }
// Al apoyar el dedo o el mouse en una pestaña: se anota la fórmula (y la edición no se cierra hasta el clic)
function xrArm(e) {
  if (!e.target.closest || !e.target.closest('button') || !editing) return;
  if (xr) { xrKeep(); return; }
  const el = pointField();
  if (!el) return;
  xrSnap = { ok: canPoint(), v: el.value, at: el.selectionStart ?? el.value.length, t: Date.now() };
  if (!xrSnap.ok) { xrSnap = null; return; }
  xrHold = true; clearTimeout(xrHoldT);
  xrHoldT = setTimeout(xrRelease, 1500);
}
// No hubo clic (por ejemplo, se deslizó la tira): lo de siempre al salir del campo
function xrRelease() {
  clearTimeout(xrHoldT); xrHold = false; xrSnap = null;
  const a = document.activeElement;
  if (editing && !xr && !xrBusy && a !== formula && a !== cellEd) commit();
}
for (const bar of [$('hojabar'), $('filebar')]) {
  if (!bar) continue;
  bar.addEventListener('pointerdown', xrArm, true);
  bar.addEventListener('touchstart', xrArm, { passive: true, capture: true });
}
const xrArmed = () => !!xr || (!!xrSnap && editing && Date.now() - xrSnap.t < 2500);
// Clic en una pestaña de hoja: true si lo tomó el modo referencia
function xrHojaTab(b) {
  if (!xrArmed()) return false;
  let h = b.dataset.h || null;
  if (b.dataset.act === 'prev' || b.dataset.act === 'next') {
    const list = hojasOf(sheet); const i = list.findIndex((x) => x.id === sheet.ha) + (b.dataset.act === 'next' ? 1 : -1);
    h = i >= 0 && i < list.length ? list[i].id : null;
    if (!h) return true;
  } else if (b.dataset.act) { if (xr) { snack('Estás eligiendo una referencia: tocá ✓, ✕ o ⮐ Volver primero'); return true; } return false; }
  if (!h) return false;
  if (!xr) { if (h === sheet.ha) return false; xrStart({ h }); return true; }
  if (sheet.id === xr.fid && h === xr.ha) { xrDone('edit'); return true; }
  if (h !== sheet.ha) xrGo({ h });
  return true;
}
// Clic en la tira de planillas
async function xrFileTab(b) {
  if (!xrArmed()) return false;
  let id = b.dataset.id || null;
  if (b.dataset.act === 'prev' || b.dataset.act === 'next') {
    const seq = fileSeq().filter((x) => x !== '#idx'); const i = seq.indexOf(sheet.id) + (b.dataset.act === 'next' ? 1 : -1);
    id = i >= 0 && i < seq.length ? seq[i] : null;
    if (!id) return true;
  } else if (b.dataset.act) { if (xr) { snack('Estás eligiendo una referencia: tocá ✓, ✕ o ⮐ Volver primero'); return true; } return false; }
  if (!id) return false;
  if (!xr) { if (id === sheet.id) return false; if (flFiles.get(id) && flFiles.get(id).g) { snack('Las hojas de Google todavía no se pueden usar en fórmulas de otra planilla'); return false; } await xrStart({ f: id }); return true; }
  if (id === xr.fid) { await xrDone('edit'); return true; }
  if (id !== sheet.id) await xrGo({ f: id });
  return true;
}
// Pasar a la hoja o planilla «go» sin cerrar la fórmula ({ h }: hoja de la planilla que se ve; { f }: otra planilla)
async function xrNav(go) {
  if (go.h) { goHoja(go.h); return true; }
  const f = await getFile(go.f);
  if (!f) { flFiles.delete(go.f); paintFileBar(); snack('Esa planilla ya no está en este dispositivo'); return false; }
  xfKeepOpen();
  closeMenu();
  await openFile(f);
  return true;
}
// La planilla que se deja de ver queda leída para las fórmulas que la usan (sin esperar a leerla de nuevo)
function xfKeepOpen() { if (sheet) { xfData.set(sheet.id, toStored(JSON.parse(JSON.stringify(sheet)))); calcGen++; } }
async function xrStart(go) {
  const s = xrSnap; clearTimeout(xrHoldT); xrHold = false; xrSnap = null;
  if (!s || !editing || xrBusy) return;
  xrBusy = true;
  try {
    const x = { fid: sheet.id, fname: sheet.name, ha: sheet.ha || H0, hname: sheet.hojas || multiOn() ? hojaName() : '', r: sel.r, c: sel.c, orig: original, v: s.v, at: s.at, lp: null };
    cancel(); // la celda de origen queda como estaba mientras se elige (nada se guarda)
    xr = x;
    if (!(await xrNav(go))) { xrBusy = false; await xrDone('edit'); return; }
    xrEnter();
  } finally { xrBusy = false; }
}
async function xrGo(go) {
  if (!xr || xrBusy) return;
  xrBusy = true;
  try {
    xrKeep();
    editing = false; hideEditor();
    if (await xrNav(go)) xrEnter(); else { xrBusy = false; await xrDone('edit'); }
  } finally { xrBusy = false; }
}
// Ya en la hoja de destino: la barra de fórmula sigue con la fórmula, lista para tocar una celda
function xrEnter() {
  if (!xr || !sheet) return;
  if (view !== 'tabla') { view = 'tabla'; applyView(); } // solo para elegir: la vista guardada de la planilla no cambia
  acHide(); // la lista de funciones taparía las celdas para tocar
  editing = true; original = xr.orig;
  formula.value = xr.v;
  if (!cellEd.hidden) { cellEd.hidden = true; cellEd.value = ''; }
  const at = Math.min(xr.at, xr.v.length);
  try { formula.setSelectionRange(at, at); } catch { /* nada */ }
  lastPoint = xr.lp && formula.value.slice(xr.lp.start, xr.lp.end) === xr.lp.txt ? { el: formula, ...xr.lp } : null;
  if (!isTouch && !formulaHidden()) { formula.focus({ preventScroll: true }); try { formula.setSelectionRange(at, at); } catch { /* nada */ } }
  paintSelection(); fitFormula(); paintEdActs(); paintXr();
  paintHojas(); paintFileBar();
}
// Fin: 'save' = guardar en la celda de origen; 'edit' = volver a ella y seguir escribiendo; 'cancel' = volver sin cambios
async function xrDone(mode, keep = true) {
  if (!xr || xrBusy) return;
  xrBusy = true;
  try {
    if (keep) xrKeep(); // (al retomar, la fórmula es la que se anotó al dejar de elegir)
    const x = xr;
    editing = false; hideEditor();
    xr = null; paintXr();
    if (sheet.id !== x.fid) {
      xfKeepOpen();
      const f = await getFile(x.fid);
      if (!f) { snack(`No se encontró la planilla «${x.fname}»: la fórmula no se guardó`); paintFileBar(); return; }
      closeMenu();
      await openFile(f);
    }
    if ((sheet.ha || H0) !== x.ha && hojasOf(sheet).some((h) => h.id === x.ha)) goHoja(x.ha);
    if ((sheet.ha || H0) !== x.ha) { snack('La hoja de origen ya no está: la fórmula no se guardó'); return; }
    if (view !== 'tabla') setView('tabla');
    select(Math.min(x.r, sheet.rows - 1), Math.min(x.c, sheet.cols - 1));
    paintHojas(); paintFileBar();
    if (mode === 'cancel') { snack(`Fórmula cancelada: ${ref(x.r, x.c)} no cambió`); return; }
    if (isRO()) { roNotice(); return; }
    editing = true; original = x.orig; formula.value = x.v;
    if (mode === 'save') { commit('force'); if (!isTouch) wrap.focus({ preventScroll: true }); return; }
    startEdit(undefined, isTouch ? 'cell' : 'formula');
    const el = cellEd.hidden ? formula : cellEd; const at = Math.min(x.at, x.v.length);
    try { el.setSelectionRange(at, at); } catch { /* nada */ }
    if (x.lp && x.v.slice(x.lp.start, x.lp.end) === x.lp.txt) lastPoint = { el, ...x.lp };
    liveUpdate();
  } finally { xrBusy = false; }
}
// Otra acción en medio: se deja de elegir (la fórmula no se guarda) y el aviso permite retomarla
function xrAbandon() {
  if (!xr) return;
  xrKeep();
  const x = xr;
  editing = false; xr = null; hideEditor(); paintXr();
  formula.value = getCell(sel.r, sel.c);
  paintSelection(); paintHojas(); paintFileBar();
  snack(`La fórmula de ${xrWhere(x)} quedó sin guardar`, 'Retomar', () => { if (!xr && !editing) { xr = x; xrDone('edit', false); } });
}

nameBox.addEventListener('focus', () => nameBox.select());
nameBox.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  // Una celda (B12) o un rango (A1:C5)
  const [a, b] = nameBox.value.trim().split(':');
  const p = parseRef(a || ''); const q = b ? parseRef(b) : p;
  if (!p || !q) { snack('Referencia no válida (ej.: B12 o A1:C5)'); return; }
  if (Math.max(p.r, q.r) > 9999 || Math.max(p.c, q.c) > 701) { snack('Fuera del tamaño permitido'); return; }
  nameBox.blur();
  select(p.r, p.c);
  if (b) select(q.r, q.c, { extend: true });
});
nameBox.addEventListener('blur', () => { nameBox.value = isRange() ? rectName() : ref(sel.r, sel.c); });

// Teclado físico (PC o tablet con teclado): flechas (con Mayús, rango), Enter/F2 para editar, Supr para borrar,
// Ctrl+A para elegir todo; escribir reemplaza. Copiar/cortar/pegar: eventos copy/cut/paste (más abajo).
wrap.addEventListener('keydown', (e) => {
  if (editing || e.target !== wrap) return;
  if (brush && e.key === 'Escape') { e.preventDefault(); brushStop(true); return; }
  if (brush && e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); brushApply(); return; }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAll(); return; }
  // Ctrl+Mayús+L / E / R: alinear a la izquierda, al centro o a la derecha (como Google Sheets; v0.0.15)
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey) {
    const a = { l: 'left', e: 'center', r: 'right' }[e.key.toLowerCase()];
    if (a) { e.preventDefault(); setAlign('ha', a); return; }
  }
  // Ctrl+B / I / U: negrita, cursiva, subrayado (v0.0.18; como Excel en inglés y Google Sheets)
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
    const k = { b: 'b', i: 'i', u: 'u' }[e.key.toLowerCase()];
    if (k) { e.preventDefault(); toggleFmt(k); return; }
    // Ctrl+D / Ctrl+R: rellenar hacia abajo / a la derecha (como Excel y Google Sheets; v0.0.23)
    if (e.key.toLowerCase() === 'd') { e.preventDefault(); fillDown(); return; }
    // Ctrl+M: combinar o separar (v0.0.25; como en ANote...)
    if (e.key.toLowerCase() === 'm') { e.preventDefault(); toggleMerge(); return; }
    if (e.key.toLowerCase() === 'r') { e.preventDefault(); fillRight(); return; }
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (moves[e.key]) {
    e.preventDefault();
    const [dr, dc] = moves[e.key];
    if (e.shiftKey) select(far.r + dr, far.c + dc, { extend: true }); else select(sel.r + dr, sel.c + dc);
  } else if (e.key === 'Tab') { e.preventDefault(); select(sel.r, sel.c + (e.shiftKey ? -1 : 1)); } else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); startEdit(); } else if (e.key === 'Delete') { e.preventDefault(); askSupr(); } else if (e.key === 'Backspace') { e.preventDefault(); clearCell(); } else if (e.key === 'ContextMenu') { e.preventDefault(); openCellMenu('celda'); } else if (e.key === 'Escape' && (isRange() || multiSel())) { e.preventDefault(); select(sel.r, sel.c, { scroll: false }); } else if (e.key.length === 1) { e.preventDefault(); startEdit(e.key); }
});

// Supr en la PC (v0.2.2): pregunta si Eliminar (sacar las filas o columnas de la hoja) o Borrar (vaciar el contenido).
// Con filas enteras elegidas ofrece eliminar esas filas; con columnas enteras, esas columnas; con celdas, las dos cosas.
// Enter = Borrar (lo de siempre). Retroceso borra sin preguntar.
function askSupr() {
  if (editing) cancel();
  if (isRO()) { roNotice(); return; }
  if (dialogDone) closeDialog();
  const R = rect(); const many = multiSel();
  const allC = R.c1 === 0 && R.c2 >= sheet.cols - 1; const allR = R.r1 === 0 && R.r2 >= sheet.rows - 1;
  const nR = R.r2 - R.r1 + 1; const nC = R.c2 - R.c1 + 1;
  const rowsTxt = nR > 1 ? `las filas ${R.r1 + 1} a ${R.r2 + 1}` : `la fila ${R.r1 + 1}`;
  const colsTxt = nC > 1 ? `las columnas ${colName(R.c1)} a ${colName(R.c2)}` : `la columna ${colName(R.c1)}`;
  const btns = [{ label: 'Cancelar', value: null }];
  // Con varios rangos (Ctrl + clic) solo se ofrece Borrar: eliminar filas o columnas salteadas se hace de a una
  if (!many && !(allR && allC)) {
    if (!allR || allC) btns.push({ label: `Eliminar ${rowsTxt}`, value: 'filas', danger: true });
    if (!allC || allR) btns.push({ label: `Eliminar ${colsTxt}`, value: 'cols', danger: true });
  }
  btns.push({ label: 'Borrar el contenido', value: 'borrar' });
  const what = many ? multiName() : allR && !allC ? colsTxt : allC && !allR ? rowsTxt : rectName(R);
  return new Promise((resolve) => {
    openDialog(`Supr: ${what}`, `<p><b>Eliminar</b> saca ${allC && !allR ? 'las filas' : allR && !allC ? 'las columnas' : 'las filas o las columnas'} de la hoja (lo demás se corre).<br><b>Borrar</b> vacía el contenido (el formato queda).</p>`, btns);
    dialogDone = (v) => {
      resolve(v);
      if (v === 'filas') deleteRows(R.r1, nR);
      else if (v === 'cols') deleteCols(R.c1, nC);
      else if (v === 'borrar') clearCell();
      if (v && view === 'tabla') wrap.focus({ preventScroll: true });
    };
    const b = [...$('dialog-actions').querySelectorAll('button')].pop();
    if (b) { b.classList.add('def'); b.focus(); }
  });
}
// Borrar el contenido de la celda o del rango (el formato queda, como Supr en Excel)
function clearCell() {
  if (editing) cancel();
  if (isRO()) { roNotice(); return; }
  if (!isRange() && !multiSel()) {
    histRecord();
    setCell(sel.r, sel.c, '');
    histRecord(`Borrado ${ref(sel.r, sel.c)}`);
    paintCell(sel.r, sel.c);
    repaintFormulas(); // v0.0.34: lo que dependía de la celda borrada se recalcula ya (antes quedaba el resultado viejo)
    cfAfterEdit(); // v0.2.3
    paintSelection();
    return;
  }
  const all = rects(); const keep = { sel, far };
  withUndo(`Borrado ${all.length > 1 ? multiName() : rectName(all[0])}`, () => {
    for (const k of Object.keys(sheet.cells)) { const p = parseRef(k); if (p && all.some((R) => inRect(p.r, p.c, R))) delete sheet.cells[k]; }
  });
  sel = keep.sel; far = keep.far; paintSelection();
}

// ---------- Botones ----------
// pointerdown + preventDefault: el botón no le saca el foco al campo de texto (no se cierra el teclado)
function tool(id, fn) {
  const b = typeof id === 'string' ? $(id) : id;
  b.addEventListener('pointerdown', (e) => e.preventDefault());
  b.addEventListener('click', fn);
}
// Agregar al final (v0.1.1: pregunta cuántas)
async function addRowEnd() {
  const n = await askCount('Agregar filas al final', 1); if (!n) return;
  commit(); histRecord(); sheet.rows += n; save(); histRecord(n === 1 ? 'Fila agregada al final' : `${n} filas agregadas al final`); render(); select(sheet.rows - n, sel.c);
}
async function addColEnd() {
  const n = await askCount('Agregar columnas al final', 1); if (!n) return;
  commit(); histRecord(); sheet.cols += n; save(); histRecord(n === 1 ? 'Columna agregada al final' : `${n} columnas agregadas al final`); render(); select(sel.r, sheet.cols - n);
}
tool('btn-copy', () => copySel(false));
tool('btn-cut', () => copySel(true));
tool('btn-paste', () => pasteSel());
// Mantener apretado «Pegar» (o clic derecho): pegado especial (v0.0.34)
$('btn-paste').addEventListener('contextmenu', (e) => { e.preventDefault(); pasteMenu(); });
tool('btn-clear', clearCell);
tool('btn-more', () => openCellMenu('celda'));
tool('btn-undo', undo);
tool('btn-redo', redo);

function openCellMenu(focus) {
  commit();
  const { r, c } = sel;
  const R = rect(); const multi = isRange();
  if (isRO()) {
    showMenu(multi ? `Rango ${rectName(R)} (solo ver)` : `Celda ${ref(r, c)} (solo ver)`, [
      { label: `Copiar ${rectName(R)}`, fn: () => copySel(false) },
      { label: 'Seleccionar todo', fn: selectAll },
      { label: r >= 1 ? `Ver fila ${r + 1} como ficha` : 'Ver como ficha', fn: () => setView('ficha') },
    ]);
    return;
  }
  const nR = R.r2 - R.r1 + 1; const nC = R.c2 - R.c1 + 1;
  const colsTxt = nC > 1 ? `columnas ${colName(R.c1)}:${colName(R.c2)}` : `columna ${colName(c)}`;
  const rowsTxt = nR > 1 ? `filas ${R.r1 + 1}:${R.r2 + 1}` : `fila ${r + 1}`;
  const fila = [
    { label: 'Insertar filas arriba…', fn: () => insertRows(R.r1, nR, `Insertar filas arriba de la ${R.r1 + 1}`) },
    { label: 'Insertar filas abajo…', fn: () => insertRows(R.r2 + 1, nR, `Insertar filas abajo de la ${R.r2 + 1}`) },
    { label: 'Agregar filas al final…', fn: addRowEnd },
    { label: `Alto de ${rowsTxt}…`, fn: () => askSize('r', R.r1, R.r2) },
    { label: 'Alto normal', fn: () => resetSize('r', R.r1, R.r2), disabled: !rangeHas(sheet.rowH, R.r1, R.r2) },
    { label: `Eliminar ${rowsTxt} (sacar de la hoja)`, fn: () => deleteRows(R.r1, nR), danger: true },
  ];
  const col = [
    { label: 'Insertar columnas a la izquierda…', fn: () => insertCols(R.c1, nC, `Insertar columnas a la izquierda de la ${colName(R.c1)}`) },
    { label: 'Insertar columnas a la derecha…', fn: () => insertCols(R.c2 + 1, nC, `Insertar columnas a la derecha de la ${colName(R.c2)}`) },
    { label: 'Agregar columnas al final…', fn: addColEnd },
    { label: `Ancho de ${colsTxt}…`, fn: () => askSize('c', R.c1, R.c2) },
    { label: 'Ajustar ancho al contenido', fn: () => autoFit(R.c1, R.c2) },
    { label: 'Ancho normal', fn: () => resetSize('c', R.c1, R.c2), disabled: !rangeHas(sheet.colW, R.c1, R.c2) },
    { label: `Ordenar las filas por la columna ${colName(c)}: A → Z`, fn: () => sortBy(c, false) },
    { label: `Ordenar las filas por la columna ${colName(c)}: Z → A`, fn: () => sortBy(c, true) },
    { label: `Tipo del campo en la Ficha (${tipoOf(c) ? TIPOS[tipoOf(c).t] : 'automático'})…`, fn: () => showTipo(c) },
    { label: `Eliminar ${colsTxt} (sacar de la hoja)`, fn: () => deleteCols(R.c1, nC), danger: true },
  ];
  const F = frzOf();
  const filasN = (n) => (n === 1 ? 'la fila 1' : `las filas 1 a ${n}`);
  const colsN = (n) => (n === 1 ? 'la columna A' : `las columnas A a ${colName(n - 1)}`);
  const inmov = [
    ...(focus === 'celda' && (r > 0 || c > 0) ? [{ label: `Inmovilizar hasta ${ref(r, c)} (${filasN(r + 1)} y ${colsN(c + 1)})`, fn: () => setFreeze(r + 1, c + 1) }] : []),
    ...(focus === 'fila' && R.r2 > 0 ? [{ label: `Inmovilizar ${filasN(R.r2 + 1)}`, fn: () => setFreeze(R.r2 + 1, 0) }] : []),
    ...(focus === 'columna' && R.c2 > 0 ? [{ label: `Inmovilizar ${colsN(R.c2 + 1)}`, fn: () => setFreeze(0, R.c2 + 1) }] : []),
    ...(focus !== 'columna' ? [{ label: 'Inmovilizar la primera fila', fn: () => setFreeze(1, 0), disabled: F.r === 1 && F.c === 0 }] : []),
    ...(focus !== 'fila' ? [{ label: 'Inmovilizar la primera columna', fn: () => setFreeze(0, 1), disabled: F.r === 0 && F.c === 1 }] : []),
    // Las dos a la vez, desde cualquier celda (también A1, donde no está «Inmovilizar hasta…») (v0.0.17)
    { label: 'Inmovilizar la fila 1 y la columna A', fn: () => setFreeze(1, 1), disabled: F.r === 1 && F.c === 1 },
    ...(F.r || F.c ? [{ label: 'Movilizar filas y columnas', fn: () => setFreeze(0, 0) }] : []),
  ];
  const mi = mergeInfo(R); const kb = hasKeyboard() ? ' (Ctrl+M)' : '';
  const celda = [
    { label: `Formato de celda${multi ? ` (${rectName(R)})` : ''}…`, fn: showFmt },
    { label: `Formato condicional…${cfList().length ? ` (${cfList().length} ${cfList().length === 1 ? 'regla' : 'reglas'})` : ''}`, fn: showCf }, // v0.2.3
    { label: `Alineación y ajustar texto${multi ? ` (${rectName(R)})` : ''}…`, fn: showAlign },
    ...(mi.canMerge ? [{ label: `Combinar celdas ${rectName(R)}${kb}`, fn: mergeSel }] : []),
    ...(mi.canSplit ? [{ label: `Separar celdas${mi.inside.length === 1 ? ` ${rangeName(mi.inside[0])}` : ` (${mi.inside.length} grupos)`}${mi.canMerge ? '' : kb}`, fn: splitSel }] : []),
    { label: `Copiar ${rectName(R)}`, fn: () => copySel(false) },
    { label: `Cortar ${rectName(R)}`, fn: () => copySel(true) },
    { label: `Pegar en ${multi ? rectName(R) : ref(r, c)}`, fn: () => pasteSel() },
    { label: 'Pegado especial… (valores, formato, transponer…)', fn: pasteMenu },
    ...(!multi && rtOk(getCell(r, c)) ? [{ label: 'Formato de una parte del texto…', fn: showRich }] : []),
    { label: `Copiar formato de ${rectName(R)} (después tocá dónde va)`, fn: brushStart },
    { label: `Rellenar hacia abajo${hasKeyboard() ? ' (Ctrl+D)' : ''}`, fn: fillDown, disabled: R.r2 === R.r1 && R.r1 === 0 },
    { label: `Rellenar a la derecha${hasKeyboard() ? ' (Ctrl+R)' : ''}`, fn: fillRight, disabled: R.c2 === R.c1 && R.c1 === 0 },
    { label: `Borrar contenido de ${rectName(R)}`, fn: clearCell, disabled: !multi && !getCell(r, c) },
    { label: 'Seleccionar todo', fn: selectAll },
    { label: r >= 1 ? `Ver fila ${r + 1} como ficha` : 'Ver como ficha', fn: () => setView('ficha') },
  ];
  const items = focus === 'columna' ? [...col, '-', ...inmov, '-', ...celda, '-', ...fila]
    : focus === 'fila' ? [...fila, '-', ...inmov, '-', ...celda, '-', ...col]
      : [...celda, '-', ...inmov, '-', ...fila, '-', ...col];
  const what = focus === 'columna' ? (nC > 1 ? `Columnas ${colName(R.c1)}:${colName(R.c2)}` : `Columna ${colName(c)}`)
    : focus === 'fila' ? (nR > 1 ? `Filas ${R.r1 + 1}:${R.r2 + 1}` : `Fila ${r + 1}`) : multi ? `Rango ${rectName(R)}` : `Celda ${ref(r, c)}`;
  showMenu(what, items);
}

// ---------- Ancho de columnas y alto de filas (1e-1) ----------
// Arrastrando el borde derecho del encabezado de la columna (o el de abajo del número de fila);
// doble toque en ese borde = ajustar al contenido (columna) o volver al alto normal (fila).
// Se guarda en colW (caracteres de Excel) y rowH (puntos), lo mismo que se exporta al .xlsx.
const DEF_W = 96; const DEF_H = 28; const MIN_W = 24; const MIN_H = 16; const MAX_PX = 900;
const pxToW = (px) => Math.round(((px - 5) / 7) * 100) / 100;
const pxToH = (px) => Math.round(((px * 3) / 4) * 100) / 100;
const curColPx = (c) => (sheet.colW[c] != null ? colPx(sheet.colW[c]) : DEF_W);
const curRowPx = (r) => (sheet.rowH[r] != null ? rowPx(sheet.rowH[r]) : DEF_H);
const rangeHas = (obj, a, b) => Object.keys(obj || {}).some((k) => +k >= a && +k <= b);
function applyColPx(c, px) {
  const set = (el) => { if (el) { el.style.width = `${px}px`; el.style.minWidth = `${px}px`; el.style.maxWidth = `${px}px`; } };
  const i = colIdx(c); if (i < 0) return;
  set(grid.tHead.rows[0].cells[i]);
  for (const tr of grid.tBodies[0].rows) { if (tr.className === 'vsp') continue; const td = tr.cells[i]; if (td && td.colSpan === 1) set(td); } // la combinada a lo ancho, no
}
function applyRowPx(r, px) {
  const tr = rowEl(r);
  if (tr) for (const el of tr.cells) { if (el.rowSpan === 1) { el.style.height = `${px}px`; el.style.maxHeight = `${px}px`; } }
}
// Cambios de tamaño con Deshacer en el aviso (como insertar/borrar)
function sizeChange(text, fn) {
  histRecord();
  fn(); save();
  const e = histRecord(text);
  render();
  undoSnack(text, e);
}
function setSizes(axis, a, b, px) {
  for (let i = a; i <= b; i++) {
    if (axis === 'c') sheet.colW[i] = pxToW(Math.max(MIN_W, Math.min(MAX_PX, px)));
    else sheet.rowH[i] = pxToH(Math.max(MIN_H, Math.min(MAX_PX, px)));
  }
}
const sizeLabel = (axis, a, b) => (axis === 'c' ? (a === b ? `columna ${colName(a)}` : `columnas ${colName(a)}:${colName(b)}`) : (a === b ? `fila ${a + 1}` : `filas ${a + 1}:${b + 1}`));
async function askSize(axis, a, b) {
  const cur = axis === 'c' ? curColPx(a) : curRowPx(a);
  const v = await ask({ title: `${axis === 'c' ? 'Ancho' : 'Alto'} de ${sizeLabel(axis, a, b)}`, text: `En píxeles (normal: ${axis === 'c' ? DEF_W : DEF_H}).`, input: String(cur), ok: 'Aplicar' });
  if (v == null) return;
  const px = Math.round(parseFloat(String(v).replace(',', '.')));
  if (!(px > 0)) { snack('Escribí un número de píxeles'); return; }
  sizeChange(`${axis === 'c' ? 'Ancho' : 'Alto'} de ${sizeLabel(axis, a, b)}: ${Math.max(axis === 'c' ? MIN_W : MIN_H, Math.min(MAX_PX, px))} px`, () => setSizes(axis, a, b, px));
}
function resetSize(axis, a, b) {
  sizeChange(`${axis === 'c' ? 'Ancho' : 'Alto'} normal en ${sizeLabel(axis, a, b)}`, () => {
    for (let i = a; i <= b; i++) delete (axis === 'c' ? sheet.colW : sheet.rowH)[i];
  });
}
// Ancho justo para el texto más largo de cada columna (con la fuente de cada celda); vacía = ancho normal
let measureCtx = null;
// Fuente de una celda que no está dibujada (v0.0.29): la de la grilla con el formato de la celda
function fontOf(r, c) {
  const st = (sheet.styles || {})[ref(r, c)] || {}; const g = getComputedStyle(grid);
  const size = st.fs ? (+st.fs * 4 / 3) * zg : parseFloat(g.fontSize) || 14 * zg;
  return `${st.i ? 'italic ' : ''}${st.b ? '700 ' : ''}${size}px ${st.fn ? fontStack(st.fn) : g.fontFamily}`;
}
function fitWidth(c) {
  measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
  let max = 0;
  for (const k of Object.keys(sheet.cells)) {
    const p = parseRef(k);
    if (!p || p.c !== c) continue;
    const td = cellEl(p.r, c);
    const M = td ? null : mergeAt(p.r, c);
    if (td ? td.colSpan > 1 : M && (M.c2 > M.c1 || M.r1 !== p.r)) continue; // la combinada a lo ancho no cuenta (como Excel)
    measureCtx.font = td ? getComputedStyle(td).font : fontOf(p.r, c); // fila sin dibujar (v0.0.29)
    const lines = String(shown(p.r, c)).split('\n');
    for (const l of lines) max = Math.max(max, measureCtx.measureText(l).width);
  }
  return max ? Math.ceil(max / zg) + 16 : null; // la fuente medida tiene el zoom: se saca
}
function autoFit(a, b) {
  commit();
  sizeChange(`Ancho ajustado al contenido (${sizeLabel('c', a, b)})`, () => {
    for (let c = a; c <= b; c++) {
      const px = fitWidth(c);
      if (px == null) delete sheet.colW[c]; else setSizes('c', c, c, Math.max(px, 32));
    }
  });
}
let rz = null; // arrastre de un borde: { axis, i, start, px0, px, moved, el }
let lastRzTap = null;
grid.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('.rz');
  if (!h || (e.pointerType === 'mouse' && e.button !== 0) || isRO()) return;
  e.preventDefault(); e.stopPropagation();
  commit();
  const axis = h.dataset.rzc != null ? 'c' : 'r';
  const i = +(axis === 'c' ? h.dataset.rzc : h.dataset.rzr);
  const px0 = axis === 'c' ? h.parentElement.offsetWidth : h.parentElement.offsetHeight;
  rz = { axis, i, start: axis === 'c' ? e.clientX : e.clientY, px0, px: px0, moved: false, el: h };
  try { h.setPointerCapture(e.pointerId); } catch { /* nada */ }
  h.classList.add('drag');
}, true);
grid.addEventListener('pointermove', (e) => {
  if (!rz) return;
  const d = (rz.axis === 'c' ? e.clientX : e.clientY) - rz.start;
  if (!rz.moved && Math.abs(d) < 4) return;
  if (!rz.moved) { rz.moved = true; document.body.classList.add('resizing'); document.body.classList.toggle('rz-fila', rz.axis === 'r'); }
  e.preventDefault();
  rz.px = Math.max((rz.axis === 'c' ? MIN_W : MIN_H) * zg, Math.min(MAX_PX * zg, Math.round(rz.px0 + d))); // en pantalla (con el zoom)
  if (!rz.raf) {
    rz.raf = requestAnimationFrame(() => {
      if (!rz) return;
      rz.raf = 0;
      if (rz.axis === 'c') applyColPx(rz.i, rz.px); else applyRowPx(rz.i, rz.px);
      const F = frzOf();
      if ((rz.axis === 'c' && rz.i < F.c) || (rz.axis === 'r' && rz.i < F.r)) applyFreeze();
    });
  }
});
function rzEnd() {
  if (!rz) return;
  const x = rz; rz = null;
  if (x.raf) cancelAnimationFrame(x.raf);
  x.el.classList.remove('drag');
  document.body.classList.remove('resizing', 'rz-fila');
  ignoreClick = Date.now() + 150;
  if (x.moved) {
    // Con varias columnas/filas elegidas enteras, el tamaño nuevo va a todas (como en Excel)
    const R = rect();
    const whole = x.axis === 'c' ? R.r1 === 0 && R.r2 === sheet.rows - 1 && x.i >= R.c1 && x.i <= R.c2
      : R.c1 === 0 && R.c2 === sheet.cols - 1 && x.i >= R.r1 && x.i <= R.r2;
    const a = whole ? (x.axis === 'c' ? R.c1 : R.r1) : x.i; const b = whole ? (x.axis === 'c' ? R.c2 : R.r2) : x.i;
    const px = Math.round(x.px / zg); // sin el zoom (lo que se guarda)
    sizeChange(`${x.axis === 'c' ? 'Ancho' : 'Alto'} de ${sizeLabel(x.axis, a, b)}: ${px} px`, () => setSizes(x.axis, a, b, px));
    paintSelection();
    lastRzTap = null;
    return;
  }
  // Toque sin mover: el segundo toque seguido en el mismo borde ajusta
  const now = Date.now();
  if (lastRzTap && lastRzTap.axis === x.axis && lastRzTap.i === x.i && now - lastRzTap.t < 450) {
    lastRzTap = null;
    if (x.axis === 'c') autoFit(x.i, x.i);
    else if (sheet.rowH[x.i] != null) resetSize('r', x.i, x.i);
    else snack(`La fila ${x.i + 1} ya tiene el alto normal`);
  } else lastRzTap = { axis: x.axis, i: x.i, t: now };
}
grid.addEventListener('pointerup', rzEnd);
grid.addEventListener('pointercancel', rzEnd);

// ---------- Elegir un rango arrastrando (1e-2) ----------
// Celular: mantener apretada una celda un instante y arrastrar (sin esperar, el dedo desplaza la grilla como
// siempre; quieto más tiempo, abre el menú). PC: apretar el botón del mouse y mover. También: Mayús + clic,
// Mayús + flechas, tocar encabezados y escribir un rango (A1:C5) en el cuadro de nombre.
const DRAG_HOLD = 250;
let drag = null; // { r, c, x, y, sx, sy, armedAt, active, mouse, raf }
const cellAt = (x, y) => {
  // elementsFromPoint (no elementFromPoint): el cuadradito de rellenar o el cuadro de edición encima no tapan la celda (v0.0.23)
  const els = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)];
  const el = els.find((e) => e && e.closest && e.closest('#grid td[data-r]'));
  const td = el ? el.closest('#grid td[data-r]') : null;
  return td ? { r: +td.dataset.r, c: +td.dataset.c } : null;
};
function dragTo(x, y) {
  drag.x = x; drag.y = y;
  const hit = cellAt(x, y);
  if (hit && (hit.r !== far.r || hit.c !== far.c)) select(hit.r, hit.c, { scroll: false, extend: true });
}
// Cerca de los bordes, la grilla se desplaza sola mientras se arrastra
function dragScroll() {
  if (!drag || !drag.active) return;
  const b = wrap.getBoundingClientRect(); const E = 36;
  const fz = frozenSize();
  const headH = grid.tHead.offsetHeight + fz.h; const numW = grid.tHead.rows[0].cells[0].offsetWidth + fz.w;
  let dx = 0; let dy = 0;
  if (drag.y > b.bottom - E) dy = Math.min(E, drag.y - (b.bottom - E)) / 2;
  else if (drag.y < b.top + headH + E / 2) dy = -Math.min(E, b.top + headH + E / 2 - drag.y) / 2;
  if (drag.x > b.right - E) dx = Math.min(E, drag.x - (b.right - E)) / 2;
  else if (drag.x < b.left + numW + E / 2) dx = -Math.min(E, b.left + numW + E / 2 - drag.x) / 2;
  if (dx) wrap.scrollLeft += dx;
  if (dy) wrap.scrollTop += dy;
  if (dx || dy) dragTo(drag.x, drag.y);
  drag.raf = requestAnimationFrame(dragScroll);
}
function dragActivate() {
  drag.active = true;
  if (editing) commit();
  select(drag.r, drag.c, { scroll: false, add: !!drag.add }); // Ctrl + arrastrar: se suma un rango (v0.2.2)
  dragTo(drag.x, drag.y);
  drag.raf = requestAnimationFrame(dragScroll);
}
function dragEnd() {
  if (!drag) return;
  if (drag.timer) clearTimeout(drag.timer);
  if (drag.raf) cancelAnimationFrame(drag.raf);
  const was = drag.active;
  if (was) ignoreClick = Date.now() + 150;
  drag = null;
  if (was) placeFill(); // vuelve el cuadradito (escondido mientras se elegía el rango)
  if (was && brush) brushApply(); // Copiar formato sobre el rango elegido arrastrando (v0.0.34)
}
wrap.addEventListener('touchstart', (e) => {
  dragEnd();
  if (e.touches.length !== 1 || e.target === cellEd) return;
  const td = e.target.closest ? e.target.closest('#grid td[data-r]') : null;
  if (!td) return;
  const t = e.touches[0];
  if (pointable(td)) { // armando una fórmula (v0.0.23): tocar mete la celda; mantener y arrastrar, un rango
    if (pt && pt.timer) clearTimeout(pt.timer);
    pt = { a: { r: +td.dataset.r, c: +td.dataset.c }, sx: t.clientX, sy: t.clientY, armedAt: 0, active: false };
    pt.timer = setTimeout(() => { if (pt) pt.armedAt = Date.now(); }, DRAG_HOLD);
    return;
  }
  drag = { r: +td.dataset.r, c: +td.dataset.c, x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, armedAt: 0, active: false };
  drag.timer = setTimeout(() => { if (drag) drag.armedAt = Date.now(); }, DRAG_HOLD);
}, { passive: true });
// No pasivo: con el dedo "armado", el movimiento elige celdas en vez de desplazar (preventDefault)
wrap.addEventListener('touchmove', (e) => {
  if (pt && !pt.mouse) {
    if (e.touches.length !== 1) { ptEnd(); return; }
    const t = e.touches[0];
    if (!pt.active) {
      if (Math.abs(t.clientX - pt.sx) <= 10 && Math.abs(t.clientY - pt.sy) <= 10) return;
      if (!pt.armedAt) { if (pt.timer) clearTimeout(pt.timer); pt = null; return; } // desplaza la grilla, como siempre
      pt.active = true; pointSet(pt.a, pt.a);
    }
    if (e.cancelable) e.preventDefault();
    const hit = cellAt(t.clientX, t.clientY);
    if (hit) pointSet(pt.a, hit);
    return;
  }
  if (!drag || e.touches.length !== 1) { dragEnd(); return; }
  const t = e.touches[0];
  if (!drag.active) {
    const moved = Math.abs(t.clientX - drag.sx) > 10 || Math.abs(t.clientY - drag.sy) > 10;
    if (!moved) return;
    // Se movió antes de tiempo (desplazamiento normal) o ya se abrió el menú de mantener apretado
    if (!drag.armedAt || menuAt >= drag.armedAt) { dragEnd(); return; }
    drag.x = t.clientX; drag.y = t.clientY;
    dragActivate();
  }
  if (e.cancelable) e.preventDefault();
  dragTo(t.clientX, t.clientY);
}, { passive: false });
wrap.addEventListener('touchend', dragEnd);
// Fin del toque armando una fórmula: sin el clic que sigue (cerraría la edición y movería la celda elegida)
wrap.addEventListener('touchend', (e) => {
  if (!pt || pt.mouse) return;
  if (e.cancelable) e.preventDefault();
  if (!pt.active) pointSet(pt.a, pt.a);
  ptEnd();
}, { passive: false });
wrap.addEventListener('touchcancel', dragEnd);
grid.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || e.shiftKey || rz) return;
  const td = e.target.closest('td[data-r]');
  if (!td) return;
  if (pointable(td)) { // armando una fórmula (v0.0.23): el campo no pierde el foco
    e.preventDefault();
    pt = { a: { r: +td.dataset.r, c: +td.dataset.c }, mouse: true };
    pointSet(pt.a, pt.a);
    return;
  }
  dragEnd();
  drag = { r: +td.dataset.r, c: +td.dataset.c, x: e.clientX, y: e.clientY, active: false, mouse: true, add: !!(e.ctrlKey || e.metaKey) };
});
window.addEventListener('pointermove', (e) => {
  if (pt && pt.mouse) {
    if (!(e.buttons & 1)) { ptEnd(); return; }
    const hit = cellAt(e.clientX, e.clientY);
    if (hit) pointSet(pt.a, hit);
    return;
  }
  if (!drag || !drag.mouse) return;
  if (!(e.buttons & 1)) { dragEnd(); return; }
  if (!drag.active) {
    const hit = cellAt(e.clientX, e.clientY);
    if (!hit || (hit.r === drag.r && hit.c === drag.c)) return;
    drag.x = e.clientX; drag.y = e.clientY;
    dragActivate();
    return;
  }
  dragTo(e.clientX, e.clientY);
});
window.addEventListener('pointerup', () => { if (pt && pt.mouse) ptEnd(); if (drag && drag.mouse) dragEnd(); });

// ---------- Copiar, cortar y pegar (1e-2) ----------
// Al portapapeles del sistema va texto con tabuladores (como Excel y Google Sheets): se puede pegar allá y
// traer de allá. Dentro de la app se guarda además el formato (clip), que se usa si el texto no cambió.
// Cortar: al pegar (una vez), la celda de origen queda vacía. Un solo valor sobre un rango lo llena entero.
let clip = null; // { text, vals: [[texto]], sty: [[estilo|null]], cut: { id, r1, c1, r2, c2 } | null }
const needsQuote = /[\t\n\r"]/;
function toTsv(vals) {
  return vals.map((row) => row.map((v) => (needsQuote.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join('\t')).join('\r\n');
}
// Texto con tabuladores y saltos de línea → filas de valores (comillas como las pone Excel)
function parseTsv(text) {
  text = String(text).replace(/\r\n?/g, '\n');
  if (text.endsWith('\n')) text = text.slice(0, -1);
  const rows = [[]]; let f = ''; let q = false; let start = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch;
      continue;
    }
    if (ch === '"' && start) { q = true; start = false; continue; }
    start = false;
    if (ch === '\t') { rows[rows.length - 1].push(f); f = ''; start = true; } else if (ch === '\n') { rows[rows.length - 1].push(f); rows.push([]); f = ''; start = true; } else f += ch;
  }
  rows[rows.length - 1].push(f);
  return rows;
}
// v0.3.4: tabla de la versión «con formato» (HTML) de lo copiado → texto con tabulaciones (lo que entiende parseTsv).
// Se usa solo si el texto común no trae ya la misma tabla: Excel, Google Sheets y ANote... (desde la v0.8.3) mandan
// las dos iguales y se sigue usando el texto; lo copiado de ANote... viejo, páginas web, Word o Google Docs trae en
// el texto una celda por renglón, y sin esto quedaba todo en una columna. Celdas combinadas: el valor en la de arriba a
// la izquierda y las demás vacías (como Excel). Lo copiado en la misma app se sigue pegando con su formato.
function htmlTableRows(html) {
  if (!html || !/<table/i.test(html) || typeof DOMParser === 'undefined') return null;
  let t;
  try { t = new DOMParser().parseFromString(html, 'text/html').querySelector('table'); } catch { return null; }
  if (!t) return null;
  const out = []; const taken = [];
  const txt = (td) => {
    const c = td.cloneNode(true);
    c.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
    c.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, tr').forEach((b) => b.append('\n'));
    c.querySelectorAll('style, script').forEach((b) => b.remove());
    const lines = c.textContent.split('\n').map((l) => l.replace(/[\s\u00a0]+/g, ' ').trim());
    while (lines.length && !lines[0]) lines.shift();
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    return lines.join('\n');
  };
  const rows = [...t.rows].filter((tr) => tr.closest('table') === t);
  rows.forEach((tr, r) => {
    out[r] = out[r] || []; taken[r] = taken[r] || [];
    let c = 0;
    for (const td of tr.cells) {
      while (taken[r][c]) c++;
      const rs = Math.max(1, Math.min(1000, +td.rowSpan || 1)); const cs = Math.max(1, Math.min(702, +td.colSpan || 1));
      for (let i = 0; i < rs; i++) {
        out[r + i] = out[r + i] || []; taken[r + i] = taken[r + i] || [];
        for (let j = 0; j < cs; j++) { out[r + i][c + j] = i || j ? '' : txt(td); taken[r + i][c + j] = true; }
      }
      c += cs;
    }
  });
  const res = out.slice(0, rows.length);
  const w = Math.max(0, ...res.map((x) => x.length));
  if (!res.length || !w) return null;
  return res.map((x) => Array.from({ length: w }, (_, j) => (x[j] == null ? '' : x[j])));
}
// Texto a pegar: el común, o la tabla del HTML convertida a tabulaciones cuando el común no la trae
function clipTableText(text, html) {
  if (!html) return text;
  if (clip && text && sameText(text, clip.text)) return text;
  const rows = htmlTableRows(html);
  if (!rows || rows.length * rows[0].length < 2) return text;
  if (text) {
    const v = parseTsv(text);
    if (v.length === rows.length && Math.max(...v.map((x) => x.length)) === rows[0].length) return text;
  }
  return toTsv(rows);
}
const sameText = (a, b) => String(a).replace(/\r\n?/g, '\n').replace(/\n$/, '') === String(b).replace(/\r\n?/g, '\n').replace(/\n$/, '');
// Achica el rango a lo que tiene datos (una columna entera de 10000 filas no hace falta copiarla toda)
function usedRect(R) {
  const { mr, mc } = lastUsed();
  return { r1: R.r1, c1: R.c1, r2: Math.max(R.r1, Math.min(R.r2, mr)), c2: Math.max(R.c1, Math.min(R.c2, mc)) };
}
function grab(cut, R0 = null) { // R0 (v0.2.6, mover arrastrando): el rango tal cual, sin recortar lo vacío del final
  commit();
  const R = R0 || usedRect(rect());
  const vals = []; const sty = []; const seen = []; const res = [];
  for (let r = R.r1; r <= R.r2; r++) {
    const vr = []; const sr = []; const wr = []; const rr = [];
    for (let c = R.c1; c <= R.c2; c++) { vr.push(getCell(r, c)); wr.push(shown(r, c)); rr.push(pasteVal(r, c)); const st = sheet.styles[ref(r, c)]; sr.push(st ? JSON.parse(JSON.stringify(st)) : null); }
    vals.push(vr); sty.push(sr); seen.push(wr); res.push(rr);
  }
  const colW = [];
  for (let c = R.c1; c <= R.c2; c++) colW.push(sheet.colW[c] != null ? sheet.colW[c] : null);
  // Al portapapeles va lo que se ve (resultados, como Excel); dentro de la app, las fórmulas (from: para correr sus referencias)
  // v0.0.34 (pegado especial): res = los valores (resultado de las fórmulas, sin formato), colW = anchos, src = de dónde
  clip = { text: toTsv(seen), vals, sty, res, colW, cut: cut ? { id: hkey(), ...R } : null, from: { r: R.r1, c: R.c1 }, src: { fid: sheet.id, hk: hkey(), hoja: hojaName() } };
  return R;
}
// Valor de una celda para «Sólo valores» (v0.0.34): lo escrito o el resultado de la fórmula, con coma decimal (como se
// escribe en la app); una fecha calculada (=HOY()+30) queda como fecha escrita, para que siga viéndose como fecha
function pasteVal(r, c) {
  const raw = getCell(r, c);
  if (!isFormula(raw)) return raw;
  const v = resultAt(r, c);
  if (typeof v === 'number') {
    const st = sheet.styles[ref(r, c)];
    if (!(st && st.nf) && isDateNf(autoNf(raw, dLook) || '')) return shown(r, c);
    return String(Number(v.toPrecision(15))).replace('.', ',');
  }
  return valueText(v);
}
// v0.3.1: escribiendo en una celda (barra de fórmula o cuadro de la celda), Copiar / Cortar / Pegar de la app trabajan
// con el TEXTO, como Excel y Google: copian lo elegido tal cual (sin correr las referencias al pegar) y pegan en el
// cursor. Antes copiaban la celda entera y, al pegarla en otra fila, «=A1+B1» pasaba a «=A3+B3».
function editField() {
  if (!editing) return null;
  const a = document.activeElement;
  if (a === formula || a === cellEd) return a;
  return cellEd.hidden ? formula : cellEd;
}
async function copyEditText(el, cut) {
  const a = el.selectionStart; const z = el.selectionEnd;
  const text = el.value.slice(a, z);
  // El cálculo parcial (v0.2.0) copiaría «expresión = resultado» medio segundo después y pisaría lo copiado
  clearTimeout(partT); partSkip = `${a}:${z}:${el.value}`;
  const ok = await clipboardWrite(text);
  clip = null; // lo copiado es texto: al pegarlo en otra celda queda tal cual
  if (cut) { el.setRangeText('', a, z, 'end'); el.dispatchEvent(new Event('input', { bubbles: true })); }
  const corto = text.length > 30 ? `${text.slice(0, 30)}…` : text;
  snack(ok ? `${cut ? 'Cortado' : 'Copiado'} el texto «${corto}» (se pega tal cual, sin cambiar las referencias)` : 'No se pudo copiar el texto (probá con el menú del teclado)');
}
async function pasteEditText(el) {
  const text = await clipboardRead();
  if (text == null) { snack('No se pudo leer el portapapeles (en la PC probá con Ctrl+V)'); return; }
  if (text === '') { snack('El portapapeles está vacío'); return; }
  el.setRangeText(text.replace(/\r\n?/g, '\n').replace(/\n$/, ''), el.selectionStart, el.selectionEnd, 'end');
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
async function copySel(cut, ev) {
  if (!ev) { // botones o menú de la app (Ctrl+C con la celda en edición ya es el del navegador: copia el texto)
    const el = editField();
    if (el && el.selectionStart !== el.selectionEnd) { await copyEditText(el, cut && !isRO()); return; }
  }
  if (cut && isRO()) cut = false; // solo puede ver: cortar copia
  const R = grab(cut);
  const n = (R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1);
  const what = `${n === 1 ? ref(R.r1, R.c1) : `${rectName(R)} (${n} celdas)`}`;
  let ok = true;
  if (ev) ev.clipboardData.setData('text/plain', clip.text); else ok = await clipboardWrite(clip.text);
  snack(`${cut ? 'Cortado' : 'Copiado'} ${what}${multiSel() ? ' (con varios rangos elegidos, solo el último)' : ''}${ok ? '' : ' (solo dentro de la app)'}. Elegí dónde y tocá Pegar${cut ? '' : ' (mantenelo apretado: pegado especial)'}.`);
}
// ---------- Pegado especial (v0.0.34) ----------
// Desde lo copiado en la app: solo valores, valores y formato, solo fórmulas, solo formato, todo menos bordes, anchos de
// columna, transponer, saltar celdas vacías y pegar vínculo (=A1 a lo copiado, también de otra hoja de la planilla).
// Lo de afuera de la app (texto) solo se pega entero, como valores o transpuesto. Después de Cortar, el pegado especial
// copia (no mueve), como en Excel. Menú: Más… → Pegado especial…, mantener apretado «Pegar» o Ctrl+Mayús+V (valores).
const PASTE_TXT = {
  all: 'Pegar (todo)', valores: 'Sólo valores', valfmt: 'Valores y formato', formulas: 'Sólo fórmulas', formato: 'Sólo formato',
  sinbordes: 'Todo menos bordes', anchos: 'Sólo anchos de columna', transponer: 'Transponer', vacias: 'Saltar celdas vacías', vinculo: 'Pegar vínculo',
};
const PASTE_D = {
  valores: 'resultados, sin fórmulas ni formato', valfmt: 'resultados con su formato', formulas: 'sin el formato', formato: 'como «Copiar formato»',
  sinbordes: 'sin tocar los bordes de acá', anchos: 'solo el ancho de las columnas', transponer: 'filas ↔ columnas',
  vacias: 'lo vacío no borra lo de acá', vinculo: 'fórmulas =A1 a lo copiado',
};
const PASTE_ANY = ['all', 'valores', 'transponer']; // también con texto de afuera de la app
function pasteMenu() {
  commit();
  if (isRO()) { roNotice(); return; }
  const app = !!clip;
  const it = (m) => ({ label: `${PASTE_TXT[m]}${PASTE_D[m] ? ` (${PASTE_D[m]})` : ''}`, fn: () => pasteSel(null, m), disabled: !app && !PASTE_ANY.includes(m) });
  showMenu(`Pegado especial en ${rectName()}${app ? '' : ' (de afuera de la app)'}`, [
    it('all'), '-', it('valores'), it('valfmt'), it('formulas'), it('formato'), it('sinbordes'), '-', it('transponer'), it('vacias'), it('anchos'), it('vinculo'),
  ]);
}
// Matriz con filas y columnas cambiadas (las filas cortas se completan con vacío / null)
function transpose(m, fill) {
  if (!m) return m;
  const w = Math.max(0, ...m.map((x) => x.length));
  const out = [];
  for (let j = 0; j < w; j++) out.push(m.map((row) => (row[j] === undefined ? fill : row[j])));
  return out;
}
async function pasteSel(textFromEvent, mode = 'all', { label: label0 = null } = {}) {
  if (textFromEvent == null && mode === 'all' && !label0) { const el = editField(); if (el) { await pasteEditText(el); return; } } // v0.3.1
  commit();
  if (isRO()) { roNotice(); return; }
  let text = textFromEvent;
  if (text == null) {
    text = await clipboardRead();
    if (text != null) text = clipTableText(text, await clipboardReadHtml()); // v0.3.4: tablas copiadas con formato
  }
  let src;
  if (clip && (text == null || text === '' || sameText(text, clip.text))) src = clip; // de la app: con formato
  else if (text) src = { vals: parseTsv(text), sty: null, cut: null };
  else { snack(text === '' ? 'El portapapeles está vacío' : 'No se pudo leer el portapapeles (en la PC probá con Ctrl+V)'); return; }
  const fromApp = src === clip;
  if (!fromApp && !PASTE_ANY.includes(mode)) { snack(`«${PASTE_TXT[mode]}» es para lo copiado dentro de Planillas (lo de afuera se pega entero, como valores o transpuesto)`); return; }
  if (mode === 'vinculo' && src.src.fid !== sheet.id) { snack('Pegar vínculo: solo con lo copiado en esta misma planilla (puede ser de otra hoja)'); return; }
  const tr = mode === 'transponer';
  const vals = tr ? transpose(src.vals, '') : src.vals;
  const sty = src.sty ? (tr ? transpose(src.sty, null) : src.sty) : null;
  const res = src.res ? (tr ? transpose(src.res, '') : src.res) : vals;
  const at = (m, i, j, d) => { const x = (m[i] || [])[j]; return x === undefined ? d : x; };
  const h = vals.length; const w = Math.max(...vals.map((x) => x.length));
  const R = rect();
  const selH = R.r2 - R.r1 + 1; const selW = R.c2 - R.c1 + 1;
  // Si el rango elegido es múltiplo de lo copiado (por ejemplo, un valor sobre varias celdas), se repite
  const cutFrom = mode === 'all' ? src.cut : null; // el pegado especial de algo cortado copia (no mueve), como Excel
  const tile = !cutFrom && !tr && isRange() && selH % h === 0 && selW % w === 0; // lo cortado se pega una vez (sin repetir)
  const H = tile ? selH : h; const W = tile ? selW : w;
  if (R.r1 + H > 10000 || R.c1 + W > 702) { snack('No entra: se pasa del tamaño permitido'); return; }
  const dest = { r1: R.r1, c1: R.c1, r2: R.r1 + H - 1, c2: R.c1 + W - 1 };
  if (mode === 'anchos') {
    const cw = src.colW || [];
    withUndo(`Anchos de columna pegados en ${W > 1 ? `${colName(dest.c1)}:${colName(dest.c2)}` : colName(dest.c1)}`, () => {
      for (let j = 0; j < W; j++) { const x = cw[j % w]; if (x == null) delete sheet.colW[R.c1 + j]; else sheet.colW[R.c1 + j] = x; }
      sheet.cols = Math.max(sheet.cols, dest.c2 + 1);
    });
    return;
  }
  // Pegar vínculo: «=A1» (o «=Hoja1!A1» desde otra hoja) a cada celda de lo copiado
  // v0.2.2: quoteSheet ya trae el «!» (antes quedaba «=Hoja1!!A1», con error)
  const linkPre = mode === 'vinculo' && src.src.hk !== hkey() ? quoteSheet(src.src.hoja, 'es') : '';
  const withVal = mode !== 'formato';
  const withFmt = ['all', 'valfmt', 'formato', 'sinbordes', 'transponer', 'vacias'].includes(mode) && !!sty;
  // Mover dentro de la misma planilla (v0.0.23): las fórmulas que apuntan a lo movido lo siguen (como Excel)
  const mv = cutFrom && cutFrom.id === hkey() ? { src: cutFrom, dr: dest.r1 - cutFrom.r1, dc: dest.c1 - cutFrom.c1 } : null;
  const label = label0 || (mode === 'all' ? `Pegado en ${rectName(dest)}` : `${PASTE_TXT[mode]}: pegado en ${rectName(dest)}`);
  withUndo(`${label}${cutFrom && cutFrom.id !== hkey() ? ` (de otra ${cutFrom.id.split('#')[0] === sheet.id ? 'hoja' : 'planilla'}: el original queda)` : ''}`, () => {
    if (mv) {
      for (const [k, v] of Object.entries(sheet.cells)) {
        if (!isFormula(v)) continue;
        const p = parseRef(k);
        if (p && !inRect(p.r, p.c, cutFrom) && !inRect(p.r, p.c, dest)) { const nv = moveRefs(v, cutFrom, mv.dr, mv.dc, scopeFor(hojaName())); if (nv !== v) sheet.cells[k] = nv; }
      }
      otherFormulas((v) => moveRefs(v, cutFrom, mv.dr, mv.dc, scopeFor(hojaName(), true))); // desde otras hojas (v0.0.28)
      for (let r = cutFrom.r1; r <= cutFrom.r2; r++) {
        for (let c = cutFrom.c1; c <= cutFrom.c2; c++) { delete sheet.cells[ref(r, c)]; delete sheet.styles[ref(r, c)]; }
      }
    }
    for (let i = 0; i < H; i++) {
      for (let j = 0; j < W; j++) {
        const k = ref(R.r1 + i, R.c1 + j);
        const si = i % h; const sj = j % w;
        const sr = tr ? sj : si; const sc = tr ? si : sj; // lugar dentro de lo copiado (transponer: cambiados)
        const raw = at(vals, si, sj, '');
        const st = sty ? at(sty, si, sj, null) : null;
        if (mode === 'vacias' && raw === '') continue; // lo vacío de lo copiado no toca lo de acá
        if (withVal) {
          let v;
          if (mode === 'valores' || mode === 'valfmt') v = at(res, si, sj, '');
          else if (mode === 'vinculo') v = `=${linkPre}${ref(src.from.r + sr, src.from.c + sc)}`;
          else {
            v = raw;
            // Fórmula copiada en la app: las referencias relativas se corren como Excel (cortar = mover: quedan igual)
            if (isFormula(v) && src.from && tr) v = transposeRefs(v, { r: src.from.r + sr, c: src.from.c + sc }, { r: R.r1 + i, c: R.c1 + j });
            else if (isFormula(v) && src.from && !cutFrom) v = offsetRefs(v, R.r1 + i - (src.from.r + sr), R.c1 + j - (src.from.c + sc));
            else if (isFormula(v) && mv) v = moveRefs(v, cutFrom, mv.dr, mv.dc, scopeFor(hojaName())); // lo movido: sus referencias a lo movido también
          }
          if (v === '') delete sheet.cells[k]; else sheet.cells[k] = v;
        }
        if (withFmt) {
          const x = st ? JSON.parse(JSON.stringify(st)) : {};
          if (mode === 'sinbordes') { delete x.bd; const keep = sheet.styles[k] && sheet.styles[k].bd; if (keep) x.bd = keep; }
          if (Object.keys(x).length) sheet.styles[k] = x; else delete sheet.styles[k];
        }
      }
    }
    // Lo que cae en una celda tapada por una combinada no se vería: no se guarda (v0.0.25)
    for (const M of mergesOf()) {
      if (!overlaps(M, dest)) continue;
      for (let r = Math.max(M.r1, dest.r1); r <= Math.min(M.r2, dest.r2); r++) {
        for (let c = Math.max(M.c1, dest.c1); c <= Math.min(M.c2, dest.c2); c++) if (r !== M.r1 || c !== M.c1) delete sheet.cells[ref(r, c)];
      }
    }
    sheet.rows = Math.max(sheet.rows, dest.r2 + 1);
    sheet.cols = Math.max(sheet.cols, dest.c2 + 1);
  });
  if (cutFrom) clip = null; // lo cortado se pega una vez
  selectRect(dest.r1, dest.c1, dest.r2, dest.c2);
  scrollToSel();
}
// Teclado (Ctrl+C / Ctrl+X / Ctrl+V) con la grilla elegida: eventos del navegador, sin pedir permiso
const gridHasFocus = () => view === 'tabla' && !editing && document.activeElement === wrap && $('menu').hidden && $('dialog').hidden;
document.addEventListener('copy', (e) => { if (gridHasFocus() && e.clipboardData) { e.preventDefault(); copySel(false, e); } });
document.addEventListener('cut', (e) => { if (gridHasFocus() && e.clipboardData) { e.preventDefault(); copySel(true, e); } });
// v0.3.2: copiar o cortar TEXTO con el navegador (Ctrl+C en la barra de fórmula, clic derecho → Copiar, el menú de
// Android) deja vieja la celda copiada antes en la app: se olvida. Si no, cuando el navegador no deja leer el
// portapapeles, el botón Pegar usaba esa celda (con las referencias corridas) en vez del texto. Se mira antes que los
// de arriba (captura); el cuadro de texto oculto de clipboardWrite (readonly) es la copia de la propia app.
for (const t of ['copy', 'cut']) {
  document.addEventListener(t, (e) => {
    if (gridHasFocus()) return; // copiar celdas: lo maneja copySel
    const el = e.target;
    if (el && el.readOnly && el !== formula && el !== cellEd) return;
    clip = null;
  }, true);
}
document.addEventListener('paste', (e) => {
  if (!gridHasFocus() || !e.clipboardData) return;
  e.preventDefault();
  pasteSel(clipTableText(e.clipboardData.getData('text/plain'), e.clipboardData.getData('text/html'))); // v0.3.4
});

// ---------- Rellenar (paso 4b-2, v0.0.23) ----------
// Cuadradito en la esquina de abajo a la derecha de la selección: arrastrarlo hacia abajo o a la derecha copia lo
// elegido en las celdas nuevas y sigue las series (números, fechas, «Item 1» → «Item 2»; ver relleno.js); las fórmulas
// se corren como al copiar y pegar, y el formato va con ellas. «Rellenar hacia abajo / a la derecha» (Más… y Ctrl+D /
// Ctrl+R) copia la primera fila/columna del rango en las demás (sin series, como Excel); con una sola fila, la de arriba.
const fillH = $('fill-h');
function placeFill() {
  placeMove(); // borde para mover arrastrando (v0.2.6)
  if (!sheet || view !== 'tabla' || editing || isRO() || fd || (drag && drag.active)) { if (!fd) fillH.hidden = true; return; }
  const R = rect(); const td = cellEl(R.r2, R.c2);
  if (!td) { fillH.hidden = true; return; }
  const b = wrap.getBoundingClientRect(); const q = td.getBoundingClientRect();
  fillH.style.left = `${q.right - b.left - wrap.clientLeft + wrap.scrollLeft}px`;
  fillH.style.top = `${q.bottom - b.top - wrap.clientTop + wrap.scrollTop}px`;
  fillH.hidden = false;
}
// R: lo de origen; axis 'r' (abajo, hasta la fila end) o 'c' (a la derecha, hasta la columna end)
function fillRange(R, axis, end, { series = true, after = null } = {}) {
  if (isRO()) { roNotice(); return; }
  const last = axis === 'r' ? R.r2 : R.c2;
  const n = end - last;
  if (n <= 0) return;
  const dest = axis === 'r' ? { r1: R.r1, c1: R.c1, r2: end, c2: R.c2 } : { r1: R.r1, c1: R.c1, r2: R.r2, c2: end };
  const tgt = axis === 'r' ? { ...dest, r1: R.r2 + 1 } : { ...dest, c1: R.c2 + 1 };
  withUndo(`Rellenado ${rectName(tgt)}`, () => {
    const h = axis === 'r' ? R.r2 - R.r1 + 1 : R.c2 - R.c1 + 1;
    const [a, b] = axis === 'r' ? [R.c1, R.c2] : [R.r1, R.r2];
    for (let L = a; L <= b; L++) {
      const pos = (i) => (axis === 'r' ? [R.r1 + i, L] : [L, R.c1 + i]);
      const src = []; const sty = [];
      for (let i = 0; i < h; i++) { const [r, c] = pos(i); src.push(getCell(r, c)); sty.push(sheet.styles[ref(r, c)] || null); }
      const out = fillLine(src, n, { series, shift: (v, d) => (axis === 'r' ? offsetRefs(v, d, 0) : offsetRefs(v, 0, d)) });
      for (let k = 0; k < n; k++) {
        const [r, c] = pos(h + k); const key = ref(r, c);
        if (out[k] === '') delete sheet.cells[key]; else sheet.cells[key] = out[k];
        const st = sty[k % h];
        if (st) sheet.styles[key] = JSON.parse(JSON.stringify(st)); else delete sheet.styles[key];
      }
    }
    sheet.rows = Math.max(sheet.rows, dest.r2 + 1);
    sheet.cols = Math.max(sheet.cols, dest.c2 + 1);
  });
  const S = after || dest;
  selectRect(S.r1, S.c1, S.r2, S.c2);
}
// Ctrl+D / Ctrl+R y el menú: lo de la primera fila (columna) del rango en las demás; con una sola, desde la de arriba (izquierda)
function fillDown() {
  commit();
  const R = rect();
  if (R.r2 > R.r1) fillRange({ ...R, r2: R.r1 }, 'r', R.r2, { series: false, after: R });
  else if (R.r1 > 0) fillRange({ ...R, r1: R.r1 - 1, r2: R.r1 - 1 }, 'r', R.r2, { series: false, after: R });
  else snack('No hay nada arriba para copiar');
}
function fillRight() {
  commit();
  const R = rect();
  if (R.c2 > R.c1) fillRange({ ...R, c2: R.c1 }, 'c', R.c2, { series: false, after: R });
  else if (R.c1 > 0) fillRange({ ...R, c1: R.c1 - 1, c2: R.c1 - 1 }, 'c', R.c2, { series: false, after: R });
  else snack('No hay nada a la izquierda para copiar');
}
// Arrastre del cuadradito (Pointer Events con captura: anda igual con el dedo y con el mouse; sin esperar)
let fd = null; // { R, x0, y0, x, y, moved, to: { axis, end } | null, raf }
function paintFillPreview() {
  grid.querySelectorAll('td.fl').forEach((x) => x.classList.remove('fl'));
  if (!fd || !fd.to) return;
  const R = fd.R;
  const T = fd.to.axis === 'r' ? { r1: R.r2 + 1, r2: fd.to.end, c1: R.c1, c2: R.c2 } : { r1: R.r1, r2: R.r2, c1: R.c2 + 1, c2: fd.to.end };
  for (let r = T.r1; r <= T.r2; r++) for (let c = T.c1; c <= T.c2; c++) cellEl(r, c)?.classList.add('fl');
}
function fillTrack() {
  const hit = cellAt(fd.x, fd.y);
  if (!hit) return;
  const R = fd.R; const dy = hit.r - R.r2; const dx = hit.c - R.c2;
  const to = dy > 0 && dy >= dx ? { axis: 'r', end: hit.r } : dx > 0 ? { axis: 'c', end: hit.c } : null;
  if (JSON.stringify(to) === JSON.stringify(fd.to)) return;
  fd.to = to;
  paintFillPreview();
  if (to) nameBox.value = `${rectName(R)} → ${to.axis === 'r' ? `fila ${to.end + 1}` : `columna ${colName(to.end)}`}`;
}
function fillScroll() {
  if (!fd) return;
  const b = wrap.getBoundingClientRect(); const E = 36;
  let dx = 0; let dy = 0;
  if (fd.y > b.bottom - E) dy = Math.min(E, fd.y - (b.bottom - E)) / 2;
  if (fd.x > b.right - E) dx = Math.min(E, fd.x - (b.right - E)) / 2;
  if (dx) wrap.scrollLeft += dx;
  if (dy) wrap.scrollTop += dy;
  if (dx || dy) fillTrack();
  fd.raf = requestAnimationFrame(fillScroll);
}
function fillStop() {
  if (!fd) return null;
  const x = fd; fd = null;
  if (x.raf) cancelAnimationFrame(x.raf);
  fillH.classList.remove('drag');
  grid.querySelectorAll('td.fl').forEach((el) => el.classList.remove('fl'));
  ignoreClick = Date.now() + 200;
  return x;
}
fillH.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault(); e.stopPropagation();
  if (isRO()) { roNotice(); return; }
  try { fillH.setPointerCapture(e.pointerId); } catch { /* nada */ }
  fd = { R: rect(), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, to: null, raf: 0 };
  fillH.classList.add('drag');
});
fillH.addEventListener('pointermove', (e) => {
  if (!fd) return;
  fd.x = e.clientX; fd.y = e.clientY;
  if (!fd.moved && Math.hypot(fd.x - fd.x0, fd.y - fd.y0) < 6) return;
  fd.moved = true;
  fillTrack();
  if (!fd.raf) fd.raf = requestAnimationFrame(fillScroll);
});
fillH.addEventListener('pointerup', () => {
  const x = fillStop();
  if (!x) return;
  if (x.to) fillRange(x.R, x.to.axis, x.to.end);
  else { paintSelection(); if (!x.moved) snack('Arrastrá el cuadradito hacia abajo o a la derecha para rellenar'); }
});
fillH.addEventListener('pointercancel', () => { if (fillStop()) paintSelection(); });
fillH.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => placeFill());

// ---------- Mover celdas arrastrando desde el borde de lo elegido (v0.2.6) ----------
// Como Excel y Google Sheets: el borde de lo elegido en la Grilla se agarra y se suelta en otro lado = cortar y pegar
// (las fórmulas que apuntan a lo movido lo siguen: misma lógica de pasteSel con lo cortado, y un solo Deshacer).
// PC: el cursor cambia a «mover» sobre el borde; apretar y arrastrar (con Ctrl al soltar: copia, como Excel). Con el
// dedo: mantener apretado el borde ~0,3 s y arrastrar (si el dedo se mueve antes, desliza la planilla como siempre;
// un toque sin mover = tocar la celda de abajo). Mientras se arrastra se ve dónde va a caer (marco punteado) y el cuadro
// de nombre dice «A1:B3 → D5:E7». Si en el destino hay datos (fuera de lo movido), pregunta antes de reemplazarlos.
// Con varios rangos (Ctrl), filas/columnas enteras que no se ven completas o celdas combinadas en el camino: no aparece.
const moveF = document.createElement('div');
moveF.id = 'move-f'; moveF.className = 'move-f'; moveF.hidden = true; moveF.setAttribute('aria-hidden', 'true');
moveF.innerHTML = ['t', 'b', 'l', 'r'].map((x) => `<div class="mv-e mv-${x}" title="Arrastrar para mover (con Ctrl: copiar)"></div>`).join('');
wrap.appendChild(moveF);
let md = null; // { R, off: { r, c }, x0, y0, x, y, sx, sy, touch, armed, timer, to: { r1, c1, r2, c2 } | null, raf, copy }
function placeMove() {
  if (!sheet || view !== 'tabla' || editing || xr || isRO() || fd || (drag && drag.active) || multiSel() || sheet.g) { if (!md) moveF.hidden = true; return; }
  if (md) return;
  const R = rect();
  const a = cellEl(R.r1, R.c1); const z = cellEl(R.r2, R.c2);
  if (!a || !z) { moveF.hidden = true; return; }
  const b = wrap.getBoundingClientRect(); const p = a.getBoundingClientRect(); const q = z.getBoundingClientRect();
  const ox = -b.left - wrap.clientLeft + wrap.scrollLeft; const oy = -b.top - wrap.clientTop + wrap.scrollTop;
  moveF.style.left = `${p.left + ox}px`; moveF.style.top = `${p.top + oy}px`;
  moveF.style.width = `${Math.max(0, q.right - p.left)}px`; moveF.style.height = `${Math.max(0, q.bottom - p.top)}px`;
  moveF.hidden = false;
}
const mvSize = (R) => ({ h: R.r2 - R.r1, w: R.c2 - R.c1 });
function moveTrack() {
  const hit = cellAt(md.x, md.y);
  if (!hit) return;
  const { h, w } = mvSize(md.R);
  const r1 = Math.max(0, Math.min(9999 - h, hit.r - md.off.r)); const c1 = Math.max(0, Math.min(701 - w, hit.c - md.off.c));
  const to = { r1, c1, r2: r1 + h, c2: c1 + w };
  if (md.to && md.to.r1 === to.r1 && md.to.c1 === to.c1) return;
  md.to = to;
  paintMovePreview();
}
function paintMovePreview() {
  grid.querySelectorAll('td.mv').forEach((x) => x.classList.remove('mv', 'mv-t', 'mv-b', 'mv-l', 'mv-r'));
  if (!md || !md.to) return;
  const T = md.to;
  const rows = vRowEls ? [...vRowEls.keys()].filter((r) => r >= T.r1 && r <= T.r2) : null;
  for (let i = rows ? 0 : T.r1; rows ? i < rows.length : i <= T.r2; i++) {
    const r = rows ? rows[i] : i;
    for (let c = T.c1; c <= T.c2; c++) {
      const el = cellEl(r, c);
      if (!el) continue;
      el.classList.add('mv');
      if (r === T.r1) el.classList.add('mv-t');
      if (r === T.r2) el.classList.add('mv-b');
      if (c === T.c1) el.classList.add('mv-l');
      if (c === T.c2) el.classList.add('mv-r');
    }
  }
  const same = T.r1 === md.R.r1 && T.c1 === md.R.c1;
  nameBox.value = same ? rectName(md.R) : `${rectName(md.R)} → ${rectName(T)}`;
}
function moveScroll() {
  if (!md) return;
  const b = wrap.getBoundingClientRect(); const E = 36;
  let dx = 0; let dy = 0;
  if (md.y > b.bottom - E) dy = Math.min(E, md.y - (b.bottom - E)) / 2;
  else if (md.y < b.top + grid.tHead.offsetHeight + E / 2) dy = -Math.min(E, b.top + grid.tHead.offsetHeight + E / 2 - md.y) / 2;
  if (md.x > b.right - E) dx = Math.min(E, md.x - (b.right - E)) / 2;
  else if (md.x < b.left + E * 1.5) dx = -Math.min(E, b.left + E * 1.5 - md.x) / 2;
  if (dx) wrap.scrollLeft += dx;
  if (dy) wrap.scrollTop += dy;
  if (dx || dy) moveTrack();
  md.raf = requestAnimationFrame(moveScroll);
}
function moveStop() {
  if (!md) return null;
  const x = md; md = null;
  if (x.raf) cancelAnimationFrame(x.raf);
  if (x.timer) clearTimeout(x.timer);
  moveF.classList.remove('drag');
  grid.querySelectorAll('td.mv').forEach((el) => el.classList.remove('mv', 'mv-t', 'mv-b', 'mv-l', 'mv-r'));
  if (x.armed) ignoreClick = Date.now() + (x.touch ? 450 : 250);
  return x;
}
// ¿Lo que cae en el destino (fuera de lo que se mueve) tiene datos? (para preguntar antes de reemplazar, como Excel)
function moveDestUsed(R, T, copy) {
  for (let r = T.r1; r <= T.r2; r++) for (let c = T.c1; c <= T.c2; c++) if ((copy || !inRect(r, c, R)) && getCell(r, c) !== '') return true;
  return false;
}
// Mueve (o copia) el rango R a T (mismo tamaño): lo cortado y pegado de siempre, sin tocar el portapapeles
async function moveCells(R, T, copy = false) {
  if (isRO()) { roNotice(); return false; }
  if (T.r1 === R.r1 && T.c1 === R.c1) return false;
  if (mergesOf().some((M) => overlaps(M, R) || overlaps(M, T))) { snack('No se puede mover arrastrando con celdas combinadas en el medio (usá Cortar y Pegar)'); paintSelection(); return false; }
  if (moveDestUsed(R, T, copy)) {
    const ok = await ask({ title: copy ? 'Copiar celdas' : 'Mover celdas', text: `Ya hay datos en ${rectName(T)}. ¿Reemplazarlos?`, ok: 'Reemplazar' });
    if (!ok) { paintSelection(); return false; }
  }
  const keep = clip;
  grab(!copy, R);
  const txt = clip.text;
  select(T.r1, T.c1, { scroll: false });
  await pasteSel(txt, 'all', { label: `${copy ? 'Copiado' : 'Movido'} ${rectName(R)} → ${rectName(T)}` });
  clip = keep; // lo copiado o cortado antes de arrastrar sigue para Pegar
  selectRect(T.r1, T.c1, T.r2, T.c2);
  return true;
}
function moveArm() {
  if (!md || md.armed) return;
  md.armed = true;
  moveF.classList.add('drag');
  if (md.touch && navigator.vibrate) { try { navigator.vibrate(15); } catch { /* nada */ } }
  moveTrack();
}
moveF.addEventListener('pointerdown', (e) => {
  if (!e.target.classList.contains('mv-e')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault(); e.stopPropagation();
  if (isRO()) { roNotice(); return; }
  const R = rect();
  // Qué celda de lo elegido se agarró (el borde puede caer apenas afuera): así lo movido sigue al dedo/mouse
  const hit = cellAt(e.clientX, e.clientY) || { r: R.r1, c: R.c1 };
  const off = { r: Math.max(0, Math.min(R.r2, hit.r) - R.r1), c: Math.max(0, Math.min(R.c2, hit.c) - R.c1) };
  try { moveF.setPointerCapture(e.pointerId); } catch { /* nada */ }
  const touch = e.pointerType !== 'mouse';
  md = { R, off, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, sx: wrap.scrollLeft, sy: wrap.scrollTop, touch, armed: false, pan: false, timer: 0, to: null, raf: 0, copy: false };
  if (touch) md.timer = setTimeout(() => { if (md && !md.pan) moveArm(); }, 300);
});
moveF.addEventListener('pointermove', (e) => {
  if (!md) return;
  md.x = e.clientX; md.y = e.clientY;
  const dist = Math.hypot(md.x - md.x0, md.y - md.y0);
  if (dist > (md.maxd || 0)) md.maxd = dist;
  if (!md.armed) {
    if (md.touch) { // con el dedo, antes de mantener: desliza la planilla (el borde no la deja deslizar sola)
      if (md.pan || dist >= 8) { md.pan = true; clearTimeout(md.timer); wrap.scrollLeft = md.sx - (md.x - md.x0); wrap.scrollTop = md.sy - (md.y - md.y0); }
      return;
    }
    if (dist < 5) return;
    moveArm();
  }
  moveTrack();
  if (!md.raf) md.raf = requestAnimationFrame(moveScroll);
});
moveF.addEventListener('pointerup', async (e) => {
  const x = moveStop();
  if (!x) return;
  if (!x.armed) {
    if (!x.pan) { // un toque sin mover: lo mismo que tocar la celda que hay debajo
      const els = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [];
      const td = els.map((el) => el && el.closest && el.closest('#grid td[data-r]')).find(Boolean);
      if (td) td.click();
    }
    // Con el dedo, el navegador manda después su propio clic a la celda de abajo: no cuenta (ya se hizo acá)
    if (x.touch) ignoreClick = Date.now() + 450;
    placeFill();
    return;
  }
  if (x.touch && (x.maxd || 0) < 10) { // con el dedo, mantener y soltar sin mover: el menú de la celda, como siempre
    paintSelection();
    const els = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [];
    const td = els.map((el) => el && el.closest && el.closest('#grid td[data-r]')).find(Boolean);
    if (td) td.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY }));
    return;
  }
  if (!x.to || (x.to.r1 === x.R.r1 && x.to.c1 === x.R.c1)) { paintSelection(); return; }
  await moveCells(x.R, x.to, !!(e.ctrlKey || e.metaKey));
});
moveF.addEventListener('pointercancel', () => { if (moveStop()) paintSelection(); });
moveF.addEventListener('contextmenu', (e) => e.preventDefault());
// Los toques en el borde no llegan a la grilla (sus toques eligen rangos o abren el menú): acá se manejan con Pointer Events
for (const t of ['touchstart', 'touchmove', 'touchcancel']) moveF.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
// Sin el clic que el navegador arma al levantar el dedo (caería en lo que quedó abajo: la celda o el menú recién abierto)
moveF.addEventListener('touchend', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
moveF.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }); // el clic que arma el navegador después del toque (ya se manejó en pointerup)

// ---------- Alineación de celdas (v0.0.15) ----------
// Horizontal (automática / izquierda / centro / derecha), vertical (arriba / medio / abajo) y «Ajustar texto», sobre la
// celda o el rango elegido. Usa las mismas claves del formato importado (styles[k].ha, va, wr): se ve en la grilla, se
// sincroniza por celda (Yjs) y va y viene con el .xlsx. Vertical «Abajo» = sin va (lo de fábrica de Excel).
// Panel: hoja inferior que queda abierta (se ve la grilla arriba) hasta tocar afuera o «Listo».
const AL_H = [['', 'Auto'], ['left', 'Izquierda'], ['center', 'Centro'], ['right', 'Derecha']];
const AL_V = [['top', 'Arriba'], ['middle', 'Medio'], ['', 'Abajo']];
const AL_TXT = { left: 'a la izquierda', center: 'al centro', right: 'a la derecha', '': 'automática', top: 'arriba', middle: 'al medio' };
// Iconos chicos (líneas de texto en un cuadro), sin imágenes
function alIcon(kind) {
  const L = (x1, y, x2) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`;
  const svg = (inner) => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${inner}</svg>`;
  if (kind === 'left') return svg(L(3, 5, 17) + L(3, 10, 12) + L(3, 15, 15));
  if (kind === 'center') return svg(L(3, 5, 17) + L(6, 10, 14) + L(4, 15, 16));
  if (kind === 'right') return svg(L(3, 5, 17) + L(8, 10, 17) + L(5, 15, 17));
  if (kind === 'auto') return svg(L(3, 5, 12) + L(3, 10, 9) + L(11, 15, 17));
  const box = '<rect x="2.5" y="2.5" width="15" height="15" rx="2" stroke-width="1.4"/>';
  if (kind === 'top') return svg(box + L(6, 6.5, 14));
  if (kind === 'middle') return svg(box + L(6, 10, 14));
  if (kind === 'bottom') return svg(box + L(6, 13.5, 14));
  return svg(L(3, 5, 17) + '<path d="M3 10h11a3 3 0 0 1 0 6h-3"/><path d="M12.5 14l-2 2 2 2"/>' + L(3, 15, 7)); // ajustar texto
}
// Celdas del rango elegido (las filas/columnas enteras, hasta el tamaño de la grilla)
// v0.2.2: con varios rangos (Ctrl + clic), las celdas de todos (cada una una vez)
function eachInRect(fn) {
  const all = rects(); const seen = all.length > 1 ? new Set() : null;
  for (const R of all) {
    for (let r = R.r1; r <= Math.min(R.r2, sheet.rows - 1); r++) {
      for (let c = R.c1; c <= Math.min(R.c2, sheet.cols - 1); c++) {
        const k = ref(r, c);
        if (seen) { if (seen.has(k)) continue; seen.add(k); }
        fn(k);
      }
    }
  }
}
function setStyleKey(k, key, val) {
  const st = { ...(sheet.styles[k] || {}) };
  if (val) st[key] = val; else delete st[key];
  if (Object.keys(st).length) sheet.styles[k] = st; else delete sheet.styles[k];
}
// key: 'ha' | 'va' | 'wr'; para 'wr', val = true/false
function setAlign(key, val) {
  commit();
  if (isRO()) { roNotice(); return; }
  const R = rect(); const keep = { sel, far };
  const what = key === 'wr' ? (val ? 'Ajustar texto' : 'Sin ajustar texto') : key === 'ha' ? `Alineado ${AL_TXT[val]}` : `Alineado ${val ? AL_TXT[val] : 'abajo'}`;
  withUndo(`${what} (${rectName(R)})`, () => { eachInRect((k) => setStyleKey(k, key, key === 'wr' ? (val ? 1 : 0) : val)); });
  sel = keep.sel; far = keep.far; paintSelection();
  if (alignOpen) drawAlign();
}
let alignOpen = false;
function showAlign() {
  commit();
  if (isRO()) { roNotice(); return; }
  alignOpen = true;
  drawAlign();
  $('menu').hidden = false; scrim.hidden = false;
}
function drawAlign() {
  const st = sheet.styles[ref(sel.r, sel.c)] || {};
  const ha = H_ALIGN[st.ha] && ['left', 'center', 'right'].includes(st.ha) ? st.ha : st.ha ? null : ''; // null = otra (importada)
  const va = st.va === 'center' ? 'middle' : st.va === 'top' || st.va === 'middle' ? st.va : '';
  let allWrap = true;
  eachInRect((k) => { if (!(sheet.styles[k] && sheet.styles[k].wr)) allWrap = false; });
  const seg = (key, opts, cur) => `<div class="al-seg" role="group">${opts.map(([v, l]) => `<button type="button" class="al-b${v === cur ? ' on' : ''}" data-k="${key}" data-v="${v}" aria-pressed="${v === cur}">`
    + `${alIcon(v || (key === 'ha' ? 'auto' : 'bottom'))}<small>${l}</small></button>`).join('')}</div>`;
  $('menu-title').textContent = `Alineación de ${rectName()}`;
  $('menu-items').innerHTML = `<div class="al-panel">`
    + `<div class="al-lbl">Horizontal</div>${seg('ha', AL_H, ha)}`
    + `<div class="al-lbl">Vertical</div>${seg('va', AL_V, va)}`
    + `<button type="button" class="al-wrap${allWrap ? ' on' : ''}" data-k="wr" aria-pressed="${allWrap}">${alIcon('wrap')}<span>Ajustar texto</span><b>${allWrap ? 'Sí' : 'No'}</b></button>`
    + `<p class="al-nota">«Auto»: los números a la derecha y el texto a la izquierda. Con «Ajustar texto», la fila crece para mostrar todo.</p>`
    + `<div class="al-fin"><button type="button" class="text-btn" data-k="ok">Listo</button></div></div>`;
}
$('menu-items').addEventListener('click', (e) => {
  if (!alignOpen) return;
  const b = e.target.closest('[data-k]');
  if (!b) return;
  if (b.dataset.k === 'ok') { closeMenu(); return; }
  if (b.dataset.k === 'wr') setAlign('wr', !b.classList.contains('on'));
  else setAlign(b.dataset.k, b.dataset.v);
});

// ---------- Formato de celda (v0.0.18) ----------
// Negrita, cursiva, subrayado, tachado, fuente y tamaño (fn, fs; v0.0.24), color del texto, relleno, bordes (bd; v0.0.24)
// y formato de número/fecha/moneda (nf), sobre la celda o el rango elegido. Mismas claves que el formato importado (b, i, u, s, fc, bg, nf): se ve en la Grilla y en el Reporte, se
// sincroniza por celda y va y viene con el .xlsx. Panel en la hoja inferior, como la alineación; cada toque, con Deshacer.
const FC_COLS = ['#000000', '#7F7F7F', '#C00000', '#FF0000', '#ED7D31', '#BF8F00', '#00B050', '#0070C0', '#002060', '#7030A0', '#FFFFFF'];
const BG_COLS = ['#F2F2F2', '#D9D9D9', '#FFC7CE', '#FCE4D6', '#FFF2CC', '#FFFF00', '#C6EFCE', '#DDEBF7', '#BDD7EE', '#E4DFEC', '#FFE5F1'];
const NF_OPTS = [
  ['', 'Automático'], ['0', 'Número'], ['#,##0.00', 'Número con 2 decimales'], ['#,##0', 'Con separador de miles'],
  ['"$ "#,##0.00', 'Moneda ($)'], ['0%', 'Porcentaje'], ['0.00%', 'Porcentaje con 2 decimales'],
  ['dd/mm/yyyy', 'Fecha'], ['d "de" mmmm "de" yyyy', 'Fecha larga'], ['dd/mm/yyyy hh:mm', 'Fecha y hora'], ['hh:mm', 'Hora'], ['@', 'Texto (tal cual)'],
];
const FMT_TXT = { b: 'Negrita', i: 'Cursiva', u: 'Subrayado', s: 'Tachado' };
// Fuente y tamaño (v0.0.24): fn = nombre de la fuente (como en Excel), fs = tamaño en puntos
const FONTS = ['Calibri', 'Arial', 'Verdana', 'Times New Roman', 'Georgia', 'Courier New'];
const FS_OPTS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];
// Bordes (v0.0.24): «lápiz» (estilo y color elegidos) y dónde ponerlo. st = estilos de Excel (los mismos del .xlsx)
const BD_ST = [['thin', 'Fino'], ['medium', 'Medio'], ['thick', 'Grueso'], ['dotted', 'Puntos'], ['dashed', 'Guiones'], ['double', 'Doble']];
const BD_COLS = ['#000000', '#7F7F7F', '#C00000', '#ED7D31', '#00B050', '#0070C0', '#7030A0'];
const BD_WHERE = [['all', 'Todos'], ['out', 'Exterior'], ['in', 'Internos'], ['none', 'Ninguno'], ['t', 'Arriba'], ['b', 'Abajo'], ['l', 'Izquierda'], ['r', 'Derecha']];
let bdPen = { st: 'thin', c: '#000000' };
// Ícono de cada «dónde»: cuadrado de 2 × 2 con las líneas que se ponen marcadas
function bdIcon(w) {
  const on = { t: [[3, 3, 21, 3]], b: [[3, 21, 21, 21]], l: [[3, 3, 3, 21]], r: [[21, 3, 21, 21]], in: [[12, 3, 12, 21], [3, 12, 21, 12]] };
  on.out = [...on.t, ...on.b, ...on.l, ...on.r]; on.all = [...on.out, ...on.in]; on.none = [];
  const ln = (a, x) => `<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"${x}/>`;
  const faint = [...on.out, ...on.in].map((a) => ln(a, ' stroke="#9AA59F" stroke-width="1" stroke-dasharray="2 2"')).join('');
  return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${faint}${on[w].map((a) => ln(a, ' stroke="currentColor" stroke-width="2.6"')).join('')}</svg>`;
}
const OPP = { t: ['b', -1, 0], b: ['t', 1, 0], l: ['r', 0, -1], r: ['l', 0, 1] };
function setSide(r, c, side, val) {
  const k = ref(r, c);
  const bd = { ...((sheet.styles[k] && sheet.styles[k].bd) || {}) };
  if (val) bd[side] = { ...val }; else delete bd[side];
  setStyleKey(k, 'bd', Object.keys(bd).length ? bd : 0);
}
// Una línea entre dos celdas se guarda en las dos (como Excel), así quitarla o cambiarla no deja la de la vecina
function setEdge(r, c, side, val) {
  setSide(r, c, side, val);
  const [o, dr, dc] = OPP[side]; const r2 = r + dr; const c2 = c + dc;
  if (r2 >= 0 && c2 >= 0 && r2 < sheet.rows && c2 < sheet.cols) setSide(r2, c2, o, val);
}
function setBorders(where) {
  commit();
  if (isRO()) { roNotice(); return; }
  const keep = { sel, far };
  const pen = where === 'none' ? null : { st: bdPen.st, c: bdPen.c };
  const name = BD_WHERE.find(([x]) => x === where)[1];
  // v0.2.3: con varios rangos (Ctrl), a cada uno
  withUndo(`Bordes: ${name.toLowerCase()} (${rectName(rect())})`, () => {
    for (const R of rects()) {
      const r2 = Math.min(R.r2, sheet.rows - 1); const c2 = Math.min(R.c2, sheet.cols - 1);
      for (let r = R.r1; r <= r2; r++) {
        for (let c = R.c1; c <= c2; c++) {
          const T = r === R.r1; const B = r === r2; const L = c === R.c1; const Rt = c === c2;
          const sides = where === 'all' || where === 'none' ? ['t', 'r', 'b', 'l']
            : where === 'out' ? [T && 't', B && 'b', L && 'l', Rt && 'r']
              : where === 'in' ? [!T && 't', !B && 'b', !L && 'l', !Rt && 'r']
                : [(where === 't' && T) || (where === 'b' && B) || (where === 'l' && L) || (where === 'r' && Rt) ? where : null];
          for (const sd of sides) if (sd) setEdge(r, c, sd, pen);
        }
      }
    }
  });
  sel = keep.sel; far = keep.far; paintSelection();
  if (fmtOpen) drawFmt();
}
// v0.2.3: los bordes que ya tiene lo elegido (cada línea una vez, también la que está guardada solo en la vecina)
function bordersInSel() {
  const out = []; const seen = new Set();
  const bdOf = (r, c) => (r >= 0 && c >= 0 && r < sheet.rows && c < sheet.cols && sheet.styles[ref(r, c)] && sheet.styles[ref(r, c)].bd) || null;
  for (const R of rects()) {
    const r2 = Math.min(R.r2, sheet.rows - 1); const c2 = Math.min(R.c2, sheet.cols - 1);
    for (let r = R.r1; r <= r2; r++) {
      for (let c = R.c1; c <= c2; c++) {
        const own = bdOf(r, c);
        for (const sd of ['t', 'r', 'b', 'l']) {
          const [o, dr, dc] = OPP[sd];
          const nb = bdOf(r + dr, c + dc);
          const b = (own && own[sd]) || (nb && nb[o]);
          if (!b) continue;
          // la misma línea vista desde las dos celdas cuenta una vez
          const id = sd === 't' || sd === 'l' ? `${r + dr},${c + dc},${o}` : `${r},${c},${sd}`;
          if (seen.has(id)) continue;
          seen.add(id); out.push([r, c, sd, b]);
        }
      }
    }
  }
  return out;
}
// v0.2.3: elegir otra línea (grosor/estilo) o color con algo elegido cambia en el momento los bordes que ya tiene
// (quedan donde estaban); sin bordes, queda elegido para el próximo «dónde». Devuelve si cambió algo.
function restyleBorders(prop, v) {
  bdPen = { ...bdPen, [prop]: v };
  commit();
  if (!sheet || isRO()) return false;
  const found = bordersInSel().filter(([, , , b]) => b[prop] !== v || (prop === 'c' && String(b.c).toUpperCase() !== v));
  const any = bordersInSel().length > 0;
  if (!found.length) return any;
  const keep = { sel, far };
  const what = prop === 'st' ? `línea ${BD_ST.find(([x]) => x === v)[1].toLowerCase()}` : 'color de la línea';
  withUndo(`Bordes: ${what} (${rectName(rect())})`, () => {
    for (const [r, c, sd, b] of found) setEdge(r, c, sd, { st: b.st, c: b.c, [prop]: v });
  });
  sel = keep.sel; far = keep.far; paintSelection();
  return true;
}
let fmtOpen = false;
function setFmt(key, v, label) {
  commit();
  if (isRO()) { roNotice(); return; }
  const R = rect(); const keep = { sel, far };
  withUndo(`${label} (${rectName(R)})`, () => { eachInRect((k) => setStyleKey(k, key, v)); });
  sel = keep.sel; far = keep.far; paintSelection();
  if (fmtOpen) drawFmt();
}
// Negrita, cursiva…: si todo el rango ya la tiene, se saca; si no, se pone en todo
function toggleFmt(key) {
  if (isRO()) { roNotice(); return; }
  let all = true;
  eachInRect((k) => { if (!(sheet.styles[k] && sheet.styles[k][key])) all = false; });
  setFmt(key, all ? 0 : 1, `${FMT_TXT[key]}: ${all ? 'no' : 'sí'}`);
}
function showFmt() {
  commit();
  if (isRO()) { roNotice(); return; }
  fmtOpen = true; alignOpen = false;
  drawFmt();
  $('menu').hidden = false; scrim.hidden = false;
}
function drawFmt() {
  const st = sheet.styles[ref(sel.r, sel.c)] || {};
  const all = (key) => { let a = true; eachInRect((k) => { if (!(sheet.styles[k] && sheet.styles[k][key])) a = false; }); return a; };
  const tog = (k, html) => { const on = all(k); return `<button type="button" class="al-b fm-t${on ? ' on' : ''}" data-f="${k}" aria-pressed="${on}" aria-label="${FMT_TXT[k]}">${html}<small>${FMT_TXT[k]}</small></button>`; };
  const sw = (key, list, none) => `<div class="fm-sw" role="group">`
    + `<button type="button" class="sw sw-none${!st[key] ? ' on' : ''}" data-f="${key}" data-v="" aria-label="${none}">${none === 'Automático' ? 'A' : '∅'}</button>`
    + list.map((c) => `<button type="button" class="sw${String(st[key]).toUpperCase() === c ? ' on' : ''}" data-f="${key}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')
    + '</div>';
  // Ejemplo de cada formato con el valor de la celda (o uno de muestra)
  const raw = getCell(sel.r, sel.c);
  const v = isFormula(raw) ? resultAt(sel.r, sel.c) : raw;
  const n = typeof v === 'number' ? v : toNumber(v)?.n;
  const d = typeof v === 'string' ? toDate(v) : null;
  const sample = (nf) => {
    if (!nf) return '';
    if (nf === '@') return raw && !isFormula(raw) ? raw : 'como se escribe';
    const isD = /[dmyh]/.test(nf.replace(/"[^"]*"/g, ''));
    const x = isD ? (d ? (d.date.getTime() - Date.UTC(1899, 11, 30)) / 86400000 : n != null && n > 1 ? n : 46381.5) : n != null ? n : 1234.5;
    return formatNumber(x, nf);
  };
  const cur = st.nf || '';
  const known = NF_OPTS.some(([x]) => x === cur);
  const fnCur = st.fn || ''; const fsCur = st.fs ? +st.fs : 0;
  const fonts = fnCur && !FONTS.includes(fnCur) ? [fnCur, ...FONTS] : FONTS;
  const sizes = fsCur && !FS_OPTS.includes(fsCur) ? [...FS_OPTS, fsCur].sort((a, b) => a - b) : FS_OPTS;
  const bdCss = (x) => `${BORDER[x].replace(/^3px/, '4px')} currentColor`;
  $('menu-title').textContent = `Formato de ${rectName()}`;
  $('menu-items').innerHTML = '<div class="al-panel">'
    + `<div class="al-lbl">Estilo</div><div class="al-seg">${tog('b', '<b>N</b>')}${tog('i', '<i>K</i>')}${tog('u', '<u>S</u>')}${tog('s', '<s>abc</s>')}</div>`
    + `<div class="al-lbl">Fuente</div><div class="fm-nf fm-fn">`
    + `<button type="button" class="fm-o${!fnCur ? ' on' : ''}" data-f="fn" data-v=""><span>Automática</span></button>`
    + fonts.map((f) => `<button type="button" class="fm-o${f === fnCur ? ' on' : ''}" data-f="fn" data-v="${esc(f)}"><span style="font-family:${esc(fontStack(f))}">${esc(f)}</span></button>`).join('')
    + '</div>'
    + `<div class="al-lbl">Tamaño de letra (puntos)</div><div class="fm-sw fm-fs" role="group">`
    + `<button type="button" class="sw${!fsCur ? ' on' : ''}" data-f="fs" data-v="" aria-label="Tamaño normal">A</button>`
    + sizes.map((z) => `<button type="button" class="sw${z === fsCur ? ' on' : ''}" data-f="fs" data-v="${z}">${z}</button>`).join('')
    + '</div>'
    + `<div class="al-lbl">Color del texto</div>${sw('fc', FC_COLS, 'Automático')}`
    + `<div class="al-lbl">Relleno</div>${sw('bg', BG_COLS, 'Sin relleno')}`
    + '<div class="al-lbl">Bordes</div><div class="fm-bd">'
    + BD_WHERE.map(([w, l]) => `<button type="button" class="al-b fm-bw" data-f="bdw" data-v="${w}">${bdIcon(w)}<small>${l}</small></button>`).join('')
    + '</div><div class="fm-sub">Línea</div><div class="fm-bst" role="group">'
    + BD_ST.map(([x, l]) => `<button type="button" class="fm-o${bdPen.st === x ? ' on' : ''}" data-f="bds" data-v="${x}" aria-label="${l}"><i style="border-top:${bdCss(x)};color:${bdPen.c}"></i><small>${l}</small></button>`).join('')
    + '</div><div class="fm-sub">Color de la línea</div><div class="fm-sw" role="group">'
    + BD_COLS.map((c) => `<button type="button" class="sw${bdPen.c === c ? ' on' : ''}" data-f="bdc" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')
    + '</div><p class="al-nota">Elegí la línea y el color, y después dónde va el borde. Si lo elegido ya tiene bordes, tocar otra línea u otro color los cambia en el momento (quedan donde están). «Ninguno» los saca (también la línea compartida con las celdas de al lado).</p>'
    + `<div class="al-lbl">Número, fecha o moneda</div><div class="fm-nf">`
    + (known ? '' : `<button type="button" class="fm-o on" data-f="nf" data-v="${esc(cur)}"><span>Importado: ${esc(cur)}</span><small>${esc(sample(cur))}</small></button>`)
    + NF_OPTS.map(([x, l]) => `<button type="button" class="fm-o${x === cur ? ' on' : ''}" data-f="nf" data-v="${esc(x)}"><span>${l}</span><small>${esc(sample(x))}</small></button>`).join('')
    + '</div><p class="al-nota">El formato cambia cómo se ve el número o la fecha; lo escrito en la celda queda igual. «Automático»: como se escribió.</p>'
    + '<div class="al-fin"><button type="button" class="text-btn" data-f="ok">Listo</button></div></div>';
}
$('menu-items').addEventListener('click', (e) => {
  if (!fmtOpen) return;
  const b = e.target.closest('[data-f]');
  if (!b) return;
  const f = b.dataset.f;
  if (f === 'ok') { closeMenu(); return; }
  if (FMT_TXT[f]) { toggleFmt(f); return; }
  const v = b.dataset.v || '';
  if (f === 'bdw') { setBorders(v); return; }
  if (f === 'bds' || f === 'bdc') { // v0.2.3: cambia los bordes que ya hay en lo elegido
    const did = restyleBorders(f === 'bds' ? 'st' : 'c', v); drawFmt();
    if (!did) snack('Ahora elegí dónde va el borde (Todos, Exterior…)');
    return;
  }
  if (f === 'fn') { setFmt('fn', v, v ? `Fuente: ${v}` : 'Fuente automática'); return; }
  if (f === 'fs') { setFmt('fs', v ? +v : 0, v ? `Tamaño: ${v} pt` : 'Tamaño normal'); return; }
  if (f === 'nf') { const o = NF_OPTS.find(([x]) => x === v); setFmt('nf', v, `Formato: ${o ? o[1] : v}`); return; }
  setFmt(f, v, f === 'fc' ? (v ? 'Color del texto' : 'Color automático') : (v ? 'Relleno' : 'Sin relleno'));
});

// ---------- Formato condicional (v0.2.3) ----------
// Reglas por hoja en sheet.cf (condicional.js): cambian cómo se ve una celda según su valor (relleno, color, negrita…,
// escalas de colores y barras de datos), sin tocar su formato propio. Se ven en la Grilla y en el Reporte (no en la
// Ficha), van al Deshacer (m:cf), se sincronizan (Yjs «cf») y van y vienen con el .xlsx. Se manejan en un diálogo:
// barra de formatos (botón de barras), Más… / mantener apretada una celda → «Formato condicional…».
var cfCache = null; // { gen, cells, cf, rows, cols, map }
var cfDrawn = ''; // firma del formato condicional dibujado en la Grilla (para saber si hay que volver a dibujar)
function cfList() { return sheet && Array.isArray(sheet.cf) ? sheet.cf : []; }
function cfMapNow() {
  const rules = cfList();
  if (!rules.length) return new Map();
  if (cfCache && cfCache.gen === calcGen && cfCache.cells === sheet.cells && cfCache.cf === sheet.cf && cfCache.rows === sheet.rows && cfCache.cols === sheet.cols) return cfCache.map;
  const calc = calcNow();
  let map;
  try {
    map = cfCompute(rules, {
      rows: sheet.rows, cols: sheet.cols,
      cell: (r, c) => {
        const k = ref(r, c); const raw = sheet.cells[k];
        if (raw == null || raw === '') return null;
        if (isFormula(raw)) { const v = calc.get(k); if (v instanceof FErr) return { v: null, t: String(v.code || ''), err: true }; return { v, t: valueText(v) }; }
        return { v: raw, t: raw };
      },
      formula: (f, dr, dc) => {
        try { const x = calc.evalText(offsetRefs(f, dr, dc)); return x instanceof FErr || (x && x.rng) ? null : x; } catch { return null; }
      },
    });
  } catch (e) { console.warn('Planillas: formato condicional', e); map = new Map(); }
  cfCache = { gen: calcGen, cells: sheet.cells, cf: sheet.cf, rows: sheet.rows, cols: sheet.cols, map };
  return map;
}
const cfSig = (m) => { let s = ''; for (const [k, f] of m) s += `${k}${JSON.stringify(f)}`; return s; };
function cfStyles(base, m) {
  cfDrawn = cfSig(m);
  const o = { ...base };
  for (const [k, f] of m) o[k] = { ...(base[k] || {}), ...f };
  return o;
}
// Formato de una celda con el condicional encima (Reporte)
function cfAt(k, st) {
  if (!cfList().length) return st;
  const f = cfMapNow().get(k);
  return f ? { ...(st || {}), ...f } : st;
}
// Después de escribir o borrar: si el formato condicional cambió, se vuelve a dibujar la Grilla
function cfAfterEdit() {
  if (!sheet || view !== 'tabla') { if (!cfList().length) cfDrawn = ''; return; }
  if (!cfList().length) { if (cfDrawn) { cfDrawn = ''; refresh(); } return; }
  if (cfSig(cfMapNow()) !== cfDrawn) refresh();
}
const CF_BG = ['#FFC7CE', '#FFEB9C', '#C6EFCE', '#DDEBF7', '#E4DFEC', '#FCE4D6', '#FFFF00', '#F2F2F2', '#D9D9D9'];
const CF_FC = ['#9C0006', '#9C5700', '#006100', '#C00000', '#0070C0', '#7030A0', '#000000', '#7F7F7F', '#FFFFFF'];
const CF_SC = ['#F8696B', '#FFEB84', '#63BE7B', '#5A8AC6', '#FFFFFF', '#F8CBAD', '#FCFCFF'];
const CF_DB = ['#638EC6', '#63C384', '#FF555A', '#FFB628', '#008AEF', '#D6007B'];
// Muestra de cómo se ve una regla
function cfChip(x) {
  if (x.t === 'cs2' || x.t === 'cs3') {
    const cs = x.t === 'cs2' ? [x.c1 || '#F8696B', x.c2 || '#63BE7B'] : [x.c1 || '#F8696B', x.c2 || '#FFEB84', x.c3 || '#63BE7B'];
    return `<span class="cf-chip" style="background:linear-gradient(90deg,${cs.join(',')})"></span>`;
  }
  if (x.t === 'db') return `<span class="cf-chip" style="background:linear-gradient(90deg,${x.dc || '#638EC6'}B3 60%,#fff 60%)"></span>`;
  const st = `${x.bg ? `background:${x.bg};` : ''}${x.fc ? `color:${x.fc};` : ''}${x.b ? 'font-weight:700;' : ''}${x.i ? 'font-style:italic;' : ''}${x.s ? 'text-decoration:line-through;' : ''}`;
  return `<span class="cf-chip cf-chip-t" style="${st}">AaBb</span>`;
}
const cfSelText = () => rects().map((R) => rectName(R)).join(', ');
let cfEd = null; // regla que se está editando: { …regla, _i: lugar en la lista (-1 = nueva) }
function showCf() {
  commit();
  if (!sheet) return;
  if (view !== 'tabla' && view !== 'reporte') { snack('El formato condicional se ve en la Grilla y en el Reporte'); }
  closeMenu(); fbClose();
  cfEd = null;
  openDialog('Formato condicional', '<div id="cf-box" class="cf-box"></div>', []);
  drawCf();
}
function drawCf() {
  const box = $('cf-box');
  if (!box) return;
  if (cfEd) { drawCfEd(box); return; }
  $('dialog-title').textContent = `Formato condicional · ${hojaName()}`;
  const list = cfList(); const ro = isRO();
  const selR = rects();
  const touches = (x) => { const Rs = cfRanges(x.r, sheet.rows, sheet.cols) || []; return Rs.some((A) => selR.some((B) => A.r1 <= B.r2 && B.r1 <= A.r2 && A.c1 <= B.c2 && B.c1 <= A.c2)); };
  box.innerHTML = (ro ? '<p class="cf-n">Solo podés verla: no se pueden cambiar las reglas.</p>' : `<button type="button" class="text-btn cf-new" data-a="new">+ Regla nueva para ${esc(cfSelText())}</button>`)
    + (list.length ? `<p class="cf-n">${list.length === 1 ? '1 regla' : `${list.length} reglas`} en esta hoja. Si dos cambian lo mismo, gana la de más arriba.</p>` : '<p class="cf-n">Esta hoja no tiene reglas. Una regla cambia cómo se ve cada celda según su valor (por ejemplo, en rojo las menores que 0).</p>')
    + list.map((x, i) => `<div class="cf-row${touches(x) ? ' cf-aqui' : ''}" data-i="${i}">${cfChip(x)}`
      + `<button type="button" class="cf-txt" data-a="edit"${ro ? ' disabled' : ''}><b>${esc(cfDesc(x))}</b><small>${esc(x.r)}${touches(x) ? ' · toca lo elegido' : ''}</small></button>`
      + (ro ? '' : `<span class="cf-acts"><button type="button" class="cf-ib" data-a="up" aria-label="Subir (más prioridad)" title="Subir (más prioridad)"${i === 0 ? ' disabled' : ''}>▲</button>`
        + `<button type="button" class="cf-ib" data-a="down" aria-label="Bajar" title="Bajar"${i === list.length - 1 ? ' disabled' : ''}>▼</button>`
        + `<button type="button" class="cf-ib cf-del" data-a="del" aria-label="Borrar la regla" title="Borrar la regla">✕</button></span>`)
      + '</div>').join('')
    + `<div class="cf-fin">${!ro && list.some(touches) ? `<button type="button" class="text-btn danger" data-a="clrsel">Borrar las de ${esc(cfSelText())}</button>` : ''}`
    + `${!ro && list.length > 1 ? '<button type="button" class="text-btn danger" data-a="clrall">Borrar todas</button>' : ''}<button type="button" class="text-btn" data-a="close">Listo</button></div>`;
}
function cfSave(list, label) {
  if (isRO()) { roNotice(); return; }
  const keep = { sel, far };
  withUndo(label, () => { sheet.cf = list; });
  sel = keep.sel; far = keep.far; if (view === 'tabla') paintSelection();
}
const cfNewId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
function drawCfEd(box) {
  const x = cfEd; const T = cfTipo(x.t) || CF_TIPOS[0]; const sc = CF_SCALE(x.t);
  $('dialog-title').textContent = x._i < 0 ? 'Regla nueva' : 'Editar la regla';
  const groups = [];
  for (const t of CF_TIPOS) { let g = groups.find((y) => y.n === t[3]); if (!g) { g = { n: t[3], l: [] }; groups.push(g); } g.l.push(t); }
  const sw = (key, cols, none) => `<div class="fm-sw cf-sw">${none ? `<button type="button" class="sw sw-none${!x[key] ? ' on' : ''}" data-k="${key}" data-v="" aria-label="${none}">∅</button>` : ''}`
    + cols.map((c) => `<button type="button" class="sw${String(x[key] || '').toUpperCase() === c ? ' on' : ''}" data-k="${key}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('') + '</div>';
  const ph = x.t === 'fx' ? `=${colName((cfRanges(x.r, sheet.rows, sheet.cols) || [{ c1: 0 }])[0].c1 || 0)}${((cfRanges(x.r, sheet.rows, sheet.cols) || [{ r1: 0 }])[0].r1 || 0) + 1}>10`
    : ['tx', 'ntx', 'ts', 'te'].includes(x.t) ? 'texto' : x.t === 'top' || x.t === 'bot' ? '10' : 'número, fecha, texto o =fórmula';
  let html = `<label class="cf-l">Se aplica a (rango; varios con «,»)<input id="cf-r" class="cf-in" value="${esc(x.r || '')}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>`
    + `<button type="button" class="text-btn cf-usar" data-a="usesel">Usar lo elegido (${esc(cfSelText())})</button>`
    + `<label class="cf-l">Dar formato si la celda…<select id="cf-t" class="cf-in">${groups.map((g) => `<optgroup label="${esc(g.n)}">${g.l.map((t) => `<option value="${t[0]}"${t[0] === x.t ? ' selected' : ''}>${esc(t[1])}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  if (T[2] >= 1) html += `<div class="cf-vals"><input id="cf-v" class="cf-in" value="${esc(x.v || '')}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false" enterkeyhint="done"${x.t === 'top' || x.t === 'bot' ? ' inputmode="numeric"' : ''}>`
    + (T[2] === 2 ? `<span>y</span><input id="cf-v2" class="cf-in" value="${esc(x.v2 || '')}" autocomplete="off" spellcheck="false" enterkeyhint="done">` : '')
    + (x.t === 'top' || x.t === 'bot' ? `<label class="cf-p"><input type="checkbox" id="cf-p"${x.p ? ' checked' : ''}> %</label>` : '') + '</div>';
  if (x.t === 'fx') html += '<p class="cf-n">La fórmula se escribe para la primera celda del rango y se corre a las demás (con «$» queda fija). Ejemplo: <b>=$C2="Pagado"</b> pinta toda la fila si la columna C dice Pagado.</p>';
  else if (T[2] >= 1 && x.t !== 'top' && x.t !== 'bot' && !['tx', 'ntx', 'ts', 'te'].includes(x.t)) html += '<p class="cf-n">Números (1,5 · 10 %), fechas (dd/mm/aaaa), texto, o una fórmula que empiece con «=» (por ejemplo <b>=$B$1</b>). Las celdas vacías no cuentan.</p>';
  if (sc) {
    if (x.t === 'db') html += `<div class="al-lbl">Color de la barra</div>${sw('dc', CF_DB)}`;
    else {
      html += `<div class="al-lbl">Color del menor</div>${sw('c1', CF_SC)}`;
      html += `<div class="al-lbl">${x.t === 'cs3' ? 'Color del medio (la mediana)' : 'Color del mayor'}</div>${sw('c2', CF_SC)}`;
      if (x.t === 'cs3') html += `<div class="al-lbl">Color del mayor</div>${sw('c3', CF_SC)}`;
    }
  } else {
    html += '<div class="al-lbl">Formato</div><div class="cf-pre">'
      + CF_PRESETS.map((p, i) => `<button type="button" class="cf-pb" data-pre="${i}" style="${p.bg ? `background:${p.bg};` : ''}${p.fc ? `color:${p.fc};` : ''}${p.b ? 'font-weight:700;' : ''}">${esc(p.n)}</button>`).join('') + '</div>'
      + `<div class="fm-sub">Relleno</div>${sw('bg', CF_BG, 'Sin relleno')}`
      + `<div class="fm-sub">Color del texto</div>${sw('fc', CF_FC, 'Sin cambiar')}`
      + `<div class="al-seg cf-seg">${[['b', '<b>N</b>', 'Negrita'], ['i', '<i>K</i>', 'Cursiva'], ['s', '<s>abc</s>', 'Tachado']].map(([k, h, l]) => `<button type="button" class="al-b fm-t${x[k] ? ' on' : ''}" data-tog="${k}" aria-pressed="${!!x[k]}">${h}<small>${l}</small></button>`).join('')}</div>`;
  }
  html += `<div class="cf-prev">Así se ve: ${cfChip(x)}</div><p class="cf-err" id="cf-err" hidden></p>`
    + `<div class="cf-fin">${x._i >= 0 ? '<button type="button" class="text-btn danger" data-a="del1">Borrar</button>' : ''}<button type="button" class="text-btn" data-a="back">Cancelar</button><button type="button" class="text-btn cf-ok" data-a="ok">Guardar</button></div>`;
  box.innerHTML = html;
}
// Lo escrito en los campos del editor → cfEd (antes de volver a dibujarlo)
function cfRead() {
  if (!cfEd) return;
  const g = (id) => { const el = $(id); return el ? el.value : undefined; };
  const r = g('cf-r'); if (r !== undefined) cfEd.r = r;
  const v = g('cf-v'); if (v !== undefined) cfEd.v = v;
  const v2 = g('cf-v2'); if (v2 !== undefined) cfEd.v2 = v2;
  const p = $('cf-p'); if (p) cfEd.p = p.checked ? 1 : 0;
}
function cfOk() {
  cfRead();
  const x = cfEd; const T = cfTipo(x.t);
  const err = (m) => { const e = $('cf-err'); e.textContent = m; e.hidden = false; };
  const r = String(x.r || '').replace(/\s+/g, ' ').trim();
  if (!cfRangeOk(r)) { err('El rango está mal escrito. Ejemplos: B2:B20 · A:A · B2:B20, D2:D20'); return; }
  if (T[2] >= 1 && !String(x.v || '').trim() && !['ntx'].includes(x.t)) { err('Falta el valor.'); return; }
  if (T[2] === 2 && !String(x.v2 || '').trim()) { err('Falta el segundo valor.'); return; }
  if ((x.t === 'top' || x.t === 'bot') && !(Number(String(x.v).replace(',', '.')) >= 1)) { err('Escribí cuántos (1 o más).'); return; }
  if (x.t === 'fx' && String(x.v || '').trim()[0] !== '=') x.v = `=${String(x.v).trim()}`;
  if (!cfHasFmt(x)) { err('Elegí un formato (relleno, color del texto, negrita…).'); return; }
  const keepK = ['t', 'v', 'v2', 'p', 'bg', 'fc', 'b', 'i', 's', 'c1', 'c2', 'c3', 'dc'];
  const rule = { id: x.id || cfNewId(), r: r.toUpperCase() };
  for (const k of keepK) {
    const val = x[k];
    if (val === undefined || val === '' || val === 0 || val === null) continue;
    if (k === 'v2' && T[2] !== 2) continue;
    if ((k === 'v' || k === 'p') && T[2] === 0) continue;
    if (k === 'p' && x.t !== 'top' && x.t !== 'bot') continue;
    if (['bg', 'fc', 'b', 'i', 's'].includes(k) && CF_SCALE(x.t)) continue;
    if (['c1', 'c2', 'c3'].includes(k) && x.t !== 'cs2' && x.t !== 'cs3') continue;
    if (k === 'c3' && x.t !== 'cs3') continue;
    if (k === 'dc' && x.t !== 'db') continue;
    rule[k] = val;
  }
  const list = cfList().slice();
  if (x._i >= 0) list[x._i] = rule; else list.unshift(rule); // la nueva, con más prioridad (como Excel)
  cfEd = null;
  cfSave(list, `Formato condicional: ${cfDesc(rule)} (${rule.r})`);
  drawCf();
}
document.addEventListener('click', (e) => {
  const box = e.target.closest && e.target.closest('#cf-box');
  if (!box || !sheet) return;
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (cfEd) {
    if (b.dataset.k) { cfRead(); cfEd[b.dataset.k] = b.dataset.v || ''; drawCf(); return; }
    if (b.dataset.tog) { cfRead(); cfEd[b.dataset.tog] = cfEd[b.dataset.tog] ? 0 : 1; drawCf(); return; }
    if (b.dataset.pre) { cfRead(); const p = CF_PRESETS[+b.dataset.pre]; for (const k of ['bg', 'fc', 'b', 'i', 's']) cfEd[k] = p[k] || ''; drawCf(); return; }
    if (a === 'usesel') { cfRead(); cfEd.r = cfSelText(); drawCf(); return; }
    if (a === 'back') { cfEd = null; drawCf(); return; }
    if (a === 'ok') { cfOk(); return; }
    if (a === 'del1') { const i = cfEd._i; const x = cfList()[i]; cfEd = null; if (x) cfSave(cfList().filter((_, j) => j !== i), `Regla borrada: ${cfDesc(x)}`); drawCf(); }
    return;
  }
  if (a === 'close') { closeDialog(); return; }
  if (a === 'new') { cfEd = { _i: -1, r: cfSelText(), t: 'gt', v: '', bg: '#FFC7CE', fc: '#9C0006' }; drawCf(); setTimeout(() => { const v = $('cf-v'); if (v && !hasKeyboard()) return; if (v) v.focus(); }, 0); return; }
  const row = b.closest('.cf-row'); const i = row ? +row.dataset.i : -1;
  const list = cfList().slice();
  if (a === 'edit' && list[i]) { cfEd = { ...list[i], _i: i }; drawCf(); return; }
  if ((a === 'up' || a === 'down') && list[i]) {
    const j = a === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    cfSave(list, 'Formato condicional: orden de las reglas'); drawCf(); return;
  }
  if (a === 'del' && list[i]) { const x = list[i]; list.splice(i, 1); cfSave(list, `Regla borrada: ${cfDesc(x)}`); drawCf(); return; }
  if (a === 'clrall') { cfSave([], 'Formato condicional: todas las reglas borradas'); drawCf(); return; }
  if (a === 'clrsel') {
    const selR = rects();
    const keep = list.filter((x) => !(cfRanges(x.r, sheet.rows, sheet.cols) || []).some((A) => selR.some((B) => A.r1 <= B.r2 && B.r1 <= A.r2 && A.c1 <= B.c2 && B.c1 <= A.c2)));
    cfSave(keep, `Formato condicional: reglas de ${cfSelText()} borradas`); drawCf();
  }
});
document.addEventListener('change', (e) => {
  if (!cfEd || !e.target || e.target.id !== 'cf-t') return;
  cfRead();
  const was = cfEd.t; cfEd.t = e.target.value;
  if (CF_SCALE(cfEd.t) !== CF_SCALE(was) && !CF_SCALE(cfEd.t) && !cfHasFmt(cfEd)) { cfEd.bg = '#FFC7CE'; cfEd.fc = '#9C0006'; }
  drawCf();
});
document.addEventListener('keydown', (e) => {
  if (!cfEd || e.key !== 'Enter' || !e.target || !e.target.closest || !e.target.closest('#cf-box') || e.target.tagName !== 'INPUT') return;
  e.preventDefault(); cfOk();
});

// ---------- Lista de funciones («fx» de la barra de fórmula, v0.0.18) ----------
// Inserta «NOMBRE(» donde se está escribiendo (o empieza una fórmula nueva en la celda elegida).
let fxHold = null; // campo donde se estaba escribiendo mientras está abierta la lista
function showFuncs() {
  if (view !== 'tabla') return;
  if (isRO()) { roNotice(); return; }
  if (editing) fxHold = cellEd.hidden ? formula : cellEd;
  const items = [];
  let g = null;
  for (const f of FUNCS) {
    if (g && f.g !== g) items.push('-');
    g = f.g;
    items.push({ label: `${f.es}(${f.args}) — ${f.d}`, fn: () => insertFunc(f) });
  }
  showMenu('Funciones (separá con «;»)', items);
}
function insertFunc(f) {
  if (editing) {
    const cur = formula.value;
    const add = `${f.es}(`;
    formula.value = isFormula(cur) || cur === '=' ? cur + add : `=${add}`;
    if (!cellEd.hidden) cellEd.value = formula.value;
    liveUpdate();
    focusEnd(cellEd.hidden ? formula : cellEd);
    return;
  }
  const cur = getCell(sel.r, sel.c);
  startEdit(isFormula(cur) ? `${cur}${f.es}(` : `=${f.es}(`);
}
tool('btn-fx', showFuncs);

// ---------- Zoom de la Grilla y del Reporte (v0.0.15) ----------
// Pellizcar con dos dedos, Ctrl + rueda del mouse (o pellizco del touchpad) y los botones − / + de la barra de vistas
// (tocar el porcentaje vuelve a 100 %). El punto que está entre los dedos (o el centro, con los botones) queda en el
// mismo lugar de la pantalla, así no se pierde lo que se estaba mirando.
const clampZ = (z) => Math.round(Math.max(ZMIN, Math.min(ZMAX, z)) * 100) / 100;
function zoomAll() { try { return JSON.parse(localStorage.getItem(ZOOM_KEY)) || {}; } catch { return {}; } }
function loadZoom() {
  const z = (sheet && zoomAll()[hkey()]) || {};
  zg = clampZ(z.g || 1); zr = clampZ(z.r || 1);
  wrap.style.setProperty('--zg', zg);
  reporte.style.setProperty('--zr', zr);
  loadInmov();
}
function inmovAll() { try { return JSON.parse(localStorage.getItem(INMOV_KEY)) || {}; } catch { return {}; } }
function loadInmov() { inm = (sheet && inmovAll()[hkey()]) || {}; }
function inmovSet(k, patch) {
  if (!sheet) return;
  const x = { ...(inm[k] || {}), ...patch };
  if (!x.off) delete x.off;
  if (!x.last) delete x.last;
  const next = { ...inm };
  if (Object.keys(x).length) next[k] = x; else delete next[k];
  if (JSON.stringify(next) === JSON.stringify(inm)) return;
  inm = next;
  const all = inmovAll();
  if (Object.keys(inm).length) all[hkey()] = inm; else delete all[hkey()];
  try { localStorage.setItem(INMOV_KEY, JSON.stringify(all)); } catch { /* nada */ }
}
function saveZoom() {
  if (!sheet) return;
  const all = zoomAll(); const cur = {};
  if (zg !== 1) cur.g = zg;
  if (zr !== 1) cur.r = zr;
  if (cur.g || cur.r) all[hkey()] = cur; else delete all[hkey()];
  try { localStorage.setItem(ZOOM_KEY, JSON.stringify(all)); } catch { /* nada */ }
}
const zoomKind = () => (view === 'tabla' ? 'g' : view === 'reporte' ? 'r' : null);
const zoomNow = () => (zoomKind() === 'g' ? zg : zr);
function setZoom(z, cx, cy, { keep = true } = {}) {
  const k = zoomKind();
  if (!k || !sheet) return;
  const box = k === 'g' ? wrap : repScroll;
  const z0 = k === 'g' ? zg : zr;
  z = clampZ(z);
  if (z === z0) { paintZoom(); return; }
  if (cx == null) { cx = box.clientWidth / 2; cy = box.clientHeight / 2; }
  const ax = box.scrollLeft + cx; const ay = box.scrollTop + cy;
  if (k === 'g') { zg = z; wrap.style.setProperty('--zg', z); } else { zr = z; reporte.style.setProperty('--zr', z); }
  const f = z / z0;
  // Con ventana (v0.0.29): se vuelve a dibujar con los altos del zoom nuevo (los espaciadores no siguen a --zg)
  if (k === 'r' && rv) { rWantTop = Math.max(0, ay * f - cy); renderReport(); } // v0.0.30
  if (k === 'g' && (vw || cw)) { vWantTop = Math.max(0, ay * f - cy); cWantLeft = Math.max(0, ax * f - cx); render(); }
  box.scrollLeft = Math.max(0, ax * f - cx); box.scrollTop = Math.max(0, ay * f - cy);
  if (k === 'g') { applyFreeze(); if (editing && !cellEd.hidden) placeEditor(); placeFill(); } else fixHeadTops();
  paintZoom();
  if (keep) saveZoom();
}
function paintZoom() {
  const k = zoomKind();
  const box = $('zoom');
  box.classList.toggle('off', !k);
  const z = zoomNow();
  $('z-pct').textContent = `${Math.round(z * 100)} %`;
  $('z-pct').classList.toggle('cien', z === 1);
  $('z-out').disabled = !k || z <= ZMIN;
  $('z-in').disabled = !k || z >= ZMAX;
  paintInmov();
}
// ---------- Candado: Movilizar / Volver a inmovilizar (v0.0.26) ----------
// En la Grilla y en el Reporte, cada una con lo suyo (sheet.frz y sheet.vista.frz). Con algo inmovilizado, el candado
// cerrado lo moviliza solo en esta pantalla; abierto, vuelve a lo configurado. Si se movilizó desde el menú (o desde
// Configurar vista), el candado abierto vuelve a la última configuración (eso sí cambia la planilla y se puede deshacer).
const LOCK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const LOCK_OPEN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.8"/></svg>';
const sameFrz = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function inmovState() {
  const k = zoomKind();
  if (!k || !sheet) return null;
  const C = k === 'g' ? frzCfg() : repFrzCfg();
  const any = k === 'g' ? !!(C.r || C.c) : repFrzAny(C);
  const x = inm[k] || {};
  if (any) {
    // La última con algo inmovilizado (también la que llegó de otro dispositivo); la del Reporte de siempre no se guarda
    if (!sameFrz(x.last, C) && !(k === 'r' && sameFrz(C, REP_FRZ_DEF) && !x.last)) inmovSet(k, { last: C });
    return { k, act: x.off ? 'volver' : 'movilizar' };
  }
  const last = x.last || (k === 'r' ? REP_FRZ_DEF : null);
  return { k, act: last ? 'restaurar' : null, last };
}
function paintInmov() {
  const b = $('btn-inmov');
  if (!b) return;
  const s = inmovState();
  const act = s && s.act;
  b.classList.toggle('off', !act);
  b.disabled = !act;
  b.classList.toggle('libre', !!act && act !== 'movilizar');
  b.innerHTML = act && act !== 'movilizar' ? LOCK_OPEN : LOCK;
  const lbl = !act ? 'Inmovilizar' : act === 'movilizar' ? `Movilizar ${s.k === 'g' ? 'filas y columnas' : 'el Reporte'} (solo en esta pantalla)` : 'Volver a inmovilizar';
  b.setAttribute('aria-label', lbl); b.title = lbl;
}
function refreezeView(k) {
  if (k === 'g') { applyFreeze(); if (editing && !cellEd.hidden) placeEditor(); placeFill(); } else repRedraw();
  paintInmov();
}
tool('btn-inmov', () => {
  const s = inmovState();
  if (!s || !s.act) return;
  if (view === 'tabla') commit();
  const donde = s.k === 'g' ? 'la Grilla' : 'el Reporte';
  if (s.act === 'movilizar') {
    inmovSet(s.k, { off: true }); refreezeView(s.k);
    snack(`Movilizado ${donde} en esta pantalla (sigue configurado): tocá el candado para volver a inmovilizar`);
  } else if (s.act === 'volver') {
    inmovSet(s.k, { off: false }); refreezeView(s.k);
    snack(`Inmovilizado de nuevo: ${s.k === 'g' ? frzText(frzCfg()) : repFrzText(repFrzCfg())}`);
  } else if (s.k === 'g') setFreeze(s.last.r, s.last.c);
  else setRepFrz(s.last);
});
const zoomStep = (dir) => {
  const z = zoomNow();
  const next = dir > 0 ? ZSTEPS.find((x) => x > z + 0.001) : [...ZSTEPS].reverse().find((x) => x < z - 0.001);
  setZoom(next ?? (dir > 0 ? ZMAX : ZMIN));
};
tool('z-out', () => zoomStep(-1));
tool('z-in', () => zoomStep(1));
tool('z-pct', () => { setZoom(1); snack('Zoom: 100 %'); });
function pinchable(box) {
  let p = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  const end = () => {
    if (!p) return;
    if (p.raf) cancelAnimationFrame(p.raf);
    const n = p.next; p = null;
    if (n) setZoom(n.z, n.cx, n.cy);
    saveZoom();
  };
  box.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || !zoomKind()) { if (e.touches.length > 2) end(); return; }
    if (editing) commit('soft');
    p = { d0: dist(e.touches), z0: zoomNow(), raf: 0, next: null };
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!p) return;
    if (e.touches.length !== 2) { end(); return; }
    if (e.cancelable) e.preventDefault(); // que no se mueva ni se agrande la página entera
    const b = box.getBoundingClientRect();
    p.next = {
      z: (p.z0 * dist(e.touches)) / p.d0,
      cx: (e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left,
      cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top,
    };
    if (!p.raf) {
      p.raf = requestAnimationFrame(() => {
        if (!p) return;
        p.raf = 0;
        if (p.next) setZoom(p.next.z, p.next.cx, p.next.cy, { keep: false });
      });
    }
  }, { passive: false });
  box.addEventListener('touchend', (e) => { if (p && e.touches.length < 2) end(); });
  box.addEventListener('touchcancel', end);
  // PC: Ctrl + rueda (el pellizco del touchpad llega igual)
  box.addEventListener('wheel', (e) => {
    if (!e.ctrlKey || !zoomKind()) return;
    e.preventDefault();
    const b = box.getBoundingClientRect();
    setZoom(zoomNow() * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 250), e.clientX - b.left, e.clientY - b.top);
  }, { passive: false });
}
pinchable(wrap);
pinchable(repScroll);

// ---------- Encabezado en niveles y tipo de dato (Etapa 3b, v0.0.16) ----------
// vista.niveles (1 a 5): cuántas filas de arriba forman el encabezado; los registros empiezan después.
// Una celda vacía de un nivel de arriba toma el valor de su izquierda (así quedan las combinadas al importar),
// solo si las dos columnas tienen algo más abajo y los niveles de más arriba coinciden.
function nivelesOf() {
  const n = sheet && sheet.vista && sheet.vista.niveles;
  return n >= 2 && n <= 5 ? Math.floor(n) : 1;
}
function headMatrix(maxC, N = nivelesOf()) {
  const raw = [];
  for (let l = 0; l < N; l++) { const row = []; for (let c = 0; c <= maxC; c++) row.push(shown(l, c).trim()); raw.push(row); }
  const below = (l, c) => { for (let k = l + 1; k < N; k++) if (raw[k][c]) return true; return false; };
  const e = [];
  for (let l = 0; l < N; l++) {
    const row = [];
    for (let c = 0; c <= maxC; c++) {
      let v = raw[l][c];
      if (!v && l < N - 1 && c > 0 && row[c - 1] && below(l, c) && below(l, c - 1) && e.every((up) => up[c] === up[c - 1])) v = row[c - 1];
      row.push(v);
    }
    e.push(row);
  }
  return e;
}
// Nombre del campo: los niveles unidos («Ventas › Enero»); '' si no tiene
function headName(c, E) {
  const m = E || headMatrix(c);
  const parts = [];
  for (const row of m) { const v = row[c]; if (v && parts[parts.length - 1] !== v) parts.push(v); }
  return parts.join(' › ');
}
const niv = (N = nivelesOf()) => (N === 1 ? 'la fila 1' : `las filas 1 a ${N}`);
// Tipo de dato detectado de una columna (registros, sin el encabezado): Texto, Número, Fecha, Vacío o Mixto.
// Número y fecha como al exportar (toNumber / toDate de transfer.js: «00123» es texto, «50%» es número).
function colKind(c, mr = lastUsed().mr) {
  let num = 0; let fec = 0; let txt = 0;
  for (let r = nivelesOf(); r <= mr; r++) {
    const v = val(r, c).trim();
    if (!v) continue;
    if (toDate(v)) fec++; else if (toNumber(v)) num++; else txt++;
    if ((num > 0) + (fec > 0) + (txt > 0) > 1) return 'Mixto';
  }
  return num ? 'Número' : fec ? 'Fecha' : txt ? 'Texto' : 'Vacío';
}

// ---------- Tipo de columna elegido a mano (Etapa 3c-1, v0.0.24) ----------
// sheet.tipos[c] = { t, o }: cómo se escribe ese campo en la Ficha (teclado de números, calendario, casilla, lista).
// No cambia lo guardado en las celdas (siguen siendo texto, como siempre) ni bloquea otro valor: lo marca y avisa.
// Va y viene con el .xlsx como «validación de datos» (lista, Sí/No, número y fecha), se sincroniza y se deshace.
const TIPOS = { t: 'Texto', n: 'Número', d: 'Fecha', b: 'Sí/No', l: 'Lista' };
const TIPO_D = { t: 'teclado común', n: 'teclado de números', d: 'con calendario', b: 'casilla para tildar' };
const MAX_OPC = 200;
function tipoOf(c) {
  const t = sheet && sheet.tipos && sheet.tipos[c];
  if (!t || !TIPOS[t.t]) return null;
  if (t.t === 'l' && !(Array.isArray(t.o) && t.o.length)) return null;
  return t;
}
const SI_RE = /^(s[ií]|s|x|✓|✔|verdadero|true|1|yes)$/i;
// Palabras de Sí/No de la columna: VERDADERO/FALSO (o TRUE/FALSE) si ya las usa; si no, Sí/No
function boolWords(c) {
  const { mr } = lastUsed();
  for (let r = nivelesOf(); r <= mr; r++) {
    const v = val(r, c).trim();
    if (/^(verdadero|falso)$/i.test(v)) return ['VERDADERO', 'FALSO'];
    if (/^(true|false)$/i.test(v)) return ['TRUE', 'FALSE'];
  }
  return ['Sí', 'No'];
}
// Valores distintos de la columna (para armar la lista), en el orden en que aparecen
function colValues(c) {
  const { mr } = lastUsed(); const out = []; const seen = new Set();
  for (let r = nivelesOf(); r <= mr && out.length < MAX_OPC; r++) {
    const v = val(r, c).trim();
    if (v && !isFormula(v) && !seen.has(v.toLowerCase())) { seen.add(v.toLowerCase()); out.push(v); }
  }
  return out;
}
function setTipo(c, t) {
  const label = `Tipo de ${headName(c) || `la columna ${colName(c)}`}: ${t ? TIPOS[t.t].toLowerCase() : 'automático'}`;
  // Sin tipos queda {} (no se borra la clave): así sacar el último también llega a los otros dispositivos
  const keep = rec;
  withUndo(label, () => { const all = { ...(sheet.tipos || {}) }; if (t) all[c] = t; else delete all[c]; sheet.tipos = all; });
  if (view === 'ficha') { rec = keep; renderFicha(c, true); }
}
function showTipo(c) {
  if (isRO()) { roNotice(); return; }
  commit();
  const cur = tipoOf(c);
  const mark = (on) => (on ? '✓ ' : '');
  const items = [
    { label: `${mark(!cur)}Automático (según lo escrito: ${colKind(c)})`, fn: () => setTipo(c, null) },
    ...['t', 'n', 'd', 'b'].map((t) => ({ label: `${mark(cur && cur.t === t)}${TIPOS[t]} (${TIPO_D[t]})`, fn: () => setTipo(c, { t }) })),
    { label: `${mark(cur && cur.t === 'l')}Lista de opciones${cur && cur.t === 'l' ? ` (${cur.o.length}): cambiarla` : ''}…`, fn: () => askLista(c) },
  ];
  showMenu(`Tipo del campo «${headName(c) || `Columna ${colName(c)}`}»`, items);
}
async function askLista(c) {
  const cur = tipoOf(c);
  const base = cur && cur.t === 'l' ? cur.o : colValues(c);
  const txt = await ask({
    title: 'Lista de opciones',
    text: `Escribí las opciones separadas con «;»${cur && cur.t === 'l' ? '' : base.length ? ' (ya están las que hay en la columna)' : ''}. En la Ficha se eligen de una lista.`,
    input: base.join('; '), ok: 'Listo',
  });
  if (txt == null) return;
  const o = []; const seen = new Set();
  for (const x of String(txt).split(/[;\n]/)) {
    const v = x.trim().slice(0, 100);
    if (v && !seen.has(v.toLowerCase()) && o.length < MAX_OPC) { seen.add(v.toLowerCase()); o.push(v); }
  }
  if (!o.length) { snack('La lista quedó vacía: no se cambió el tipo'); return; }
  setTipo(c, { t: 'l', o });
}
// Aviso debajo del campo si lo escrito no es del tipo elegido
function tipoWarn(t, v) {
  if (!t || !v) return '';
  if (t.t === 'n' && !toNumber(v)) return 'No es un número';
  if (t.t === 'd' && !toDate(v)) return 'No es una fecha (dd/mm/aaaa)';
  if (t.t === 'l' && !t.o.some((x) => x.toLowerCase() === v.trim().toLowerCase())) return 'No está en la lista';
  return '';
}
const isoOf = (v) => { const d = toDate(v); return d && d.nf.startsWith('dd') ? d.date.toISOString().slice(0, 10) : ''; };
const ICON_CAL = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9ZM5 6v2h14V6H5Zm2 6h3v3H7v-3Z"/></svg>';

// ---------- Vista Ficha ----------
function fieldCount() {
  const { mc } = lastUsed();
  return mc + 1; // 0 si la planilla está vacía
}
function renderFicha(focusCol, scrollOnly = false) {
  const { mr } = lastUsed();
  const H = nivelesOf();
  if (rec < H) rec = H; // los registros empiezan después del encabezado
  const n = fieldCount();
  const E = n > 0 ? headMatrix(n - 1, H) : [];
  const noNames = n > 0 && !Array.from({ length: n }, (_, c) => headName(c, E)).some(Boolean);
  const ro = isRO();
  let h = '';
  for (let c = 0; c < n; c++) {
    const name = headName(c, E);
    const raw = getCell(rec, c);
    // Fórmula (v0.0.18): se ve el resultado (sin editar; se cambia en la Grilla) y abajo la fórmula
    const fx = isFormula(raw);
    const v = fx ? shown(rec, c) : raw;
    const cls = `${cellCls(rec, c, raw)}${fx ? ' fx' : ''}`.trim();
    // Tapada por una combinada (v0.0.25): sin valor propio; se escribe en la de arriba a la izquierda
    const M = mergeAt(rec, c); const cov = !!M && !(M.r1 === rec && M.c1 === c);
    const tp = fx || cov ? null : tipoOf(c);
    const warn = tipoWarn(tp, v);
    const ft = tp ? `<button type="button" class="ft set" data-ft="${c}" aria-label="Tipo: ${TIPOS[tp.t]} (cambiar)">${TIPOS[tp.t]}</button>`
      : `<button type="button" class="ft" data-ft="${c}" aria-label="Tipo: ${colKind(c, mr)} (elegir)">${colKind(c, mr)}</button>`;
    const text = (extra = '') => `<input type="text" id="ff${c}" data-c="${c}" value="${esc(v)}" autocomplete="off" enterkeyhint="${c < n - 1 ? 'next' : 'done'}"`
      + `${cls || warn ? ` class="${`${cls}${warn ? ' bad' : ''}`.trim()}"` : ''}${ro || fx || cov ? ' readonly' : ''}${fx ? ' data-fx="1"' : ''}${extra}>`;
    let ctl;
    if (cov) ctl = text(` data-cov="${ref(M.r1, M.c1)}" placeholder="Combinada con ${ref(M.r1, M.c1)}"`);
    else if (tp && tp.t === 'n') ctl = text(' inputmode="decimal"');
    else if (tp && tp.t === 'd') {
      // Calendario: un <input type="date"> invisible encima del botón (el toque lo abre en cualquier WebView; showPicker
      // pide Chromium 99). Lo elegido se escribe como dd/mm/aaaa, igual que a mano.
      ctl = `<span class="f-date">${text(' placeholder="dd/mm/aaaa"')}<span class="f-cal${ro ? ' off' : ''}">${ICON_CAL}`
        + `${ro ? '' : `<input type="date" data-dc="${c}" value="${isoOf(v)}" tabindex="-1" aria-label="Elegir la fecha">`}</span></span>`;
    } else if (tp && tp.t === 'b') {
      const on = SI_RE.test(v.trim());
      ctl = `<span class="f-chk"><input type="checkbox" id="ff${c}" data-k="${c}"${on ? ' checked' : ''}${ro ? ' disabled' : ''}>`
        + `<span data-bl="${c}">${esc(on ? v : v || '—')}</span></span>`;
    } else if (tp && tp.t === 'l') {
      const has = tp.o.some((x) => x === v);
      ctl = `<select id="ff${c}" data-k="${c}"${warn ? ' class="bad"' : ''}${ro ? ' disabled' : ''}><option value=""${v ? '' : ' selected'}></option>`
        + `${v && !has ? `<option value="${esc(v)}" selected>${esc(v)}</option>` : ''}`
        + tp.o.map((x) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('') + '</select>';
    } else if (fx) ctl = text();
    else {
      // Texto con renglones (v0.0.33): cuadro que crece; el primer salto después de <textarea> el navegador lo saca
      ctl = `<textarea id="ff${c}" data-c="${c}" rows="1" autocomplete="off" enterkeyhint="${touchKb() ? 'enter' : c < n - 1 ? 'next' : 'done'}"`
        + `${cls || warn ? ` class="${`${cls}${warn ? ' bad' : ''}`.trim()}"` : ''}${ro ? ' readonly' : ''}>\n${esc(v)}</textarea>`;
    }
    h += `<div class="field"><span class="field-name${name ? '' : ' sin-nombre'}"><label class="fn" for="ff${c}">${esc(name || `Columna ${colName(c)}`)}</label>`
      + `${ft}<small>${colName(c)}${rec + 1}</small></span>${ctl}`
      + `<span class="f-warn" data-wc="${c}"${warn ? '' : ' hidden'}>${esc(warn)}</span>`
      + `${fx ? `<span class="f-fx" data-fxc="${c}">${esc(raw)}</span>` : ''}</div>`;
  }
  fields.innerHTML = h;
  fields.querySelectorAll('textarea[data-c]').forEach(fitTa);
  let head = '';
  if (n === 0) head = ro ? '<p class="ficha-hint">La planilla está vacía.</p>' : `<p class="ficha-hint">La planilla está vacía. Agregá el primer campo con <b>+ Campo</b> (su nombre va a la fila ${H}).</p>`;
  else if (noNames) head = `<p class="ficha-hint">Los nombres de los campos son los de <b>${niv(H)}</b> de la tabla. Ponelos ahí (o con <b>+ Campo</b>).</p>`;
  $('ficha-head').innerHTML = head;
  updateFichaNav(mr);
  if (focusCol != null) {
    const inp = fields.querySelector(`#ff${focusCol}`);
    if (inp) {
      if (scrollOnly) inp.scrollIntoView({ block: 'center' });
      else { inp.focus({ preventScroll: true }); inp.scrollIntoView({ block: 'center' }); }
    }
  }
}
// Registro k = fila rec − (filas del encabezado) + 1
function updateFichaNav(mr = lastUsed().mr) {
  const H = nivelesOf();
  const total = Math.max(0, mr - H + 1); // registros = filas después del encabezado, hasta la última con datos
  const k = rec - H + 1;
  $('f-pos').textContent = k <= total ? `Registro ${k} de ${total}` : `Nuevo (fila ${rec + 1})`;
  $('f-prev').disabled = rec <= H;
  $('f-next').disabled = k >= total;
  $('f-del').disabled = k > total;
}
// Cuadro de texto de la Ficha: tan alto como sus renglones (v0.0.33)
function fitTa(el) {
  if (!el.offsetParent) return;
  el.style.height = 'auto';
  if (el.scrollHeight) el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
}
fields.addEventListener('input', (e) => {
  const inp = e.target.closest('input[data-c], textarea[data-c]');
  if (!inp || isRO()) return;
  if (inp.tagName === 'TEXTAREA') fitTa(inp);
  const c = +inp.dataset.c;
  if (rec >= sheet.rows) sheet.rows = rec + 1;
  setCell(rec, c, inp.value);
  inp.classList.toggle('num', isNum(inp.value));
  const tp = tipoOf(c);
  const ft = fields.querySelector(`[data-ft="${c}"]`);
  if (ft && !tp) ft.textContent = colKind(c);
  if (tp) fieldWarn(c, tp, inp.value);
  const dc = fields.querySelector(`input[data-dc="${c}"]`);
  if (dc) dc.value = isoOf(inp.value);
  // Las fórmulas de este registro se recalculan a la vista (v0.0.18)
  fields.querySelectorAll('input[data-fx]').forEach((x) => {
    const xc = +x.dataset.c; x.value = shown(rec, xc);
    const k = cellCls(rec, xc); x.classList.toggle('num', k === 'num'); x.classList.toggle('err', k === 'err');
  });
  updateFichaNav();
});
function fieldWarn(c, tp, v) {
  const w = tipoWarn(tp, v);
  const el = fields.querySelector(`[data-wc="${c}"]`);
  if (el) { el.textContent = w; el.hidden = !w; }
  const ctl = fields.querySelector(`#ff${c}`);
  if (ctl) ctl.classList.toggle('bad', !!w);
}
// Casilla Sí/No, lista y calendario (v0.0.24)
fields.addEventListener('change', (e) => {
  const t = e.target;
  if (isRO()) return;
  if (t.dataset.k != null || t.dataset.dc != null) { if (rec >= sheet.rows) sheet.rows = rec + 1; }
  if (t.type === 'checkbox' && t.dataset.k != null) {
    const c = +t.dataset.k; const [yes, no] = boolWords(c);
    setCell(rec, c, t.checked ? yes : no);
    const l = fields.querySelector(`[data-bl="${c}"]`); if (l) l.textContent = t.checked ? yes : no;
  } else if (t.tagName === 'SELECT' && t.dataset.k != null) {
    const c = +t.dataset.k;
    setCell(rec, c, t.value);
    fieldWarn(c, tipoOf(c), t.value);
  } else if (t.dataset.dc != null) {
    const c = +t.dataset.dc; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t.value);
    const v = m ? `${m[3]}/${m[2]}/${m[1]}` : '';
    setCell(rec, c, v);
    const inp = fields.querySelector(`input[data-c="${c}"]`); if (inp) inp.value = v;
    fieldWarn(c, tipoOf(c), v);
  } else return;
  fields.querySelectorAll('input[data-fx]').forEach((x) => {
    const xc = +x.dataset.c; x.value = shown(rec, xc);
    const k = cellCls(rec, xc); x.classList.toggle('num', k === 'num'); x.classList.toggle('err', k === 'err');
  });
  updateFichaNav();
});
// Tocar el tipo de un campo: elegirlo (v0.0.24)
fields.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ft]');
  if (b) { e.preventDefault(); showTipo(+b.dataset.ft); }
});
fields.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const inp = e.target.closest('input[data-c], textarea[data-c], input[data-k], select[data-k]');
  if (!inp || inp.type === 'checkbox') return;
  if (inp.tagName === 'TEXTAREA' && !inp.readOnly) {
    if (nlPc(e)) { e.preventDefault(); insertNl(inp); return; }
    if (nlTouch(e, inp)) return; // salto de línea (v0.0.33)
  }
  e.preventDefault();
  const c = +(inp.dataset.c ?? inp.dataset.k);
  let next = null;
  for (let x = c + 1; x < fieldCount() && !next; x++) next = fields.querySelector(`#ff${x}`);
  if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'center' }); } else inp.blur();
});
let lastFieldCol = null; // último campo usado en la Ficha (para volver a la tabla en esa columna)
fields.addEventListener('focusin', (e) => {
  const c = e.target.dataset?.c ?? e.target.dataset?.k;
  if (c != null) lastFieldCol = +c;
  if (e.target.dataset?.fx && !isRO()) snack(`Es una fórmula (${getCell(rec, +c)}): se cambia en la Grilla`);
  else if (e.target.dataset?.cov && !isRO()) snack(`Está combinada con ${e.target.dataset.cov}: se escribe en ese campo (o se separa en la Grilla)`);
});
const focusedField = () => {
  const a = document.activeElement;
  const c = a && a.dataset && (a.dataset.c ?? a.dataset.k);
  return a && a.closest && a.closest('#ficha-fields') && c != null ? +c : null;
};
function goRecord(r) {
  const fc = focusedField();
  rec = Math.max(nivelesOf(), r);
  if (rec >= sheet.rows && !isRO()) { sheet.rows = rec + 1; save(); }
  renderFicha(fc);
  if (fc == null) ficha.scrollTop = 0;
}
tool('f-prev', () => goRecord(rec - 1));
tool('f-next', () => goRecord(rec + 1));
tool('f-new', () => {
  if (isRO()) { roNotice(); return; }
  const { mr } = lastUsed();
  if (fieldCount() === 0) { snack('Primero agregá un campo (+ Campo)'); return; }
  rec = Math.max(nivelesOf(), mr + 1);
  if (rec >= sheet.rows) { sheet.rows = rec + 1; save(); }
  renderFicha(0);
});
tool('f-del', async () => {
  if (isRO()) { roNotice(); return; }
  const r = rec;
  const ok = await ask({ title: `¿Borrar el registro ${r - nivelesOf() + 1}?`, text: `Se borra la fila ${r + 1} de la tabla y las de abajo suben.`, ok: 'Borrar', danger: true });
  if (!ok) return;
  structOp(`Registro ${r - nivelesOf() + 1} borrado`, 'r', r, -1);
});
tool('btn-add-field', async () => {
  if (isRO()) { roNotice(); return; }
  const H = nivelesOf();
  const name = await ask({ title: 'Campo nuevo', text: `Nombre del campo (va a la fila ${H}, en la primera columna libre):`, input: '', ok: 'Agregar' });
  if (name == null) return;
  const c = fieldCount();
  if (c >= sheet.cols) sheet.cols = c + 1;
  if (H > sheet.rows) sheet.rows = H;
  setCell(H - 1, c, name.trim() || `Campo ${c + 1}`);
  renderFicha(c);
});

// ---------- Cambio de vista (Grilla / Reporte / Ficha) ----------
function setView(v) {
  if (v !== 'reporte') closeConfig();
  if (v === view || !VIEWS.includes(v)) return;
  if (view === 'tabla') commit();
  if (view === 'reporte') repPos = { top: repScroll.scrollTop, left: repScroll.scrollLeft };
  if (view === 'ficha') {
    const fc = focusedField() ?? lastFieldCol;
    if (document.activeElement) document.activeElement.blur?.();
    sel = { r: rec, c: fc != null ? fc : sel.c };
  }
  if (v === 'ficha') { const H = nivelesOf(); rec = Math.max(H, sel.r); if (isRO()) rec = Math.max(H, Math.min(rec, lastUsed().mr)); lastFieldCol = null; }
  view = v;
  if (sheet && sheet.view !== v) { sheet.view = v; saveQuiet(); }
  applyView();
}
function applyView() {
  const f = view === 'ficha'; const t = view === 'tabla'; const p = view === 'reporte';
  ficha.hidden = !f; $('ficha-bar').hidden = !f;
  wrap.hidden = !t; $('formula-bar').hidden = !t; $('grid-bar').hidden = !t;
  reporte.hidden = !p;
  applyFmtBar(); // v0.0.34
  statShow(); // v0.0.35
  if (!t) brushStop(false);
  paintZoom();
  paintDocks(); // v0.2.2
  document.querySelectorAll('#viewbar .vb').forEach((b) => {
    const on = b.dataset.v === view;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  if (f) {
    ficha.scrollTop = 0; renderFicha(sel.c < fieldCount() ? sel.c : null, true);
    if (fieldCount() && !isRO()) tipOnce('planillas-tip-tipos', 'Tocá el tipo de un campo (Texto, Número…) para elegirlo: Número, Fecha (con calendario), Sí/No o Lista de opciones.');
  }
  else if (t) {
    render(); select(sel.r, sel.c);
    tipOnce('planillas-tip-grilla', 'Tocá dos veces una celda para escribir en ella. Mantené apretado y arrastrá para elegir varias.');
  }
  else {
    rWantTop = repPos ? repPos.top : 0; // v0.0.30: la ventana de filas se arma ya en el lugar al que se vuelve
    renderReport();
    if (reportData().rows.length) tipOnce('planillas-tip-reporte', 'Mantené apretada una celda para cambiar su valor.');
    if (repPos) { repScroll.scrollTop = repPos.top; repScroll.scrollLeft = repPos.left; } else { repScroll.scrollTop = 0; repScroll.scrollLeft = 0; }
  }
}
document.querySelectorAll('#viewbar .vb').forEach((b) => tool(b, () => setView(b.dataset.v)));

// ---------- Vista Reporte ----------
// Filas y columnas con datos (sin las vacías del medio). Las filas del encabezado (vista.niveles, 1 a 5) no son registros.
function reportData() {
  const H = nivelesOf();
  const usedR = new Set(); const usedC = new Set();
  for (const k of Object.keys(sheet.cells)) {
    const p = parseRef(k);
    if (p && sheet.cells[k] !== '') { usedR.add(p.r); usedC.add(p.c); }
  }
  const cols = [...usedC].sort((a, b) => a - b);
  const rows = [...usedR].filter((r) => r >= H).sort((a, b) => a - b);
  return { cols, rows };
}
// Columna numérica: todos sus valores (sin el encabezado) son números (no porcentajes); al menos uno.
function numericCols(cols, rows) {
  const out = new Set();
  for (const c of cols) {
    let any = false; let ok = true;
    for (const r of rows) {
      const v = val(r, c);
      if (v === '') continue;
      const n = toNumber(v);
      if (!n || n.pct) { ok = false; break; }
      any = true;
    }
    if (ok && any) out.add(c);
  }
  return out;
}
const decimals = (v) => { const m = /[.,](\d+)/.exec(String(v).split(/e/i)[0]); return m ? m[1].length : 0; };
const fmtN = (n, min, max) => Number(n.toPrecision(15)).toLocaleString('es-AR', { minimumFractionDigits: min, maximumFractionDigits: max });
// Cálculo del total (y de los subtotales): suma, promedio, cantidad (celdas con dato), mínimo o máximo
const CALCULOS = { suma: 'Suma', promedio: 'Promedio', cantidad: 'Cantidad', min: 'Mínimo', max: 'Máximo' };
const CALC_TIT = { suma: 'Total', promedio: 'Promedio', cantidad: 'Cantidad', min: 'Mínimo', max: 'Máximo' };
function calcTotal(c, rows, kind) {
  let n = 0; let sum = 0; let d = 0; let mn = Infinity; let mx = -Infinity;
  for (const r of rows) {
    const v = val(r, c);
    if (v.trim() === '') continue;
    if (kind === 'cantidad') { n++; continue; }
    const x = toNumber(v);
    if (!x) continue;
    n++; sum += x.n; d = Math.max(d, decimals(v));
    if (x.n < mn) mn = x.n;
    if (x.n > mx) mx = x.n;
  }
  d = Math.min(d, 6);
  if (kind === 'cantidad') return n.toLocaleString('es-AR');
  if (!n) return '—';
  if (kind === 'promedio') return fmtN(sum / n, d, Math.max(d, 2));
  return fmtN(kind === 'min' ? mn : kind === 'max' ? mx : sum, d, d);
}

// ---------- Reporte: etiquetas, buscador, filtros, orden, grupos y Configurar vista (1d-1b y 1d-2) ----------
// Ajustes en el archivo: sheet.vista (todo opcional; lo que falta = automático). Ver DESARROLLO.md, sección 4.
//   { densidad, franjas, encabezado, acento, columnas: [{ c, visible }], fijarPrimera, etiquetas: [c], colores: { valor: 0..11 },
//     buscador, filtroCol (c | -1 = ninguno), orden: { c, dir }, agruparCol, subtotales, plegables, totalCol (c | -1), calculo,
//     barraTotal, resumen, niveles (1 a 5; 3b), anchos: { c: px sin el zoom } (3b), ajustar: [c] (3b) }
// En memoria (por planilla abierta): búsqueda, filtro rápido elegido y grupos plegados.
const TAGS = 12; // colores de etiqueta (paleta fija por tema en styles.css: .tag.t0 … .tag.t11)
const COLORES = ['Verde', 'Azul', 'Amarillo', 'Rosa', 'Violeta', 'Turquesa', 'Naranja', 'Rojo', 'Lima', 'Índigo', 'Marrón', 'Gris'];
const ACENTOS = { verde: 'Verde', azul: 'Azul', violeta: 'Violeta', naranja: 'Naranja', rojo: 'Rojo', gris: 'Gris' };
const VISTA_DEF = {
  densidad: 'comoda', franjas: true, encabezado: true, acento: 'verde', fijarPrimera: true, buscador: true,
  subtotales: true, plegables: true, calculo: 'suma', barraTotal: true, resumen: false,
  arrGrilla: true, // v0.2.4: arrastrar registros o columnas en el Reporte cambia también la Grilla
};
const MAX_CHIPS = 60;
const ANCHOS = [80, 120, 160, 240, 320, 480]; // anchos de la lista de Configurar vista (px sin el zoom)
const cmpText = new Intl.Collator('es', { numeric: true, sensitivity: 'base' }).compare;
const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const vopt = (k) => { const v = sheet.vista && sheet.vista[k]; return v === undefined ? VISTA_DEF[k] : v; };
const vget = (k) => (sheet.vista ? sheet.vista[k] : undefined);
// Guarda un ajuste (undefined = volver a lo automático). No cambia la fecha de modificación (como la vista).
function setVista(k, v) {
  if (!sheet.vista) sheet.vista = {};
  if (v === undefined || (k in VISTA_DEF && v === VISTA_DEF[k])) delete sheet.vista[k]; else sheet.vista[k] = v;
  if (!Object.keys(sheet.vista).length) delete sheet.vista;
  saveQuiet();
}
// ---------- Inmovilizar en el Reporte (v0.0.26), independiente de la Grilla ----------
// vista.frz = { e, r, c }: encabezado fijo (e; sin la clave = sí), las primeras r filas de la tabla (debajo del
// encabezado) y las primeras c columnas que se ven, fijas al desplazar. Sin vista.frz = lo de antes de la v0.0.26:
// encabezado fijo y la primera columna según «Primera columna fija» (fijarPrimera, que se sigue escribiendo para las
// versiones anteriores). No va al .xlsx (es de la app, como el resto de la vista). Lo dibuja applyRepFreeze().
const REP_FRZ_MAX = 5;
const REP_FRZ_DEF = { e: true, r: 0, c: 1 };
const frzN = (n) => Math.max(0, Math.min(REP_FRZ_MAX, n | 0));
function repFrzCfg() {
  const f = sheet && sheet.vista && sheet.vista.frz;
  if (!f || typeof f !== 'object') return { e: true, r: 0, c: vopt('fijarPrimera') ? 1 : 0 };
  return { e: f.e !== false, r: frzN(f.r), c: frzN(f.c) };
}
const repFrzAny = (F) => !!(F.e || F.r || F.c);
const repFrzOf = () => (inm.r && inm.r.off ? { e: false, r: 0, c: 0 } : repFrzCfg());
function repFrzText(F) {
  const t = [];
  if (F.e) t.push('encabezado');
  if (F.r) t.push(F.r === 1 ? 'la primera fila' : `las primeras ${F.r} filas`);
  if (F.c) t.push(F.c === 1 ? 'la primera columna' : `las primeras ${F.c} columnas`);
  return t.length ? t.join(', ').replace(/, ([^,]*)$/, ' y $1') : 'nada';
}
// Cambia lo inmovilizado del Reporte (con Deshacer). Devuelve false si no entra en la pantalla.
function setRepFrz(F) {
  F = { e: F.e !== false, r: frzN(F.r), c: frzN(F.c) };
  if (view === 'reporte' && (F.r || F.c)) {
    const t = $('rep-table'); const cols = renderReport.cols || [];
    let w = 0; let h = F.e && t.tHead ? t.tHead.offsetHeight : 0;
    for (let i = 0; i < F.c && i < cols.length; i++) { const th = t.querySelector(`thead th[data-c="${cols[i]}"]`); if (th) w += th.offsetWidth; }
    const body = t.tBodies[0];
    if (rv) h += repItemsH(F.r); // v0.0.30: con ventana, las filas de más abajo pueden no estar dibujadas
    else for (let i = 0; i < F.r && body && i < body.rows.length; i++) h += body.rows[i].offsetHeight;
    if (w > repScroll.clientWidth * 0.75 || h > repScroll.clientHeight * 0.75) {
      snack('No entra en la pantalla: elegí menos filas o columnas (o achicá el zoom)');
      return false;
    }
  }
  histRecord();
  setVista('frz', sameFrz(F, REP_FRZ_DEF) ? undefined : { ...(F.e ? {} : { e: false }), ...(F.r ? { r: F.r } : {}), ...(F.c ? { c: F.c } : {}) });
  setVista('fijarPrimera', F.c > 0);
  const e = histRecord(repFrzAny(F) ? 'Inmovilizar (Reporte)' : 'Movilizar (Reporte)', { vista: true });
  inmovSet('r', repFrzAny(F) ? { off: false, last: F } : { off: false });
  repRedraw();
  paintInmov();
  undoSnack(repFrzAny(F) ? `Reporte: inmovilizado ${repFrzText(F)}` : 'Reporte: todo movilizado', e);
  return true;
}
// Insertar/borrar columnas: los índices de la vista se mueven igual que las celdas (borrada = vuelve a automático)
function shiftVista(move) {
  const v = sheet.vista;
  if (!v) return;
  if (v.columnas) v.columnas = v.columnas.map((x) => ({ c: move(x.c), visible: x.visible })).filter((x) => x.c != null);
  if (v.etiquetas) v.etiquetas = v.etiquetas.map(move).filter((x) => x != null);
  if (v.ajustar) { v.ajustar = v.ajustar.map(move).filter((x) => x != null); if (!v.ajustar.length) delete v.ajustar; }
  if (v.anchos) {
    const a = {};
    for (const [c, w] of Object.entries(v.anchos)) { const x = move(+c); if (x != null) a[x] = w; }
    if (Object.keys(a).length) v.anchos = a; else delete v.anchos;
  }
  for (const k of ['filtroCol', 'agruparCol', 'totalCol']) {
    if (v[k] == null || v[k] < 0) continue;
    const x = move(v[k]);
    if (x == null) delete v[k]; else v[k] = x;
  }
  if (v.orden) { const x = move(v.orden.c); if (x == null) delete v.orden; else v.orden = { c: x, dir: v.orden.dir }; }
}
let rq = { id: null, q: '', chip: null, plegados: new Set() };
function repState() {
  if (rq.id !== hkey()) { rq = { id: hkey(), q: '', chip: null, plegados: new Set() }; $('rep-q').value = ''; }
  return rq;
}
// Orden de las columnas: el elegido en Configurar vista; las que no están en la lista, en su lugar natural.
function orderedCols(cols) {
  const list = (vget('columnas') || []).filter((x) => cols.includes(x.c));
  const out = list.map((x) => x.c);
  for (const c of cols) {
    if (out.includes(c)) continue;
    let at = 0;
    out.forEach((x, i) => { if (x < c) at = i + 1; });
    out.splice(at, 0, c);
  }
  const hidden = new Set(list.filter((x) => x.visible === false).map((x) => x.c));
  return { all: out, shown: out.filter((c) => !hidden.has(c)) };
}
// Valores distintos (sin espacios de más) de una columna, en orden natural
function distinct(c, rows, max = Infinity) {
  const vals = new Set();
  for (const r of rows) {
    const v = val(r, c).trim();
    if (v) vals.add(v);
    if (vals.size > max) break;
  }
  return [...vals].sort(cmpText);
}
// Columna de etiquetas automática: la primera de texto con 2 a 12 valores distintos y al menos uno repetido.
function autoTagCol(cols, rows, nums) {
  for (const c of cols) {
    if (nums.has(c)) continue;
    const vals = new Set(); let n = 0;
    for (const r of rows) {
      const v = val(r, c).trim();
      if (!v) continue;
      n++; vals.add(v);
      if (vals.size > TAGS) break;
    }
    if (vals.size >= 2 && vals.size <= TAGS && vals.size < n) return c;
  }
  return null;
}
// Columnas como etiquetas (elegidas o la automática) → Map(c → { list, color: Map(valor → 0..11) }).
// Color: el elegido en vista.colores (por valor) o, si no hay, el del orden alfabético.
function tagInfo(cols, rows, nums) {
  const pick = vget('etiquetas');
  let tc;
  if (Array.isArray(pick)) tc = pick.filter((c) => cols.includes(c));
  else { const a = autoTagCol(cols, rows, nums); tc = a == null ? [] : [a]; }
  const fixed = vget('colores') || {};
  const out = new Map();
  for (const c of tc) {
    const list = distinct(c, rows);
    out.set(c, { list, color: new Map(list.map((v, i) => [v, fixed[v] != null ? fixed[v] % TAGS : i % TAGS])) });
  }
  return out;
}
function filterCol(cols, tags) {
  const f = vget('filtroCol');
  if (f === -1) return null;
  if (f != null) return cols.includes(f) ? f : null;
  return tags.size ? tags.keys().next().value : null;
}
function totalColOf(cols, nums) {
  const t = vget('totalCol');
  if (t === -1) return null;
  if (t != null) return cols.includes(t) ? t : null;
  const n = cols.filter((c) => nums.has(c));
  return n.length ? n[n.length - 1] : null;
}
function sortRows(rows, o, nums) {
  const isN = nums.has(o.c);
  const key = (r) => { const v = val(r, o.c).trim(); return v === '' ? null : isN ? toNumber(v).n : v; };
  return rows.map((r, i) => ({ r, k: key(r), i })).sort((a, b) => {
    if (a.k == null || b.k == null) return a.k == null && b.k == null ? a.i - b.i : a.k == null ? 1 : -1; // vacías al final
    const d = isN ? a.k - b.k : cmpText(a.k, b.k);
    return d ? d * o.dir : a.i - b.i;
  }).map((x) => x.r);
}
// Grupos por el valor de una columna. Orden de los grupos: el de las filas si se ordena por esa columna;
// si no, alfabético/numérico. "(Sin valor)" al final.
function groupRows(rows, g, nums, orden) {
  const map = new Map();
  for (const r of rows) {
    const v = val(r, g).trim();
    if (!map.has(v)) map.set(v, []);
    map.get(v).push(r);
  }
  let keys = [...map.keys()];
  if (!(orden && orden.c === g)) {
    const isN = nums.has(g);
    keys.sort((a, b) => (a === '' || b === '' ? (a === '' ? 1 : 0) - (b === '' ? 1 : 0) : isN ? toNumber(a).n - toNumber(b).n : cmpText(a, b)));
  } else keys = [...keys.filter((k) => k !== ''), ...keys.filter((k) => k === '')];
  return keys.map((k) => ({ v: k, rows: map.get(k) }));
}
function renderChips(fc, list, tags, counts) {
  const box = $('rep-chips');
  box.hidden = fc == null;
  if (fc == null) { box.innerHTML = ''; return; }
  const left = box.scrollLeft;
  const tag = tags.get(fc);
  let all = 0; counts.forEach((n) => { all += n; });
  let h = `<button type="button" class="chip${rq.chip == null ? ' on' : ''}" data-v="" aria-pressed="${rq.chip == null}">Todos <small>${all}</small></button>`;
  for (const v of list.slice(0, MAX_CHIPS)) {
    const on = rq.chip === v;
    h += `<button type="button" class="chip${tag ? ` tag t${tag.color.get(v)}` : ''}${on ? ' on' : ''}" data-v="${esc(v)}" aria-pressed="${on}">${esc(v)} <small>${counts.get(v) || 0}</small></button>`;
  }
  box.innerHTML = h;
  box.scrollLeft = left;
}
const colTitle = (c) => headName(c) || `Columna ${colName(c)}`;
// Clases del contenedor del reporte según la vista (densidad, franjas, encabezado, acento)
function applyVistaClasses() {
  reporte.classList.toggle('compacta', vopt('densidad') === 'compacta');
  reporte.classList.toggle('sin-encab', !vopt('encabezado'));
  Object.keys(ACENTOS).forEach((a) => reporte.classList.toggle(`ac-${a}`, a !== 'verde' && vopt('acento') === a));
}
// Encabezado del Reporte (3b): en niveles (vista.niveles), uniendo las celdas iguales vecinas de cada nivel.
// Cada columna se parte en tramos: un valor del encabezado baja hasta el próximo nivel con valor (rowspan);
// los vacíos de arriba de todo se suman al primer tramo. El último tramo de cada columna es su título (orden,
// ancho); los de arriba se unen con los vecinos iguales (colspan) si los niveles de más arriba coinciden.
function headHtml(cols, used, nums, orden, nf) {
  const N = nivelesOf();
  const E = headMatrix(Math.max(...used), N);
  const segs = cols.map((c) => {
    const at = [];
    for (let l = 0; l < N; l++) if (E[l][c]) at.push(l);
    if (!at.length) return [{ l: 0, span: N, v: '', leaf: true }];
    return at.map((l, i) => {
      const start = i === 0 ? 0 : l; const end = i + 1 < at.length ? at[i + 1] : N;
      return { l: start, span: end - start, v: E[l][c], leaf: end === N };
    });
  });
  let h = '<thead>';
  for (let l = 0; l < N; l++) {
    h += '<tr>';
    for (let i = 0; i < cols.length; i++) {
      const s = segs[i].find((x) => x.l === l);
      if (!s) continue;
      const c = cols[i];
      const rs = s.span > 1 ? ` rowspan="${s.span}"` : '';
      if (s.leaf) {
        const o = orden && orden.c === c ? orden.dir : 0;
        const cls = `${i < nf ? 'fija' : ''}${nums.has(c) ? ' num' : ''}${o ? ' ord' : ''}`.trim();
        const ha = sheet.styles[ref(l, c)] && H_ALIGN[sheet.styles[ref(l, c)].ha];
        h += `<th data-c="${c}" data-l="${l}"${i < nf ? ` data-fi="${i}"` : ''}${rs}${cls ? ` class="${cls}"` : ''}${ha ? ` style="text-align:${ha}"` : ''} aria-sort="${o > 0 ? 'ascending' : o < 0 ? 'descending' : 'none'}">`
          + `<div>${esc(s.v || `Columna ${colName(c)}`)}<i aria-hidden="true">${o > 0 ? '▲' : o < 0 ? '▼' : ''}</i></div>`
          + '<span class="rr" aria-hidden="true"></span></th>';
        continue;
      }
      // Unir con los vecinos iguales (no las columnas inmovilizadas)
      let j = i;
      if (i >= nf) {
        while (j + 1 < cols.length) {
          const t = segs[j + 1].find((x) => x.l === l);
          if (!t || t.leaf || t.v !== s.v || t.span !== s.span) break;
          let same = true;
          for (let k = 0; k < l; k++) if (E[k][cols[j + 1]] !== E[k][c]) { same = false; break; }
          if (!same) break;
          j++;
        }
      }
      const span = j - i + 1;
      h += `<th class="nv${i < nf ? ' fija' : ''}" data-l="${l}"${i < nf ? ` data-fi="${i}"` : ''}${rs}${span > 1 ? ` colspan="${span}"` : ''}><div>${esc(s.v)}</div></th>`;
      i = j;
    }
    h += '</tr>';
  }
  return `${h}</thead>`;
}
// Con varias filas de encabezado, cada una queda fija debajo de la anterior (top = su lugar en la tabla).
// Se vuelve a medir al cambiar el zoom o un ancho.
function fixHeadTops() {
  const th = $('rep-table').tHead;
  if (th && th.rows.length > 1) {
    const tops = [...th.rows].map((tr) => tr.offsetTop);
    for (const x of th.querySelectorAll('th')) x.style.top = `${tops[+x.dataset.l] - tops[0]}px`;
  }
  applyRepFreeze();
}
// Lo inmovilizado del Reporte (v0.0.26), con las medidas de la tabla ya dibujada (anchos, zoom), en una hoja de
// estilos propia (como la Grilla): columnas con left (data-fi = su lugar entre las fijas) y filas con top.
// Capas: celdas 0, columnas fijas 1, filas fijas 2 (3 donde se cruzan), encabezado 4 (5 en las columnas fijas).
let rfStyle = null;
function applyRepFreeze() {
  if (!rfStyle) { rfStyle = document.createElement('style'); rfStyle.id = 'rf-css'; document.head.appendChild(rfStyle); }
  const t = $('rep-table');
  const F = sheet ? repFrzOf() : { e: false, r: 0, c: 0 };
  t.classList.toggle('sin-fz-e', !F.e);
  // Con ventana (v0.0.30), las filas fijas tienen que ser las primeras dibujadas
  if (rv && renderReport.ctx && rv.f !== Math.min(F.r, rv.n)) { repBody(); return; }
  const cols = renderReport.cols || [];
  const nf = t.dataset.nf | 0; // columnas con data-fi en el dibujo actual
  let css = '';
  let left = 0;
  for (let i = 0; i < nf && i < cols.length; i++) {
    const th = t.querySelector(`thead th[data-c="${cols[i]}"]`);
    css += `#rep-table [data-fi="${i}"]{left:${left}px}`;
    left += th ? th.offsetWidth : 0;
  }
  if (nf) css += `#rep-table td[data-fi="${nf - 1}"]{box-shadow:1px 0 0 var(--r-linea)}`;
  const body = t.tBodies[0];
  if (F.r && body) {
    let top = F.e && t.tHead ? t.tHead.offsetHeight : 0;
    const n = Math.min(F.r, body.rows.length);
    for (let r = 0; r < n; r++) {
      css += `#rep-table tbody tr:nth-child(${r + 1})>td{position:-webkit-sticky;position:sticky;top:${top}px;z-index:2}`;
      top += body.rows[r].offsetHeight;
    }
    if (n) css += `#rep-table tbody tr:nth-child(-n+${n})>td.fija{z-index:3}#rep-table tbody tr:nth-child(${n})>td{border-bottom:2px solid var(--r-fg2)}`;
  }
  rfStyle.textContent = css;
}
// Anchos (vista.anchos = { c: px sin el zoom }) y «Ajustar texto» (vista.ajustar = [c]) de las columnas del Reporte,
// en una hoja de estilos propia (como lo inmovilizado de la Grilla): el zoom los acompaña con --zr.
let rwStyle = null;
const REP_MIN = 40; const REP_MAX = 900;
function applyRepWidths(over = null) {
  if (!rwStyle) { rwStyle = document.createElement('style'); rwStyle.id = 'rw-css'; document.head.appendChild(rwStyle); }
  let css = '';
  const a = { ...repAutoW, ...(vget('anchos') || {}) };
  if (over) a[over.c] = over.w;
  for (const [c, w] of Object.entries(a)) {
    css += `.rep [data-c="${+c}"] > div { width: calc(${+w}px * var(--zr, 1)); max-width: calc(${+w}px * var(--zr, 1)); }\n`;
  }
  for (const c of vget('ajustar') || []) {
    css += `.rep td[data-c="${+c}"], .rep td[data-c="${+c}"] > div { white-space: pre-line; overflow-wrap: anywhere; text-overflow: clip; }\n`;
  }
  rwStyle.textContent = css;
}
function setRepWidth(c, px) {
  const a = { ...(vget('anchos') || {}) };
  if (px == null) delete a[c]; else a[c] = Math.max(REP_MIN, Math.min(REP_MAX, Math.round(px)));
  setVista('anchos', Object.keys(a).length ? a : undefined);
}
// Ancho justo para el texto más largo de la columna (todos los registros y el título), sin el zoom
let repMeasure = null;
function fitRepWidth(c) {
  repMeasure = repMeasure || document.createElement('canvas').getContext('2d');
  const tdDiv = $('rep-table').querySelector(`td[data-c="${c}"] > div`);
  const thDiv = $('rep-table').querySelector(`th[data-c="${c}"] > div`);
  const { rows } = reportData();
  const z = zr || 1;
  let max = 0;
  if (tdDiv) {
    repMeasure.font = getComputedStyle(tdDiv).font;
    const tag = tdDiv.querySelector('.tag');
    const extra = tag ? parseFloat(getComputedStyle(tag).paddingLeft) * 2 + 2 : 0;
    for (const r of rows) for (const l of shown(r, c).split('\n')) max = Math.max(max, repMeasure.measureText(l).width + extra);
  }
  if (thDiv) {
    repMeasure.font = getComputedStyle(thDiv).font;
    const ic = thDiv.querySelector('i');
    max = Math.max(max, repMeasure.measureText(thDiv.firstChild ? thDiv.firstChild.textContent : '').width + (ic ? ic.offsetWidth : 0) + 4);
  }
  return max ? Math.ceil(max / z) + 4 : null;
}
// Ajustar al contenido una o varias columnas; devuelve la función para deshacerlo
function fitRepCols(list) {
  const prev = vget('anchos') ? { ...vget('anchos') } : undefined;
  const id = hkey();
  const a = { ...(prev || {}) };
  for (const c of list) { const px = fitRepWidth(c); if (px == null) delete a[c]; else a[c] = Math.max(REP_MIN, Math.min(REP_MAX, px)); }
  setVista('anchos', Object.keys(a).length ? a : undefined);
  repRedraw();
  return () => { if (hkey() !== id) return; setVista('anchos', prev); repRedraw(); };
}
function repRedraw() {
  if (view === 'reporte') { const top = repScroll.scrollTop; const left = repScroll.scrollLeft; renderReport(); repScroll.scrollTop = top; repScroll.scrollLeft = left; }
  if (!cfg.hidden) renderConfig();
}
// Arrastrar el borde derecho de un título cambia el ancho de esa columna; dos toques seguidos la ajustan al contenido
let rr = null;
let rrTap = null;
let rrIgnore = 0;
$('rep-table').addEventListener('pointerdown', (e) => {
  const hd = e.target.closest('.rr');
  if (!hd || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault(); e.stopPropagation();
  const th = hd.closest('th');
  const div = th.querySelector('div');
  rr = { c: +th.dataset.c, x0: e.clientX, w0: div.getBoundingClientRect().width, w: null, moved: false, el: hd };
  try { hd.setPointerCapture(e.pointerId); } catch { /* nada */ }
  hd.classList.add('drag');
}, true);
$('rep-table').addEventListener('pointermove', (e) => {
  if (!rr) return;
  const d = e.clientX - rr.x0;
  if (!rr.moved && Math.abs(d) < 4) return;
  rr.moved = true;
  e.preventDefault();
  rr.w = Math.max(REP_MIN, Math.min(REP_MAX, Math.round((rr.w0 + d) / (zr || 1))));
  if (!rr.raf) {
    rr.raf = requestAnimationFrame(() => {
      if (!rr) return;
      rr.raf = 0;
      applyRepWidths({ c: rr.c, w: rr.w }); // solo se dibuja; se guarda al soltar
      fixHeadTops();
    });
  }
});
function rrEnd() {
  if (!rr) return;
  const x = rr; rr = null;
  if (x.raf) cancelAnimationFrame(x.raf);
  x.el.classList.remove('drag');
  rrIgnore = Date.now() + 350;
  const id = hkey();
  const prev = vget('anchos') ? { ...vget('anchos') } : undefined;
  if (x.moved && x.w != null) {
    setRepWidth(x.c, x.w);
    repRedraw();
    snack(`Ancho de ${colTitle(x.c)}: ${x.w} px`, 'Deshacer', () => { if (hkey() !== id) return; setVista('anchos', prev); repRedraw(); });
    rrTap = null;
    return;
  }
  const now = Date.now();
  if (rrTap && rrTap.c === x.c && now - rrTap.t < 450) {
    rrTap = null;
    const back = fitRepCols([x.c]);
    snack(`${colTitle(x.c)}: ancho ajustado al contenido`, 'Deshacer', back);
  } else rrTap = { c: x.c, t: now };
}
$('rep-table').addEventListener('pointerup', rrEnd);
$('rep-table').addEventListener('pointercancel', rrEnd);
// Ver el valor completo de una celda cortada («…»): ventanita con Copiar y Ver ficha
function cutCell(td) {
  const div = td && td.firstElementChild;
  if (!div) return false;
  if (div.scrollWidth > div.clientWidth + 1) return true;
  const tag = div.querySelector('.tag');
  if (tag && tag.scrollWidth > tag.clientWidth + 1) return true;
  const c = +td.dataset.c;
  const r = +td.parentElement.dataset.r; const st = sheet.styles[ref(r, c)];
  return !(vget('ajustar') || []).includes(c) && !(st && st.wr) && shown(r, c).includes('\n');
}
async function showFull(r, c) {
  const v = shown(r, c);
  const { cols } = reportData();
  const vis = orderedCols(cols).shown;
  const first = vis[0] !== c ? shown(r, vis[0]) : '';
  if (dialogDone) closeDialog();
  const res = await new Promise((resolve) => {
    openDialog(colTitle(c), `<p class="dialog-sub">${first ? `${esc(first)} · ` : ''}fila ${r + 1} (${ref(r, c)})</p><div class="full-val">${esc(v)}</div>`,
      [{ label: 'Copiar', value: 'copiar' }, { label: 'Ver ficha', value: IR_FICHA }, { label: 'Cerrar', value: null }]);
    dialogDone = resolve;
  });
  if (res === 'copiar') snack((await clipboardWrite(v)) ? 'Copiado' : 'No se pudo copiar');
  else if (res === IR_FICHA) { sel = { r, c }; far = { r, c }; setView('ficha'); }
}
// Formato de la celda en el Reporte (v0.0.18): alineación horizontal elegida en la Grilla (sin ella, lo automático:
// números a la derecha), negrita, cursiva, subrayado/tachado y colores. En el tema oscuro el relleno va transparente
// sobre el fondo (como un velo) y un color de letra oscuro no se usa (no se leería).
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function repCss(st, claro) {
  if (!st) return '';
  let s = '';
  if (st.ha && H_ALIGN[st.ha]) s += `text-align:${H_ALIGN[st.ha]};`;
  if (st.b) s += 'font-weight:700;';
  if (st.i) s += 'font-style:italic;';
  if (st.u || st.s) s += `text-decoration:${st.u ? 'underline' : ''}${st.s ? ' line-through' : ''};`;
  const bg = HEX.test(st.bg) && !/^#FFFFFF$/i.test(st.bg) ? st.bg : null;
  if (bg) { const x = claro ? bg : `${bg}59`; s += `background-image:linear-gradient(${x},${x});`; }
  if (HEX.test(st.fc) && (claro || lum(st.fc) > 0.45)) s += `color:${st.fc};`;
  if (st.db && HEX.test(st.db.c) && st.db.p > 0) s += `background-image:linear-gradient(90deg,${st.db.c}${claro ? 'B3' : '73'} ${st.db.p}%,transparent ${st.db.p}%);`; // v0.2.3
  return s;
}
// ---------- Reporte: dibujar solo las filas que se ven (paso 9 / 3c-3c-2, v0.0.30) ----------
// Desde RVIRT_MIN renglones (filas y títulos de grupo, después de buscar, filtrar, ordenar y plegar), el cuerpo del
// Reporte tiene las filas fijas, una ventana alrededor de lo que se ve (RBUF de más arriba y abajo) y dos filas
// espaciadoras (tr.vsp) con el alto del resto. Los altos dibujados se miden y se guardan por renglón (rH); los demás se
// estiman con el promedio. Al desplazar, cerca del borde de la ventana se vuelve a dibujar solo el cuerpo (repBody),
// dejando quieto el renglón que se veía arriba. Como la tabla del Reporte toma el ancho de las columnas de su contenido,
// con ventana el ancho de cada columna se calcula midiendo el texto de todas las filas (repAutoWidths), así no cambia
// al desplazar. Con menos renglones, todo como antes.
const RVIRT_MIN = 200; const RBUF = 30; const REDGE = 8;
let rv = null; // { f: renglones fijos dibujados, a, b: ventana [a, b), n: renglones } o null = todos dibujados
let rvEls = null; // índice del renglón → <tr>
const rH = new Map(); let rDef = 0; let rDefG = 0; let rKey = ''; let rZr = 1;
let rWantTop = null; // desplazamiento que se quiere después de dibujar
let repAutoW = {}; // ancho calculado de cada columna (px sin el zoom), solo con ventana
function rSync() {
  const k = sheet ? `${sheet.id}|${sheet.ha || ''}` : '';
  if (k !== rKey) { rH.clear(); rDef = 0; rDefG = 0; rKey = k; rZr = zr; }
  if (rZr !== zr) { const f = zr / rZr; for (const [x, v] of rH) rH.set(x, v * f); rDef *= f; rDefG *= f; rZr = zr; }
}
function rEst(it) {
  const x = rH.get(it.key);
  if (x != null) return x;
  const d = rDef || Math.round(37 * (zr || 1));
  return it.g != null ? rDefG || d : d;
}
function rSum(items, a, b) { let s = 0; for (let i = a; i < b; i++) s += rEst(items[i]); return s; }
const rHeadH = () => { const t = $('rep-table').tHead; return (t && t.offsetHeight) || Math.round(41 * (zr || 1)) * nivelesOf(); };
function rVisible(items, T, V) {
  const n = items.length;
  let y = rHeadH(); let i = 0;
  for (; i < n - 1 && y + rEst(items[i]) <= T; i++) y += rEst(items[i]);
  const a = i;
  for (; i < n && y < T + V; i++) y += rEst(items[i]);
  return { a, b: Math.max(a + 1, i) };
}
// Alto de los primeros n renglones (para ver si entran al inmovilizar)
function repItemsH(n) {
  const ctx = renderReport.ctx; if (!ctx) return 0;
  let h = 0;
  for (let i = 0; i < n && i < ctx.items.length; i++) { const tr = rvEls && rvEls.get(i); h += tr ? tr.offsetHeight : rEst(ctx.items[i]); }
  return h;
}
function repBodyHtml(ctx) {
  const { items } = ctx; const n = items.length;
  if (n < RVIRT_MIN) { rv = null; let h = ''; for (const it of items) h += ctx.html(it); return h; }
  const Fr = Math.min(repFrzOf().r, n);
  const T = rWantTop != null ? rWantTop : repScroll.scrollTop;
  const vis = rVisible(items, T, repScroll.clientHeight || window.innerHeight);
  let a = Math.max(Fr, vis.a - RBUF); let b = Math.min(n, vis.b + RBUF);
  if (b <= a) { a = Math.max(Fr, Math.min(a, n - 1)); b = Math.min(n, a + 1); }
  rv = { f: Fr, a, b, n };
  const sp = (px) => (px > 0 ? `<tr class="vsp" aria-hidden="true"><td colspan="${ctx.ncols}" style="height:${px}px"></td></tr>` : '');
  let h = '';
  for (let i = 0; i < Fr; i++) h += ctx.html(items[i]);
  h += sp(rSum(items, Fr, a));
  for (let i = a; i < b; i++) h += ctx.html(items[i]);
  return h + sp(rSum(items, b, n));
}
// Después de dibujar: qué <tr> es cada renglón y cuánto mide
function rMeasure() {
  if (!rv) { rvEls = null; return; }
  const ctx = renderReport.ctx; const body = $('rep-table').tBodies[0];
  rvEls = new Map();
  if (!body) return;
  const idx = [];
  for (let i = 0; i < rv.f; i++) idx.push(i);
  for (let i = rv.a; i < rv.b; i++) idx.push(i);
  let k = 0; let sr = 0; let nr = 0; let sg = 0; let ng = 0;
  for (const tr of body.rows) {
    if (tr.classList.contains('vsp')) continue;
    const i = idx[k++]; if (i == null) break;
    rvEls.set(i, tr);
    const x = tr.getBoundingClientRect().height; // con decimales: así los espaciadores no corren lo que se ve
    if (!x) continue; // reporte escondido (otra vista): no se mide
    const it = ctx.items[i];
    rH.set(it.key, x);
    if (it.g != null) { sg += x; ng++; } else { sr += x; nr++; }
  }
  if (nr) rDef = sr / nr;
  if (ng) rDefG = sg / ng;
}
function rAnchor() {
  if (!rv || !rvEls || !sheet || `${sheet.id}|${sheet.ha || ''}` !== rKey || !renderReport.ctx) return null;
  const T = repScroll.getBoundingClientRect().top;
  for (let i = rv.a; i < rv.b; i++) {
    const tr = rvEls.get(i); if (!tr) continue;
    const q = tr.getBoundingClientRect();
    if (q.bottom > T) return { key: renderReport.ctx.items[i].key, d: q.top - T };
  }
  return null;
}
function rRestore(an) {
  if (!an || !rv || !rvEls) return;
  const items = renderReport.ctx.items;
  for (const [i, tr] of rvEls) {
    if (i < rv.f || items[i].key !== an.key) continue;
    const dy = tr.getBoundingClientRect().top - repScroll.getBoundingClientRect().top - an.d;
    if (Math.abs(dy) >= 0.5) repScroll.scrollTop += dy;
    return;
  }
}
// Vuelve a dibujar solo el cuerpo (al desplazar o al cambiar las filas fijas)
function repBody() {
  const ctx = renderReport.ctx; const body = $('rep-table').tBodies[0];
  if (!ctx || !body) return;
  const anchor = rAnchor();
  rSync();
  body.innerHTML = repBodyHtml(ctx);
  rMeasure();
  if (rWantTop != null) { repScroll.scrollTop = rWantTop; rWantTop = null; } else rRestore(anchor);
  applyRepFreeze();
}
function rCheck() {
  if (!rv || !sheet || view !== 'reporte' || !renderReport.ctx || renderReport.ctx.items.length !== rv.n) return;
  const V = repScroll.clientHeight; if (!V) return;
  const vis = rVisible(renderReport.ctx.items, repScroll.scrollTop, V);
  const a = Math.max(vis.a, rv.f); const b = Math.max(vis.b, a + 1);
  const lo = rv.a > rv.f ? rv.a + REDGE : rv.a; const hi = rv.b < rv.n ? rv.b - REDGE : rv.b;
  if (a < lo || b > hi) repBody();
}
let rRaf = 0;
repScroll.addEventListener('scroll', () => { if (rv && !rRaf) rRaf = requestAnimationFrame(() => { rRaf = 0; rCheck(); }); }, { passive: true });
// Ancho de cada columna sin «anchos» propio, midiendo el texto de todas las filas que se muestran (y el título), con el
// mismo tope que el Reporte (17.15em): lo mismo que haría la tabla si estuvieran todas dibujadas
let rawMeasure = null;
function repAutoWidths(cols, rows, tags) {
  rawMeasure = rawMeasure || document.createElement('canvas').getContext('2d');
  const t = $('rep-table'); const z = zr || 1;
  const own = vget('anchos') || {}; const ajustar = new Set(vget('ajustar') || []);
  const out = {};
  const fontOfEl = (el, w, scale = 1) => { const cs = getComputedStyle(el); return `${cs.fontStyle} ${w || cs.fontWeight} ${parseFloat(cs.fontSize) * scale}px ${cs.fontFamily}`; };
  for (const c of cols) {
    if (own[c] != null) continue;
    const div = t.querySelector(`td[data-c="${c}"] > div`);
    if (!div) continue;
    const cap = 17.15 * parseFloat(getComputedStyle(div).fontSize); // el tope del CSS (no el max-width, que puede ser el de antes)
    const fN = fontOfEl(div); const fB = fontOfEl(div, '700');
    const tag = tags.get(c); let extra = 0; let fT = fN; let fTB = fB;
    if (tag) {
      const sp = div.querySelector('.tag');
      extra = sp ? parseFloat(getComputedStyle(sp).paddingLeft) * 2 + 2 : 0.69 * 2 * parseFloat(getComputedStyle(div).fontSize) + 2;
      fT = fontOfEl(div, null, 0.93); fTB = fontOfEl(div, '700', 0.93);
    }
    let max = 0; const seen = new Set();
    for (const r of rows) {
      const raw = shown(r, c); if (!raw) continue;
      const st = sheet.styles[ref(r, c)]; const b = !!(st && st.b); const isTag = tag && val(r, c).trim();
      const k = `${b ? 1 : 0}${isTag ? 1 : 0}${raw}`;
      if (seen.has(k)) continue;
      seen.add(k);
      rawMeasure.font = isTag ? (b ? fTB : fT) : (b ? fB : fN);
      const lines = ajustar.has(c) || (st && st.wr) ? String(raw).split('\n') : [String(raw).replace(/\n/g, ' ')];
      for (const l of lines) max = Math.max(max, rawMeasure.measureText(l).width + (isTag ? extra : 0));
      if (max >= cap) break;
    }
    const thDiv = t.querySelector(`thead th[data-c="${c}"] > div`);
    if (thDiv) {
      rawMeasure.font = fontOfEl(thDiv);
      const ic = thDiv.querySelector('i');
      const thCap = 17.15 * parseFloat(getComputedStyle(thDiv).fontSize);
      max = Math.max(max, Math.min(thCap, rawMeasure.measureText(thDiv.firstChild ? thDiv.firstChild.textContent : '').width + (ic ? ic.offsetWidth : 0) + 4));
    }
    if (!max) continue;
    out[c] = max >= cap ? Math.round((cap / z) * 100) / 100 : Math.ceil(max / z) + 2;
  }
  return out;
}
function renderReport() {
  const { cols: used, rows: all } = reportData();
  const table = $('rep-table'); const empty = $('rep-empty');
  const st = repState();
  applyVistaClasses();
  const herr = $('rep-herr');
  if (!used.length) {
    table.innerHTML = '';
    rv = null; rvEls = null; renderReport.ctx = null; repAutoW = {};
    empty.innerHTML = 'La planilla está vacía. Cargá datos en <button type="button" class="rep-ir" data-go="ficha">Ficha</button> o en <button type="button" class="rep-ir" data-go="tabla">Grilla</button> (la fila 1 son los títulos de las columnas).';
    empty.hidden = false; herr.hidden = true;
    $('rep-total').textContent = 'Sin registros';
    return;
  }
  const { shown: cols } = orderedCols(used);
  const nums = numericCols(used, all);
  const tags = tagInfo(used, all, nums);
  const fc = filterCol(used, tags);
  const g = vget('agruparCol') != null && used.includes(vget('agruparCol')) ? vget('agruparCol') : null;
  const orden = vget('orden') && used.includes(vget('orden').c) ? vget('orden') : null;
  const fcList = fc == null ? [] : distinct(fc, all);
  if (fc == null || (st.chip != null && !fcList.includes(st.chip))) st.chip = null;
  const buscador = vopt('buscador');
  if (!buscador && st.q) { st.q = ''; $('rep-q').value = ''; }
  $('rep-q').hidden = !buscador;
  // Buscador (en las columnas visibles, sin distinguir mayúsculas ni acentos) y después el filtro rápido
  const q = fold(st.q.trim());
  let rows = q ? all.filter((r) => cols.some((c) => fold(shown(r, c)).includes(q))) : all;
  const counts = new Map();
  if (fc != null) rows.forEach((r) => { const v = val(r, fc).trim(); if (v) counts.set(v, (counts.get(v) || 0) + 1); });
  renderChips(fc, fcList, tags, counts);
  if (st.chip != null) rows = rows.filter((r) => val(r, fc).trim() === st.chip);
  if (orden) rows = sortRows(rows, orden, nums);
  else if (Array.isArray(vget('filas'))) { const pos = new Map(repFullOrder(all).map((r, i) => [r, i])); rows = [...rows].sort((a, b) => pos.get(a) - pos.get(b)); } // v0.2.4
  const tc = totalColOf(used, nums);
  const calc = vopt('calculo');
  const nf = Math.min(repFrzOf().c, cols.length);
  const franjas = vopt('franjas');
  const cellHtml = (r, c) => {
    const v = val(r, c); const w = shown(r, c);
    const t = tags.get(c);
    if (!t || !v.trim()) return cellInner(w, sheet.cells[ref(r, c)], sheet.styles[ref(r, c)]); // v0.2.1: con formato por partes
    return `<span class="tag ${c === g ? 'tn' : `t${t.color.get(v.trim())}`}">${esc(w)}</span>`;
  };
  const claro = reporte.classList.contains('claro');
  const rowHtml = (r, k) => {
    let h = `<tr data-r="${r}"${franjas && k % 2 ? ' class="f"' : ''}>`;
    cols.forEach((c, i) => {
      const k2 = ref(r, c); const sty = cfAt(k2, sheet.styles[k2]); // v0.2.3: con el formato condicional
      const err = isFormula(sheet.cells[k2]) && resultAt(r, c) instanceof FErr;
      const cls = `${i < nf ? `fija${i === 0 ? ' f0' : ''}` : ''}${nums.has(c) ? ' num' : ''}${err ? ' err' : ''}`.trim();
      const css = repCss(sty, claro);
      h += `<td data-c="${c}"${i < nf ? ` data-fi="${i}"` : ''}${cls ? ` class="${cls}"` : ''}${css ? ` style="${css}"` : ''}><div${sty && sty.wr ? ' class="wr"' : isMl(sheet.cells[k2]) ? ' class="ml"' : ''}>${cellHtml(r, c)}</div></td>`;
    });
    return `${h}</tr>`;
  };
  table.classList.toggle('niveles', nivelesOf() > 1);
  const h = headHtml(cols, used, nums, orden, nf);
  // Lo que va en el cuerpo, en orden: grupos y filas (v0.0.30: con muchos, se dibuja solo una ventana, repBodyHtml)
  const items = [];
  let groups = null;
  const plegables = vopt('plegables');
  const sub = vopt('subtotales') && tc != null;
  if (g != null && rows.length) {
    groups = groupRows(rows, g, nums, orden);
    groups.forEach((gr, gi) => {
      const closed = plegables && st.plegados.has(gr.v);
      items.push({ g: gi, closed, key: `g${gr.v}` });
      if (!closed) gr.rows.forEach((r, k) => items.push({ r, k, key: `r${r}` }));
    });
  } else rows.forEach((r, k) => items.push({ r, k, key: `r${r}` }));
  const groupHtml = (gi, closed) => {
    const gr = groups[gi];
    const t = tags.get(g);
    const name = gr.v === '' ? '<i>(Sin valor)</i>' : t ? `<span class="tag t${t.color.get(gr.v)}">${esc(gr.v)}</span>` : `<b>${esc(gr.v)}</b>`;
    return `<tr class="grupo${plegables ? ' plegable' : ''}" data-g="${gi}"><td colspan="${cols.length}"><div class="g-in">`
      + `${plegables ? `<span class="g-tog" aria-hidden="true">${closed ? '▸' : '▾'}</span>` : ''}${name}<small>${gr.rows.length}</small>`
      + `${sub ? `<span class="g-sub">${esc(CALC_TIT[calc])}: <b>${esc(calcTotal(tc, gr.rows, calc))}</b></span>` : ''}</div></td></tr>`;
  };
  const ctx = { items, ncols: cols.length, html: (it) => (it.g != null ? groupHtml(it.g, it.closed) : rowHtml(it.r, it.k)) };
  const anchor = rAnchor();
  rSync();
  renderReport.ctx = ctx;
  table.innerHTML = `${h}<tbody>${repBodyHtml(ctx)}</tbody>`;
  table.dataset.nf = nf;
  renderReport.cols = cols;
  repAutoW = rv ? repAutoWidths(cols, rows, tags) : {};
  applyRepWidths();
  fixHeadTops();
  rMeasure();
  if (rWantTop != null) { repScroll.scrollTop = rWantTop; rWantTop = null; } else rRestore(anchor);
  renderReport.groups = groups;
  empty.hidden = rows.length > 0;
  if (!all.length) empty.innerHTML = `Solo hay títulos (${niv().replace(/^las? /, '')}). Los registros van de la fila ${nivelesOf() + 1} para abajo.`;
  else if (!rows.length) empty.innerHTML = 'Ningún registro coincide con la búsqueda o el filtro. <button type="button" class="rep-limpiar" id="rep-limpiar">Ver todos</button>';
  // Total de lo que se ve (columna y cálculo elegibles; automático = suma de la última columna numérica)
  const n = rows.length;
  const filtrado = n !== all.length;
  const regs = `${filtrado ? `${n} de ${all.length}` : n} ${(filtrado ? all.length : n) === 1 ? 'registro' : 'registros'}${groups ? ` · ${groups.length} ${groups.length === 1 ? 'grupo' : 'grupos'}` : ''}`;
  const totalTxt = tc != null ? calcTotal(tc, rows, calc) : null;
  $('rep-total').innerHTML = `<small>${regs}</small>`
    + (vopt('barraTotal') && tc != null ? `<span>${esc(CALC_TIT[calc])} ${esc(colTitle(tc))}: <b>${esc(totalTxt)}</b></span>` : '');
  const res = $('rep-resumen');
  res.hidden = !vopt('resumen') || !all.length;
  if (!res.hidden) {
    res.innerHTML = `<div class="rc"><small>Registros</small><b>${n.toLocaleString('es-AR')}</b></div>`
      + (tc != null ? `<div class="rc"><small>${esc(CALC_TIT[calc])} ${esc(colTitle(tc))}</small><b>${esc(totalTxt)}</b></div>` : '')
      + (groups ? `<div class="rc"><small>Grupos</small><b>${groups.length}</b></div>`
        : fc != null ? `<div class="rc"><small>${esc(colTitle(fc))}</small><b>${counts.size}</b></div>` : '');
  }
  herr.hidden = !all.length || (!buscador && fc == null && res.hidden);
}
function rerenderFiltered() { rWantTop = 0; renderReport(); repScroll.scrollTop = 0; }
let qTimer = 0;
$('rep-q').addEventListener('input', () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(() => { repState().q = $('rep-q').value; rerenderFiltered(); }, 200);
});
$('rep-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('rep-q').blur(); } });
$('rep-chips').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  const st = repState();
  const v = b.dataset.v || null;
  st.chip = v === st.chip ? null : v; // tocar el activo lo apaga
  rerenderFiltered();
});
$('rep-empty').addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { setView(go.dataset.go); return; }
  if (!e.target.closest('#rep-limpiar')) return;
  const st = repState();
  st.q = ''; st.chip = null; $('rep-q').value = '';
  rerenderFiltered();
});
// Tocar una fila: abrirla en la Ficha. Tocar un grupo: plegarlo/desplegarlo.
// Tocar un título: orden ascendente → descendente → sin orden (se guarda en la vista de la planilla).
$('rep-table').addEventListener('click', (e) => {
  const gr = e.target.closest('tr.grupo');
  if (gr) {
    if (!vopt('plegables')) return;
    const x = (renderReport.groups || [])[+gr.dataset.g];
    if (!x) return;
    const st = repState();
    if (st.plegados.has(x.v)) st.plegados.delete(x.v); else st.plegados.add(x.v);
    const top = repScroll.scrollTop; const left = repScroll.scrollLeft;
    renderReport(); repScroll.scrollTop = top; repScroll.scrollLeft = left;
    return;
  }
  const tr = e.target.closest('tbody tr');
  if (tr && tr.classList.contains('vsp')) return; // espaciador (v0.0.30)
  if (tr) {
    // Texto cortado («…»): verlo entero (3b). Si no, abrir la fila en la Ficha.
    const td = e.target.closest('td[data-c]');
    if (td && cutCell(td)) { showFull(+tr.dataset.r, +td.dataset.c); return; }
    sel = { r: +tr.dataset.r, c: sel.c }; setView('ficha'); return;
  }
  const th = e.target.closest('thead th');
  if (!th || th.dataset.c == null || Date.now() < rrIgnore || e.target.closest('.rr')) return;
  const c = +th.dataset.c;
  const o = vget('orden');
  const dir = o && o.c === c ? o.dir : 0;
  setVista('orden', dir === 0 ? { c, dir: 1 } : dir === 1 ? { c, dir: -1 } : undefined);
  const left = repScroll.scrollLeft;
  renderReport(); repScroll.scrollLeft = left;
  const n = vget('orden');
  snack(n ? `Ordenado por ${colTitle(c)} ${n.dir > 0 ? '(A → Z, 0 → 9)' : '(Z → A, 9 → 0)'}` : 'Sin orden (como en la planilla)');
});
// Mantener apretada una celda (o clic derecho): cambiar ese valor sin ir a la Ficha (1e-1).
// En las columnas con pocos valores distintos (etiquetas, categorías) el campo sugiere los que ya hay.
const IR_FICHA = { ficha: true };
$('rep-table').addEventListener('contextmenu', (e) => {
  const th = e.target.closest('thead th');
  if (th) { e.preventDefault(); repHeadMenu(th); return; }
  const td = e.target.closest('tbody tr:not(.grupo) td[data-c]');
  if (!td) return;
  e.preventDefault();
  editFromReport(+td.parentElement.dataset.r, +td.dataset.c);
});
// Mantener apretado un título (o clic derecho): inmovilizar el Reporte hasta esa columna, el encabezado, movilizar (v0.0.26)
function repHeadMenu(th) {
  const cols = renderReport.cols || [];
  const i = th.dataset.c != null ? cols.indexOf(+th.dataset.c) : th.dataset.fi != null ? +th.dataset.fi : -1;
  const F = repFrzCfg();
  const off = !!(inm.r && inm.r.off);
  const same = (G) => !off && sameFrz({ e: F.e, r: F.r, c: F.c }, G);
  const items = [];
  if (i >= 0 && i < REP_FRZ_MAX) {
    const G = { e: true, r: F.r, c: i + 1 };
    items.push({ label: `Inmovilizar hasta ${th.dataset.c != null ? colTitle(+th.dataset.c) : 'esta columna'} (${i === 0 ? 'la primera columna' : `${i + 1} columnas`})`, fn: () => setRepFrz(G), disabled: same(G) });
  }
  items.push({ label: 'Inmovilizar solo el encabezado', fn: () => setRepFrz({ e: true, r: 0, c: 0 }), disabled: same({ e: true, r: 0, c: 0 }) });
  items.push({ label: 'Encabezado y primera columna (como al principio)', fn: () => setRepFrz(REP_FRZ_DEF), disabled: same(REP_FRZ_DEF) });
  if (repFrzAny(F)) items.push({ label: 'Movilizar todo el Reporte', fn: () => setRepFrz({ e: false, r: 0, c: 0 }) });
  items.push({ label: 'Más opciones (filas fijas)…', fn: () => { openConfig(); const h3 = [...cfgBody.querySelectorAll('h3')].find((x) => x.textContent === 'Inmovilizar'); if (h3) cfgBody.scrollTop += h3.getBoundingClientRect().top - cfgBody.getBoundingClientRect().top - 8; } });
  showMenu(`Inmovilizar en el Reporte (ahora: ${off ? 'movilizado en esta pantalla' : repFrzText(F)})`, items);
}
// ---------- Reordenar registros y columnas arrastrando en el Reporte (v0.2.4) ----------
// vista.arrGrilla (sin la clave = sí): el cambio se hace de verdad en la planilla (como cortar e insertar en Excel: las
// fórmulas siguen a lo movido) y la Grilla queda igual. Apagada: solo cambia el orden del Reporte (vista.filas = [filas]
// en el orden elegido; las columnas, en vista.columnas como en Configurar vista). Con el dedo: mantener apretado ~0,45 s y
// arrastrar (soltar sin mover = lo de antes: cambiar el valor o el menú del título); con el mouse: apretar y arrastrar.
function shiftFilas(move) {
  const v = sheet && sheet.vista;
  if (!v || !Array.isArray(v.filas)) return;
  const a = v.filas.map(move).filter((x) => x != null);
  if (a.length) v.filas = a; else delete v.filas;
}
// Todas las filas de registros en el orden del Reporte (sin el orden por columna): las de vista.filas y las nuevas en
// su lugar natural (después de la anterior de la lista)
function repFullOrder(all) {
  const L = vget('filas');
  if (!Array.isArray(L) || !L.length) return all;
  const set = new Set(all); const seen = new Set(); const out = [];
  for (const r of L) if (set.has(r) && !seen.has(r)) { seen.add(r); out.push(r); }
  const miss = all.filter((r) => !seen.has(r));
  if (!miss.length) return out;
  const res = [];
  let j = 0;
  for (const r of out) { while (j < miss.length && miss[j] < r) res.push(miss[j++]); res.push(r); }
  while (j < miss.length) res.push(miss[j++]);
  return res;
}
const isAsc = (a) => a.every((x, i) => !i || a[i - 1] < x);
// Mueve la fila (o columna) «s» antes de «dest» (índices de antes de mover; dest = cantidad: al final), con todo lo suyo
function moveLine(axis, s, dest) {
  shift(axis, dest, 1);
  const s2 = s >= dest ? s + 1 : s;
  const BIG = 1e6;
  const src = axis === 'r' ? { r1: s2, r2: s2, c1: 0, c2: BIG } : { r1: 0, r2: BIG, c1: s2, c2: s2 };
  const dr = axis === 'r' ? dest - s2 : 0; const dc = axis === 'c' ? dest - s2 : 0;
  const hn = hojaName();
  for (const [k, v] of Object.entries(sheet.cells)) {
    if (!isFormula(v)) continue;
    const nv = moveRefs(v, src, dr, dc, scopeFor(hn));
    if (nv !== v) sheet.cells[k] = nv;
  }
  otherFormulas((v) => moveRefs(v, src, dr, dc, scopeFor(hn, true)));
  const relocate = (obj) => {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
      const p = parseRef(k);
      if (!p) { out[k] = v; continue; }
      const x = axis === 'r' ? p.r : p.c;
      out[x !== s2 ? k : axis === 'r' ? ref(dest, p.c) : ref(p.r, dest)] = v;
    }
    return out;
  };
  sheet.cells = relocate(sheet.cells); sheet.styles = relocate(sheet.styles);
  const mv1 = (x) => (x === s2 ? dest : x);
  const byIdx = (o) => { if (!o) return o; const out = {}; for (const [k, v] of Object.entries(o)) out[mv1(+k)] = v; return out; };
  if (axis === 'r') { sheet.rowH = byIdx(sheet.rowH); shiftFilas(mv1); } else { sheet.colW = byIdx(sheet.colW); shiftVista(mv1); if (sheet.tipos) sheet.tipos = byIdx(sheet.tipos); }
  shift(axis, s2, -1);
}
// Dónde queda cada índice después de mover «s» antes de «dest»
const permOf = (s, dest) => { const f = dest > s ? dest - 1 : dest; return (x) => (x === s ? f : s < x && x < dest ? x - 1 : dest <= x && x < s ? x + 1 : x); };
// Combinadas que cortaría el movimiento (la línea movida o el lugar de destino dentro de una)
function moveCutsMerge(axis, s, dest) {
  const k1 = axis === 'r' ? 'r1' : 'c1'; const k2 = axis === 'r' ? 'r2' : 'c2';
  return mergesOf().some((M) => (M[k1] <= s && s <= M[k2]) || (M[k1] < dest && dest <= M[k2]));
}
const repGrid = () => vopt('arrGrilla') && !sheet.g;
function repMoveRow(s, t, after) {
  if (isRO()) { roNotice(); return; }
  const { rows: all } = reportData();
  const full = repFullOrder(all);
  const L = full.filter((x) => x !== s);
  let i = L.indexOf(t);
  if (i < 0 || s === t) return;
  if (after) i++;
  L.splice(i, 0, s);
  if (L.every((x, k) => x === full[k])) return;
  const label = `Registro movido (fila ${s + 1})`;
  if (repGrid()) {
    const dest = after ? t + 1 : t;
    if (moveCutsMerge('r', s, dest)) { snack('No se puede mover: hay celdas combinadas en el medio'); return; }
    const had = Array.isArray(vget('filas'));
    withUndo(label, () => {
      if (dest !== s && dest !== s + 1) moveLine('r', s, dest);
      if (had) { const p = permOf(s, dest); const M = L.map(p); if (isAsc(M)) delete sheet.vista.filas; else sheet.vista.filas = M; }
    });
    repRedraw();
    return;
  }
  histRecord();
  setVista('filas', isAsc(L) ? undefined : L);
  const e = histRecord(label, { vista: true });
  repRedraw();
  undoSnack(`${label}, solo en el Reporte`, e);
}
function repMoveCol(s, t, after) {
  if (isRO()) { roNotice(); return; }
  const { all: ordered, shown } = orderedCols(reportData().cols);
  const vis = (c) => shown.includes(c);
  const L = ordered.filter((x) => x !== s);
  let i = L.indexOf(t);
  if (i < 0 || s === t) return;
  if (after) i++;
  L.splice(i, 0, s);
  if (L.every((x, k) => x === ordered[k])) return;
  const label = `Columna «${colTitle(s)}» movida`;
  const list = (M) => (isAsc(M) && M.every(vis) ? undefined : M.map((c, k) => ({ c, visible: vis(L[k]) })));
  if (repGrid()) {
    const dest = after ? t + 1 : t;
    if (moveCutsMerge('c', s, dest)) { snack('No se puede mover: hay celdas combinadas en el medio'); return; }
    const had = !!vget('columnas');
    withUndo(label, () => {
      if (dest !== s && dest !== s + 1) moveLine('c', s, dest);
      if (had) { const p = permOf(s, dest); const v = list(L.map(p)); if (v) sheet.vista.columnas = v; else delete sheet.vista.columnas; }
    });
    repRedraw();
    return;
  }
  histRecord();
  setVista('columnas', list(L));
  const e = histRecord(label, { vista: true });
  repRedraw();
  undoSnack(`${label}, solo en el Reporte`, e);
}
// Configurar vista → «Volver al orden de la Grilla»: saca el orden propio del Reporte (filas y columnas; quedan las ocultas)
function repOrdenGrilla() {
  if (isRO()) { roNotice(); return; }
  histRecord();
  setVista('filas', undefined);
  const cl = vget('columnas');
  if (cl) { const M = [...cl].sort((a, b) => a.c - b.c); setVista('columnas', M.every((x) => x.visible !== false) ? undefined : M); }
  const e = histRecord('Orden de la Grilla en el Reporte', { vista: true });
  repRedraw();
  undoSnack('El Reporte vuelve al orden de la Grilla', e);
}
(function repDrag() {
  const table = $('rep-table');
  let st = null; // { kind: 'r' | 'c', k, x0, y0, x, y, mode: 'wait' | 'armed' | 'drag', touch, timer, as, tgt, ghost, th, r, c }
  let skipUntil = 0; let touchAt = 0;
  function clearMarks() { table.querySelectorAll('.rd-a, .rd-d, .cd-a, .cd-d, .alzada').forEach((x) => x.classList.remove('rd-a', 'rd-d', 'cd-a', 'cd-d', 'alzada')); }
  function lift() {
    if (!st) return;
    const el = st.kind === 'r' ? table.querySelector(`tbody tr[data-r="${st.k}"]`) : table.querySelector(`thead th[data-c="${st.k}"]`);
    if (el) el.classList.add('alzada');
  }
  function end(doDrop) {
    if (!st) return;
    const s = st; st = null;
    clearTimeout(s.timer); clearInterval(s.as);
    clearMarks(); document.body.classList.remove('rep-drag');
    if (s.ghost) s.ghost.remove();
    if (s.mode === 'drag') {
      skipUntil = Date.now() + 350;
      if (doDrop && s.tgt && s.tgt.k !== s.k) { if (s.kind === 'r') repMoveRow(s.k, s.tgt.k, s.tgt.after); else repMoveCol(s.k, s.tgt.k, s.tgt.after); }
    } else if (s.mode === 'armed' && doDrop) {
      // Soltar sin mover: lo que hacía mantener apretado (cambiar el valor, o el menú del título)
      skipUntil = Date.now() + 350;
      if (s.kind === 'c') repHeadMenu(s.th); else if (s.c != null) editFromReport(s.k, s.c);
    }
  }
  function begin(e, x, y, touch) {
    end(false);
    if (!sheet || view !== 'reporte' || rr || e.target.closest('.rr')) return;
    const th = e.target.closest('thead th[data-c]');
    const tr = th ? null : e.target.closest('tbody tr[data-r]');
    if (!th && (!tr || tr.classList.contains('grupo') || tr.classList.contains('vsp'))) return;
    const td = tr && e.target.closest('td[data-c]');
    st = { kind: th ? 'c' : 'r', k: th ? +th.dataset.c : +tr.dataset.r, x0: x, y0: y, x, y, mode: 'wait', touch, tgt: null, th, c: td ? +td.dataset.c : null };
    if (touch) st.timer = setTimeout(() => { if (st && st.mode === 'wait') { st.mode = 'armed'; lift(); } }, 450);
  }
  function target() {
    const s = st;
    const el = document.elementFromPoint(s.x, s.y);
    clearMarks(); lift();
    s.tgt = null;
    if (!el || !table.contains(el)) return;
    if (s.kind === 'r') {
      const tr = el.closest('tbody tr[data-r]');
      if (!tr || tr.classList.contains('grupo') || tr.classList.contains('vsp')) return;
      const r = +tr.dataset.r; const b = tr.getBoundingClientRect();
      const after = s.y > b.top + b.height / 2;
      s.tgt = { k: r, after };
      if (r !== s.k) tr.classList.add(after ? 'rd-d' : 'rd-a');
    } else {
      const cell = el.closest('[data-c]');
      if (!cell) return;
      const c = +cell.dataset.c; const b = cell.getBoundingClientRect();
      const after = s.x > b.left + b.width / 2;
      s.tgt = { k: c, after };
      const th = table.querySelector(`thead th[data-c="${c}"]`);
      if (th && c !== s.k) th.classList.add(after ? 'cd-d' : 'cd-a');
    }
  }
  function startDrag() {
    if (isRO()) { end(false); roNotice(); return; }
    if (st.kind === 'r' && vget('orden')) {
      const o = vget('orden'); end(false);
      ask({ title: 'El Reporte está ordenado', text: `Está ordenado por «${colTitle(o.c)}». Para mover registros a mano, primero hay que quitar ese orden.`, ok: 'Quitar el orden' }).then((ok) => {
        if (!ok) return;
        histRecord(); setVista('orden', undefined); const e = histRecord('Sin orden en el Reporte', { vista: true }); repRedraw();
        undoSnack('Sin orden: ya podés arrastrar los registros', e);
      });
      return;
    }
    st.mode = 'drag'; clearTimeout(st.timer);
    document.body.classList.add('rep-drag');
    try { window.getSelection().removeAllRanges(); } catch { /* nada */ }
    const g = document.createElement('div');
    g.className = 'rep-ghost';
    if (st.kind === 'c') g.textContent = `⇄ ${colTitle(st.k)}`;
    else { const c0 = (renderReport.cols || [])[0]; g.textContent = `⇅ ${c0 != null ? shown(st.k, c0) || `Fila ${st.k + 1}` : `Fila ${st.k + 1}`}`; }
    document.body.appendChild(g); st.ghost = g;
    // Cerca de los bordes, el Reporte se desliza solo
    st.as = setInterval(() => {
      if (!st) return;
      const b = repScroll.getBoundingClientRect();
      if (st.kind === 'r') { const d = st.y < b.top + 36 ? -14 : st.y > b.bottom - 36 ? 14 : 0; if (d) { repScroll.scrollTop += d; target(); } } else { const d = st.x < b.left + 36 ? -14 : st.x > b.right - 36 ? 14 : 0; if (d) { repScroll.scrollLeft += d; target(); } }
    }, 30);
    place(); target();
  }
  function place() { if (st && st.ghost) { st.ghost.style.left = `${Math.round(st.x + 12)}px`; st.ghost.style.top = `${Math.round(st.y - 44)}px`; } }
  function move(x, y) {
    if (!st) return false;
    st.x = x; st.y = y;
    const far = Math.abs(x - st.x0) > 7 || Math.abs(y - st.y0) > 7;
    if (st.mode === 'wait') {
      if (!far) return false;
      if (st.touch) { end(false); return false; } // con el dedo, moverse enseguida = deslizar el Reporte
      startDrag(); return !!st;
    }
    if (st.mode === 'armed') { if (!far) return true; startDrag(); return !!st; }
    place(); target(); return true;
  }
  table.addEventListener('touchstart', (e) => {
    touchAt = Date.now();
    if (e.touches.length > 1) { end(false); return; }
    const t = e.touches[0]; begin(e, t.clientX, t.clientY, true);
  }, { passive: true });
  table.addEventListener('touchmove', (e) => {
    if (!st || !st.touch) return;
    if (e.touches.length > 1) { end(false); return; }
    const t = e.touches[0];
    if (move(t.clientX, t.clientY) && e.cancelable) e.preventDefault();
  }, { passive: false });
  table.addEventListener('touchend', (e) => { touchAt = Date.now(); if (st && st.touch) { if (st.mode !== 'wait' && e.cancelable) e.preventDefault(); end(true); } }, { passive: false });
  table.addEventListener('touchcancel', () => end(false), { passive: true });
  table.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || Date.now() - touchAt < 900) return;
    begin(e, e.clientX, e.clientY, false);
  });
  document.addEventListener('mousemove', (e) => { if (st && !st.touch && move(e.clientX, e.clientY)) e.preventDefault(); });
  document.addEventListener('mouseup', () => { if (st && !st.touch) end(true); });
  // Sin clic después de arrastrar o de mantener apretado; sin el menú de mantener apretado (se abre al soltar sin mover)
  table.addEventListener('click', (e) => { if (Date.now() < skipUntil) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  table.addEventListener('contextmenu', (e) => { if (Date.now() - touchAt < 1500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st) { e.preventDefault(); end(false); } });
}());
async function editFromReport(r, c) {
  if (isRO()) { roNotice(); return; }
  const { cols, rows } = reportData();
  const vis = orderedCols(cols).shown;
  const old = getCell(r, c);
  const vals = distinct(c, rows, 40);
  const sugerir = vals.length <= 40 && vals.length < rows.length;
  const first = vis[0] !== c ? shown(r, vis[0]) : '';
  if (dialogDone) closeDialog();
  const v = await new Promise((resolve) => {
    openDialog(colTitle(c), `<p class="dialog-sub">${first ? `${esc(first)} · ` : ''}fila ${r + 1} (${ref(r, c)})</p>`
      + `<input id="dialog-input" class="dialog-input" type="text" value="${esc(old)}" autocomplete="off" enterkeyhint="done"${sugerir ? ' list="dialog-opts"' : ''}>`
      + (sugerir ? `<datalist id="dialog-opts">${vals.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>` : ''),
    [{ label: 'Cancelar', value: null }, { label: 'Ver ficha', value: IR_FICHA }, { label: 'Guardar', value: 'ok' }]);
    dialogDone = resolve;
    const inp = $('dialog-input');
    inp.focus(); inp.select();
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); closeDialog('ok'); } });
  });
  if (v === IR_FICHA) { sel = { r, c }; far = { r, c }; setView('ficha'); return; }
  if (v == null || v === old) return;
  const id = hkey();
  const put = (x) => {
    if (hkey() !== id) return;
    if (r >= sheet.rows) sheet.rows = r + 1;
    setCell(r, c, x);
    if (view === 'reporte') { const top = repScroll.scrollTop; const left = repScroll.scrollLeft; renderReport(); repScroll.scrollTop = top; repScroll.scrollLeft = left; }
  };
  histRecord();
  put(v);
  undoSnack(`${colTitle(c)}: guardado`, histRecord(`${colTitle(c)} (fila ${r + 1})`));
}
// Consejos que se muestran una sola vez (por equipo)
function tipOnce(key, text) {
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch { return; }
  setTimeout(() => {
    // Si hay otro aviso a la vista (por ejemplo, con Deshacer), el consejo queda para la próxima vez
    if ($('snackbar').classList.contains('show')) { try { localStorage.removeItem(key); } catch { /* nada */ } return; }
    snack(text);
  }, 600);
}
function foldAll(close) {
  const st = repState();
  st.plegados = new Set(close ? (renderReport.groups || []).map((x) => x.v) : []);
  rerenderFiltered();
}

// ---------- Configurar vista (panel inferior; el reporte se ve arriba y cambia en el momento) ----------
const cfg = $('config');
const cfgBody = $('cfg-body');
const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`;
const chk = (k, label, on, extra = '') => `<label class="cfg-row cfg-chk"><span>${label}${extra}</span><input type="checkbox" data-k="${k}"${on ? ' checked' : ''}></label>`;
const selRow = (k, label, options) => `<label class="cfg-row"><span>${label}</span><select data-k="${k}">${options}</select></label>`;
function renderConfig() {
  const top = cfgBody.scrollTop;
  const { cols: used, rows: all } = reportData();
  const { all: ordered, shown } = orderedCols(used);
  const nums = numericCols(used, all);
  const tags = tagInfo(used, all, nums);
  const auto = autoTagCol(used, all, nums);
  const fc = filterCol(used, tags);
  const tc = totalColOf(used, nums);
  const g = vget('agruparCol');
  const orden = vget('orden');
  const calc = vopt('calculo');
  const pickTags = Array.isArray(vget('etiquetas'));
  const colOpts = (cur, skipNum) => ordered.filter((c) => !(skipNum && nums.has(c))).map((c) => opt(c, colTitle(c), cur)).join('');
  let h = '<h3>Apariencia</h3>';
  h += selRow('tema', 'Tema <small>(todas las planillas)</small>', Object.entries(TEMAS).map(([k, l]) => opt(k, l, tema)).join(''));
  h += selRow('densidad', 'Densidad', opt('comoda', 'Cómoda', vopt('densidad')) + opt('compacta', 'Compacta', vopt('densidad')));
  h += chk('franjas', 'Franjas (filas alternadas)', vopt('franjas'));
  h += chk('encabezado', 'Encabezado destacado', vopt('encabezado'));
  h += `<div class="cfg-row"><span>Acento</span><span class="cfg-acentos">${Object.entries(ACENTOS).map(([k, l]) => `<button type="button" class="ac sw-${k}${vopt('acento') === k ? ' on' : ''}" data-acento="${k}" aria-label="${l}" aria-pressed="${vopt('acento') === k}"></button>`).join('')}</span></div>`;
  // Inmovilizar (v0.0.26): propio del Reporte, aparte de la Grilla (reemplaza «Primera columna fija»)
  const RF = repFrzCfg();
  const nvis = Math.max(1, Math.min(REP_FRZ_MAX, shown.length));
  h += '<h3>Inmovilizar</h3>';
  h += `<label class="cfg-row cfg-chk"><span>Encabezado fijo</span><input type="checkbox" data-frz="e"${RF.e ? ' checked' : ''}></label>`;
  h += `<label class="cfg-row"><span>Columnas fijas</span><select data-frz="c">${Array.from({ length: nvis + 1 }, (_, n) => opt(n, n === 0 ? 'Ninguna' : n === 1 ? 'La primera' : `Las primeras ${n}`, Math.min(RF.c, nvis))).join('')}</select></label>`;
  h += `<label class="cfg-row"><span>Filas fijas <small>(debajo del encabezado)</small></span><select data-frz="r">${Array.from({ length: REP_FRZ_MAX + 1 }, (_, n) => opt(n, n === 0 ? 'Ninguna' : n === 1 ? 'La primera' : `Las primeras ${n}`, RF.r)).join('')}</select></label>`;
  h += `<p class="cfg-nota">Aparte de lo inmovilizado en la Grilla. También se elige manteniendo apretado un título. ${inm.r && inm.r.off ? '<b>Ahora está movilizado en esta pantalla</b> (candado abierto, arriba): tocalo para volver a inmovilizar.' : 'El candado de arriba lo moviliza solo en esta pantalla, sin cambiar esto.'}</p>`;
  h += '<h3>Encabezado</h3>';
  const N = nivelesOf();
  h += selRow('niveles', 'Filas del encabezado', [1, 2, 3, 4, 5].map((n) => opt(n, n === 1 ? '1 (la fila 1)' : `${n} (filas 1 a ${n})`, N)).join(''));
  h += `<p class="cfg-nota">${N === 1 ? 'Con 2 o más, las filas de arriba se dibujan en niveles y se unen las celdas iguales vecinas (como un encabezado combinado de Excel); una celda vacía de un nivel de arriba toma el valor de su izquierda.'
    : `Los registros empiezan en la fila ${N + 1} (también en la Ficha, las etiquetas, los filtros y el total). El nombre de cada campo une los niveles.`}</p>`;
  h += '<h3>Columnas</h3>';
  if (!ordered.length) h += '<p class="cfg-nota">Todavía no hay columnas con datos.</p>';
  ordered.forEach((c, i) => {
    const vis = shown.includes(c);
    h += `<div class="cfg-row cfg-col"><label><input type="checkbox" data-colvis="${c}"${vis ? ' checked' : ''}> ${esc(colTitle(c))} <small>${colName(c)}</small></label>`
      + `<span><button type="button" class="cfg-mv" data-mv="${c}" data-d="-1"${i === 0 ? ' disabled' : ''} aria-label="Subir">▲</button>`
      + `<button type="button" class="cfg-mv" data-mv="${c}" data-d="1"${i === ordered.length - 1 ? ' disabled' : ''} aria-label="Bajar">▼</button></span></div>`;
    if (!vis) return;
    const w = (vget('anchos') || {})[c];
    const anchoOpts = opt('', 'Ancho automático', w == null ? '' : w) + opt('fit', 'Ajustar al contenido', '')
      + (w != null && !ANCHOS.includes(w) ? opt(w, `${w} px`, w) : '') + ANCHOS.map((x) => opt(x, `${x} px`, w == null ? '' : w)).join('');
    h += `<div class="cfg-row cfg-col2"><select data-ancho="${c}" aria-label="Ancho de ${esc(colTitle(c))}">${anchoOpts}</select>`
      + `<label><input type="checkbox" data-ajustar="${c}"${(vget('ajustar') || []).includes(c) ? ' checked' : ''}> Ajustar texto</label></div>`;
  });
  if (shown.length) {
    h += '<div class="cfg-btns"><button type="button" class="cfg-btn" data-fitall="1">Todas al contenido</button>'
      + `<button type="button" class="cfg-btn" data-autoall="1"${vget('anchos') ? '' : ' disabled'}>Anchos automáticos</button></div>`;
    h += '<p class="cfg-nota">También se cambia el ancho arrastrando el borde derecho de un título (dos toques seguidos: al contenido). «Ajustar texto» hace crecer la fila para ver todo; si no, tocá un texto cortado («…») para verlo entero.</p>';
  }
  h += '<h3>Etiquetas de color</h3>';
  h += selRow('tagmode', 'Columnas como etiquetas', opt('auto', `Automática${auto != null ? ` (${colTitle(auto)})` : ' (ninguna)'}`, pickTags ? 'elegir' : 'auto') + opt('elegir', 'Elegir…', pickTags ? 'elegir' : 'auto'));
  if (pickTags) {
    ordered.forEach((c) => { h += chk(`tagcol-${c}`, esc(colTitle(c)), tags.has(c), nums.has(c) ? ' <small>(números)</small>' : ''); });
  }
  tags.forEach((t, c) => {
    h += `<p class="cfg-sub">Colores de <b>${esc(colTitle(c))}</b>${c === g ? ' <small>(agrupada: se ven neutras en la tabla)</small>' : ''}</p>`;
    t.list.slice(0, 40).forEach((v) => {
      const ci = t.color.get(v);
      const fixed = (vget('colores') || {})[v] != null;
      h += `<label class="cfg-row cfg-tag"><span class="tag t${ci}">${esc(v)}</span><select data-color="${esc(v)}">${opt('', `Automático${fixed ? '' : ` (${COLORES[ci]})`}`, fixed ? ci : '')}${COLORES.map((n, i) => opt(i, n, fixed ? ci : '')).join('')}</select></label>`;
    });
    if (t.list.length > 40) h += `<p class="cfg-nota">Y ${t.list.length - 40} valores más (con colores automáticos).</p>`;
  });
  h += '<h3>Buscar y filtrar</h3>';
  h += chk('buscador', 'Buscador', vopt('buscador'));
  const fAuto = vget('filtroCol') == null;
  h += selRow('filtroCol', 'Filtros rápidos (chips)', opt('', `Automático${fAuto && fc != null ? ` (${colTitle(fc)})` : ''}`, fAuto ? '' : vget('filtroCol'))
    + opt(-1, 'Ninguno', vget('filtroCol')) + colOpts(vget('filtroCol'), true));
  h += '<h3>Orden</h3>';
  h += selRow('ordenCol', 'Ordenar por', opt('', 'Sin orden (como en la planilla)', orden ? orden.c : '') + colOpts(orden ? orden.c : ''));
  if (orden) h += selRow('ordenDir', 'Sentido', opt(1, 'Ascendente (A → Z, 0 → 9)', orden.dir) + opt(-1, 'Descendente (Z → A, 9 → 0)', orden.dir));
  h += '<h3>Agrupar</h3>';
  h += selRow('agruparCol', 'Agrupar por', opt('', 'No agrupar', g == null ? '' : g) + colOpts(g == null ? '' : g));
  if (g != null) {
    h += chk('subtotales', 'Subtotales por grupo', vopt('subtotales'), tc == null ? ' <small>(elegí la columna del total)</small>' : '');
    h += chk('plegables', 'Grupos plegables (tocar el grupo)', vopt('plegables'));
  }
  h += '<h3>Reordenar arrastrando</h3>';
  h += chk('arrGrilla', 'Cambiar también la Grilla', vopt('arrGrilla'));
  h += `<p class="cfg-nota">Arrastrá un registro (fila) o un título de columna para cambiarlo de lugar (con el dedo: mantenelo apretado y arrastralo; con el mouse: apretá y arrastrá). ${vopt('arrGrilla') ? 'Activado: se mueve de verdad en la planilla (la Grilla queda igual que el Reporte y las fórmulas siguen a lo movido).' : 'Desactivado: solo cambia el orden del Reporte; la Grilla queda como está.'} Se guarda en la planilla.</p>`;
  const manual = Array.isArray(vget('filas')) || ((vget('columnas') || []).some((x, i, a) => i && a[i - 1].c > x.c));
  h += `<div class="cfg-btns"><button type="button" class="cfg-btn" data-ordengrilla="1"${manual ? '' : ' disabled'}>Volver al orden de la Grilla</button></div>`;
  h += '<h3>Total</h3>';
  const tAuto = vget('totalCol') == null;
  h += selRow('totalCol', 'Columna del total', opt('', `Automática${tAuto && tc != null ? ` (${colTitle(tc)})` : tAuto ? ' (ninguna)' : ''}`, tAuto ? '' : vget('totalCol'))
    + opt(-1, 'Ninguna', vget('totalCol')) + colOpts(tAuto ? '' : vget('totalCol'), calc !== 'cantidad'));
  h += selRow('calculo', 'Cálculo', Object.entries(CALCULOS).map(([k, l]) => opt(k, l, calc)).join(''));
  h += chk('barraTotal', 'Mostrar el total en la barra de abajo', vopt('barraTotal'));
  h += chk('resumen', 'Resumen arriba (tarjetas)', vopt('resumen'));
  h += '<p class="cfg-nota">Estos ajustes se guardan en la planilla. <b>Restablecer</b> vuelve a lo automático.</p>';
  cfgBody.innerHTML = h;
  cfgBody.scrollTop = top;
}
function openConfig() {
  if (view !== 'reporte') setView('reporte');
  renderConfig();
  cfg.hidden = false;
  cfgBody.scrollTop = 0;
}
function closeConfig() { cfg.hidden = true; }
function cfgChanged() { renderReport(); renderConfig(); }
cfgBody.addEventListener('change', (e) => {
  const el = e.target;
  const k = el.dataset.k;
  const val = el.value;
  if (el.dataset.frz) {
    const F = repFrzCfg();
    F[el.dataset.frz] = el.type === 'checkbox' ? el.checked : +val;
    if (!setRepFrz(F)) renderConfig();
    return;
  }
  if (el.dataset.ancho != null) {
    const c = +el.dataset.ancho;
    if (val === 'fit') { const back = fitRepCols([c]); snack(`${colTitle(c)}: ancho ajustado al contenido`, 'Deshacer', back); return; }
    setRepWidth(c, val === '' ? null : +val);
  } else if (el.dataset.ajustar != null) {
    const c = +el.dataset.ajustar;
    const cur = (vget('ajustar') || []).filter((x) => x !== c);
    setVista('ajustar', el.checked ? [...cur, c] : (cur.length ? cur : undefined));
  } else if (k === 'niveles') {
    setVista('niveles', +val > 1 ? +val : undefined);
    repState().chip = null;
  } else if (el.dataset.colvis != null) {
    const { all: ordered, shown } = orderedCols(reportData().cols);
    const c = +el.dataset.colvis;
    if (!el.checked && shown.length <= 1) { el.checked = true; snack('Tiene que quedar al menos una columna'); return; }
    setVista('columnas', ordered.map((x) => ({ c: x, visible: x === c ? el.checked : shown.includes(x) })));
  } else if (el.dataset.color != null) {
    const col = { ...(vget('colores') || {}) };
    if (val === '') delete col[el.dataset.color]; else col[el.dataset.color] = +val;
    setVista('colores', Object.keys(col).length ? col : undefined);
  } else if (k === 'tema') { setTema(val); } else if (k === 'tagmode') {
    if (val === 'auto') setVista('etiquetas', undefined);
    else { const { cols, rows } = reportData(); setVista('etiquetas', [...tagInfo(cols, rows, numericCols(cols, rows)).keys()]); }
  } else if (k && k.startsWith('tagcol-')) {
    const c = +k.slice(7);
    const cur = (vget('etiquetas') || []).filter((x) => x !== c);
    setVista('etiquetas', el.checked ? [...cur, c] : cur);
  } else if (k === 'ordenCol') setVista('orden', val === '' ? undefined : { c: +val, dir: (vget('orden') || {}).dir || 1 });
  else if (k === 'ordenDir') setVista('orden', { c: vget('orden').c, dir: +val });
  else if (k === 'filtroCol' || k === 'totalCol' || k === 'agruparCol') {
    setVista(k, val === '' ? undefined : +val);
    if (k === 'filtroCol') repState().chip = null;
    if (k === 'agruparCol') repState().plegados = new Set();
  } else if (k === 'densidad' || k === 'calculo') {
    setVista(k, val);
    const tcv = vget('totalCol');
    if (k === 'calculo' && val !== 'cantidad' && tcv != null && tcv >= 0) {
      const { cols, rows } = reportData();
      if (!numericCols(cols, rows).has(tcv)) setVista('totalCol', undefined); // columna de texto: solo sirve para Cantidad
    }
  } else if (k) setVista(k, el.checked);
  cfgChanged();
});
cfgBody.addEventListener('click', (e) => {
  const ac = e.target.closest('[data-acento]');
  if (ac) { setVista('acento', ac.dataset.acento); cfgChanged(); return; }
  if (e.target.closest('[data-ordengrilla]')) { repOrdenGrilla(); renderConfig(); return; }
  if (e.target.closest('[data-fitall]')) {
    const back = fitRepCols(orderedCols(reportData().cols).shown);
    snack('Anchos ajustados al contenido', 'Deshacer', back);
    return;
  }
  if (e.target.closest('[data-autoall]')) {
    const prev = vget('anchos'); const id = hkey();
    setVista('anchos', undefined); repRedraw();
    snack('Anchos automáticos', 'Deshacer', () => { if (hkey() !== id) return; setVista('anchos', prev); repRedraw(); });
    return;
  }
  const mv = e.target.closest('[data-mv]');
  if (!mv) return;
  const { all: ordered, shown } = orderedCols(reportData().cols);
  const c = +mv.dataset.mv; const i = ordered.indexOf(c); const j = i + +mv.dataset.d;
  if (i < 0 || j < 0 || j >= ordered.length) return;
  [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  setVista('columnas', ordered.map((x) => ({ c: x, visible: shown.includes(x) })));
  cfgChanged();
});
tool('cfg-ok', closeConfig);
tool('cfg-reset', () => {
  if (!sheet.vista) { snack('La vista ya está en automático'); return; }
  const prev = JSON.stringify(sheet.vista); const id = hkey();
  delete sheet.vista; saveQuiet();
  repState().plegados = new Set(); repState().chip = null;
  cfgChanged();
  snack('Vista restablecida (automática)', 'Deshacer', () => {
    if (hkey() !== id) return;
    sheet.vista = JSON.parse(prev); saveQuiet();
    if (view === 'reporte') renderReport();
    if (!cfg.hidden) renderConfig();
  });
});
$('rep-cfg').addEventListener('click', openConfig);
// Tema del reporte (para toda la app): oscuro por defecto, claro o el del sistema
const TEMAS = { oscuro: 'Oscuro', claro: 'Claro', sistema: 'Sistema' };
let tema = 'oscuro';
try { const t = localStorage.getItem(TEMA_KEY); if (TEMAS[t]) tema = t; } catch { /* nada */ }
const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTema() {
  const claro = tema === 'claro' || (tema === 'sistema' && !(darkMq && darkMq.matches));
  const before = reporte.classList.contains('claro');
  reporte.classList.toggle('claro', claro);
  $('rep-tema').textContent = `◐ ${TEMAS[tema]}`;
  // Los colores de las celdas dependen del tema (v0.0.18)
  if (before !== claro && sheet && view === 'reporte') repRedraw();
}
if (darkMq && darkMq.addEventListener) darkMq.addEventListener('change', applyTema);
function setTema(t) {
  tema = TEMAS[t] ? t : 'oscuro';
  try { localStorage.setItem(TEMA_KEY, tema); } catch { /* nada */ }
  applyTema();
}
$('rep-tema').addEventListener('click', () => {
  setTema(tema === 'oscuro' ? 'claro' : tema === 'claro' ? 'sistema' : 'oscuro');
  snack(`Tema del reporte: ${TEMAS[tema]}${tema === 'sistema' ? ` (ahora ${reporte.classList.contains('claro') ? 'claro' : 'oscuro'})` : ''}`);
});
applyTema();

// Redibuja la vista actual (después de deshacer o de renombrar)
function setTitle() {
  $('file-title').textContent = sheet.name;
  document.title = `${sheet.name} · Planillas`;
}
function refresh() {
  setTitle();
  if (view === 'ficha') { rec = Math.max(nivelesOf(), Math.min(rec, lastUsed().mr)); renderFicha(); }
  else if (view === 'reporte') renderReport();
  else { render(); select(Math.min(sel.r, sheet.rows - 1), Math.min(sel.c, sheet.cols - 1), { scroll: false, keep: true }); }
}

// ---------- Archivos ----------
function blankFile(name) {
  const now = Date.now();
  return { id: newId(), name, created: now, updated: now, rows: MIN_ROWS, cols: MIN_COLS, cells: {}, styles: {}, colW: {}, rowH: {}, view: 'reporte' };
}
function nextName(files) {
  const used = new Set(files.map((f) => f.name));
  let i = 1;
  while (used.has(`Planilla ${i}`)) i++;
  return `Planilla ${i}`;
}
// Archivo guardado → «sheet» (en memoria), mostrando la hoja «want» (v0.0.27; sin «Varias hojas»: la primera)
function normalize(stored, want = wantHoja(stored.id)) {
  const f = toWork(stored, want);
  f.cells = f.cells || {};
  f.styles = f.styles || {};
  f.colW = f.colW || {};
  f.rowH = f.rowH || {};
  // v0.1.1: el tamaño guardado se respeta (Eliminar puede dejarla con menos de 50 filas o 12 columnas); sin tamaño, el
  // de una planilla nueva. Nunca menos que lo que tiene datos.
  let mr = -1; let mc = -1;
  for (const k of Object.keys(f.cells)) { const p = parseRef(k); if (p) { if (p.r > mr) mr = p.r; if (p.c > mc) mc = p.c; } }
  f.rows = Math.max(f.rows > 0 ? f.rows : MIN_ROWS, mr + 1, 1);
  f.cols = Math.max(f.cols > 0 ? f.cols : MIN_COLS, mc + 1, 1);
  return f;
}
// Archivo nuevo (nueva, duplicar, importar): con la sesión iniciada va a la cuenta (v0.0.10)
async function addFile(f) {
  nubeAdopt(f.id);
  await putFile(f);
}
async function openFile(f) {
  if (sheet) posSave(); // v0.1.1
  closeIndice(false); // v0.0.35
  commit();
  histRecord();
  if (sheet && f.id !== sheet.id) await flushNow();
  sheet = normalize(f);
  if (ceIs(f.id)) ceSet(ceGet().filter((x) => x !== f.id)); // v0.3.5: abrirla (de donde sea) la saca de las cerradas
  try { localStorage.setItem(LAST_KEY, f.id); } catch { /* nada */ }
  brushStop(false);
  enterSheet();
  paintFileBar(true); // tira de planillas (v0.0.34)
  gWatch();
}
// Lo que se hace al abrir una planilla o al pasar a otra hoja de la misma (v0.0.27)
function enterSheet() {
  histReset();
  sel = { r: 0, c: 0 }; far = { r: 0, c: 0 }; rec = 1; repPos = null;
  // v0.1.1: vuelve a donde estaba (celda o rango elegido, desplazamiento de cada vista)
  const P = posMem[posKey()];
  vWantTop = null; cWantLeft = null;
  if (P && Array.isArray(P.s)) {
    const cr = (x) => Math.max(0, Math.min(x | 0, sheet.rows - 1)); const cc = (x) => Math.max(0, Math.min(x | 0, sheet.cols - 1));
    sel = { r: cr(P.s[0]), c: cc(P.s[1]) }; far = { r: cr(P.s[2]), c: cc(P.s[3]) };
    rec = Math.max(1, P.rec | 0);
    if (P.rp) repPos = { top: P.rp[0], left: P.rp[1] };
    if (P.g) { vWantTop = P.g[0]; cWantLeft = P.g[1]; }
  }
  closeConfig();
  if (view === 'tabla') commit();
  if (document.activeElement && focusedField() != null) document.activeElement.blur();
  view = VIEWS.includes(sheet.view) ? sheet.view : legacyView;
  loadZoom();
  setTitle();
  wrap.scrollTop = 0; wrap.scrollLeft = 0;
  applyRO();
  applyView();
  posScroll(P);
  paintHojas(true);
}
// ---------- Volver al mismo lugar (v0.1.1) ----------
// Al pasar a otra planilla, a otra hoja o al Índice se anota dónde estaba cada hoja (celda activa y rango elegido,
// registro de la Ficha, desplazamiento de la Grilla, del Reporte y de la Ficha); al volver, todo queda igual. De cada
// dispositivo (planillas-pos = { "planilla|hoja": … }, las 100 más recientes), así también al volver a abrir la app.
const POS_KEY = 'planillas-pos';
const posMem = (() => { try { const o = JSON.parse(localStorage.getItem(POS_KEY)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } })();
const posKey = () => (sheet ? `${sheet.id}|${sheet.ha || H0}` : null);
function posSave() {
  const k = posKey(); if (!k) return;
  const old = posMem[k] || {};
  const p = { s: [sel.r, sel.c, far.r, far.c], rec, at: Date.now() };
  if (old.g) p.g = old.g; if (old.rp) p.rp = old.rp; if (old.f) p.f = old.f;
  if (!ixOpen && view === 'tabla' && !wrap.hidden) p.g = [Math.round(wrap.scrollTop), Math.round(wrap.scrollLeft)];
  if (!ixOpen && view === 'reporte' && !reporte.hidden) p.rp = [Math.round(repScroll.scrollTop), Math.round(repScroll.scrollLeft)];
  else if (repPos) p.rp = [Math.round(repPos.top), Math.round(repPos.left)];
  if (!ixOpen && view === 'ficha' && !ficha.hidden) p.f = Math.round(ficha.scrollTop);
  posMem[k] = p;
  const ks = Object.keys(posMem);
  if (ks.length > 110) ks.sort((a, b) => (posMem[a].at || 0) - (posMem[b].at || 0)).slice(0, ks.length - 100).forEach((x) => delete posMem[x]);
  try { localStorage.setItem(POS_KEY, JSON.stringify(posMem)); } catch { /* nada */ }
}
// Desplazamiento exacto, después de dibujar la vista
function posScroll(P = posMem[posKey()]) {
  if (!P || !sheet || ixOpen) return;
  if (view === 'tabla' && Array.isArray(P.s)) { // select() deja una sola celda: el rango elegido vuelve acá
    const r = Math.max(0, Math.min(P.s[2] | 0, sheet.rows - 1)); const c = Math.max(0, Math.min(P.s[3] | 0, sheet.cols - 1));
    if ((P.s[0] | 0) === sel.r && (P.s[1] | 0) === sel.c && (r !== far.r || c !== far.c)) { far = { r, c }; paintSelection(); }
  }
  if (view === 'tabla' && P.g) { wrap.scrollTop = P.g[0]; wrap.scrollLeft = P.g[1]; }
  else if (view === 'ficha' && P.f) ficha.scrollTop = P.f;
}

// ---------- Varias hojas por archivo (paso 9, 3c-3b-1, v0.0.27) ----------
// Opcional (⋮ → Configuración…, de cada dispositivo; viene desactivada). Con la opción: pestañas abajo (tocar = ir a esa
// hoja; tocar la que se ve o mantenerla apretada = Renombrar / Borrar; «+» = hoja nueva). Sin la opción se ve la primera
// hoja y, si hay más, un aviso «Este archivo tiene N hojas». Desactivarla nunca borra hojas. La hoja que se ve es de cada
// dispositivo (planillas-hoja = { [id]: hoja }), como la vista.
// v0.0.28 (3c-3b-2): Duplicar y Mover en el menú de la pestaña; renombrar y borrar cambian las fórmulas que usan la
// hoja (=Hoja2!A1, ver formulas.js: makeBook); el .xlsx lleva todas las hojas y al importar uno de varias se pregunta.
// v0.0.34: la opción es de cada planilla (planillas-varias-hojas-arch = { [id]: 1 | 0 }, de cada dispositivo). Una planilla
// sin elección propia sigue la opción general de antes (planillas-varias-hojas), así nada cambia al actualizar.
const MULTI_KEY = 'planillas-varias-hojas';
const MULTI_ARCH_KEY = 'planillas-varias-hojas-arch';
const HOJA_KEY = 'planillas-hoja';
const multiDef = () => { try { return localStorage.getItem(MULTI_KEY) === '1'; } catch { return false; } };
function multiArch() { try { return JSON.parse(localStorage.getItem(MULTI_ARCH_KEY)) || {}; } catch { return {}; } }
const multiOn = (id = sheet && sheet.id) => { const m = id ? multiArch()[id] : null; return m === 1 || m === 0 ? m === 1 : multiDef(); };
function setMultiFor(id, on) {
  if (!id) return;
  const m = multiArch(); m[id] = on ? 1 : 0;
  try { localStorage.setItem(MULTI_ARCH_KEY, JSON.stringify(m)); } catch { /* nada */ }
}
function hojaPrefs() { try { return JSON.parse(localStorage.getItem(HOJA_KEY)) || {}; } catch { return {}; } }
const wantHoja = (id) => (multiOn(id) ? hojaPrefs()[id] || null : null);
function setHojaPref() {
  if (!sheet || !multiOn()) return;
  const all = hojaPrefs();
  if (sheet.ha && sheet.ha !== hojasOf(sheet)[0].id) all[sheet.id] = sheet.ha; else delete all[sheet.id];
  try { localStorage.setItem(HOJA_KEY, JSON.stringify(all)); } catch { /* nada */ }
}
// Flechas «Anterior» y «Siguiente» de las tiras de hojas y de planillas (v0.1.1): abren la de al lado
const navBtns = (noPrev, noNext, tPrev, tNext, cls) => `<button class="tab-nav ${cls}" type="button" data-act="prev" aria-label="${tPrev}" title="${tPrev}"${noPrev ? ' disabled' : ''}>◀</button>`
  + `<button class="tab-nav ${cls}" type="button" data-act="next" aria-label="${tNext}" title="${tNext}"${noNext ? ' disabled' : ''}>▶</button>`;
const hojaBar = $('hojabar');
function paintHojas(scroll = false) {
  if (!hojaBar) return;
  const list = sheet ? hojasOf(sheet) : [];
  if (!sheet || (!multiOn() && list.length < 2)) { hojaBar.hidden = true; hojaBar.innerHTML = ''; paintDocks(); return; }
  hojaBar.hidden = false;
  if (!multiOn()) {
    hojaBar.className = 'hojabar aviso';
    hojaBar.innerHTML = `<span>Este archivo tiene ${list.length} hojas: se ve la primera («${esc(list[0].n)}»).</span>`
      + '<button class="text-btn" type="button" data-act="on">Ver todas</button>';
    arXAdd('hojas'); // v0.2.2
    return;
  }
  hojaBar.className = 'hojabar';
  const hi = list.findIndex((h) => h.id === sheet.ha);
  hojaBar.innerHTML = navBtns(hi <= 0, hi < 0 || hi >= list.length - 1, 'Hoja anterior', 'Hoja siguiente', 'hj-nav')
    + `<div class="hj-tabs" role="tablist" aria-label="Hojas">${list.map((h) => { const tc = tcOf(h.id); return `<button class="hj${h.id === sheet.ha ? ' on' : ''}${tc ? ' tc' : ''}${xr && xr.fid === sheet.id && xr.ha === h.id ? ' xr-o' : ''}" type="button" role="tab" aria-selected="${h.id === sheet.ha}" data-h="${esc(h.id)}"${tc ? ` style="--tc:${tc};--tc-t:${tcText(tc)}"` : ''}>${esc(h.n)}</button>`; }).join('')}</div>`
    + (isRO() ? '' : '<button class="hj-add" type="button" data-act="add" aria-label="Agregar una hoja" title="Agregar una hoja">+</button>');
  arXAdd('hojas'); paintDocks(); // v0.2.2
  if (scroll) { const on = hojaBar.querySelector('.hj.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
// Color de la pestaña de una hoja (v0.2.2): '#RRGGBB' o '' (sin color). Va con la planilla (sincronizado y al .xlsx).
const TC_RE = /^#[0-9A-F]{6}$/i;
function tcOf(id) {
  if (!sheet) return '';
  const src = id === (sheet.ha || H0) ? sheet : (sheet.hojas || []).find((x) => x.id === id);
  const v = src && src.tc;
  return TC_RE.test(v || '') ? v : '';
}
// Letra blanca o negra según lo oscuro del color
function tcText(hex) {
  const n = parseInt(hex.slice(1), 16); const r = n >> 16; const g = (n >> 8) & 255; const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#202124' : '#FFFFFF';
}
const TC_COLS = ['#C00000', '#FF0000', '#ED7D31', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0', '#FF66CC', '#7F7F7F', '#000000'];
function tabColorMenu(id) {
  if (isRO()) { roNotice(); return; }
  const h = hojasOf(sheet).find((x) => x.id === id);
  if (!h) return;
  const cur = tcOf(id).toUpperCase();
  openDialog(`Color de la pestaña «${h.n}»`, `<div class="tc-sw" role="group" aria-label="Colores">`
    + `<button type="button" class="sw sw-none${!cur ? ' on' : ''}" data-tc="" aria-label="Sin color" title="Sin color">∅</button>`
    + TC_COLS.map((c) => `<button type="button" class="sw${cur === c ? ' on' : ''}" data-tc="${c}" style="background:${c}" aria-label="${c}" title="${c}"></button>`).join('')
    + '</div><p class="st-nota">Va con la planilla (también al exportar a Excel).</p>');
  $('dialog-body').querySelectorAll('[data-tc]').forEach((b) => b.addEventListener('click', () => { closeDialog(); setTabColor(id, b.dataset.tc); }));
}
function setTabColor(id, color) {
  if (!sheet) return;
  const h = hojasOf(sheet).find((x) => x.id === id);
  const was = tcOf(id); const to = TC_RE.test(color || '') ? color.toUpperCase() : '';
  if (!h || was.toUpperCase() === to) return;
  bookDo(`Color de la pestaña «${h.n}»${to ? '' : ': sin color'}`, [{ t: 'meta', id, f: 'tc', b: was, a: to }], sheet.ha, { msg: to ? `Pestaña «${h.n}» con color` : `Pestaña «${h.n}» sin color` });
}
function goHoja(id) {
  if (!sheet || id === sheet.ha) return;
  posSave(); // v0.1.1
  commit();
  histRecord();
  sheet = normalize(toStored(sheet), id);
  setHojaPref();
  enterSheet();
}
function stepHoja(d) {
  if (!sheet || !multiOn()) return;
  const list = hojasOf(sheet);
  const i = list.findIndex((h) => h.id === sheet.ha) + d;
  if (i >= 0 && i < list.length) goHoja(list[i].id);
}
// ---------- Deshacer de las hojas (v0.0.31) ----------
// Agregar, duplicar, renombrar, mover y borrar hojas van a una pila del archivo (bkey(), aparte de la de cada hoja), con
// los pasos de hojas.js (applyBook). ↶ toma lo más nuevo entre esa pila y la de la hoja que se ve (nextStep), así una
// hoja recién agregada se deshace aunque se esté viendo otra. Las fórmulas que cambian (renombrar, borrar: #¡REF!) van
// en el mismo paso. Al deshacer o rehacer se va a la hoja de la operación (como Excel).
// bookDo: hace la operación (ops, aplicadas hacia adelante sobre el archivo guardado), muestra la hoja «target» y anota
// el paso; post() cambia las fórmulas después (con la hoja ya a la vista) y devuelve sus pasos.
function bookDo(label, ops, target, { post = null, msg = label, focus = null } = {}) {
  if (!sheet) return null;
  if (isRO()) { roNotice(); return null; }
  if (sheet.g && ops.some((o) => o.t === 'add')) { snack('En una hoja de Google, por ahora solo se trabaja con su primera pestaña'); return null; }
  posSave(); // v0.1.1
  commit();
  histRecord();
  xTake();
  const from = sheet.ha || H0;
  const fid = sheet.id;
  const st = toStored(sheet);
  applyBook(st, ops, false);
  const d0 = ops.find((o) => o.t === 'del0');
  if (d0) hist.swap(fid, `${fid}#${d0.nx}`);
  sheet = normalize(st, target);
  setHojaPref();
  if (post) ops.push(...post());
  const e = hist.push(bkey(), ops, label, { join: false });
  e.go = { u: focus || from, r: sheet.ha || H0 };
  for (const h of hist.ofFile(fid)) h.redo = []; // algo nuevo: lo deshecho ya no se rehace
  save(); hQueued = false; clearTimeout(hTimer);
  if ((sheet.ha || H0) === from && !d0) { histReset(); paintHojas(true); refresh(); } else enterSheet();
  snack(msg, 'Deshacer', () => stepHist(true));
  snackUndoN = e.n;
  paintUndo();
  return e;
}
function stepBook(back, h) {
  const e = (back ? h.undo : h.redo).pop();
  if (!e) return;
  posSave(); // v0.1.1
  const fid = sheet.id; const from = sheet.ha || H0;
  const st = toStored(sheet);
  const { done, skipped } = applyBook(st, e.ch, back);
  if (!done) {
    paintUndo();
    snack(skipped ? `No se pudo ${back ? 'deshacer' : 'rehacer'} «${e.label}»: eso cambió después en otro dispositivo o por otra persona` : `Ya estaba así: «${e.label}»`);
    return;
  }
  (back ? h.redo : h.undo).push(e);
  const d0 = e.ch.find((o) => o.t === 'del0');
  if (d0) hist.swap(fid, `${fid}#${d0.nx}`);
  const want = back ? e.go && e.go.u : e.go && e.go.r;
  const list = hojasOf(st);
  const target = !multiOn() ? null : list.some((x) => x.id === want) ? want : list.some((x) => x.id === from) ? from : null;
  sheet = normalize(st, target);
  setHojaPref();
  save(); hQueued = false; clearTimeout(hTimer);
  if ((sheet.ha || H0) === from && !d0) { histReset(); paintHojas(true); refresh(); } else enterSheet();
  let msg = `${back ? 'Deshecho' : 'Rehecho'}: ${e.label}`;
  if (skipped) msg += ` (${skipped === 1 ? '1 cambio quedó' : `${skipped} cambios quedaron`} como está${skipped === 1 ? '' : 'n'}: ${skipped === 1 ? 'cambió' : 'cambiaron'} después en otro lado)`;
  snack(msg, back ? 'Rehacer' : 'Deshacer', () => stepHist(!back));
  snackUndoN = -1;
  paintUndo();
}
const blankHoja = (n, o) => ({ n, o, rows: MIN_ROWS, cols: MIN_COLS, cells: {}, styles: {}, colW: {}, rowH: {}, view: 'tabla' });
function addHoja() {
  if (!sheet) return;
  const list = hojasOf(sheet);
  const id = newId(); const n = nextHojaName(list);
  bookDo(`Hoja nueva «${n}»`, [{ t: 'add', id, d: blankHoja(n, nextOrder(list)) }], id, { msg: `Hoja nueva: «${n}» (tocala para renombrarla)` });
}
async function renameHoja(id) {
  if (isRO()) { roNotice(); return; }
  let text = 'Nombre de la hoja (hasta 31 letras, sin : \\ / ? * [ ]):';
  let input = (hojasOf(sheet).find((h) => h.id === id) || {}).n || '';
  for (;;) {
    const name = await ask({ title: 'Renombrar hoja', text, input, ok: 'Guardar' });
    if (name == null || !sheet) return;
    const h = hojasOf(sheet).find((x) => x.id === id);
    if (!h) return;
    const r = checkName(hojasOf(sheet), name, id);
    if (r.error) { text = r.error; input = name; continue; }
    if (r.name === h.n) return;
    const old = h.n;
    let nf = 0;
    // Las fórmulas que la nombran (=Vieja!A1) pasan al nombre nuevo, en todas las hojas (v0.0.28, como Excel)
    bookDo(`Renombrar hoja «${old}» → «${r.name}»`, [{ t: 'meta', id, f: 'n', b: old, a: r.name }], sheet.ha, {
      post: () => { const x = fixAllFormulas((v) => renameSheetRefs(v, old, r.name)); nf = x.length; return x; },
      msg: `Hoja renombrada: «${r.name}»`,
    });
    if (nf) snack(`Hoja renombrada: «${r.name}» (${nf === 1 ? 'se cambió 1 fórmula que la usa' : `se cambiaron ${nf} fórmulas que la usan`})`, 'Deshacer', () => stepHist(true));
    return;
  }
}
async function deleteHoja(id) {
  if (isRO()) { roNotice(); return; }
  const list = hojasOf(sheet);
  if (list.length < 2) { snack('Es la única hoja: no se puede borrar'); return; }
  const i = list.findIndex((h) => h.id === id);
  if (i < 0) return;
  const h = list[i];
  const n = Object.keys((id === sheet.ha ? sheet : sheet.hojas.find((x) => x.id === id) || {}).cells || {}).length;
  const ok = await ask({
    title: 'Borrar hoja',
    text: `¿Borrar la hoja «${h.n}»${n === 1 ? ' con su celda con datos' : n ? ` con sus ${n} celdas con datos` : ''}? Se puede deshacer con ↶.`,
    ok: 'Borrar', danger: true,
  });
  if (!ok || !sheet) return;
  const nx = list[i + 1] || list[i - 1];
  // La primera hoja guardada (la de arriba del archivo) no puede faltar: la siguiente pasa a ocupar su lugar
  const ops = id === H0 ? [{ t: 'del0', nx: nx.id }] : [{ t: 'del', id }];
  const target = id === H0 ? (sheet.ha === H0 || sheet.ha === nx.id ? H0 : sheet.ha) : sheet.ha === id ? nx.id : sheet.ha;
  let nf = 0;
  // Lo que apuntaba a la hoja borrada pasa a #¡REF! (v0.0.28, como Excel)
  bookDo(`Borrar hoja «${h.n}»`, ops, target, {
    post: () => { const x = fixAllFormulas((v) => dropSheetRefs(v, h.n)); nf = x.length; return x; },
    msg: `Hoja borrada: «${h.n}»`,
    focus: id, // al deshacer se ve la hoja que vuelve
  });
  if (nf) snack(`Hoja borrada: «${h.n}» (${nf === 1 ? '1 fórmula la usaba: quedó' : `${nf} fórmulas la usaban: quedaron`} con #¡REF!)`, 'Deshacer', () => stepHist(true));
}
// Duplicar una hoja (v0.0.28): la copia, con todo lo suyo, queda a la derecha (como Excel: «Ventas (2)»)
function dupHoja(id) {
  if (isRO()) { roNotice(); return; }
  commit();
  const list = hojasOf(sheet);
  const src = id === sheet.ha ? sheet : sheet.hojas.find((x) => x.id === id);
  const h = list.find((x) => x.id === id);
  if (!src || !h) return;
  const cid = newId();
  const copy = { n: dupName(list, h.n), o: 0 };
  for (const k of HF) if (src[k] !== undefined) copy[k] = JSON.parse(JSON.stringify(src[k]));
  if (!copy.view) copy.view = id === sheet.ha ? view : 'tabla';
  const ids = list.map((x) => x.id);
  ids.splice(ids.indexOf(id) + 1, 0, cid);
  const ops = [{ t: 'add', id: cid, d: copy }, ...orderOps(list, ids, { [cid]: 0 })];
  bookDo(`Duplicar hoja «${h.n}»`, ops, cid, { msg: `Hoja duplicada: «${copy.n}»` });
}
// Orden de las pestañas (v0.0.28): ids en el orden nuevo → pasos «o» (0, 1, 2…) de las que cambian
function orderOps(list, ids, extra = {}) {
  const o = ordersOf(ids); const was = { ...extra };
  for (const x of list) was[x.id] = x.o;
  return ids.filter((id) => was[id] !== o[id]).map((id) => ({ t: 'meta', id, f: 'o', b: was[id], a: o[id] }));
}
function moveHoja(id, d) {
  if (isRO()) { roNotice(); return; }
  const list = hojasOf(sheet);
  const ids = list.map((x) => x.id);
  const i = ids.indexOf(id); const j = i + d;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const h = list[i];
  bookDo(`Mover hoja «${h.n}» ${d < 0 ? 'a la izquierda' : 'a la derecha'}`, orderOps(list, ids), sheet.ha);
}
function hojaMenu(id) {
  const h = hojasOf(sheet).find((x) => x.id === id);
  if (!h) return;
  if (isRO()) { snack(`Hoja «${h.n}» (solo podés verla)`); return; }
  const list = hojasOf(sheet); const i = list.findIndex((x) => x.id === id);
  showMenu(`Hoja «${h.n}»`, [
    { label: 'Renombrar…', fn: () => renameHoja(id) },
    { label: `Color de la pestaña…${tcOf(id) ? ' (tiene)' : ''}`, fn: () => tabColorMenu(id) }, // v0.2.2
    { label: 'Duplicar', fn: () => dupHoja(id) },
    { label: '← Mover a la izquierda', fn: () => moveHoja(id, -1), disabled: i <= 0 },
    { label: 'Mover a la derecha →', fn: () => moveHoja(id, 1), disabled: i >= list.length - 1 },
    { label: 'Borrar la hoja…', fn: () => deleteHoja(id), danger: true, disabled: list.length < 2 },
    '-',
    { label: 'Agregar una hoja', fn: addHoja },
  ]);
}
function toggleMultiOf(f) {
  const on = !multiOn(f.id);
  if (sheet && f.id === sheet.id) setMulti(on);
  else { setMultiFor(f.id, on); snack(`Varias hojas en «${f.name}»: ${on ? 'activado' : 'desactivado'}`); }
  if (filesOpen()) renderFiles();
}
function setMulti(on) {
  if (!sheet) return;
  setMultiFor(sheet.id, on);
  {
    const list = hojasOf(sheet);
    const want = on ? hojaPrefs()[sheet.id] : null;
    const to = want && list.some((h) => h.id === want) ? want : list[0].id;
    if (to !== sheet.ha) goHoja(to); else paintHojas(true);
  }
  const n = sheet ? countHojas(sheet.hojas ? toStored(sheet) : sheet) : 0;
  snack(on ? `Varias hojas en «${sheet.name}»: activado (pestañas abajo; «+» agrega una hoja)` : `Varias hojas en «${sheet.name}»: desactivado${n > 1 ? ' (no se borró ninguna hoja: se ve la primera)' : ''}`);
}
if (hojaBar) {
  hojaBar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !sheet) return;
    if (xrHojaTab(b)) return; // v0.2.5: armando una fórmula, tocar otra hoja = elegir ahí la referencia
    if (b.dataset.act === 'add') addHoja();
    else if (b.dataset.act === 'on') setMulti(true);
    else if (b.dataset.act === 'prev' || b.dataset.act === 'next') stepHoja(b.dataset.act === 'next' ? 1 : -1); // v0.1.1
    else if (b.dataset.h) { if (b.dataset.h === sheet.ha) hojaMenu(b.dataset.h); else goHoja(b.dataset.h); }
  });
  hojaBar.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('.hj');
    if (!b || !sheet) return;
    e.preventDefault();
    hojaMenu(b.dataset.h);
  });
  // Mantener apretada una pestaña = su menú (también la que no se ve); arrastrarla = moverla (v0.0.35: tabDrag)
}

async function showFiles() {
  commit();
  await flushNow();
  await renderFiles();
  $('files').hidden = false;
}
// Lista de Mis planillas. Con la sesión iniciada: "En tu cuenta", "Compartidas conmigo" (v0.0.11) y "Solo en este
// dispositivo" (v0.0.10).
const ROLE_TXT = { owner: 'Dueño', edit: 'Puede editar', view: 'Solo puede ver' };
const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
async function renderFiles() {
  const all = await listFiles();
  const files = all.filter((f) => !ceFuera(f.id)); // v0.3.5: las cerradas van aparte (botón al final)
  const nCe = all.length - files.length;
  const info = nubeInfo();
  const item = (f) => {
    const n = Object.keys(f.cells || {}).length;
    const nh = countHojas(f);
    const sh = info && info.shared.get(f.id);
    let nube = info && info.ids.has(f.id) ? (info.dirty.has(f.id) ? ' · <span class="nube-pend">sin subir</span>' : ' · en la nube') : '';
    if (f.g) nube = ' · <span class="file-g">hoja de Google</span>';
    if (sh && sh.role === 'owner') nube += ` · <span class="file-shared">compartida con ${personas(sh.n - 1)}</span>`;
    else if (sh) nube = `${info.dirty.has(f.id) ? ' · <span class="nube-pend">sin subir</span>' : ''} · <span class="file-shared">de ${esc(sh.ownerName || 'otra persona')} · ${ROLE_TXT[sh.role].toLowerCase()}</span>`;
    return `<li class="file-item${sheet && f.id === sheet.id ? ' current' : ''}" data-id="${esc(f.id)}">
      <button class="file-open" type="button"><b>${esc(f.name)}</b><small>${esc(formatDate(f.updated))} · ${nh > 1 ? `${nh} hojas · ` : ''}${n} ${n === 1 ? 'celda' : 'celdas'} con datos${nh > 1 ? ' en la primera' : ''}${sheet && f.id === sheet.id ? ' · abierta' : ''}${nube}</small></button>
      <button class="icon-btn file-more" type="button" aria-label="Opciones de ${esc(f.name)}">⋮</button></li>`;
  };
  const user = cuentaUser();
  let html;
  if (info) {
    const other = (f) => { const sh = info.shared.get(f.id); return !!sh && sh.role !== 'owner'; };
    const mine = files.filter((f) => info.ids.has(f.id) && !other(f));
    const withMe = files.filter((f) => info.ids.has(f.id) && other(f));
    const here = files.filter((f) => !info.ids.has(f.id) && !f.g);
    html = info.invites ? `<li class="file-inv"><button class="text-btn" id="files-invites" type="button">✉ ${info.invites === 1 ? 'Tenés 1 invitación' : `Tenés ${info.invites} invitaciones`} para ver planillas compartidas</button></li>` : '';
    html += `<li class="file-sec">En tu cuenta</li>${mine.map(item).join('') || `<li class="file-empty">${!info.synced ? 'Conectando con la nube…' : all.some((f) => info.ids.has(f.id) && !other(f)) ? 'Las planillas de tu cuenta están cerradas.' : 'Todavía no hay planillas en tu cuenta.'}</li>`}`;
    if (withMe.length) html += `<li class="file-sec">Compartidas conmigo</li>${withMe.map(item).join('')}`;
    if (here.length) html += `<li class="file-sec">Solo en este dispositivo</li>${here.map(item).join('')}`;
  } else html = files.filter((f) => !f.g).map(item).join('');
  const gfiles = files.filter((f) => f.g); // v0.0.32
  if (gfiles.length) html += `<li class="file-sec">Hojas de Google</li>${gfiles.map(item).join('')}`;
  if (nCe) html += `<li class="file-inv"><button class="text-btn" id="files-cerradas" type="button">Planillas cerradas (${nCe})…</button></li>`; // v0.3.5
  $('file-list').innerHTML = html;
  let note;
  if (info) {
    const pend = info.dirty.size;
    const estado = info.error || (pend
      ? (info.offline ? `Sin conexión: ${pend === 1 ? '1 planilla con cambios sin subir' : `${pend} planillas con cambios sin subir`} (se suben al volver la conexión).` : `Subiendo ${pend === 1 ? '1 planilla' : `${pend} planillas`}…`)
      : (info.synced ? 'Todo al día en la nube.' : 'Conectando con la nube…'));
    note = `Sesión: ${user.email}. ${estado} Las planillas nuevas e importadas se guardan en tu cuenta. Para compartir una: ⋮ → Compartir. Con "Importar" se traen archivos .xlsx o .csv.${info.verified ? '' : ' Verificá tu correo (botón de cuenta, arriba) para ver las planillas que te compartan.'}`;
  } else if (user) {
    note = `Sesión: ${user.email}. Conectando con la nube… Con "Importar" se traen archivos .xlsx o .csv.`;
  } else {
    note = `Guardadas en este dispositivo (${await storageKind()}). Iniciá sesión (botón de persona, arriba) para guardarlas en tu cuenta y verlas en todos tus dispositivos. Con "Importar" se traen archivos .xlsx o .csv (cada uno queda como planilla nueva).`;
  }
  $('files-note').textContent = note;
  showFiles.list = files;
  const inv = $('files-invites');
  if (inv) inv.addEventListener('click', showInvites);
  const ceB = $('files-cerradas');
  if (ceB) ceB.addEventListener('click', showCerradas);
}
function hideFiles() { $('files').hidden = true; }
$('btn-files').addEventListener('click', showFiles);
$('file-title').addEventListener('click', showFiles);
$('files-close').addEventListener('click', hideFiles);
async function newSheetAsk() {
  const files = await listFiles();
  const name = await ask({ title: 'Planilla nueva', text: 'Nombre:', input: nextName(files), ok: 'Crear' });
  if (name == null) return;
  const f = blankFile(name.trim() || nextName(files));
  await addFile(f);
  hideFiles();
  await openFile(f);
}
$('files-new').addEventListener('click', newSheetAsk);
$('file-list').addEventListener('click', async (e) => {
  const li = e.target.closest('.file-item');
  if (!li) return;
  const f = (showFiles.list || []).find((x) => x.id === li.dataset.id);
  if (!f) return;
  if (e.target.closest('.file-more')) { fileMenu(f); return; }
  hideFiles();
  if (!sheet || f.id !== sheet.id) await openFile(await getFile(f.id) || f);
});

function fileMenu(f) {
  if (f.g) { gFileMenu(f); return; }
  const role = myRole(f.id);
  showMenu(f.name, [
    { label: 'Abrir', fn: async () => { hideFiles(); if (f.id !== sheet.id) await openFile(await getFile(f.id) || f); } },
    ocItem(f), // v0.2.3
    ceItem(f), // v0.3.5
    ...(role === 'owner' ? [{ label: 'Compartir…', fn: () => showShare(f.id) }] : role ? [{ label: 'Personas con acceso…', fn: () => showShare(f.id) }] : []),
    ...(role === 'view' ? [] : [{ label: 'Renombrar', fn: () => renameFile(f) }]),
    { label: role && role !== 'owner' ? 'Duplicar (copia tuya)' : 'Duplicar', fn: () => duplicateFile(f) },
    ...(nubeInfo() && !nubeIsAccount(f.id) ? [{ label: 'Subir a mi cuenta', fn: () => uploadFile(f) }] : []),
    // Varias hojas de cada planilla (v0.0.34)
    { label: multiOn(f.id) ? 'Varias hojas: desactivar en esta planilla' : 'Varias hojas: activar en esta planilla', fn: () => toggleMultiOf(f) },
    '-',
    ...EXPORTS.map((x) => ({ label: x.label, fn: () => exportFile(f, x.kind) })),
    '-',
    role && role !== 'owner' ? { label: 'Salir de la planilla', fn: () => removeFile(f), danger: true } : { label: 'Borrar', fn: () => removeFile(f), danger: true },
  ]);
}
async function renameFile(f) {
  if (myRole(f.id) === 'view') { roNotice(); return; }
  const name = await ask({ title: 'Renombrar', text: 'Nombre nuevo:', input: f.name, ok: 'Guardar' });
  if (name == null || !name.trim()) return;
  if (sheet && f.id === sheet.id) { sheet.name = name.trim(); save(); await flushNow(); refresh(); } else {
    const full = await getFile(f.id);
    if (full) { full.name = name.trim(); full.updated = Date.now(); await putFile(full); }
  }
  await showFiles();
}
async function duplicateFile(f) {
  if (sheet && f.id === sheet.id) await flushNow();
  const full = await getFile(f.id);
  if (!full) return;
  const files = await listFiles();
  let name = `${full.name} (copia)`;
  let i = 2;
  while (files.some((x) => x.name === name)) name = `${full.name} (copia ${i++})`;
  const now = Date.now();
  const dup = { ...JSON.parse(JSON.stringify(full)), id: newId(), name, created: now, updated: now };
  delete dup.g; // copia de una hoja de Google (v0.0.32): planilla común de la app
  await addFile(dup);
  await showFiles();
  snack(`Copia creada: ${name}`);
}
function uploadFile(f) {
  nubeAdopt(f.id);
  renderFiles();
  snack(`"${f.name}" se sube a tu cuenta`);
}
async function removeFile(f, after = null) { // after (v0.3.5): a dónde volver en vez de Mis planillas
  const role = myRole(f.id);
  const sh = nubeInfo()?.shared.get(f.id);
  const leaving = role && role !== 'owner';
  const text = leaving ? 'Deja de aparecer en tus planillas (en todos tus dispositivos). Para los demás sigue igual. Para volver, el dueño te tiene que invitar de nuevo.'
    : nubeIsAccount(f.id) ? `Se borra de tu cuenta y de todos tus dispositivos${sh ? `, y también para las ${personas(sh.n - 1)} con quienes la compartiste` : ''}. No se puede deshacer.` : 'Se borra de este dispositivo. No se puede deshacer.';
  const ok = await ask({ title: leaving ? `¿Salir de "${f.name}"?` : `¿Borrar "${f.name}"?`, text, ok: leaving ? 'Salir' : 'Borrar', danger: true });
  if (!ok) { if (after) await after(); return; }
  if (sheet && f.id === sheet.id) { clearTimeout(saveTimer); dirty = false; await saving; }
  await deleteFile(f.id);
  if (sheet && f.id === sheet.id) {
    const rest = await listFiles();
    const next = rest.find((x) => !ceIs(x.id)) || blankFile(nextName(rest)); // v0.3.5: no una cerrada
    if (!rest.includes(next)) await addFile(next);
    sheet = null;
    await openFile(next);
  }
  ceSet(ceGet().filter((x) => x !== f.id));
  await (after || showFiles)();
  snack(leaving ? `Saliste de "${f.name}"` : `"${f.name}" borrada`);
}

// ---------- Importar y exportar (.xlsx y .csv) ----------
const EXPORTS = [
  { label: 'Exportar a Excel (.xlsx)', kind: 'xlsx' },
  { label: 'Exportar a CSV con ; (Excel en español)', kind: 'csv;' },
  { label: 'Exportar a CSV con , (Google Sheets y otros)', kind: 'csv,' },
];
async function exportFile(f, kind) {
  let file;
  if (sheet && f.id === sheet.id) { commit(); await flushNow(); file = sheet; } else file = (await getFile(f.id)) || f;
  const busy = setTimeout(() => snack('Preparando el archivo…'), 300);
  try {
    const blob = kind === 'xlsx' ? await toXlsx(file) : toCsv(file, kind[3]);
    const name = `${safeName(file.name)}.${kind === 'xlsx' ? 'xlsx' : 'csv'}`;
    clearTimeout(busy);
    hideSnack();
    const how = await deliverFile(name, blob);
    // Varias hojas (v0.0.28): el .xlsx lleva todas; el CSV, la que se ve (desde Mis planillas, la primera)
    const hs = hojasOf(file);
    const extra = hs.length < 2 ? '' : kind === 'xlsx' ? ` (con sus ${hs.length} hojas)` : ` (solo la hoja «${(hs.find((h) => h.id === (file.ha || H0)) || hs[0]).n}»)`;
    if (how === 'downloaded') snack(`Descargado: ${name}${extra}`);
    else if (extra && kind !== 'xlsx') snack(`El CSV lleva solo una hoja${extra}`);
  } catch (e) {
    clearTimeout(busy);
    snack(`No se pudo exportar (${e?.message || e})`);
  }
}

const ACCEPT = '.xlsx,.xlsm,.xls,.csv,.tsv,.txt,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,'
  + 'application/vnd.ms-excel.sheet.macroEnabled.12,application/vnd.ms-excel,text/csv,text/comma-separated-values,application/csv,'
  + 'text/tab-separated-values,text/plain';
function pickImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.accept = ACCEPT;
  input.addEventListener('change', () => importFiles([...(input.files || [])]));
  input.click();
}
function uniqueName(base, used) {
  let name = base; let i = 2;
  while (used.includes(name)) name = `${base} (${i++})`;
  return name;
}
async function importFiles(list) {
  if (!list.length) return;
  commit();
  await flushNow();
  const busy = setTimeout(() => snack('Importando…'), 300);
  const created = []; const notes = []; const errors = []; let big = 0; let activated = false;
  const used = (await listFiles()).map((x) => x.name);
  // Un .xlsx con varias hojas (v0.0.28): con «Varias hojas» activada, todas en un archivo; si no, se pregunta
  const choose = async (n, names) => {
    if (multiDef() || activated) return 'book';
    clearTimeout(busy); hideSnack();
    const r = await chooseBook(n, names);
    if (r === 'book') activated = true; // v0.0.34: se activa en la planilla importada (no en todas)
    return r;
  };
  for (const fl of list) {
    try {
      const res = await importAny(fl.name, await fl.arrayBuffer(), { choose });
      if (res.canceled) continue;
      for (const x of res.files) {
        const f = blankFile(uniqueName(x.name, used));
        used.push(f.name);
        Object.assign(f, {
          cells: x.cells, styles: x.styles, colW: x.colW, rowH: x.rowH,
          rows: Math.max(x.rows, MIN_ROWS), cols: Math.max(x.cols, MIN_COLS), view: 'reporte',
        });
        if (x.frz) f.frz = x.frz;
        if (x.tipos) f.tipos = x.tipos;
        if (x.merges) f.merges = x.merges;
        if (x.cf && x.cf.length) f.cf = x.cf; // v0.2.3
        if (x.tc) f.tc = x.tc;
        if (x.hn) f.hn = x.hn;
        if (x.hojas && x.hojas.length) {
          f.hojas = x.hojas.map((h, i) => {
            const e = { id: newId(), n: h.n, o: i + 1, cells: h.cells, styles: h.styles, colW: h.colW, rowH: h.rowH, rows: Math.max(h.rows, MIN_ROWS), cols: Math.max(h.cols, MIN_COLS), view: 'reporte' };
            if (h.frz) e.frz = h.frz;
            if (h.tipos) e.tipos = h.tipos;
            if (h.merges) e.merges = h.merges;
            if (h.cf && h.cf.length) e.cf = h.cf; // v0.2.3
            if (h.tc) e.tc = h.tc;
            big = Math.max(big, e.rows * e.cols);
            return e;
          });
        }
        if (activated && f.hojas && f.hojas.length) setMultiFor(f.id, true);
        await addFile(f);
        created.push(f);
        big = Math.max(big, f.rows * f.cols);
      }
      if (res.lost.length) notes.push({ name: fl.name, lost: res.lost });
    } catch (e) {
      errors.push(`${fl.name}: ${e instanceof ImportError ? e.message : `no se pudo importar (${e?.message || e}).`}`);
    }
  }
  clearTimeout(busy);
  hideSnack();
  if (created.length) { hideFiles(); await openFile(created[0]); }
  const hojasTxt = (f) => (f.hojas && f.hojas.length ? ` (${f.hojas.length + 1} hojas)` : '');
  if (!notes.length && !errors.length && created.length === 1 && big <= 60000) {
    snack(`Importada: ${created[0].name}${hojasTxt(created[0])}${activated ? ' · Varias hojas: activado' : ''}`); return;
  }
  if (!created.length && !errors.length) return; // canceló la pregunta de las hojas
  let html = '';
  if (activated) html += '<p>Se activó <b>Varias hojas</b> en lo importado (⋮ → Configuración…, de cada planilla): las hojas están en las pestañas de abajo.</p>';
  if (created.length === 1) html += `<p>Se importó <b>${esc(created[0].name)}</b>${hojasTxt(created[0])}.</p>`;
  else if (created.length) html += `<p>Se importaron ${created.length} planillas:</p><ul>${created.map((f) => `<li>${esc(f.name)}${hojasTxt(f)}</li>`).join('')}</ul>`;
  for (const n of notes) {
    html += `<p>${notes.length > 1 || list.length > 1 ? `De <b>${esc(n.name)}</b>, lo` : 'Lo'} que no se pudo traer tal cual:</p>`
      + `<ul>${n.lost.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  }
  if (big > 60000) html += `<p>Es una planilla grande (${big.toLocaleString('es-AR')} celdas): en equipos viejos puede andar lento.</p>`;
  if (errors.length) html += errors.map((t) => `<p class="dialog-error">${esc(t)}</p>`).join('');
  openDialog(created.length ? 'Importación lista' : 'No se pudo importar', html);
}

$('btn-file-menu').addEventListener('click', () => {
  commit();
  const grupos = view === 'reporte' && vopt('plegables') && (renderReport.groups || []).length > 1;
  const role = myRole();
  const nInv = nubeInfo()?.invites || 0;
  showMenu(sheet.name, [
    ...(role === 'owner' || (!role && cuentaUser()) ? [{ label: 'Compartir…', fn: () => showShare(sheet.id) }] : role ? [{ label: 'Personas con acceso…', fn: () => showShare(sheet.id) }] : []),
    ...(nInv ? [{ label: `Invitaciones (${nInv})`, fn: showInvites }] : []),
    ...(requestsNow.length ? [{ label: `Pedidos de acceso (${requestsNow.length})`, fn: () => showRequests() }] : []),
    ...(role || nInv || cuentaUser() ? ['-'] : []),
    { label: 'Configurar vista del Reporte…', fn: openConfig },
    ...(grupos ? [{ label: 'Plegar todos los grupos', fn: () => foldAll(true) }, { label: 'Desplegar todos los grupos', fn: () => foldAll(false) }] : []),
    '-',
    ...EXPORTS.map((x) => ({ label: x.label, fn: () => exportFile(sheet, x.kind) })),
    '-',
    { label: 'Importar .xlsx o .csv…', fn: pickImport },
    { label: 'Mis planillas', fn: showFiles },
    { label: 'Cerrar esta planilla', fn: () => cerrarPlanilla(sheet.id) }, // v0.3.5
    { label: `Abrir cerradas…${ceN() ? ` (${ceN()})` : ''}`, fn: showCerradas },
    ...(ixShown() ? [{ label: 'Índice de planillas', fn: openIndice }] : []),
    '-',
    { label: despejado ? 'Volver a ver las áreas de la pantalla' : 'Despejar «Visual» de pantalla', fn: () => setDespejado(!despejado) },
    { label: 'Áreas de la pantalla…', fn: showAreas },
    { label: 'Configuración…', fn: showAjustes },
    ...(canOfferInstall() ? [{ label: 'Instalar como app…', fn: () => installApp({ openDialog, esc }) }] : []),
    ...(hasKeyboard() ? [{ label: 'Atajos de teclado (Ctrl+/)', fn: showKeys }] : []),
  ]);
});
$('files-import').addEventListener('click', pickImport);

// ---------- Teclado de PC (paso 11, v0.0.21: Windows como PWA) ----------
// Lo de la Grilla (flechas, F2, Ctrl+C/V, Ctrl+B…) está en el keydown de la grilla; Ctrl+Z/Y, más arriba.
const hasKeyboard = () => { if (!isNative) return true; try { return matchMedia('(any-pointer: fine)').matches; } catch { return false; } };
const KEYS = [
  ['General', [
    ['Ctrl+Z · Ctrl+Y', 'Deshacer · Rehacer'],
    ['Ctrl+S', 'Guardar ya (igual se guarda sola)'],
    ['Ctrl+Mayús+S', 'Exportar a Excel (.xlsx)'],
    ['Ctrl+O', 'Importar .xlsx o .csv'],
    ['Alt+1 · 2 · 3', 'Reporte · Ficha · Grilla'],
    ['Ctrl+rueda del mouse', 'Zoom (Grilla y Reporte)'],
    ['Esc', 'Cerrar el menú, la ventana o Mis planillas'],
    ['Ctrl+/ · F1', 'Esta lista'],
  ]],
  ['Grilla', [
    ['Flechas · Tab', 'Moverse (con Mayús: elegir un rango)'],
    ['Enter · F2', 'Escribir en la celda (Esc: cancelar)'],
    ['Supr · Retroceso', 'Preguntar: Eliminar filas/columnas o Borrar el contenido · Borrar sin preguntar'],
    ['Ctrl+clic · Ctrl+arrastrar', 'Sumar celdas o rangos a lo elegido (el pie los calcula juntos; Ctrl+Mayús+clic agranda el último). Ctrl+clic sobre una celda, columna o fila ya elegida la saca'],
    ['Ctrl+A', 'Elegir todo'],
    ['Ctrl+C · X · V', 'Copiar · Cortar · Pegar (también con Excel)'],
    ['Ctrl+Mayús+V', 'Pegar solo los valores (clic derecho en Pegar: pegado especial)'],
    ['Ctrl+B · I · U', 'Negrita · Cursiva · Subrayado'],
    ['Ctrl+D · Ctrl+R', 'Rellenar hacia abajo · a la derecha'],
    ['Ctrl+M', 'Combinar las celdas elegidas (o separarlas)'],
    ['Escribiendo «=…»: clic en una celda', 'Meterla en la fórmula (arrastrar: un rango)'],
    ['Escribiendo «=…»: Tab · ↑ ↓ y Enter · Esc', 'Usar la función de la lista (la primera · la elegida) · cerrar la lista'],
    ['Ctrl+Mayús+L · E · R', 'Alinear a la izquierda · centro · derecha'],
    ['Tecla de menú · clic derecho', 'Menú de la celda'],
  ]],
  ['Hojas (con «Varias hojas» activado)', [
    ['Ctrl+AvPág · Ctrl+RePág', 'Hoja siguiente · anterior (en la app instalada)'],
  ]],
  ['Reporte y Ficha', [
    ['Ctrl+F', 'Buscar en el Reporte'],
    ['AvPág · RePág', 'Registro siguiente · anterior (Ficha)'],
  ]],
];
function showKeys() {
  openDialog('Atajos de teclado', KEYS.map(([t, rows]) => `<h3 class="keys-h">${esc(t)}</h3><table class="keys">${rows.map(([k, d]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(d)}</td></tr>`).join('')}</table>`).join(''));
}
document.addEventListener('keydown', (e) => {
  const k = (e.key || '').toLowerCase();
  const dialogOpen = !$('dialog').hidden; const menuOpen = !$('menu').hidden;
  if (e.key === 'Escape') {
    if (e.defaultPrevented) return; // ya lo usó un campo (por ejemplo, cancelar la edición de la celda)
    if (menuOpen) { e.preventDefault(); closeMenu(); } else if (dialogOpen) { e.preventDefault(); closeDialog(); } else if (!cfg.hidden) { e.preventDefault(); closeConfig(); } else if (filesOpen()) { e.preventDefault(); hideFiles(); } else if (ixOpen) { e.preventDefault(); closeIndice(); }
    return;
  }
  if (!sheet || dialogOpen || menuOpen) return;
  const mod = (e.ctrlKey || e.metaKey) && !e.altKey;
  if ((mod && (k === '/' || e.code === 'Slash' || e.code === 'NumpadDivide')) || (e.key === 'F1' && !mod && !e.altKey)) { e.preventDefault(); showKeys(); return; }
  if (mod && k === 's') {
    e.preventDefault();
    if (e.shiftKey) { exportFile(sheet, 'xlsx'); return; }
    commit('force'); flushNow().then(() => snack('Guardado (Planillas guarda sola cada cambio; Ctrl+Mayús+S exporta a Excel)'));
    return;
  }
  if (mod && !e.shiftKey && k === 'o') { e.preventDefault(); pickImport(); return; }
  if (filesOpen()) return;
  // Ctrl+Mayús+V: pegar solo los valores (v0.0.34, como Google Sheets)
  if (mod && e.shiftKey && k === 'v' && gridHasFocus()) { e.preventDefault(); pasteSel(null, 'valores'); return; }
  if (mod && !e.shiftKey && (e.key === 'PageDown' || e.key === 'PageUp') && multiOn()) { e.preventDefault(); stepHoja(e.key === 'PageDown' ? 1 : -1); return; }
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && /^Digit[123]$/.test(e.code)) {
    e.preventDefault(); setView(['reporte', 'ficha', 'tabla'][+e.code.slice(5) - 1]); return;
  }
  if (mod && !e.shiftKey && k === 'f' && view === 'reporte') {
    const q = $('rep-q');
    if (q && !$('rep-herr').hidden && !q.hidden) { e.preventDefault(); q.focus(); q.select(); }
    return;
  }
  if (view === 'ficha' && !mod && !e.altKey && (e.key === 'PageDown' || e.key === 'PageUp')) {
    const b = $(e.key === 'PageDown' ? 'f-next' : 'f-prev');
    e.preventDefault();
    if (!b.disabled) b.click();
  }
});

// Primer arranque de la v0.0.3: el borrador único de la v0.0.1/v0.0.2 pasa a ser el primer archivo
async function firstFile() {
  let old = null;
  try { old = JSON.parse(localStorage.getItem(OLD_DRAFT_KEY)); } catch { old = null; }
  const f = blankFile('Planilla 1');
  if (old && old.cells) {
    f.cells = old.cells;
    f.rows = Math.max(old.rows || 0, MIN_ROWS);
    f.cols = Math.max(old.cols || 0, MIN_COLS);
  }
  await putFile(f);
  if (old) { try { localStorage.removeItem(OLD_DRAFT_KEY); } catch { /* nada */ } }
  return f;
}

// ---------- Menú inferior, diálogos y aviso ----------
const scrim = $('scrim');
function showMenu(title, items) {
  alignOpen = false; fmtOpen = false;
  $('menu-title').textContent = title;
  const box = $('menu-items');
  box.innerHTML = '';
  items.forEach((it) => {
    if (it === '-') { box.insertAdjacentHTML('beforeend', '<hr>'); return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `menu-item${it.danger ? ' danger' : ''}`;
    b.textContent = it.label;
    b.disabled = !!it.disabled;
    b.addEventListener('click', () => { closeMenu(); it.fn(); });
    box.appendChild(b);
  });
  $('menu').hidden = false; scrim.hidden = false;
}
function closeMenu() {
  $('menu').hidden = true; alignOpen = false; fmtOpen = false;
  if ($('dialog').hidden) scrim.hidden = true;
  // Se cerró la lista «fx» con la edición abierta: se sigue escribiendo donde estaba (v0.0.18)
  if (fxHold) { const h = fxHold; fxHold = null; if (editing) focusEnd(h); }
}

let dialogDone = null;
function openDialog(title, html, buttons) {
  $('dialog-title').textContent = title;
  $('dialog-body').innerHTML = html;
  const box = $('dialog-actions');
  box.innerHTML = '';
  (buttons || [{ label: 'Cerrar', value: null }]).forEach((b) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `text-btn${b.danger ? ' danger' : ''}`;
    el.textContent = b.label;
    el.addEventListener('click', () => closeDialog(b.value));
    box.appendChild(el);
  });
  $('dialog').hidden = false; scrim.hidden = false;
}
function closeDialog(value = null) {
  if ($('dialog').hidden) return;
  $('dialog').hidden = true;
  if ($('menu').hidden) scrim.hidden = true;
  const done = dialogDone; dialogDone = null;
  if (done) {
    const inp = $('dialog-input');
    done(value === 'ok' ? (inp ? inp.value : true) : value);
  }
}
// Pregunta con botones propios (sin confirm/prompt del navegador). Devuelve el texto, true o null.
function ask({ title, text = '', input, ok = 'Aceptar', danger = false, cancel = 'Cancelar', numeric = false }) {
  if (dialogDone) closeDialog();
  return new Promise((resolve) => {
    openDialog(title, `${text ? `<p>${esc(text)}</p>` : ''}${input != null ? `<input id="dialog-input" class="dialog-input" type="text"${numeric ? ' inputmode="numeric"' : ''} value="${esc(input)}" autocomplete="off" enterkeyhint="done">` : ''}`,
      [{ label: cancel, value: null }, { label: ok, value: 'ok', danger }]);
    dialogDone = resolve;
    const inp = $('dialog-input');
    if (inp) {
      inp.focus();
      inp.select();
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); closeDialog('ok'); } });
    }
  });
}
// Importar un .xlsx con varias hojas con «Varias hojas» apagada (v0.0.28): 'first', 'book' o null (cancelar)
function chooseBook(n, names) {
  if (dialogDone) closeDialog();
  return new Promise((resolve) => {
    const shown = names.slice(0, 6).map((x) => `«${esc(x)}»`).join(', ') + (names.length > 6 ? '…' : '');
    openDialog('El libro tiene varias hojas', `<p>Tiene ${n} hojas: ${shown}.</p>`
      + '<p><b>Importar solo la primera</b>: lo que use las otras hojas queda como valor.<br><b>Activar Varias hojas</b>: todas en una planilla, con pestañas abajo (se puede desactivar en ⋮ → Configuración…).</p>',
    [{ label: 'Cancelar', value: null }, { label: 'Importar solo la primera', value: 'first' }, { label: 'Activar Varias hojas', value: 'book' }]);
    dialogDone = resolve;
  });
}
scrim.addEventListener('click', () => { closeMenu(); closeDialog(); });

function snack(text, actionLabel, onAction) {
  snackUndoN = null;
  const s = $('snackbar');
  const btn = $('snack-btn');
  $('snack-text').textContent = text;
  btn.hidden = !actionLabel;
  s.classList.toggle('has-action', !!actionLabel);
  if (actionLabel) {
    btn.textContent = actionLabel;
    btn.onclick = () => { s.classList.remove('show'); onAction(); };
  }
  // Con la hoja inferior abierta (por ejemplo, el panel de alineación), el aviso va arriba de ella y no la tapa (v0.0.15)
  const m = $('menu');
  s.style.bottom = m.hidden ? snackLow() : `${Math.round(m.offsetHeight) + 12}px`;
  // …pero sin tapar la barra de vistas (v0.0.34: con la tira de planillas arriba queda más abajo)
  if (!m.hidden) {
    const vb = $('viewbar').getBoundingClientRect();
    const max = window.innerHeight - vb.bottom - 6 - s.offsetHeight;
    if (vb.bottom > 0 && max > 0 && max < m.offsetHeight + 12) s.style.bottom = `${Math.round(max)}px`;
  }
  s.classList.add('show');
  clearTimeout(snack.t);
  snack.t = setTimeout(() => s.classList.remove('show'), actionLabel ? 6000 : 2600);
}
// Sin la hoja inferior: arriba de las barras de abajo que se ven (pestañas de hojas y cálculos al pie, v0.0.35), así el
// aviso no tapa las pestañas (con «Deshacer», el aviso recibe los toques)
function snackLow() {
  let top = Infinity;
  for (const id of ['hojabar', 'statbar', 'grid-bar', 'ficha-bar']) {
    const el = $(id);
    if (!el || el.hidden || !el.offsetParent) continue;
    top = Math.min(top, el.getBoundingClientRect().top);
  }
  const b = Math.round(window.innerHeight - top + 8);
  return Number.isFinite(b) && b > 72 && b < window.innerHeight / 2 ? `${b}px` : '';
}
function hideSnack() { $('snackbar').classList.remove('show'); }
$('snack-btn').addEventListener('pointerdown', (e) => e.preventDefault());

function showVersion() {
  const r = release;
  const dev = deviceInfo();
  openDialog(`Planillas v${APP_VERSION}`, `
    <p>${isNative ? 'App Android' : document.documentElement.classList.contains('pwa') ? 'App instalada (web)' : 'Versión web'} · prueba de concepto (paso 9, 3c-3b-2)</p>
    <p>Fecha de la versión: ${r && r.tag === `v${APP_VERSION}` ? esc(formatDate(r.fileDate)) : 'sin datos'}</p>
    ${r && isNewer(r.tag) ? `<p><b>Hay una versión nueva: ${esc(r.tag)}</b></p>` : ''}
    ${dev ? `<p>Equipo: ${esc(dev)}</p>` : ''}
    <p><a href="${CHANGELOG_URL}" target="_blank" rel="noopener">Changelog (Releases en GitHub)</a></p>
    <p><button class="text-btn" id="ver-upd-now" type="button">Buscar una versión nueva ahora</button>${isNative ? `<br><label style="display:inline-flex;gap:6px;align-items:center;margin-top:6px">Bajar sola la versión nueva: <select id="ver-upd-mode"><option value="wifi">solo con Wi-Fi</option><option value="siempre">también con datos</option><option value="nunca">nunca (avisar)</option></select></label>` : ''}</p>
    <p>Cuenta: ${cuentaUser() ? `sesión iniciada (${esc(cuentaUser().email || '')})` : 'sin iniciar sesión (opcional)'}</p>
    <p style="color:#5F6368">${cuentaUser() ? 'Las planillas de tu cuenta se guardan en la nube y se ven en todos tus dispositivos (si cambia la misma en dos lados a la vez, lo de este dispositivo queda en una copia).' : 'Sin sesión, las planillas quedan solo en este dispositivo.'}</p>`);
}
$('btn-version').addEventListener('click', () => {
  showVersion();
  $('ver-upd-now')?.addEventListener('click', () => { closeDialog(); checkUpdateNow(); });
  const m = $('ver-upd-mode');
  if (m) {
    m.value = updatePref();
    m.addEventListener('change', () => {
      try { localStorage.setItem(UPDATE_PREF_KEY, m.value); } catch { /* sin almacenamiento */ }
      if (m.value !== 'nunca') checkUpdate({ force: true });
    });
  }
});

/* ---------- Actualizaciones (v0.3.0, estándar «Actualización según la plataforma», como ANote... v0.8.0) ---------- */
// Antes: se buscaba una sola vez, al abrir; con la app abierta (pestaña fija, web instalada o el APK vuelto de segundo
// plano) no se enteraba, y en el APK «Descargar» abría el navegador. Ahora: al abrir, al volver a la app y cada media
// hora (como mucho una vez cada 10 min). Lógica en actualizar.js; acá el aviso (#update-banner), el aviso de abajo y el
// plugin del APK (native.js). Web: si al abrir llegó una copia vieja y en los primeros 8 s no se tocó nada, recarga
// sola (una vez por versión); si no, el aviso. APK: baja el .apk (solo con Wi-Fi, por defecto) y abre el instalador.
const OPEN_T0 = Date.now(); let openTouched = false;
['pointerdown', 'keydown', 'input'].forEach((ev) => window.addEventListener(ev, () => { openTouched = true; }, { capture: true, passive: true }));
const webInstalled = () => !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
// La marca ?v= de la recarga ya cumplió (saltear la caché): se saca de la dirección para que no quede en favoritos
try { const u0 = new URL(location.href); if (u0.searchParams.has('v')) { u0.searchParams.delete('v'); history.replaceState(history.state, '', u0.pathname + u0.search + u0.hash); } } catch { /* sin history */ }
function reloadFresh() {
  try { onLeave(); } catch { /* nada */ }
  const u = new URL(location.href); u.searchParams.set('v', Date.now()); location.replace(u);
}
function autoReloadWeb(tag) {
  if (isNative || openTouched || editing || Date.now() - OPEN_T0 > 8000) return false;
  const k = 'planillas-auto-recarga';
  try { if (sessionStorage.getItem(k) === tag) return false; sessionStorage.setItem(k, tag); } catch { return false; }
  reloadFresh();
  return true;
}
const updatePref = () => { try { const v = localStorage.getItem(UPDATE_PREF_KEY); return UPDATE_MODES.includes(v) ? v : 'wifi'; } catch { return 'wifi'; } };
const updater = createUpdater({
  getLatest: async () => { const r = await getLatestRelease(); if (r) release = r; return r; },
  isNewer: (tag) => isNewer(tag),
  native: apkUpdater,
  getMode: updatePref,
  ui: {
    show({ text, action, onAction }) {
      $('update-text').textContent = text;
      const b = $('update-action');
      b.textContent = action || ''; b.hidden = !action;
      b.onclick = () => onAction?.();
      $('update-banner').hidden = false;
    },
    hide() { $('update-banner').hidden = true; },
    snack: (text, action, onAction) => snack(text, action, onAction),
    reload: () => reloadFresh(),
    autoReload: (tag) => autoReloadWeb(tag),
    installed: () => webInstalled(),
    openUrl: (url) => window.open(url, '_blank'),
  },
});
function checkUpdate(opts) { return updater.check(opts); }
setInterval(() => { if (!document.hidden) checkUpdate(); }, UPDATE_INTERVAL);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
window.addEventListener('online', () => checkUpdate());
onAppResume(() => checkUpdate());

// «Buscar ahora» (diálogo de la versión): consulta ya y dice el resultado.
async function checkUpdateNow() {
  snack('Buscando una versión nueva…');
  const res = await checkUpdate({ force: true });
  const tag = release?.tag;
  if (res === 'al-dia') snack(`Tenés la última versión (v${APP_VERSION})`);
  else if (res === 'sin-datos' || res === 'error') snack('No se pudo consultar GitHub. Probá más tarde');
  else if (res === 'aviso' && release?.cached) snack(`Hay una versión nueva (${tag}), pero ahora no hay conexión`);
  else if (res === 'bajando') snack(`Descargando ${tag}: mirá el aviso de arriba`);
  else if (res === 'aviso' || res === 'lista') snack($('update-text').textContent, $('update-action').textContent, () => $('update-action').click());
}

// ---------- Inicio ----------
initNative({
  onBack: () => {
    if (!$('menu').hidden) closeMenu();
    else if (!$('dialog').hidden) closeDialog();
    else if (!$('files').hidden) hideFiles();
    else if (!cfg.hidden) closeConfig();
    else if (editing) { cancel(); formula.blur(); cellEd.blur(); } else if (view === 'tabla' && isRange()) select(sel.r, sel.c, { scroll: false });
    else if (focusedField() != null) document.activeElement.blur();
    else minimizeApp();
  },
});
setStatusBar('#1E7B4F', true);

let started = false; // la primera planilla ya se abrió (para el link, v0.0.12)
// ======================================================================================================================
// v0.0.34: Copiar formato, barra de formatos, asistente de fórmulas, tira de planillas y Configuración por planilla
// ======================================================================================================================
const FB_KEY = 'planillas-barra-formato'; // '0' = sin la barra de formatos (de cada dispositivo)
const FILEBAR_KEY = 'planillas-tira'; // '0' = sin la tira de planillas de arriba (de cada dispositivo)
const prefOn = (k) => { try { return localStorage.getItem(k) !== '0'; } catch { return true; } };
const prefSet = (k, on) => { try { localStorage.setItem(k, on ? '1' : '0'); } catch { /* nada */ } };

// ---------- Copiar formato (brocha, v0.0.34) ----------
// Toma el formato de la celda o del rango elegido (todo lo de «Formato de celda» y la alineación) y lo pone en la celda
// que se toca después (con el tamaño de lo copiado) o en el rango que se elige arrastrando (repetido, como Excel). Un uso;
// Esc o «Cancelar» del aviso lo dejan sin usar. Las combinadas no se copian (eso sigue en Combinar).
let brush = null; // { sty: [[estilo|null]], h, w, name }
function brushStart() {
  commit();
  if (isRO()) { roNotice(); return; }
  if (brush) { brushStop(true); return; }
  const R = rect();
  const r2 = Math.min(R.r2, sheet.rows - 1); const c2 = Math.min(R.c2, sheet.cols - 1);
  if ((r2 - R.r1 + 1) * (c2 - R.c1 + 1) > 60000) { snack('Elegí un rango más chico para copiar su formato'); return; }
  const sty = [];
  for (let r = R.r1; r <= r2; r++) {
    const row = [];
    for (let c = R.c1; c <= c2; c++) { const st = sheet.styles[ref(r, c)]; row.push(st ? JSON.parse(JSON.stringify(st)) : null); }
    sty.push(row);
  }
  brush = { sty, h: sty.length, w: sty[0].length, name: rectName(R) };
  fbClose();
  paintFmtBar();
  document.body.classList.add('brocha');
  snack(`Copiar formato de ${brush.name}: tocá la celda donde va (o elegí un rango arrastrando)`, 'Cancelar', () => brushStop(true));
}
function brushStop(told) {
  if (!brush) return;
  brush = null;
  document.body.classList.remove('brocha');
  paintFmtBar();
  if (told) snack('Copiar formato: cancelado');
}
function brushApply() {
  const b = brush;
  if (!b) return;
  brush = null;
  document.body.classList.remove('brocha');
  if (isRO()) { roNotice(); paintFmtBar(); return; }
  const D = isRange() ? rect() : { r1: sel.r, c1: sel.c, r2: sel.r + b.h - 1, c2: sel.c + b.w - 1 };
  D.r2 = Math.min(D.r2, 9999); D.c2 = Math.min(D.c2, 701);
  withUndo(`Formato de ${b.name} copiado en ${rectName(D)}`, () => {
    for (let r = D.r1; r <= D.r2; r++) {
      for (let c = D.c1; c <= D.c2; c++) {
        const st = b.sty[(r - D.r1) % b.h][(c - D.c1) % b.w]; const k = ref(r, c);
        if (st) sheet.styles[k] = JSON.parse(JSON.stringify(st)); else delete sheet.styles[k];
      }
    }
    sheet.rows = Math.max(sheet.rows, D.r2 + 1); sheet.cols = Math.max(sheet.cols, D.c2 + 1);
  });
  selectRect(D.r1, D.c1, D.r2, D.c2);
}

// ---------- Barra de formatos (v0.0.34) ----------
// En la Grilla, debajo de la barra de fórmula: lo más usado a un toque (Copiar formato, negrita, cursiva, subrayado,
// tachado, color, relleno, alineación, ajustar texto, bordes, combinar, moneda, %, miles, formato de número, tamaño, borrar
// formato y «⋯» = el panel completo). Muestra cómo está la celda activa. Se puede esconder en ⋮ → Configuración….
const fmtBar = $('fmtbar');
const NF_CUR = '"$ "#,##0.00'; const NF_PCT = '0%'; const NF_MIL = '#,##0';
const fbSvg = (inner, fill = false) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const FB_ICON = {
  brush: fbSvg('<rect x="3" y="3" width="14" height="6" rx="1.5"/><path d="M17 6h3v6h-9v3"/><rect x="9.5" y="15" width="3" height="6" rx="1" fill="currentColor"/>'),
  bg: fbSvg('<path d="M5 11l7-7 7 7-6.5 6.5a2 2 0 0 1-2.8 0L5 13.8a2 2 0 0 1 0-2.8z"/><path d="M8 3l3 3"/><path d="M20 15s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z" fill="currentColor"/>'),
  merge: fbSvg('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 12h10M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5"/>'),
  clr: fbSvg('<path d="M4 6h12M10 6v12"/><path d="M15 14l6 6M21 14l-6 6"/>'),
  cf: fbSvg('<rect x="3" y="4" width="18" height="16" rx="1.5"/><rect x="5.5" y="7" width="9" height="3" fill="currentColor" stroke="none"/><rect x="5.5" y="11" width="13" height="3" fill="currentColor" stroke="none" opacity=".55"/><rect x="5.5" y="15" width="5" height="3" fill="currentColor" stroke="none" opacity=".3"/>'), // v0.2.3
};
const FB_BTNS = [
  ['brush', FB_ICON.brush, 'Copiar formato (después tocá dónde va)'], '|',
  ['b', '<b>N</b>', 'Negrita'], ['i', '<i style="font-family:Georgia,serif">K</i>', 'Cursiva'], ['u', '<u>S</u>', 'Subrayado'], ['s', '<s>ab</s>', 'Tachado'], '|',
  ['fc', '<span class="fb-c"><b>A</b><i data-bar="fc"></i></span>', 'Color del texto'], ['bg', `<span class="fb-c">${FB_ICON.bg}<i data-bar="bg"></i></span>`, 'Relleno'], '|',
  ['left', '', 'Alinear a la izquierda'], ['center', '', 'Centrar'], ['right', '', 'Alinear a la derecha'], ['wr', '', 'Ajustar texto'], '|',
  ['bd', '', 'Bordes'], ['merge', FB_ICON.merge, 'Combinar / separar celdas'], ['cf', FB_ICON.cf, 'Formato condicional…'], '|',
  ['cur', '$', 'Moneda ($)'], ['pct', '%', 'Porcentaje'], ['mil', '<small>1.000</small>', 'Separador de miles'], ['nf', '<small>123</small>▾', 'Número, fecha o moneda…'],
  ['fs', '<small>Tam.</small>▾', 'Tamaño de letra'], '|',
  ['clr', FB_ICON.clr, 'Borrar el formato'], ['more', '⋯', 'Formato de celda (todo)…'],
];
function drawFmtBar() {
  if (!fmtBar) return;
  // v0.2.2: los botones se deslizan adentro de .fb-scroll; el ▴ para esconder la barra queda fijo a la derecha, afuera
  fmtBar.innerHTML = `<div class="fb-scroll">${FB_BTNS.map((x) => {
    if (x === '|') return '<span class="fb-sep" aria-hidden="true"></span>';
    const [q, html, t] = x;
    const inner = html || (q === 'wr' ? alIcon('wrap') : q === 'bd' ? bdIcon('all') : alIcon(q));
    return `<button type="button" class="fb fb-${q}" data-q="${q}" aria-label="${esc(t)}" title="${esc(t)}">${inner}</button>`;
  }).join('')}</div>`;
}
drawFmtBar();
function paintFmtBar() {
  if (!fmtBar || fmtBar.hidden || !sheet) return;
  const st = sheet.styles[ref(sel.r, sel.c)] || {};
  for (const b of fmtBar.querySelectorAll('button[data-q]')) {
    const q = b.dataset.q; let on = false;
    if (FMT_TXT[q]) on = !!st[q];
    else if (q === 'left' || q === 'center' || q === 'right') on = st.ha === q;
    else if (q === 'wr') on = !!st.wr;
    else if (q === 'merge') on = !!mergeAt(sel.r, sel.c);
    else if (q === 'brush') on = !!brush;
    else if (q === 'cur') on = st.nf === NF_CUR;
    else if (q === 'pct') on = st.nf === NF_PCT || st.nf === '0.00%';
    else if (q === 'mil') on = st.nf === NF_MIL || st.nf === '#,##0.00';
    if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  }
  const fc = fmtBar.querySelector('i[data-bar="fc"]'); if (fc) fc.style.background = st.fc || '#000000';
  const bg = fmtBar.querySelector('i[data-bar="bg"]'); if (bg) bg.style.background = st.bg || 'transparent';
  const fs = fmtBar.querySelector('.fb-fs small'); if (fs) fs.textContent = st.fs ? String(st.fs) : 'Tam.';
}
// Ventanita de colores, bordes, formatos de número y tamaños, debajo del botón
const fbPop = document.createElement('div');
fbPop.className = 'fb-pop'; fbPop.hidden = true; fbPop.setAttribute('role', 'dialog');
document.body.appendChild(fbPop);
let fbBtn = null;
function fbClose() { fbPop.hidden = true; fbPop.dataset.q = ''; }
function fbOpen(btn, q) {
  if (!fbPop.hidden && fbPop.dataset.q === q) { fbClose(); return; }
  const st = sheet.styles[ref(sel.r, sel.c)] || {};
  const sw = (key, list, none) => `<button type="button" class="sw sw-none${!st[key] ? ' on' : ''}" data-pf="${key}" data-v="" aria-label="${none}">${key === 'fc' ? 'A' : '∅'}</button>`
    + list.map((c) => `<button type="button" class="sw${String(st[key]).toUpperCase() === c ? ' on' : ''}" data-pf="${key}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  let html;
  if (q === 'fc') html = `<div class="fb-pop-t">Color del texto</div><div class="fm-sw">${sw('fc', FC_COLS, 'Automático')}</div>`;
  else if (q === 'bg') html = `<div class="fb-pop-t">Relleno</div><div class="fm-sw">${sw('bg', BG_COLS, 'Sin relleno')}</div>`;
  else if (q === 'bd') {
    html = `<div class="fb-pop-t">Bordes (línea: ${esc(BD_ST.find(([x]) => x === bdPen.st)[1].toLowerCase())})</div><div class="fm-bd">`
      + BD_WHERE.map(([w, l]) => `<button type="button" class="al-b fm-bw" data-pf="bd" data-v="${w}">${bdIcon(w)}<small>${l}</small></button>`).join('')
      // v0.2.3: línea y color acá mismo; con bordes en lo elegido, los cambian en el momento
      + '</div><div class="fm-sub">Línea</div><div class="fm-bst">'
      + BD_ST.map(([x, l]) => `<button type="button" class="fm-o${bdPen.st === x ? ' on' : ''}" data-pf="bds" data-v="${x}" aria-label="${l}"><i style="border-top:${BORDER[x].replace(/^3px/, '4px')} ${bdPen.c}"></i><small>${l}</small></button>`).join('')
      + '</div><div class="fm-sub">Color de la línea</div><div class="fm-sw">'
      + BD_COLS.map((c) => `<button type="button" class="sw${bdPen.c === c ? ' on' : ''}" data-pf="bdc" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')
      + '</div><p class="fb-pop-n">Si ya hay bordes en lo elegido, tocar otra línea u otro color los cambia.</p>'
      + '<button type="button" class="text-btn fb-pop-more" data-pf="more">Más formato…</button>';
  } else if (q === 'nf') {
    const cur = st.nf || '';
    html = '<div class="fb-pop-t">Número, fecha o moneda</div><div class="fb-pop-list">'
      + NF_OPTS.map(([x, l]) => `<button type="button" class="fm-o${x === cur ? ' on' : ''}" data-pf="nf" data-v="${esc(x)}"><span>${l}</span></button>`).join('') + '</div>';
  } else if (q === 'fs') {
    const cur = st.fs ? +st.fs : 0;
    html = `<div class="fb-pop-t">Tamaño de letra (puntos)</div><div class="fm-sw fm-fs"><button type="button" class="sw${!cur ? ' on' : ''}" data-pf="fs" data-v="">A</button>`
      + FS_OPTS.map((z) => `<button type="button" class="sw${z === cur ? ' on' : ''}" data-pf="fs" data-v="${z}">${z}</button>`).join('') + '</div>';
  } else return;
  fbPop.innerHTML = html;
  fbPop.dataset.q = q; fbBtn = btn;
  fbPop.hidden = false;
  const r = btn.getBoundingClientRect();
  const W = Math.min(fbPop.offsetWidth || 300, window.innerWidth - 12);
  fbPop.style.left = `${Math.max(6, Math.min(r.left, window.innerWidth - W - 6))}px`;
  fbPop.style.top = `${r.bottom + 4}px`;
  fbPop.style.maxHeight = `${Math.max(160, window.innerHeight - r.bottom - 16)}px`;
}
document.addEventListener('pointerdown', (e) => { if (!fbPop.hidden && !fbPop.contains(e.target) && !(fmtBar && fmtBar.contains(e.target))) fbClose(); }, true);
fbPop.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
fbPop.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pf]');
  if (!b || !sheet) return;
  const f = b.dataset.pf; const v = b.dataset.v || '';
  if (f === 'more') { fbClose(); showFmt(); return; }
  if (f === 'bd') { setBorders(v); fbClose(); return; }
  if (f === 'bds' || f === 'bdc') { // v0.2.3
    const did = restyleBorders(f === 'bds' ? 'st' : 'c', v);
    const top = fbPop.scrollTop; fbPop.dataset.q = ''; if (fbBtn) fbOpen(fbBtn, 'bd'); fbPop.scrollTop = top;
    if (!did) snack('Ahora elegí dónde va el borde (Todos, Exterior…)');
    return;
  }
  if (f === 'fc' && rtPend) { const pk = rtPend; rtPend = null; fbClose(); rtApply(pk, 'fc', v || null); return; } // v0.2.1
  if (f === 'fc') setFmt('fc', v, v ? 'Color del texto' : 'Color automático');
  else if (f === 'bg') setFmt('bg', v, v ? 'Relleno' : 'Sin relleno');
  else if (f === 'nf') { const o = NF_OPTS.find(([x]) => x === v); setFmt('nf', v, `Formato: ${o ? o[1] : v}`); } else if (f === 'fs') setFmt('fs', v ? +v : 0, v ? `Tamaño: ${v} pt` : 'Tamaño normal');
  fbClose();
});
function nfToggle(nf, label) {
  const cur = (sheet.styles[ref(sel.r, sel.c)] || {}).nf || '';
  setFmt('nf', cur === nf ? '' : nf, cur === nf ? 'Formato: Automático' : `Formato: ${label}`);
}
function clearFormats() {
  commit();
  if (isRO()) { roNotice(); return; }
  const R = rect(); const keep = { sel, far };
  withUndo(`Formato borrado (${rectName(R)})`, () => { eachInRect((k) => { delete sheet.styles[k]; }); });
  sel = keep.sel; far = keep.far; paintSelection();
}
if (fmtBar) {
  fmtBar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // no cierra el teclado
  fmtBar.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-q]');
    if (!b || !sheet) return;
    const q = b.dataset.q;
    if (q !== 'brush' && brush) brushStop(false);
    const st = sheet.styles[ref(sel.r, sel.c)] || {};
    if (FMT_TXT[q]) { const pk = editPick(); if (pk) { rtApply(pk, q, 'toggle'); return; } } // v0.2.1: solo lo elegido
    if (q === 'fc') rtPend = editPick(); else rtPend = null;
    if (q === 'brush') brushStart();
    else if (FMT_TXT[q]) toggleFmt(q);
    else if (q === 'left' || q === 'center' || q === 'right') setAlign('ha', st.ha === q ? '' : q);
    else if (q === 'wr') setAlign('wr', !st.wr);
    else if (q === 'merge') { commit(); if (isRO()) roNotice(); else toggleMerge(); } else if (q === 'cur') nfToggle(NF_CUR, 'Moneda ($)');
    else if (q === 'pct') nfToggle(NF_PCT, 'Porcentaje');
    else if (q === 'mil') nfToggle(NF_MIL, 'Con separador de miles');
    else if (q === 'clr') clearFormats();
    else if (q === 'cf') { fbClose(); showCf(); } // v0.2.3
    else if (q === 'more') { fbClose(); showFmt(); } else { commit(); if (isRO()) { roNotice(); return; } fbOpen(b, q); }
  });
}
function applyFmtBar() {
  if (!fmtBar) return;
  fmtBar.hidden = view !== 'tabla' || !prefOn(FB_KEY);
  if (fmtBar.hidden) fbClose(); else paintFmtBar();
}

// ---------- Asistente de fórmulas (v0.0.34) ----------
// Escribiendo una fórmula: al poner «=» aparece la lista de funciones, que se achica con cada letra (sin importar acentos
// ni mayúsculas; primero las que empiezan así, después las que lo contienen). Tocar una (o Tab, o ↑↓ y Enter) pone
// «NOMBRE(». Dentro de los paréntesis, una ayuda muestra los argumentos con el que se está escribiendo resaltado.
// No le saca el foco al campo (el teclado del celular sigue abierto) y deja tocar celdas para armar la fórmula.
const acBox = document.createElement('div');
acBox.className = 'fxa'; acBox.hidden = true; acBox.setAttribute('role', 'listbox'); acBox.setAttribute('aria-label', 'Funciones sugeridas');
document.body.appendChild(acBox);
const foldTxt = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const FX_FOLD = FUNCS.map((f) => ({ f, k: foldTxt(f.es), e: f.en }));
const AC_WORD = /(^|[=(;+\-*/^&<>\s])([A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9._]*)$/;
let ac = null; // { el, start, end, list, i } (lista) o { el, hint } (ayuda)
let acMuted = null; // Esc: no se vuelve a abrir hasta que cambie lo escrito
let acRaf = 0;
const acSoon = () => { if (acRaf) return; acRaf = requestAnimationFrame(() => { acRaf = 0; acScan(); }); };
function acHide() { ac = null; if (!acBox.hidden) { acBox.hidden = true; acBox.innerHTML = ''; } }
// La función (con nombre conocido) en cuyos paréntesis está el cursor, y en qué argumento
function acInside(before) {
  const st = []; let q = false; let word = '';
  for (const ch of before) {
    if (ch === '"') { q = !q; word = ''; continue; }
    if (q) continue;
    if (/[A-Za-z0-9._ÁÉÍÓÚÜÑáéíóúüñ]/.test(ch)) { word += ch; continue; }
    if (ch === '(') st.push({ n: word, a: 0 }); else if (ch === ')') st.pop(); else if (ch === ';' && st.length) st[st.length - 1].a++;
    word = '';
  }
  for (let i = st.length - 1; i >= 0; i--) {
    if (!st[i].n) continue;
    const k = foldTxt(st[i].n); const x = FX_FOLD.find((y) => y.k === k || y.e === k);
    return x ? { f: x.f, a: st[i].a } : null;
  }
  return null;
}
function acScan() {
  const a = document.activeElement;
  const el = editing && (a === formula || a === cellEd) ? a : null;
  if (!el || isRO() || view !== 'tabla') { acHide(); return; }
  const v = el.value; const at = el.selectionStart ?? v.length;
  if (v[0] !== '=' || el.selectionEnd !== at || v === acMuted) { acHide(); return; }
  if (xr && POINT_AFTER.test(v.slice(0, at).replace(/\s+$/, ''))) { acHide(); return; } // v0.2.5: eligiendo una celda, la lista taparía la hoja
  acMuted = null;
  const before = v.slice(0, at);
  if ((before.match(/"/g) || []).length % 2) { acHide(); return; } // dentro de un texto entre comillas
  let list = null; let start = at;
  const m = AC_WORD.exec(before);
  if (m && v[at] !== '(' && !/^[A-Za-z]{1,3}\d+$/.test(m[2])) {
    const q = foldTxt(m[2]); start = at - m[2].length;
    const pre = FX_FOLD.filter((x) => x.k.startsWith(q) || x.e.startsWith(q));
    const mid = q.length >= 2 ? FX_FOLD.filter((x) => !pre.includes(x) && x.k.includes(q)) : [];
    list = pre.concat(mid).map((x) => x.f);
    if (list.length === 1 && foldTxt(list[0].es) === q) list = null; // ya está escrita entera
  } else if (before === '=') list = FUNCS.slice();
  if (list && list.length) {
    const same = ac && ac.list && ac.el === el && ac.start === start && ac.list.length === list.length && ac.list[0] === list[0];
    ac = { el, start, end: at, list, i: same ? Math.min(ac.i, list.length - 1) : -1, all: before === '=' };
    acDraw();
    return;
  }
  const fx = acInside(before);
  if (fx) { ac = { el, hint: fx }; acDraw(); return; }
  acHide();
}
function acDraw() {
  const kb = hasKeyboard();
  if (ac.hint) {
    const { f, a } = ac.hint;
    const parts = f.args.split('; ');
    let on = Math.min(a, parts.length - 1);
    if (parts[on] === '…' && on > 0) on--;
    acBox.className = 'fxa hint';
    acBox.innerHTML = `<b>${esc(f.es)}</b>(${parts.map((p, i) => (i === on ? `<u>${esc(p)}</u>` : esc(p))).join('; ')})<small>${esc(f.d)}</small>`;
  } else {
    acBox.className = 'fxa';
    acBox.innerHTML = `<div class="fxa-h"><span>fx ${ac.all ? 'Funciones: escribí para filtrar' : `${ac.list.length} ${ac.list.length === 1 ? 'función' : 'funciones'}`}</span><span class="fxa-x" data-x="1" role="button" aria-label="Cerrar la lista (para tocar celdas)">×</span></div>`
      + ac.list.map((f, i) => `<div class="fxa-i${i === ac.i ? ' on' : ''}" role="option" data-i="${i}"><b>${esc(f.es)}</b>(${esc(f.args)})<small>${esc(f.d)}</small></div>`).join('')
      + `<div class="fxa-f">${kb ? '↑ ↓ elegir · Tab o Enter: usar · Esc: cerrar' : 'Tocá una para usarla (o seguí escribiendo)'}</div>`;
  }
  acBox.hidden = false;
  acPlace();
}
function acPlace() {
  if (!ac || acBox.hidden) return;
  const el = ac.el.isConnected && !ac.el.hidden ? ac.el : formula;
  const r = el.getBoundingClientRect();
  const vv = window.visualViewport;
  const vh = vv ? vv.height + vv.offsetTop : window.innerHeight;
  const W = Math.min(ac.hint ? 360 : 340, window.innerWidth - 12);
  acBox.style.width = `${W}px`;
  acBox.style.left = `${Math.max(6, Math.min(r.left, window.innerWidth - W - 6))}px`;
  acBox.style.maxHeight = 'none';
  // Recién escrito «=»: más baja, para que se vean las celdas que se pueden tocar para armar la fórmula
  const want = Math.min(acBox.scrollHeight, ac.hint ? 120 : ac.all ? 210 : 300);
  const below = vh - r.bottom - 8; const above = r.top - 8;
  if (below >= want || below >= above) { acBox.style.top = `${r.bottom + 2}px`; acBox.style.maxHeight = `${Math.max(60, Math.min(want, below))}px`; } else {
    const h = Math.max(60, Math.min(want, above));
    acBox.style.top = `${r.top - 2 - h}px`; acBox.style.maxHeight = `${h}px`;
  }
  const on = acBox.querySelector('.fxa-i.on');
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
}
function acPick(i) {
  if (!ac || !ac.list) return;
  const f = ac.list[i]; const el = ac.el;
  if (!f || !el) return;
  const v = el.value; const ins = `${f.es}(`;
  const nv = v.slice(0, ac.start) + ins + v.slice(ac.end);
  el.value = nv; formula.value = nv;
  if (!cellEd.hidden) cellEd.value = nv;
  const pos = ac.start + ins.length;
  try { el.setSelectionRange(pos, pos); } catch { /* nada */ }
  lastPoint = null;
  liveUpdate(); fitCellEd(); fitFormula(); setEnterHint();
  acScan();
}
// Teclas con la lista abierta (desde editKeys): ↑ ↓, Tab, Enter (si se eligió una con las flechas) y Esc
function acKey(e) {
  if (!ac || acBox.hidden || !ac.list) return false;
  const n = ac.list.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    ac.i = ac.i < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : (ac.i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    acDraw(); return true;
  }
  if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); acPick(ac.i < 0 ? 0 : ac.i); return true; }
  if (e.key === 'Enter' && ac.i >= 0 && !e.altKey) { e.preventDefault(); acPick(ac.i); return true; }
  if (e.key === 'Escape') { e.preventDefault(); acClose(); return true; }
  return false;
}
let acTouch = null;
acBox.addEventListener('pointerdown', (e) => { e.preventDefault(); }); // el campo no pierde el foco
acBox.addEventListener('touchstart', (e) => { const t = e.touches[0]; acTouch = t ? { x: t.clientX, y: t.clientY, at: acBox.scrollTop } : null; }, { passive: true });
acBox.addEventListener('touchend', (e) => {
  const it = e.target.closest('.fxa-i');
  const t = e.changedTouches[0];
  const moved = !acTouch || !t || Math.abs(t.clientY - acTouch.y) > 8 || Math.abs(t.clientX - acTouch.x) > 8 || acBox.scrollTop !== acTouch.at;
  acTouch = null;
  if (e.cancelable) e.preventDefault(); // sin clic (no cierra el teclado)
  if (moved) return;
  if (e.target.closest('[data-x]')) { acClose(); return; }
  if (it) acPick(+it.dataset.i);
}, { passive: false });
acBox.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { acClose(); return; } const it = e.target.closest('.fxa-i'); if (it) acPick(+it.dataset.i); });
// «×» (o Esc): se cierra hasta que cambie lo escrito
function acClose() { if (ac && ac.el) acMuted = ac.el.value; acHide(); }
for (const el of [formula, cellEd]) {
  el.addEventListener('focus', () => setTimeout(acScan, 0));
  el.addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a !== formula && a !== cellEd) acHide(); }, 0));
  el.addEventListener('keyup', (e) => { if (/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) acScan(); });
  el.addEventListener('click', acSoon);
}
window.addEventListener('resize', () => { if (ac) acPlace(); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (ac) acPlace(); });
wrap.addEventListener('scroll', () => { if (ac) acPlace(); }, { passive: true });

// ---------- Tira de planillas (v0.0.34) ----------
// Arriba, debajo del título: una pestaña por planilla guardada en el dispositivo (las de la cuenta y las compartidas
// también), en el orden en que se crearon, para pasar de una a otra con un toque. La abierta, resaltada. Tocar la
// abierta (o mantener apretada cualquiera) = su menú de Mis planillas; «+» = planilla nueva. Se arma con lo que se lee al
// abrir la app y se actualiza sola con cada archivo guardado o borrado (store.js avisa: nuevo, renombrado o borrado),
// sin volver a leer la lista. Se puede esconder en ⋮ → Configuración….
const fileBar = $('filebar');
let flFiles = new Map(); // id → { n: nombre, c: creada, g: hoja de Google }
let flT = 0;
const fileBarSoon = () => { clearTimeout(flT); flT = setTimeout(() => paintFileBar(), 80); };
function fileBarInit(files) {
  flFiles = new Map();
  for (const f of files || []) flFiles.set(f.id, { n: f.name, c: f.created || f.updated || 0, g: !!f.g });
}
setStoreWatch((file, id) => {
  ixSoon(); // índice abierto: se pone al día (v0.0.35)
  xfStored(file, id); // fórmulas con otra planilla (v0.2.5)
  if (!file) { if (flFiles.delete(id)) fileBarSoon(); return; }
  const cur = flFiles.get(id);
  if (!cur || cur.n !== file.name) { flFiles.set(id, { n: file.name, c: (cur && cur.c) || file.created || Date.now(), g: !!file.g }); fileBarSoon(); }
});
function paintFileBar(scroll = false) {
  if (!fileBar) return;
  if (!sheet || !prefOn(FILEBAR_KEY)) { fileBar.hidden = true; return; }
  if (!flFiles.has(sheet.id)) flFiles.set(sheet.id, { n: sheet.name, c: sheet.created || Date.now(), g: !!sheet.g });
  const all = ordenar(flFiles.entries()); // orden propio de la tira (v0.0.35; sin él, el de creación)
  const list = all.filter(([id]) => ocVisible(id)); // v0.2.3: sin las ocultas (la abierta se ve igual, marcada)
  const nOc = all.filter(([id]) => ocIs(id) && !ceFuera(id)).length;
  const box = fileBar.querySelector('.fl-tabs'); const left = box ? box.scrollLeft : 0;
  fileBar.hidden = false;
  const seq = fileSeq(list); const fi = seq.indexOf(ixOpen ? '#idx' : sheet.id);
  const ix = ixShown() ? `<button class="fl fl-ix${ixOpen ? ' on' : ''}" type="button" role="tab" aria-selected="${ixOpen}" data-act="idx" title="Índice de planillas">Índice</button>` : '';
  fileBar.innerHTML = navBtns(fi <= 0, fi < 0 || fi >= seq.length - 1, 'Planilla anterior', 'Planilla siguiente', 'fl-nav')
    + `<div class="fl-tabs" role="tablist" aria-label="Planillas">${ix}${list.map(([id, x]) => {
    const on = id === sheet.id && !ixOpen; const n = id === sheet.id ? sheet.name : x.n;
    const oc = ocIs(id);
    return `<button class="fl${on ? ' on' : ''}${x.g ? ' g' : ''}${oc ? ' oc' : ''}${xr && xr.fid === id && sheet.id !== xr.fid ? ' xr-o' : ''}" type="button" role="tab" aria-selected="${on}" data-id="${esc(id)}" title="${esc(n)}${x.g ? ' (hoja de Google)' : ''}${oc ? ' (oculta: se ve mientras está abierta)' : ''}">${esc(n)}</button>`;
  }).join('')}</div>`
    + (nOc ? `<button class="fl-oc" type="button" data-act="ocultas" aria-label="${nOc === 1 ? '1 planilla oculta' : `${nOc} planillas ocultas`}: ver y mostrar" title="Planillas ocultas: ver, mostrar u ocultar">${nOc} ${nOc === 1 ? 'oculta' : 'ocultas'}</button>` : '')
    + '<button class="fl-add" type="button" data-act="new" aria-label="Planilla nueva" title="Planilla nueva">+</button>';
  arXAdd('tira'); paintDocks(); // v0.2.2
  const nb = fileBar.querySelector('.fl-tabs');
  nb.scrollLeft = left;
  if (scroll) { const on = nb.querySelector('.fl.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
// Orden de la tira para las flechas: el Índice (si se ve) y después las planillas (v0.1.1)
const fileSeq = (list = ordenar(flFiles.entries())) => [...(ixShown() ? ['#idx'] : []), ...list.filter(([id]) => ocVisible(id)).map(([id]) => id)]; // v0.2.3: sin las ocultas
async function stepFile(d) {
  if (!sheet) return;
  const seq = fileSeq(); const i = seq.indexOf(ixOpen ? '#idx' : sheet.id) + d;
  if (i < 0 || i >= seq.length) return;
  const id = seq[i];
  if (id === '#idx') { openIndice(); return; }
  if (id === sheet.id) { closeIndice(); return; }
  const f = await getFile(id);
  if (!f) { flFiles.delete(id); paintFileBar(); snack('Esa planilla ya no está en este dispositivo'); return; }
  closeMenu();
  await openFile(f);
}
async function fileBarMenu(id) {
  const f = await getFile(id);
  if (f) fileMenu(f);
}
if (fileBar) {
  fileBar.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || !sheet) return;
    if (await xrFileTab(b)) return; // v0.2.5: armando una fórmula, tocar otra planilla = elegir ahí la referencia
    if (b.dataset.act === 'idx') { if (!ixOpen) openIndice(); return; } // v0.0.35
    if (b.dataset.act === 'prev' || b.dataset.act === 'next') { stepFile(b.dataset.act === 'next' ? 1 : -1); return; } // v0.1.1
    if (b.dataset.act === 'new') { closeIndice(); newSheetAsk(); return; }
    if (b.dataset.act === 'ocultas') { showOcultas(); return; } // v0.2.3
    const id = b.dataset.id;
    if (!id) return;
    if (id === sheet.id) { if (ixOpen) closeIndice(); else fileBarMenu(id); return; }
    const f = await getFile(id);
    if (!f) { flFiles.delete(id); paintFileBar(); snack('Esa planilla ya no está en este dispositivo'); return; }
    closeMenu();
    await openFile(f);
  });
  fileBar.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('.fl[data-id]');
    if (!b) return;
    e.preventDefault();
    fileBarMenu(b.dataset.id);
  });
  // Mantener apretada = menú; arrastrar = cambiar el orden (v0.0.35: tabDrag, más abajo)
}

// ---------- Configuración (⋮ → Configuración…; v0.0.27, por planilla desde la v0.0.34) ----------
function showAjustes() {
  const name = sheet ? sheet.name : '';
  openDialog('Configuración', `<div class="aj-sec">Esta planilla: «${esc(name)}»</div>`
    + `<label class="aj-row"><input type="checkbox" id="aj-hojas"${multiOn() ? ' checked' : ''}><span><b>Varias hojas</b><br>`
    + '<small>Pestañas abajo para tener varias hojas en esta planilla, como en Excel. Se elige en cada planilla: las demás no cambian. '
    + 'Desactivarla no borra ninguna hoja: se ve la primera, con un aviso.</small></span></label>'
    + '<div class="aj-sec">Áreas de la pantalla (en este dispositivo)</div>'
    + `<div id="aj-areas">${areaChecks()}</div>`
    + `<label class="aj-row"><input type="checkbox" id="aj-ix"${ixShown() ? ' checked' : ''}><span><b>Índice de planillas</b><br>`
    + '<small>Pestaña «Índice» al principio de la tira (y en ⋮): todas las planillas con su vínculo, fechas y columnas propias.</small></span></label>'
    + '<div class="aj-sec">Cálculos al pie de la Grilla (en este dispositivo)</div>'
    + `<div id="aj-st">${stChecks()}</div>`
    + '<div class="aj-sec">Botones de la barra de abajo (en este dispositivo)</div>'
    + `<div id="aj-qb">${qbChecks()}</div>`
    + '<div class="aj-sec">Fórmulas (en este dispositivo)</div>'
    + `<label class="aj-row"><input type="checkbox" id="aj-parcial"${prefOn(PART_COPY_KEY) ? ' checked' : ''}><span><b>Copiar el cálculo parcial</b><br>`
    + '<small>Al elegir una parte de una fórmula (por ejemplo SUMA(A1:A3)), el pie muestra su resultado y se copia como texto «SUMA(A1:A3) = 15».</small></span></label>');
  areaWire($('aj-areas'));
  qbWire($('aj-qb'));
  $('aj-parcial').addEventListener('change', (e) => prefSet(PART_COPY_KEY, e.target.checked));
  stWire($('aj-st'));
  $('aj-ix').addEventListener('change', (e) => { prefSet(IX_SHOW_KEY, e.target.checked); if (!e.target.checked) closeIndice(); paintFileBar(true); });
  $('aj-hojas').addEventListener('change', (e) => setMulti(e.target.checked));
}

// ======================================================================================================================
// v0.0.35: cálculos al pie de la Grilla, ordenar pestañas arrastrando e Índice de planillas
// ======================================================================================================================

// ---------- Cálculos al pie (v0.0.35) ----------
// Como la barra de estado de Excel: con una o más celdas elegidas en la Grilla, abajo a la derecha se ven la Suma, el
// Recuento y el Promedio (por defecto) de lo elegido. Tocar el pie = elegir cuáles se ven (también Recuento numérico,
// Mínimo y Máximo), en ⋮ → Configuración… también. Lo elegido se recuerda si «Recordar» está activado (de cada
// dispositivo, viene activado); si no, al abrir la app vuelven las de siempre. Números: lo escrito que es número (como en
// el Reporte: «3,5», «50%»; «00123» es texto) y el resultado numérico de las fórmulas. Las fechas cuentan como texto.
const ST_KEY = 'planillas-pie'; // funciones elegidas (de cada dispositivo), si se recuerdan
const ST_MEM_KEY = 'planillas-pie-recordar'; // '0' = no recordar (al abrir la app, las de siempre)
const ST_FUN = { suma: 'Suma', recuento: 'Recuento', promedio: 'Promedio', numeros: 'Recuento numérico', min: 'Mín', max: 'Máx', largo: 'Largo' };
const ST_DEF = ['suma', 'recuento', 'promedio', 'largo'];
const ST_AYUDA = {
  suma: 'de los números', recuento: 'celdas con algo', promedio: 'de los números',
  numeros: 'celdas con números', min: 'el número más chico', max: 'el número más grande',
  largo: 'cantidad de caracteres; en un rango, el total',
};
const ST_LARGO_KEY = 'planillas-pie-largo'; // v0.1.1: «Largo» se suma una vez a lo que ya estaba elegido
let stFun = (() => {
  if (!prefOn(ST_MEM_KEY)) return [...ST_DEF];
  try {
    const a = JSON.parse(localStorage.getItem(ST_KEY));
    if (Array.isArray(a)) {
      const out = a.filter((k) => ST_FUN[k]);
      if (!localStorage.getItem(ST_LARGO_KEY)) { if (!out.includes('largo')) out.push('largo'); localStorage.setItem(ST_LARGO_KEY, '1'); localStorage.setItem(ST_KEY, JSON.stringify(out)); }
      return out;
    }
  } catch { /* nada */ }
  return [...ST_DEF];
})();
function stSave() {
  try { if (prefOn(ST_MEM_KEY)) localStorage.setItem(ST_KEY, JSON.stringify(stFun)); else localStorage.removeItem(ST_KEY); } catch { /* nada */ }
}
const statBar = $('statbar'); const stBtn = $('st-btn');
let stRaf = 0;
const statSoon = () => { if (!stRaf) stRaf = requestAnimationFrame(() => { stRaf = 0; statPaint(); }); };
const decOf = (x) => { const s = String(Number(x.toPrecision(12))); const m = /\.(\d+)$/.exec(s); return m && !/e/i.test(s) ? m[1].length : 0; };
const isPctNf = (nf) => !!nf && /%/.test(String(nf).replace(/"[^"]*"|\\./g, ''));
// Números y cantidades del rango elegido (solo las celdas con algo: con un rango enorme se recorren las celdas escritas).
// v0.1.1: también cuántos números son porcentajes (np), el largo total (len) y, con una sola celda, su fecha (date).
// v0.2.2: con varios rangos (Ctrl + clic), de todos juntos (cada celda una vez)
function statOf(Rs = rects()) {
  if (!Array.isArray(Rs)) Rs = [Rs];
  const o = { n: 0, nn: 0, np: 0, sum: 0, min: Infinity, max: -Infinity, d: 0, len: 0, date: null };
  const R0 = Rs[0];
  const one1 = Rs.length === 1 && R0.r1 === R0.r2 && R0.c1 === R0.c2;
  const seen = Rs.length > 1 ? new Set() : null;
  const one = (k) => {
    if (seen) { if (seen.has(k)) return; seen.add(k); }
    const raw = sheet.cells[k];
    if (raw == null || raw === '') return;
    const st = sheet.styles && sheet.styles[k]; const nf = st && st.nf;
    let x = null; let pct = false; let txt = raw;
    if (isFormula(raw)) {
      const v = calcNow().get(k);
      if (v === '' || v == null) return; // fórmula que da vacío (como en Excel, no cuenta)
      txt = valueText(v);
      if (typeof v === 'number' && Number.isFinite(v)) {
        x = v; o.d = Math.max(o.d, decOf(v));
        const f = nf || autoNf(raw, dLook);
        pct = isPctNf(f);
        if (one1 && f && isDateNf(f)) o.date = { d: serialDate(v), t: v % 1 !== 0 };
      }
    } else {
      if (!String(raw).trim()) return;
      const t = toNumber(raw);
      if (t) {
        x = t.n; o.d = Math.max(o.d, t.pct ? decOf(t.n) : decimals(raw)); pct = t.pct || isPctNf(nf);
        if (one1 && nf && isDateNf(nf)) o.date = { d: serialDate(t.n), t: t.n % 1 !== 0 };
      } else if (one1) {
        const dt = toDate(raw);
        if (dt && dt.nf.startsWith('dd')) o.date = { d: dt.date, t: dt.nf.includes('hh') };
      }
    }
    o.n++;
    o.len += String(txt).length;
    if (x == null) return;
    o.nn++; o.sum += x;
    if (pct) o.np++;
    if (x < o.min) o.min = x;
    if (x > o.max) o.max = x;
  };
  const keys = Object.keys(sheet.cells);
  let areaAll = 0;
  for (const R of Rs) {
    const area = (R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1);
    areaAll += area;
    if (area > keys.length) {
      for (const k of keys) { const p = parseRef(k); if (p && inRect(p.r, p.c, R)) one(k); }
    } else for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) one(ref(r, c));
  }
  o.d = Math.min(o.d, 6);
  o.one = one1 || areaAll === 1;
  return o;
}
// Una fecha en varios formatos cortos (v0.1.1), para leerla de distintas formas
const ST_FECHAS = ['dd/mm/yyyy', 'd/m/yy', 'dd-mmm-yy', 'd mmm yyyy', 'mmm-yy', 'ddd d/m/yyyy', 'yyyy-mm-dd'];
function statFechas(o) {
  if (!o.date) return [];
  const n = dateSerial(o.date.d);
  const out = ST_FECHAS.map((f) => formatNumber(Math.floor(n), f));
  if (o.date.t) out.push(formatNumber(n, 'hh:mm:ss'));
  return [...new Set(out)];
}
// Partes que se ven («Suma: 15»), en el orden de siempre. Cada parte: [título, valor, decimal]. v0.1.1: con porcentajes,
// el valor va en % y al lado el número decimal; con una celda (o rango) sin números, solo el Largo (y la fecha, si es).
function statParts(o) {
  const out = [];
  if (!o.n) return out;
  const pctAll = o.nn > 0 && o.np === o.nn;
  const num = (x, min, max) => {
    if (!pctAll) return [fmtN(x, min, max), null];
    const pd = Math.max(0, max - 2);
    return [`${fmtN(x * 100, Math.max(0, min - 2), pd)} %`, fmtN(x, min, max)];
  };
  for (const k of Object.keys(ST_FUN)) {
    if (!stFun.includes(k) || k === 'largo') continue;
    if (!o.nn) break; // sin números: solo el Largo
    let v = null;
    if (k === 'recuento') v = o.n > 1 || o.nn ? [o.n.toLocaleString('es-AR'), null] : null;
    else if (k === 'numeros') v = [o.nn.toLocaleString('es-AR'), null];
    else if (k === 'suma') v = num(o.sum, o.d, o.d);
    else if (k === 'promedio') v = num(o.sum / o.nn, o.d, Math.max(o.d, 2) + (pctAll ? 2 : 0)); // en %: 2 decimales del porcentaje
    else if (k === 'min') v = num(o.min, o.d, o.d);
    else if (k === 'max') v = num(o.max, o.d, o.d);
    if (v != null) out.push([ST_FUN[k], v[0], v[1]]);
  }
  const fechas = statFechas(o);
  if (fechas.length) out.push(['Fecha', fechas.join(' · '), null, 'fecha']);
  if (stFun.includes('largo')) out.push([o.one ? 'Largo' : 'Largo (total)', o.len.toLocaleString('es-AR'), null]);
  return out;
}
function statShow() {
  if (!statBar) return;
  statBar.hidden = !sheet || view !== 'tabla' || ixOpen;
  if (part && view === 'tabla') statBar.hidden = false; // cálculo parcial (v0.2.0)
  if (!statBar.hidden) statPaint();
}
function statPaint() {
  if (!statBar || statBar.hidden || !sheet) return;
  if (part) { stBtn.innerHTML = partHtml(); stBtn.title = part.ok ? `${part.t} = ${part.res}` : 'Lo elegido no es una expresión completa'; return; } // v0.2.0
  const parts = statParts(statOf());
  stBtn.innerHTML = parts.length
    ? parts.map(([t, v, dec, cls]) => `<span class="st-p${cls ? ` st-${cls}` : ''}">${esc(t)}: <b>${esc(v)}</b>${dec != null ? ` <span class="st-dec">${esc(dec)}</span>` : ''}</span>`).join('')
    : `<span class="st-vacio">${stFun.length ? 'Σ' : 'Σ (sin cálculos elegidos)'}</span>`;
  stBtn.title = parts.length ? parts.map(([t, v, dec]) => `${t}: ${v}${dec != null ? ` (${dec})` : ''}`).join(' · ') : 'Elegí celdas con números para ver la suma, el recuento y el promedio';
}
// Checkboxes de las funciones (en el diálogo del pie y en Configuración)
const stChecks = () => Object.keys(ST_FUN).map((k) => `<label class="aj-row st-row"><input type="checkbox" data-st="${k}"${stFun.includes(k) ? ' checked' : ''}><span><b>${esc(ST_FUN[k])}</b> <small>(${esc(ST_AYUDA[k])})</small></span></label>`).join('')
  + `<label class="aj-row"><input type="checkbox" data-st-mem="1"${prefOn(ST_MEM_KEY) ? ' checked' : ''}><span><b>Recordar lo elegido</b><br><small>Si está apagado, al abrir la app vuelven Suma, Recuento, Promedio y Largo.</small></span></label>`;
function stWire(box) {
  box.querySelectorAll('[data-st]').forEach((x) => x.addEventListener('change', () => {
    const k = x.dataset.st;
    stFun = stFun.filter((f) => f !== k);
    if (x.checked) stFun.push(k);
    stFun = Object.keys(ST_FUN).filter((f) => stFun.includes(f));
    stSave(); statPaint();
  }));
  const m = box.querySelector('[data-st-mem]');
  if (m) m.addEventListener('change', () => { prefSet(ST_MEM_KEY, m.checked); stSave(); });
}
function statMenu() {
  openDialog('Cálculos al pie', `<p class="st-nota">Se ven abajo a la derecha al elegir celdas en la Grilla.</p>${stChecks()}`);
  stWire($('dialog-body'));
}
if (stBtn) stBtn.addEventListener('click', statMenu);


// ======================================================================================================================
// v0.2.0 (etapa 2 de las mejoras del 2026-12-08): cálculo parcial de lo elegido en la fórmula, áreas de la pantalla que
// se esconden de a una y «Despejar "Visual" de pantalla". (La edición sin tapar celdas está en fitCellEd/fitFormula.)
// ======================================================================================================================

// ---------- Cálculo parcial de lo elegido en la fórmula (v0.2.0) ----------
// Escribiendo una fórmula (en la barra o en la celda), al elegir una parte del texto que sea una expresión completa
// (por ejemplo «SUMA(A1:A3)» dentro de «=SI(SUMA(A1:A3)>10;…)»), el pie muestra su resultado, como F9 en Excel pero sin
// cambiar la fórmula. Además (opción, viene activada) se copia al portapapeles como texto «expresión = resultado», para
// pegarlo en cualquier lado. Un rango solo muestra sus valores entre llaves. Lo que no es una expresión completa, no.
const PART_COPY_KEY = 'planillas-parcial-copiar'; // '0' = no copiar (de cada dispositivo)
let part = null; // { t, res, ok, copied }
let partT = 0; let partLast = ''; let partRaf = 0;
let partSkip = ''; // v0.3.1: selección ya copiada con Copiar/Cortar de la app (no se vuelve a copiar como «… = resultado»)
function partOff() {
  clearTimeout(partT);
  if (!part) return;
  part = null;
  if (statBar) statBar.classList.remove('part');
  statShow();
}
const partSoon = () => { if (!partRaf) partRaf = requestAnimationFrame(() => { partRaf = 0; partCheck(); }); };
function partText(v, raw) {
  if (v && v.rng) return `{${v.vals.map((x) => (x instanceof FErr ? x.code : displayValue(x, null))).join('; ')}${v.n > v.vals.length ? '; …' : ''}}`;
  if (v instanceof FErr) return v.code;
  return displayValue(v, autoNf(raw, dLook));
}
function partCheck() {
  const el = document.activeElement;
  if (!sheet || !editing || xr || (el !== formula && el !== cellEd) || !isFormula(el.value)) { partOff(); return; }
  const a = el.selectionStart; const z = el.selectionEnd;
  if (a == null || z == null || z <= a) { partOff(); return; }
  const sel0 = el.value.slice(a, z);
  let t = sel0.trim();
  if (t.startsWith('=')) t = t.slice(1).trim();
  if (!t) { partOff(); return; }
  const raw = `=${t}`;
  let v; let ok = true;
  try { v = calcNow().evalText(raw); } catch { v = new FErr('#¡ERROR!', 'mal escrita'); }
  if (v instanceof FErr && v.code === '#¡ERROR!') ok = false; // mal escrita (incompleta): #¡ERROR! es solo eso
  const res = ok ? partText(v, raw) : '';
  const same = part && part.t === sel0 && part.res === res;
  part = { t: sel0.trim(), res, ok, err: v instanceof FErr, copied: same ? part.copied : false };
  if (statBar) { statBar.classList.add('part'); statBar.hidden = false; }
  statPaint();
  // Copiar (si está activado): cuando la selección queda quieta un momento, una vez por cada selección distinta
  clearTimeout(partT);
  if (ok && !part.err && prefOn(PART_COPY_KEY) && partSkip !== `${a}:${z}:${el.value}`) {
    const txt = `${part.t} = ${res}`;
    if (txt === partLast) { part.copied = true; statPaint(); return; }
    partT = setTimeout(async () => {
      if (!part || `${part.t} = ${part.res}` !== txt) return;
      const done = await clipboardWrite(txt, { quiet: true });
      if (done) { partLast = txt; if (part && `${part.t} = ${part.res}` === txt) { part.copied = true; statPaint(); } }
    }, 450);
  }
}
for (const el of [formula, cellEd]) {
  for (const ev of ['select', 'keyup', 'mouseup', 'touchend']) el.addEventListener(ev, partSoon);
  el.addEventListener('input', partSoon);
}
document.addEventListener('selectionchange', () => { if (editing) partSoon(); });
function partHtml() {
  if (!part.ok) return '<span class="st-p st-part">Selección: <i>no es una expresión completa</i></span>';
  return `<span class="st-p st-part">${esc(part.t)} = <b>${esc(part.res)}</b>${part.copied ? ' <span class="st-copiado">copiado ✓</span>' : ''}</span>`;
}

// ---------- Áreas de la pantalla y «Despejar "Visual" de pantalla» (v0.2.0) ----------
// Cada área accesoria se puede esconder por separado (⋮ → Áreas de la pantalla…, o ⋮ → Configuración…; de cada
// dispositivo). El botón de arriba (⤢) esconde todas de una vez (también la barra de arriba) y deja un botón chico para
// volver; al volver, cada área queda como estaba (escondida o no). Mantenerlo apretado = elegir las áreas.
// La tira de planillas y la barra de formatos usan sus opciones de siempre (planillas-tira, planillas-barra-formato).
const AREAS_KEY = 'planillas-areas'; // { vistas: 0, formula: 0, … } = escondidas (de cada dispositivo)
const AREAS = [
  { k: 'tira', n: 'Tira de planillas', d: 'arriba: una pestaña por planilla, con ◀ ▶', pref: FILEBAR_KEY },
  { k: 'vistas', n: 'Vistas y zoom', d: 'Reporte · Ficha · Grilla, candado y zoom' },
  { k: 'formula', n: 'Barra de fórmula', d: 'celda y contenido; al editar muestra todo' },
  { k: 'formatos', n: 'Barra de formatos', d: 'Grilla: negrita, colores, alineación…', pref: FB_KEY },
  { k: 'hojas', n: 'Pestañas de hojas', d: 'abajo, con ◀ ▶ (con Varias hojas)' },
  { k: 'pie', n: 'Cálculos al pie', d: 'Suma, Recuento, Promedio, Largo…' },
  { k: 'botones', n: 'Botones de abajo', d: 'Copiar, Cortar, Pegar, Borrar, Más… (y los de la Ficha)' },
];
function areasGet() { try { const o = JSON.parse(localStorage.getItem(AREAS_KEY)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
const areaOn = (k) => { const A = AREAS.find((x) => x.k === k); return A && A.pref ? prefOn(A.pref) : areasGet()[k] !== 0; };
let despejado = false;
const formulaHidden = () => despejado || !areaOn('formula');
function areaSet(k, on) {
  const A = AREAS.find((x) => x.k === k);
  if (!A) return;
  if (A.pref) prefSet(A.pref, on);
  else { const o = areasGet(); if (on) delete o[k]; else o[k] = 0; try { localStorage.setItem(AREAS_KEY, JSON.stringify(o)); } catch { /* nada */ } }
  applyAreas();
}
function applyAreas() {
  const b = document.body;
  for (const A of AREAS) if (!A.pref) b.classList.toggle(`oc-${A.k}`, !areaOn(A.k));
  b.classList.toggle('despejado', despejado);
  const btn = $('btn-despejar');
  if (btn) { btn.setAttribute('aria-pressed', despejado ? 'true' : 'false'); }
  const back = $('despejar-off');
  if (back) back.hidden = !despejado;
  paintFileBar(); applyFmtBar();
  paintDocks(); // v0.2.2
  if (editing) fitFormula();
  if (view === 'tabla' && sheet) { placeFill(); if (editing && !cellEd.hidden) placeEditor(); }
}
function setDespejado(on) {
  despejado = !!on;
  applyAreas();
  snack(despejado ? 'Pantalla despejada: tocá ⤡ (arriba a la derecha) para volver a ver las áreas' : 'Áreas visibles otra vez');
}
const areaChecks = () => AREAS.map((A) => `<label class="aj-row"><input type="checkbox" data-area="${A.k}"${areaOn(A.k) ? ' checked' : ''}><span><b>${esc(A.n)}</b><br><small>${esc(A.d)}</small></span></label>`).join('');
function areaWire(box) {
  box.querySelectorAll('[data-area]').forEach((x) => x.addEventListener('change', () => areaSet(x.dataset.area, x.checked)));
}
function showAreas() {
  openDialog('Vista: áreas de la pantalla', '<p class="st-nota">Destildá las que no quieras ver (en este dispositivo). Cada área también se esconde con su botón ▴/▾ y vuelve con el botoncito que queda en su lugar. El botón ⤢ de arriba esconde todas de una vez.</p>'
    + `${areaChecks()}<div class="aj-acc"><button class="text-btn" type="button" id="ar-todas">Mostrar todas</button><button class="text-btn" type="button" id="ar-desp">${despejado ? 'Volver a ver las áreas' : 'Despejar «Visual» de pantalla'}</button></div>`);
  areaWire($('dialog-body'));
  $('ar-todas').addEventListener('click', () => { for (const A of AREAS) areaSet(A.k, true); closeDialog(); showAreas(); });
  $('ar-desp').addEventListener('click', () => { closeDialog(); setDespejado(!despejado); });
}
// ---------- Esconder y mostrar cada área desde la pantalla (v0.2.2) ----------
// Cada área tiene a la derecha un botoncito ▴ (las de arriba) o ▾ (las de abajo) que la esconde: el espacio queda para la
// planilla. En su lugar queda un botoncito chico, «▾ Fórmula», arriba (o abajo) a la derecha de la planilla, encima de
// ella (no ocupa lugar), que la vuelve a mostrar. Lo mismo desde el botón «Vista» (barra de vistas) o ⋮, con casillas.
// eslint-disable-next-line no-var
var AR_INIT = false; // (var: paintHojas/paintFileBar pueden correr antes de llegar acá, al abrir la app)
const AR_EL = { tira: ['filebar'], vistas: ['viewbar'], formula: ['formula-bar'], formatos: ['fmtbar'], hojas: ['hojabar'], pie: ['statbar'], botones: ['grid-bar', 'ficha-bar'] };
const AR_TOP = ['tira', 'vistas', 'formula', 'formatos'];
const AR_CORTO = { tira: 'Planillas', vistas: 'Vistas', formula: 'Fórmula', formatos: 'Formatos', hojas: 'Hojas', pie: 'Pie', botones: 'Botones' };
const arName = (k) => (AREAS.find((A) => A.k === k) || {}).n || k;
const arX = (k) => `<button class="ar-x" type="button" data-ax="${k}" aria-label="Esconder: ${esc(arName(k))}" title="Esconder «${esc(arName(k))}» (vuelve con el botoncito que queda en su lugar o con Vista)">${AR_TOP.includes(k) ? '▴' : '▾'}</button>`;
// Agrega el botón para esconder (las barras que se vuelven a dibujar lo llaman después de dibujar)
function arXAdd(k) {
  if (!AR_INIT) return;
  for (const id of AR_EL[k] || []) {
    const el = $(id);
    if (el && ![...el.children].some((x) => x.classList.contains('ar-x'))) el.insertAdjacentHTML('beforeend', arX(k));
  }
}
// ¿El área se vería en lo que está abierto ahora? (si no, no hace falta el botoncito para volver a verla)
function arApplies(k) {
  if (k === 'tira' || k === 'vistas') return true;
  if (!sheet || ixOpen) return false;
  if (k === 'hojas') return multiOn() || hojasOf(sheet).length > 1;
  if (k === 'botones') return view === 'tabla' || view === 'ficha';
  return view === 'tabla'; // fórmula, formatos y pie
}
const docks = { top: document.createElement('div'), bot: document.createElement('div') };
for (const [w, d] of Object.entries(docks)) {
  d.className = `ar-dock ${w}`; d.hidden = true; d.setAttribute('role', 'toolbar');
  d.setAttribute('aria-label', w === 'top' ? 'Áreas escondidas de arriba' : 'Áreas escondidas de abajo');
  $('app').appendChild(d);
}
function paintDocks() {
  if (!AR_INIT) return;
  const hid = AREAS.filter((A) => !areaOn(A.k) && arApplies(A.k)).map((A) => A.k);
  for (const [w, d] of Object.entries(docks)) {
    const ks = hid.filter((k) => AR_TOP.includes(k) === (w === 'top'));
    d.hidden = despejado || !ks.length;
    d.innerHTML = ks.map((k) => `<button class="ar-chip" type="button" data-ar="${k}" aria-label="Mostrar: ${esc(arName(k))}" title="Mostrar «${esc(arName(k))}» (mantener apretado: Vista)">${w === 'top' ? '▾' : '▴'} ${esc(AR_CORTO[k])}</button>`).join('');
  }
  placeDocks();
}
// Arriba (o abajo) a la derecha de lo que se ve (Grilla, Reporte, Ficha o Índice)
function placeDocks() {
  if (docks.top.hidden && docks.bot.hidden) return;
  const main = ['grid-wrap', 'reporte', 'ficha', 'indice'].map((id) => $(id)).find((el) => el && !el.hidden && el.getBoundingClientRect().height > 0);
  if (!main) return;
  const q = main.getBoundingClientRect();
  docks.top.style.top = `${Math.round(q.top + 2)}px`;
  docks.bot.style.bottom = `${Math.round(window.innerHeight - q.bottom + 2)}px`;
}
document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('[data-ax], [data-ar]')) e.preventDefault(); }, true); // no saca el foco
document.addEventListener('click', (e) => {
  const x = e.target.closest && e.target.closest('[data-ax]');
  const c = e.target.closest && e.target.closest('[data-ar]');
  if (!x && !c) return;
  e.stopPropagation(); e.preventDefault(); // (en captura: la barra no recibe el toque)
  if (x) { areaSet(x.dataset.ax, false); snack(`«${arName(x.dataset.ax)}» escondida: vuelve con «${AR_TOP.includes(x.dataset.ax) ? '▾' : '▴'} ${AR_CORTO[x.dataset.ax]}» (o con Vista)`); } else areaSet(c.dataset.ar, true);
}, true);
for (const d of Object.values(docks)) d.addEventListener('contextmenu', (e) => { e.preventDefault(); showAreas(); });
window.addEventListener('resize', placeDocks);
if (window.ResizeObserver) { const ro = new ResizeObserver(() => placeDocks()); ['grid-wrap', 'reporte', 'ficha', 'indice'].forEach((id) => { if ($(id)) ro.observe($(id)); }); }
AR_INIT = true;
for (const k of Object.keys(AR_EL)) arXAdd(k);
{
  const vb = $('btn-vista'); // acceso directo a Vista (casillas de las áreas)
  if (vb) vb.addEventListener('click', showAreas);
}
{
  const btn = $('btn-despejar');
  if (btn) {
    btn.addEventListener('click', () => setDespejado(!despejado));
    btn.addEventListener('contextmenu', (e) => { e.preventDefault(); showAreas(); });
  }
  const back = $('despejar-off');
  if (back) {
    back.addEventListener('pointerdown', (e) => e.preventDefault()); // no le saca el foco a la celda que se escribe
    back.addEventListener('click', () => setDespejado(false));
    back.addEventListener('contextmenu', (e) => { e.preventDefault(); showAreas(); });
  }
  applyAreas();
}


// ======================================================================================================================
// v0.2.1 (etapa 3 de las mejoras del 2026-12-08): formato en una parte del texto de una celda y botones de acción
// rápida en la barra de abajo (pegado especial y más)
// ======================================================================================================================

// ---------- Formato en una parte del texto (v0.2.1) ----------
// Dos formas: (1) escribiendo en una celda de texto, elegir una parte y tocar N, K, S, ab o el color de la barra de
// formatos: va solo a esa parte (la edición se confirma para que se vea); (2) Más… → «Formato de una parte del texto…»:
// el texto con su formato a la vista, se elige una parte y se tocan los botones (se ve en el momento). Con Deshacer.
// Se ve en la Grilla y en el Reporte y va al .xlsx (texto enriquecido de Excel); al escribir en la celda, cada parte
// sigue a sus letras (rtFollow). Solo en texto escrito (no en fórmulas ni números).
let rtPend = null; // parte elegida al abrir los colores de la barra de formatos
function editPick() {
  const el = document.activeElement;
  if (!editing || (el !== formula && el !== cellEd)) return null;
  const a = el.selectionStart; const z = el.selectionEnd;
  const text = el.value.replace(/\n+$/, '');
  if (a == null || z == null || z <= a || !rtOk(text)) return null;
  if (a <= 0 && z >= text.length) return null; // todo el texto: a la celda entera, como siempre
  return { r: sel.r, c: sel.c, a, z: Math.min(z, text.length) };
}
const RT_TXT = { b: 'Negrita', i: 'Cursiva', u: 'Subrayado', s: 'Tachado', fc: 'Color' };
// Aplica a la parte [a, z) de la celda (r, c): val 'toggle' (prende o apaga), 1/0, un color o null (el de la celda)
function rtApply({ r, c, a, z }, key, val) {
  commit('force'); // v0.2.4: dar formato a una parte mientras se escribe es seguir con la celda (no pregunta)
  if (isRO()) { roNotice(); return; }
  const k = ref(r, c); const text = sheet.cells[k] || '';
  if (!rtOk(text) || z <= a) return;
  const st = sheet.styles[k] || {};
  if (val === 'toggle') val = allHave(st.rt, text, a, z, key, st) ? 0 : 1;
  const rt = setRun(st.rt, text, a, z, key, val, st);
  const part = text.slice(a, z);
  const label = `${RT_TXT[key]}${key === 'fc' ? (val ? '' : ' automático') : val ? '' : ' (sacada)'} en «${part.length > 18 ? `${part.slice(0, 17)}…` : part}» (${ref(r, c)})`;
  const keep = { sel, far };
  withUndo(label, () => {
    const ns = { ...st };
    if (rt) ns.rt = rt; else delete ns.rt;
    if (Object.keys(ns).length) sheet.styles[k] = ns; else delete sheet.styles[k];
  });
  sel = keep.sel; far = keep.far; paintSelection();
}
// Diálogo: el texto con su formato; se elige una parte y se tocan los botones. Lo hecho se aplica con «Listo».
function offsetIn(box, node, off) {
  let n = 0;
  const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    if (t === node) return n + off;
    n += t.nodeValue.length;
  }
  if (node === box) { let m = 0; for (let i = 0; i < off && i < box.childNodes.length; i++) m += box.childNodes[i].textContent.length; return m; }
  return n;
}
function pointAt(box, pos) {
  const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  let n = 0; let last = null;
  for (let t = w.nextNode(); t; t = w.nextNode()) { last = t; if (pos <= n + t.nodeValue.length) return [t, pos - n]; n += t.nodeValue.length; }
  return last ? [last, last.nodeValue.length] : [box, 0];
}
function showRich() {
  commit();
  if (isRO()) { roNotice(); return; }
  const { r, c } = sel; const k = ref(r, c); const text = sheet.cells[k] || '';
  if (!rtOk(text)) { snack('El formato por partes es para celdas con texto escrito (no fórmulas ni números)'); return; }
  const st = sheet.styles[k] || {};
  let rt = st.rt || null; let pick = null;
  const swatch = FC_COLS.filter((x) => x !== '#FFFFFF').map((x) => `<button type="button" class="sw" data-rk="fc" data-v="${x}" style="background:${x}" aria-label="Color ${x}"></button>`).join('');
  openDialog(`Formato de una parte del texto (${ref(r, c)})`, '<p class="st-nota">Elegí una parte del texto (con el dedo: mantené apretado y mové las manijas) y tocá un formato.</p>'
    + `<div class="rt-ed" id="rt-ed" style="${esc(cellCss(st, false, null))}"></div>`
    + '<div class="rt-bar" id="rt-bar"><button type="button" class="rt-b" data-rk="b"><b>N</b></button><button type="button" class="rt-b" data-rk="i"><i>K</i></button>'
    + '<button type="button" class="rt-b" data-rk="u"><u>S</u></button><button type="button" class="rt-b" data-rk="s"><s>ab</s></button>'
    + `<button type="button" class="rt-b rt-x" data-rk="x">Sin formato</button></div><div class="rt-sw fm-sw"><button type="button" class="sw sw-none" data-rk="fc" data-v="" aria-label="Color de la celda">A</button>${swatch}</div>`
    + '<p class="rt-pick" id="rt-pick">Nada elegido</p>',
  [{ label: 'Cancelar', value: null }, { label: 'Listo', value: 'ok' }]);
  const box = $('rt-ed'); const info = $('rt-pick');
  const draw = () => { box.innerHTML = richHtml(text, rt, esc, st); };
  const restore = () => {
    if (!pick) return;
    try { const sl = window.getSelection(); const rg = document.createRange(); const [n1, o1] = pointAt(box, pick.a); const [n2, o2] = pointAt(box, pick.z); rg.setStart(n1, o1); rg.setEnd(n2, o2); sl.removeAllRanges(); sl.addRange(rg); } catch { /* nada */ }
  };
  const showPick = () => { info.textContent = pick ? `Elegido: «${text.slice(pick.a, pick.z)}»` : 'Nada elegido'; };
  const onSel = () => {
    if ($('dialog').hidden) { document.removeEventListener('selectionchange', onSel); return; }
    const sl = window.getSelection();
    if (!sl || !sl.rangeCount) return;
    const rg = sl.getRangeAt(0);
    if (!box.contains(rg.startContainer) || !box.contains(rg.endContainer)) return; // tocó un botón: queda lo de antes
    const a = offsetIn(box, rg.startContainer, rg.startOffset); const z = offsetIn(box, rg.endContainer, rg.endOffset);
    pick = z > a ? { a: Math.min(a, z), z: Math.max(a, z) } : null;
    showPick();
  };
  document.addEventListener('selectionchange', onSel);
  draw();
  const act = (b) => {
    if (!pick) { info.textContent = 'Primero elegí una parte del texto'; return; }
    const rk = b.dataset.rk;
    if (rk === 'x') rt = clearRuns(rt, text, pick.a, pick.z);
    else if (rk === 'fc') rt = setRun(rt, text, pick.a, pick.z, 'fc', b.dataset.v || null, st);
    else rt = setRun(rt, text, pick.a, pick.z, rk, allHave(rt, text, pick.a, pick.z, rk, st) ? 0 : 1, st);
    draw(); restore(); showPick();
  };
  for (const b of $('dialog-body').querySelectorAll('[data-rk]')) {
    b.addEventListener('pointerdown', (e) => e.preventDefault()); // no se pierde lo elegido
    b.addEventListener('click', () => act(b));
  }
  dialogDone = (v) => {
    document.removeEventListener('selectionchange', onSel);
    if (v == null) return;
    if (JSON.stringify(rt || null) === JSON.stringify(st.rt || null)) return;
    const keep = { sel, far };
    withUndo(`Formato de una parte del texto (${ref(r, c)})`, () => {
      const ns = { ...(sheet.styles[k] || {}) };
      if (rt) ns.rt = rt; else delete ns.rt;
      if (Object.keys(ns).length) sheet.styles[k] = ns; else delete sheet.styles[k];
    });
    sel = keep.sel; far = keep.far; paintSelection();
  };
}

// ---------- Botones de acción rápida en la barra de abajo (v0.2.1) ----------
// Después de Copiar, Cortar, Pegar y Borrar, los que se elijan (⋮ → Configuración…; de cada dispositivo). Si no entran,
// la barra se desliza; «Más…» queda siempre a la derecha. Por defecto: los del pegado especial más usados, Copiar formato
// y Autosuma (pedido: aprovechar el espacio con accesos directos).
const QB_KEY = 'planillas-botones'; // [claves] elegidas (de cada dispositivo)
const QB = [
  { k: 'pe', t: 'Pegado esp.…', d: 'Pegado especial (todas las opciones)', fn: () => pasteMenu() },
  { k: 'pv', t: 'Pegar valores', d: 'Solo los valores (sin fórmulas ni formato)', fn: () => pasteSel(null, 'valores') },
  { k: 'pf', t: 'Pegar formato', d: 'Solo el formato', fn: () => pasteSel(null, 'formato') },
  { k: 'pfo', t: 'Pegar fórmulas', d: 'Solo las fórmulas (sin formato)', fn: () => pasteSel(null, 'formulas') },
  { k: 'pl', t: 'Pegar vínculo', d: 'Fórmulas que apuntan a lo copiado (=A1)', fn: () => pasteSel(null, 'vinculo') },
  { k: 'pt', t: 'Transponer', d: 'Pegar con filas y columnas cambiadas', fn: () => pasteSel(null, 'transponer') },
  { k: 'br', t: 'Brocha', d: 'Copiar formato (después tocá dónde va)', fn: () => brushStart() },
  { k: 'as', t: 'Σ Autosuma', d: 'Suma de los números de arriba (o de la izquierda)', fn: () => autoSum() },
  { k: 'rt', t: 'Formato parcial', d: 'Formato de una parte del texto de la celda', fn: () => showRich() },
  { k: 'az', t: 'A → Z', d: 'Ordenar las filas por la columna de la celda', fn: () => { commit(); sortBy(sel.c, false); } },
  { k: 'za', t: 'Z → A', d: 'Ordenar al revés', fn: () => { commit(); sortBy(sel.c, true); } },
  { k: 'if', t: '+ Filas', d: 'Insertar filas arriba de lo elegido', fn: () => { const R = rect(); insertRows(R.r1, R.r2 - R.r1 + 1, `Insertar filas arriba de la ${R.r1 + 1}`); } },
  { k: 'ef', t: '− Filas', d: 'Eliminar las filas elegidas', fn: () => { const R = rect(); deleteRows(R.r1, R.r2 - R.r1 + 1); } },
];
const QB_DEF = ['pe', 'pv', 'pf', 'pfo', 'pl', 'br', 'as'];
function qbGet() { try { const a = JSON.parse(localStorage.getItem(QB_KEY)); if (Array.isArray(a)) return a.filter((k) => QB.some((x) => x.k === k)); } catch { /* nada */ } return [...QB_DEF]; }
function qbSet(list) { try { localStorage.setItem(QB_KEY, JSON.stringify(list)); } catch { /* nada */ } paintQuick(); }
function paintQuick() {
  const box = $('gb-extra');
  if (!box) return;
  const on = qbGet();
  box.innerHTML = QB.filter((x) => on.includes(x.k)).map((x) => `<button class="tool qb" type="button" data-qb="${x.k}" title="${esc(x.d)}">${esc(x.t)}</button>`).join('');
}
{
  const box = $('gb-extra');
  if (box) {
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qb]');
      if (!b || !sheet) return;
      const x = QB.find((q) => q.k === b.dataset.qb);
      if (!x) return;
      if (isRO() && x.k !== 'br') { roNotice(); return; }
      x.fn();
    });
  }
  paintQuick();
}
const qbChecks = () => { const on = qbGet(); return QB.map((x) => `<label class="aj-row"><input type="checkbox" data-qb-on="${x.k}"${on.includes(x.k) ? ' checked' : ''}><span><b>${esc(x.t)}</b><br><small>${esc(x.d)}</small></span></label>`).join(''); };
function qbWire(box) {
  box.querySelectorAll('[data-qb-on]').forEach((x) => x.addEventListener('change', () => {
    const cur = qbGet().filter((k) => k !== x.dataset.qbOn);
    if (x.checked) cur.push(x.dataset.qbOn);
    qbSet(QB.map((q) => q.k).filter((k) => cur.includes(k)));
  }));
}
// Autosuma (como Excel): con un rango elegido, la suma va debajo (o a la derecha si es una fila); con una celda, suma los
// números seguidos de arriba (o, si no hay, los de la izquierda)
function autoSum() {
  commit();
  if (isRO()) { roNotice(); return; }
  const R = rect();
  const num = (r, c) => { const raw = getCell(r, c); if (raw === '' || raw == null) return false; if (isFormula(raw)) return typeof resultAt(r, c) === 'number'; return !!toNumber(raw); };
  let at; let rg;
  if (isRange()) {
    if (R.r1 === R.r2) { at = { r: R.r1, c: R.c2 + 1 }; rg = `${ref(R.r1, R.c1)}:${ref(R.r1, R.c2)}`; } else { at = { r: R.r2 + 1, c: R.c1 }; rg = `${ref(R.r1, R.c1)}:${ref(R.r2, R.c1)}`; }
    if (R.c2 > R.c1 && R.r2 > R.r1) { // varias columnas: una suma debajo de cada una
      withUndo(`Autosuma debajo de ${rectName(R)}`, () => {
        if (R.r2 + 1 >= sheet.rows) sheet.rows = R.r2 + 2;
        for (let c = R.c1; c <= R.c2; c++) { rtFollow(ref(R.r2 + 1, c), ''); sheet.cells[ref(R.r2 + 1, c)] = `=SUMA(${ref(R.r1, c)}:${ref(R.r2, c)})`; }
      });
      select(R.r2 + 1, R.c1); return;
    }
  } else {
    let r = sel.r - 1; while (r >= 0 && num(r, sel.c)) r--;
    if (r < sel.r - 1) rg = `${ref(r + 1, sel.c)}:${ref(sel.r - 1, sel.c)}`;
    else { let c = sel.c - 1; while (c >= 0 && num(sel.r, c)) c--; if (c < sel.c - 1) rg = `${ref(sel.r, c + 1)}:${ref(sel.r, sel.c - 1)}`; }
    if (!rg) { snack('Autosuma: no hay números arriba ni a la izquierda de la celda (elegí el rango a sumar)'); return; }
    at = { r: sel.r, c: sel.c };
  }
  withUndo(`Autosuma en ${ref(at.r, at.c)}: =SUMA(${rg})`, () => {
    if (at.r >= sheet.rows) sheet.rows = at.r + 1;
    if (at.c >= sheet.cols) sheet.cols = at.c + 1;
    rtFollow(ref(at.r, at.c), '');
    sheet.cells[ref(at.r, at.c)] = `=SUMA(${rg})`;
  });
  select(at.r, at.c);
}

// ---------- Ordenar pestañas arrastrando (v0.0.35) ----------
// Para la tira de planillas (arriba) y las pestañas de hojas (abajo). Con el mouse: apretar y arrastrar. Con el dedo:
// mantener apretada la pestaña (se «levanta») y arrastrarla sin soltar; si se suelta sin moverla, se abre su menú, como
// antes. Una raya marca dónde va a quedar; cerca de los bordes la tira se desliza sola. Pointer Events no sirve con el
// dedo en una tira que se desliza (el navegador la toma para desplazarse): toques y mouse por separado, con
// preventDefault en el touchmove (no pasivo) solo después de levantarla.
function tabDrag(bar, itemSel, { long, drop, can = () => true }) {
  let st = null; // { el, from, x0, y0, x, mode: 'wait' | 'armed' | 'drag', touch, timer, to, as }
  let skipUntil = 0; let touchAt = 0;
  const items = () => [...bar.querySelectorAll(itemSel)];
  const strip = () => (st && st.el.parentElement) || bar;
  function clearMarks() { bar.querySelectorAll('.ins-a, .ins-d, .alzada').forEach((x) => x.classList.remove('ins-a', 'ins-d', 'alzada')); }
  function end(doDrop) {
    if (!st) return;
    const s = st; st = null;
    clearTimeout(s.timer); clearInterval(s.as);
    clearMarks(); document.body.classList.remove('tab-drag');
    if (s.mode === 'drag') {
      skipUntil = Date.now() + 300;
      if (doDrop && s.to != null && s.to !== s.from) drop(s.el, s.from, s.to);
    } else if (s.mode === 'armed' && doDrop) { skipUntil = Date.now() + 300; long(s.el); }
  }
  function begin(el, x, y, touch) {
    end(false);
    const list = items(); const from = list.indexOf(el);
    if (from < 0) return;
    st = { el, from, x0: x, y0: y, x, mode: 'wait', touch, to: null, as: 0 };
    if (touch) st.timer = setTimeout(() => { if (st && st.mode === 'wait') { st.mode = 'armed'; el.classList.add('alzada'); } }, 450);
  }
  function target(x) {
    const list = items();
    let ins = list.length;
    for (let i = 0; i < list.length; i++) { const r = list[i].getBoundingClientRect(); if (x < r.left + r.width / 2) { ins = i; break; } }
    clearMarks();
    st.el.classList.add('alzada');
    const to = ins > st.from ? ins - 1 : ins;
    st.to = to;
    if (to !== st.from) { if (ins < list.length) list[ins].classList.add('ins-a'); else list[list.length - 1].classList.add('ins-d'); }
  }
  function startDrag() {
    st.mode = 'drag'; clearTimeout(st.timer);
    document.body.classList.add('tab-drag');
    // Cerca de los bordes, la tira se desliza sola
    st.as = setInterval(() => {
      if (!st) return;
      const sc = strip(); const r = sc.getBoundingClientRect();
      const dx = st.x < r.left + 28 ? -10 : st.x > r.right - 28 ? 10 : 0;
      if (dx) { sc.scrollLeft += dx; target(st.x); }
    }, 30);
    target(st.x);
  }
  function move(x, y) {
    if (!st) return false;
    st.x = x;
    const far = Math.abs(x - st.x0) > 7 || Math.abs(y - st.y0) > 7;
    if (st.mode === 'wait') {
      if (!far) return false;
      if (st.touch || !can()) { end(false); return false; } // con el dedo, moverse antes de levantarla = deslizar la tira
      startDrag(); return true;
    }
    if (st.mode === 'armed') { if (!far) return true; if (!can()) { end(false); return false; } startDrag(); return true; }
    target(x); return true;
  }
  bar.addEventListener('touchstart', (e) => {
    touchAt = Date.now();
    const el = e.target.closest(itemSel);
    if (!el || e.touches.length > 1) { end(false); return; }
    const t = e.touches[0]; begin(el, t.clientX, t.clientY, true);
  }, { passive: true });
  bar.addEventListener('touchmove', (e) => {
    if (!st || !st.touch) return;
    const t = e.touches[0];
    if (move(t.clientX, t.clientY) && e.cancelable) e.preventDefault();
  }, { passive: false });
  bar.addEventListener('touchend', (e) => { touchAt = Date.now(); if (st && st.touch) { if (st.mode !== 'wait' && e.cancelable) e.preventDefault(); end(true); } }, { passive: false });
  bar.addEventListener('touchcancel', () => end(false), { passive: true });
  bar.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || Date.now() - touchAt < 900) return;
    const el = e.target.closest(itemSel);
    if (!el) return;
    begin(el, e.clientX, e.clientY, false);
  });
  document.addEventListener('mousemove', (e) => { if (st && !st.touch && move(e.clientX, e.clientY)) e.preventDefault(); });
  document.addEventListener('mouseup', () => { if (st && !st.touch) end(true); });
  // Sin clic después de arrastrar o de mantener apretado; sin el menú del navegador al mantener apretado
  bar.addEventListener('click', (e) => { if (Date.now() < skipUntil) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  bar.addEventListener('contextmenu', (e) => { if (Date.now() - touchAt < 1500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st) { e.preventDefault(); end(false); } });
}
// Hojas: soltar = mover la hoja a ese lugar (con Deshacer, como Mover a la izquierda/derecha)
function moveHojaTo(id, to) {
  if (!sheet || isRO()) { if (sheet) roNotice(); return; }
  const list = hojasOf(sheet);
  const ids = list.map((x) => x.id);
  const i = ids.indexOf(id);
  if (i < 0 || to < 0 || to >= ids.length || i === to) return;
  ids.splice(i, 1); ids.splice(to, 0, id);
  const h = list[i];
  bookDo(`Mover hoja «${h.n}»`, orderOps(list, ids), sheet.ha, { msg: `Hoja «${h.n}» movida` });
}
if (hojaBar) {
  tabDrag(hojaBar, '.hj', {
    can: () => !!sheet && multiOn() && !isRO() && hojasOf(sheet).length > 1,
    long: (el) => { if (!sheet) return; if (el.dataset.h !== sheet.ha) goHoja(el.dataset.h); hojaMenu(el.dataset.h); },
    drop: (el, from, to) => moveHojaTo(el.dataset.h, to),
  });
}
// Planillas: el orden de la tira es de cada dispositivo (planillas-orden = [ids]); las que no están en la lista (nuevas,
// llegadas de la nube) van al final, en el orden en que se crearon. El mismo orden usa el Índice.
const ORDEN_KEY = 'planillas-orden';
function ordenGet() { try { const a = JSON.parse(localStorage.getItem(ORDEN_KEY)); return Array.isArray(a) ? a : []; } catch { return []; } }
function ordenSet(ids) { try { localStorage.setItem(ORDEN_KEY, JSON.stringify(ids)); } catch { /* nada */ } }
// [id, { c: creada }] → ordenado como la tira
function ordenar(entries) {
  const pos = new Map(ordenGet().map((id, i) => [id, i]));
  return [...entries].sort((a, b) => {
    const pa = pos.has(a[0]) ? pos.get(a[0]) : Infinity; const pb = pos.has(b[0]) ? pos.get(b[0]) : Infinity;
    if (pa !== pb) return pa - pb;
    return a[1].c - b[1].c || (a[0] < b[0] ? -1 : 1);
  });
}
function ordenAplicar(ids, msg) {
  const prev = ordenGet();
  ordenSet(ids);
  paintFileBar(); if (ixOpen) ixPaint();
  snack(msg, 'Deshacer', () => { ordenSet(prev); paintFileBar(); if (ixOpen) ixPaint(); });
}
function moveFileTo(id, to) {
  const ids = ordenar([...flFiles.entries()]).map((x) => x[0]);
  const i = ids.indexOf(id);
  if (i < 0) return;
  // v0.2.3: «to» cuenta solo las pestañas que se ven (las ocultas quedan donde estaban, entre las demás)
  const vis = ids.filter((x) => ocVisible(x) && x !== id);
  ids.splice(i, 1);
  const k = Math.max(0, Math.min(to, vis.length));
  const at = k < vis.length ? ids.indexOf(vis[k]) : vis.length ? ids.indexOf(vis[vis.length - 1]) + 1 : ids.length;
  ids.splice(at, 0, id);
  const n = (flFiles.get(id) || {}).n || '';
  ordenAplicar(ids, `«${n}» movida en la tira`);
}
if (fileBar) {
  tabDrag(fileBar, '.fl[data-id]', {
    long: (el) => fileBarMenu(el.dataset.id),
    drop: (el, from, to) => moveFileTo(el.dataset.id, to),
  });
}

// ---------- Planillas ocultas en la tira (v0.2.3) ----------
// Cada planilla se puede ocultar de la tira de arriba (menú de su pestaña, la ventanita de ocultas o la columna
// «Visibilidad» del Índice). No se borra ni cambia nada de la planilla: sigue en Mis planillas y en el Índice. Las flechas
// ◀ ▶ la saltean. La abierta se ve igual (marcada, con rayas) mientras esté abierta. Con al menos una oculta, al final de
// la tira aparece el botón «N ocultas», que abre la ventanita con todas las planillas para mostrar u ocultar.
// Es de cada dispositivo, como el orden de la tira: planillas-ocultas = [ids].
function ocGet() { try { const a = JSON.parse(localStorage.getItem('planillas-ocultas')); return Array.isArray(a) ? a : []; } catch { return []; } }
function ocSet(ids) { try { localStorage.setItem('planillas-ocultas', JSON.stringify([...new Set(ids)])); } catch { /* nada */ } }
const ocIs = (id) => ocGet().includes(id);
const ocVisible = (id) => !ceFuera(id) && (!ocIs(id) || (!!sheet && id === sheet.id && !ixOpen)); // v0.3.5: ni las cerradas
const ocName = (id) => (sheet && id === sheet.id ? sheet.name : (flFiles.get(id) || {}).n || (ixFiles.find((f) => f.id === id) || {}).name || '');
function ocRepaint() { paintFileBar(); if (ixOpen) ixPaint(); if (ocDlg) drawOcultas(); }
// Ocultar (true) o mostrar (false) varias; con Deshacer
function ocApply(ids, hide, msg) {
  const prev = ocGet();
  const next = hide ? [...prev, ...ids] : prev.filter((x) => !ids.includes(x));
  ocSet(next.filter((x) => flFiles.has(x) || ixFiles.some((f) => f.id === x))); // las borradas se limpian
  ocRepaint();
  snack(msg, 'Deshacer', () => { ocSet(prev); ocRepaint(); });
}
function ocToggle(id) {
  const n = ocName(id); const hide = !ocIs(id);
  ocApply([id], hide, hide ? `«${n}» oculta en la tira${sheet && id === sheet.id ? ' (se ve mientras esté abierta)' : ''}` : `«${n}» se ve otra vez en la tira`);
}
const ocItem = (f) => ({ label: ocIs(f.id) ? 'Mostrar en la tira de planillas' : 'Ocultar de la tira de planillas', fn: () => ocToggle(f.id) });
// Ventanita: todas las planillas (las ocultas primero), cada una con Mostrar / Ocultar; tocar el nombre la abre
let ocDlg = false;
function showOcultas() {
  ocDlg = true;
  openDialog('Planillas ocultas', '<div id="oc-box"></div>', [{ label: 'Listo', primary: true }]);
  drawOcultas();
  const box = $('oc-box');
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'todas') { const ids = ocGet().filter((x) => flFiles.has(x) && !ceFuera(x)); if (ids.length) ocApply(ids, false, ids.length === 1 ? 'Se ve otra vez la planilla oculta' : `Se ven otra vez las ${ids.length} planillas ocultas`); return; }
    const id = b.closest('[data-id]') && b.closest('[data-id]').dataset.id;
    if (!id) return;
    if (b.dataset.act === 'oc') { ocToggle(id); return; }
    if (b.dataset.act === 'abrir') {
      closeDialog();
      if (ixOpen && sheet && id === sheet.id) { closeIndice(); return; }
      if (sheet && id === sheet.id) return;
      const f = await getFile(id);
      if (!f) { flFiles.delete(id); paintFileBar(); snack('Esa planilla ya no está en este dispositivo'); return; }
      closeIndice(false); closeMenu();
      await openFile(f);
    }
  });
}
function drawOcultas() {
  const box = $('oc-box');
  if (!box || !box.isConnected || $('dialog').hidden) { ocDlg = false; return; }
  const all = ordenar(flFiles.entries()).filter(([id]) => !ceFuera(id)); // v0.3.5
  const oc = all.filter(([id]) => ocIs(id)); const vis = all.filter(([id]) => !ocIs(id));
  const row = ([id], hidden) => `<div class="oc-row${hidden ? ' oc-on' : ''}" data-id="${esc(id)}">`
    + `<button type="button" class="oc-n" data-act="abrir" title="Abrir">${esc(ocName(id))}${sheet && id === sheet.id ? ' <small>(abierta)</small>' : ''}</button>`
    + `<button type="button" class="text-btn oc-b" data-act="oc">${hidden ? 'Mostrar' : 'Ocultar'}</button></div>`;
  box.innerHTML = `<p class="oc-t">${oc.length ? `${oc.length === 1 ? '1 planilla oculta' : `${oc.length} planillas ocultas`} en la tira de arriba. Siguen en Mis planillas y en el Índice; no se borra nada.` : 'No hay planillas ocultas.'}</p>`
    + (oc.length ? `<div class="oc-sec">Ocultas</div>${oc.map((x) => row(x, true)).join('')}${oc.length > 1 ? '<button type="button" class="text-btn oc-all" data-act="todas">Mostrar todas</button>' : ''}` : '')
    + (vis.length ? `<div class="oc-sec">En la tira</div>${vis.map((x) => row(x, false)).join('')}` : '');
}

// ---------- Planillas cerradas (v0.3.5) ----------
// Para las que no se van a usar más, sin borrarlas: «Cerrar planilla» (menú de su pestaña, Mis planillas o ⋮) la saca de
// la tira, de las flechas ◀ ▶, de «N ocultas», del Índice y de la lista de Mis planillas. Se vuelven a abrir desde la
// ventanita «Planillas cerradas» (⋮ → Abrir cerradas…, o el botón al final de Mis planillas), donde también se pueden
// borrar. Abrirla de cualquier forma (openFile) la saca de las cerradas. Nada cambia en la planilla: se sigue
// sincronizando y las fórmulas de otras que la usan siguen andando (flFiles la conserva).
// Es de cada dispositivo, como las ocultas: planillas-cerradas = [ids]. Los ids que hoy no están en el dispositivo se
// conservan (al cerrar sesión las de la cuenta se van y al volver a entrar tienen que seguir cerradas).
function ceGet() { try { const a = JSON.parse(localStorage.getItem('planillas-cerradas')); return Array.isArray(a) ? a : []; } catch { return []; } }
function ceSet(ids) { try { localStorage.setItem('planillas-cerradas', JSON.stringify([...new Set(ids)])); } catch { /* nada */ } }
function ceIs(id) { return ceGet().includes(id); }
function ceFuera(id) { return ceIs(id) && !(sheet && id === sheet.id); } // cerrada y no abierta acá (otra ventana la pudo cerrar)
const ceN = () => ceGet().filter((id) => flFiles.has(id) && ceFuera(id)).length;
const ceItem = (f) => ({ label: 'Cerrar planilla', fn: () => cerrarPlanilla(f.id) });
async function ceRepaint() {
  paintFileBar();
  if (ixOpen) { await ixLoad(); ixPaint(); }
  if (filesOpen()) await renderFiles();
}
async function cerrarPlanilla(id) {
  const n = ocName(id); const era = !!sheet && id === sheet.id; const eraOc = ocIs(id);
  if (era) {
    // Pasa a la de al lado en la tira; si no hay, a una oculta; si no queda ninguna, a una nueva
    const seq = fileSeq().filter((x) => x !== '#idx'); const i = seq.indexOf(id);
    const rest = (await listFiles()).filter((x) => x.id !== id);
    const cand = [seq[i + 1], seq[i - 1], ...rest.map((x) => x.id)].filter((x) => x && x !== id && !ceIs(x));
    let next = null;
    for (const x of cand) { next = await getFile(x); if (next) break; } // eslint-disable-line no-await-in-loop
    if (!next) { next = blankFile(nextName([...rest, { name: n }])); await addFile(next); }
    await openFile(next);
  }
  ceSet([...ceGet(), id]);
  if (eraOc) ocSet(ocGet().filter((x) => x !== id)); // al abrirla otra vez, se ve en la tira
  await ceRepaint();
  snack(`«${n}» cerrada (⋮ → Abrir cerradas…)`, 'Deshacer', async () => {
    ceSet(ceGet().filter((x) => x !== id));
    if (eraOc) ocSet([...ocGet(), id]);
    const f = era ? await getFile(id) : null;
    if (f) await openFile(f);
    await ceRepaint();
  });
}
// Ventanita: las cerradas (la última modificada primero), con buscador; tocar una la abre
async function showCerradas() {
  const info = nubeInfo();
  const list = (await listFiles()).filter((f) => ceFuera(f.id));
  openDialog('Planillas cerradas', list.length
    ? `<p class="oc-t">Tocá una para abrirla: vuelve a la tira de arriba.</p><input id="ce-q" class="dialog-input" type="search" placeholder="Buscar por nombre" aria-label="Buscar entre las cerradas" autocomplete="off"><div id="ce-box"></div>`
    : '<p class="oc-t">No hay planillas cerradas. Para cerrar una: tocá su pestaña → Cerrar planilla.</p>', [{ label: 'Listo', primary: true }]);
  if (!list.length) return;
  const box = $('ce-box'); const q = $('ce-q');
  const quitar = (f) => { const r = myRole(f.id); return f.g ? 'Quitar' : r && r !== 'owner' ? 'Salir' : 'Borrar'; };
  const draw = () => {
    const t = ixFold(q.value.trim());
    const rows = list.filter((f) => !t || ixFold(f.name).includes(t));
    box.innerHTML = rows.map((f) => `<div class="oc-row" data-id="${esc(f.id)}">`
      + `<button type="button" class="oc-n ce-n" data-act="abrir" title="Abrir"><b>${esc(f.name)}</b><small>${esc(formatDate(f.updated))} · ${esc(ixLoc(f, info))}</small></button>`
      + `<button type="button" class="text-btn oc-b danger" data-act="borrar" aria-label="${quitar(f)} ${esc(f.name)}">${quitar(f)}</button></div>`).join('')
      || '<p class="oc-t">Ninguna cerrada tiene ese nombre.</p>';
  };
  draw();
  q.addEventListener('input', draw);
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    const f = b && list.find((x) => x.id === b.closest('[data-id]').dataset.id);
    if (!f) return;
    if (b.dataset.act === 'borrar') { await (f.g ? removeGFile : removeFile)(f, async () => { await ceRepaint(); await showCerradas(); }); return; }
    closeDialog(); closeMenu();
    const full = await getFile(f.id);
    if (!full) { snack('Esa planilla ya no está en este dispositivo'); return; }
    hideFiles();
    await openFile(full);
  });
}

// ---------- Índice de planillas (v0.0.35) ----------
// Una pestaña «Índice» al principio de la tira (y ⋮ → Índice de planillas): una tabla con una fila por planilla del
// dispositivo, en el orden de la tira. Columnas del sistema (se actualizan solas): N.º, Nombre (editable: renombra la
// planilla), Vínculo (Abrir), Hojas («3 Hojas», solo si tiene más de una), Creación, Última modificación y Ubicación.
// Columnas propias, editables: Descripción y Etiqueta (vienen de entrada) y las que se agreguen; se renombran o borran
// tocando su título. Buscador; tocar un título del sistema ordena la tabla (solo la vista) y «Usar este orden» lo pasa a
// la tira; arrastrando ⠿ se cambia el orden de la tira. ⋮: agregar columna, ordenar, crear una planilla común con el
// índice (para editarlo como cualquier otra) y ocultarlo. Mostrar u ocultar: ⋮ → Configuración… (de cada dispositivo).
// Lo propio del índice (columnas y valores) es de cada dispositivo: planillas-indice = { cols: [{ id, n }], v: { [id]: { [col]: texto } } }.
const IX_KEY = 'planillas-indice';
const IX_SHOW_KEY = 'planillas-indice-ver'; // '0' = índice oculto
const IX_COLS0 = [{ id: 'd', n: 'Descripción' }, { id: 'e', n: 'Etiqueta' }];
const IX_SYS = { num: 'N.º', name: 'Nombre', link: 'Vínculo', hojas: 'Hojas', created: 'Creación', updated: 'Última modificación', loc: 'Ubicación', oc: 'Visibilidad' };
let ixOpen = false;
let ixFiles = []; // [{ id, name, created, updated, nh, loc, ro, g }]
let ixSort = null; // { k: clave del sistema o 'u:<col>', dir: 1 | -1 } (solo la vista)
const ixShown = () => prefOn(IX_SHOW_KEY);
function ixData() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(IX_KEY)); } catch { d = null; }
  if (!d || typeof d !== 'object') d = {};
  if (!Array.isArray(d.cols)) d.cols = IX_COLS0.map((x) => ({ ...x }));
  if (!d.v || typeof d.v !== 'object') d.v = {};
  return d;
}
function ixPut(d) { try { localStorage.setItem(IX_KEY, JSON.stringify(d)); } catch { snack('No se pudo guardar el índice (sin lugar)'); } }
const pad2 = (n) => String(n).padStart(2, '0');
const fechaHora = (t) => { if (!t) return ''; const d = new Date(t); return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
function ixLoc(f, info) {
  if (f.g) return 'Hoja de Google';
  if (!info) return 'Este dispositivo';
  const sh = info.shared.get(f.id);
  if (sh && sh.role !== 'owner') return `Compartida por ${sh.ownerName || 'otra persona'}`;
  if (!info.ids.has(f.id)) return 'Este dispositivo';
  return sh ? `Tu cuenta · compartida con ${personas(sh.n - 1)}` : 'Tu cuenta';
}
async function ixLoad() {
  if (sheet) await flushNow();
  const files = (await listFiles()).filter((f) => !ceFuera(f.id)); // v0.3.5: sin las cerradas
  const info = nubeInfo();
  ixFiles = files.map((f) => ({ id: f.id, name: f.name, created: f.created || f.updated || 0, updated: f.updated || 0, nh: countHojas(f), loc: ixLoc(f, info), ro: myRole(f.id) === 'view', g: !!f.g }));
  for (const f of ixFiles) { const x = flFiles.get(f.id); if (!x || x.n !== f.name) flFiles.set(f.id, { n: f.name, c: (x && x.c) || f.created, g: f.g }); }
}
const ixFold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function ixRows() {
  const d = ixData();
  const pos = new Map(ordenar(ixFiles.map((f) => [f.id, { c: f.created }])).map((x, i) => [x[0], i]));
  let rows = ixFiles.map((f) => ({ ...f, num: pos.get(f.id) + 1, u: d.v[f.id] || {}, oc: ocIs(f.id) ? 'Oculta' : '' })); // v0.2.3: oc
  rows.sort((a, b) => a.num - b.num);
  const q = ixFold($('ix-q').value.trim());
  if (q) rows = rows.filter((r) => ixFold([r.name, r.loc, r.oc, r.nh > 1 ? `${r.nh} hojas` : '', fechaHora(r.created), fechaHora(r.updated), ...d.cols.map((c) => r.u[c.id] || '')].join(' ')).includes(q));
  if (ixSort) {
    const { k, dir } = ixSort;
    const key = (r) => (k.startsWith('u:') ? r.u[k.slice(2)] || '' : k === 'hojas' ? r.nh : r[k]);
    rows.sort((a, b) => {
      const x = key(a); const y = key(b);
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir || a.num - b.num;
      if (x === '' || y === '') return (x === '' ? 1 : 0) - (y === '' ? 1 : 0) || a.num - b.num; // vacías al final
      return cmpText(String(x), String(y)) * dir || a.num - b.num;
    });
  }
  return { rows, cols: d.cols, filtered: !!q };
}
function ixPaint() {
  if (!ixOpen) return;
  const { rows, cols, filtered } = ixRows();
  const arrow = (k) => (ixSort && ixSort.k === k ? (ixSort.dir > 0 ? ' ▲' : ' ▼') : '');
  const th = (k, t, cls = '') => `<th class="ix-s${cls}" data-sort="${k}" title="Tocar para ordenar la tabla por «${esc(t)}»">${esc(t)}${arrow(k)}</th>`;
  const head = '<tr><th class="ix-h" aria-label="Arrastrar para cambiar el orden"></th>'
    + th('num', IX_SYS.num, ' ix-n') + th('name', IX_SYS.name) + `<th>${IX_SYS.link}</th>` + th('hojas', IX_SYS.hojas)
    + th('created', IX_SYS.created) + th('updated', IX_SYS.updated) + th('loc', IX_SYS.loc) + th('oc', IX_SYS.oc)
    + cols.map((c) => `<th class="ix-u" data-col="${esc(c.id)}" title="Tocar: ordenar, renombrar o borrar la columna">${esc(c.n)}${arrow(`u:${c.id}`)}</th>`).join('')
    + '<th class="ix-add"><button class="ix-addc" type="button" data-act="addcol" aria-label="Agregar una columna" title="Agregar una columna">+</button></th></tr>';
  const drag = !ixSort && !filtered;
  const body = rows.map((r) => {
    const on = sheet && r.id === sheet.id;
    return `<tr data-id="${esc(r.id)}"${on ? ' class="on"' : ''}>`
      + `<td class="ix-h${drag ? '' : ' off'}" title="${drag ? 'Arrastrar para cambiar el orden de la tira' : 'Sin orden ni búsqueda se puede arrastrar'}">⠿</td>`
      + `<td class="ix-n">${r.num}</td>`
      + `<td class="ix-name"><input class="ix-in" data-f="name" value="${esc(r.name)}"${r.ro ? ' readonly title="Solo podés verla: no se puede renombrar"' : ''} aria-label="Nombre de la planilla" autocomplete="off" spellcheck="false" enterkeyhint="done"></td>`
      + `<td><button class="ix-open" type="button" data-act="open">${on ? 'Abierta ↩' : 'Abrir ↗'}</button></td>`
      + `<td class="ix-c">${r.nh > 1 ? `${r.nh} Hojas` : ''}</td>`
      + `<td class="ix-f">${esc(fechaHora(r.created))}</td><td class="ix-f">${esc(fechaHora(r.updated))}</td>`
      + `<td class="ix-loc">${esc(r.loc)}</td>`
      // v0.2.3: «–» = se ve en la tira (lo de siempre); tocar alterna con «Oculta»
      + `<td class="ix-oc"><button class="ix-ocb${r.oc ? ' on' : ''}" type="button" data-act="oc" title="${r.oc ? 'Oculta en la tira: tocar para mostrarla' : 'Se ve en la tira: tocar para ocultarla'}" aria-label="${r.oc ? 'Oculta: mostrar' : 'Visible: ocultar'}">${r.oc ? 'Oculta' : '–'}</button></td>`
      + cols.map((c) => `<td class="ix-u"><input class="ix-in" data-col="${esc(c.id)}" value="${esc(r.u[c.id] || '')}" aria-label="${esc(c.n)}" autocomplete="off" enterkeyhint="done"></td>`).join('')
      + '<td></td></tr>';
  }).join('');
  const sc = $('ix-scroll'); const top = sc.scrollTop; const left = sc.scrollLeft;
  $('ix-table').innerHTML = `<thead>${head}</thead><tbody>${body}</tbody>`;
  sc.scrollTop = top; sc.scrollLeft = left;
  $('ix-empty').hidden = rows.length > 0;
  $('ix-empty').textContent = filtered ? 'Ninguna planilla coincide con la búsqueda.' : 'No hay planillas.';
  const ord = $('ix-orden');
  ord.hidden = !ixSort;
  if (ixSort) {
    const k = ixSort.k; const t = k.startsWith('u:') ? (cols.find((c) => c.id === k.slice(2)) || {}).n : IX_SYS[k];
    ord.innerHTML = `<span>Ordenado por «${esc(t || '')}» ${ixSort.dir > 0 ? '▲' : '▼'}</span>`
      + '<button class="text-btn" type="button" data-act="usar">Usar este orden en las pestañas</button>'
      + '<button class="text-btn" type="button" data-act="quitar">Quitar orden</button>';
  }
  const n = ixFiles.length;
  $('ix-bar').textContent = `${n} ${n === 1 ? 'planilla' : 'planillas'}${filtered ? ` · ${rows.length} con la búsqueda` : ''} · El orden es el de la tira de arriba (⠿ para cambiarlo).`;
}
async function openIndice() {
  if (!ixShown()) { snack('El índice está oculto: ⋮ → Configuración… → Índice de planillas'); return; }
  if (sheet && !ixOpen) posSave(); // v0.1.1
  commit(); histRecord(); brushStop(false); acHide(); closeConfig(); closeMenu();
  if (!$('files').hidden) hideFiles();
  ixOpen = true;
  document.body.classList.add('idx-on');
  $('indice').hidden = false;
  statShow();
  paintFileBar(true);
  await ixLoad();
  ixPaint();
}
function closeIndice(repaint = true) {
  if (!ixOpen) return;
  const a = document.activeElement;
  if (a && a.closest && a.closest('#indice')) a.blur(); // guarda lo que se estaba escribiendo
  ixOpen = false;
  document.body.classList.remove('idx-on');
  $('indice').hidden = true;
  if (repaint) { paintFileBar(true); if (sheet) { const P = posMem[posKey()]; if (P && P.g && view === 'tabla') { vWantTop = P.g[0]; cWantLeft = P.g[1]; } applyView(); posScroll(P); } }
}
// Recarga el índice cuando cambia algo (guardado, nube), salvo mientras se escribe en él
let ixT = 0;
const ixSoon = () => { if (!ixOpen) return; clearTimeout(ixT); ixT = setTimeout(async () => { if (!ixOpen) return; const a = document.activeElement; if (a && a.closest && a.closest('#indice') && a.tagName === 'INPUT') { ixSoon(); return; } await ixLoad(); ixPaint(); }, 400); };
// Nombre nuevo de una planilla (sin preguntar; desde el índice)
async function setFileName(id, name) {
  name = String(name || '').trim();
  if (!name) return false;
  if (myRole(id) === 'view') { roNotice(); return false; }
  if (sheet && id === sheet.id) { if (sheet.name === name) return false; sheet.name = name; save(); await flushNow(); setTitle(); } else {
    const full = await getFile(id);
    if (!full || full.name === name) return false;
    full.name = name; full.updated = Date.now(); await putFile(full);
  }
  return true;
}
const ixEl = $('indice');
ixEl.addEventListener('change', async (e) => {
  const inp = e.target.closest('.ix-in');
  if (!inp) return;
  const id = inp.closest('tr').dataset.id;
  if (inp.dataset.f === 'name') {
    const f = ixFiles.find((x) => x.id === id);
    const v = inp.value.trim();
    if (!v) { inp.value = f ? f.name : ''; snack('El nombre no puede quedar vacío'); return; }
    if (await setFileName(id, v)) { if (f) f.name = v; snack(`Planilla renombrada: «${v}»`); }
    return;
  }
  const d = ixData(); const col = inp.dataset.col;
  const u = d.v[id] || (d.v[id] = {});
  if (inp.value.trim()) u[col] = inp.value; else delete u[col];
  if (!Object.keys(u).length) delete d.v[id];
  ixPut(d);
});
ixEl.addEventListener('keydown', (e) => {
  const inp = e.target.closest('.ix-in');
  if (!inp) return;
  if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
  else if (e.key === 'Escape') {
    const id = inp.closest('tr').dataset.id;
    const f = ixFiles.find((x) => x.id === id);
    inp.value = inp.dataset.f === 'name' ? (f ? f.name : '') : (ixData().v[id] || {})[inp.dataset.col] || '';
    e.preventDefault(); e.stopPropagation(); inp.blur();
  }
});
ixEl.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act], [data-sort], th.ix-u');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'open') {
    const id = b.closest('tr').dataset.id;
    if (sheet && id === sheet.id) { closeIndice(); return; }
    const f = await getFile(id);
    if (!f) { snack('Esa planilla ya no está en este dispositivo'); ixSoon(); return; }
    closeIndice(false);
    await openFile(f);
    return;
  }
  if (act === 'oc') { ocToggle(b.closest('tr').dataset.id); return; } // v0.2.3
  if (act === 'addcol') { ixAddCol(); return; }
  if (act === 'usar') { ixUseOrder(); return; }
  if (act === 'quitar') { ixSort = null; ixPaint(); return; }
  if (b.dataset.sort) { ixToggleSort(b.dataset.sort); return; }
  if (b.matches('th.ix-u')) ixColMenu(b.dataset.col);
});
function ixToggleSort(k) {
  if (k === 'num') { ixSort = null; ixPaint(); return; }
  ixSort = !ixSort || ixSort.k !== k ? { k, dir: 1 } : ixSort.dir > 0 ? { k, dir: -1 } : null;
  ixPaint();
}
function ixUseOrder() {
  if (!ixSort) return;
  const keep = $('ix-q').value; $('ix-q').value = '';
  const ids = ixRows().rows.map((r) => r.id);
  $('ix-q').value = keep;
  ixSort = null;
  ordenAplicar(ids, 'Las pestañas quedaron en el orden del índice');
}
function ixSortTabs(k, dir = 1) { ixSort = { k, dir }; ixUseOrder(); }
async function ixAddCol() {
  const d = ixData();
  const n = await ask({ title: 'Columna nueva del índice', text: 'Nombre de la columna:', input: `Columna ${d.cols.length + 1}`, ok: 'Agregar' });
  if (n == null || !n.trim()) return;
  d.cols.push({ id: `c${Date.now().toString(36)}`, n: n.trim().slice(0, 40) });
  ixPut(d); ixPaint();
  const sc = $('ix-scroll'); sc.scrollLeft = sc.scrollWidth;
}
function ixColMenu(colId) {
  const d = ixData(); const c = d.cols.find((x) => x.id === colId);
  if (!c) return;
  const i = d.cols.indexOf(c);
  const k = `u:${colId}`;
  showMenu(`Columna «${c.n}»`, [
    { label: ixSort && ixSort.k === k && ixSort.dir > 0 ? 'Ordenar Z → A' : 'Ordenar A → Z', fn: () => { ixSort = { k, dir: ixSort && ixSort.k === k && ixSort.dir > 0 ? -1 : 1 }; ixPaint(); } },
    { label: 'Renombrar…', fn: async () => { const n = await ask({ title: 'Renombrar columna', text: 'Nombre:', input: c.n, ok: 'Guardar' }); if (n == null || !n.trim()) return; const d2 = ixData(); const x = d2.cols.find((y) => y.id === colId); if (x) { x.n = n.trim().slice(0, 40); ixPut(d2); ixPaint(); } } },
    { label: '← Mover a la izquierda', disabled: i <= 0, fn: () => ixMoveCol(colId, -1) },
    { label: 'Mover a la derecha →', disabled: i >= d.cols.length - 1, fn: () => ixMoveCol(colId, 1) },
    { label: 'Borrar la columna…', danger: true, fn: () => ixDelCol(colId) },
  ]);
}
function ixMoveCol(colId, dlt) {
  const d = ixData(); const i = d.cols.findIndex((x) => x.id === colId); const j = i + dlt;
  if (i < 0 || j < 0 || j >= d.cols.length) return;
  [d.cols[i], d.cols[j]] = [d.cols[j], d.cols[i]];
  ixPut(d); ixPaint();
}
async function ixDelCol(colId) {
  const d = ixData(); const c = d.cols.find((x) => x.id === colId);
  if (!c) return;
  const used = Object.values(d.v).filter((u) => u[colId]).length;
  const ok = await ask({ title: `¿Borrar la columna «${c.n}»?`, text: used ? `Tiene datos en ${used === 1 ? '1 planilla' : `${used} planillas`}. Las planillas no se tocan.` : 'Está vacía. Las planillas no se tocan.', ok: 'Borrar', danger: true });
  if (!ok) return;
  const prev = JSON.parse(JSON.stringify(d));
  d.cols = d.cols.filter((x) => x.id !== colId);
  for (const u of Object.values(d.v)) delete u[colId];
  if (ixSort && ixSort.k === `u:${colId}`) ixSort = null;
  ixPut(d); ixPaint();
  snack(`Columna «${c.n}» borrada`, 'Deshacer', () => { ixPut(prev); ixPaint(); });
}
// Planilla común con el índice: para editarlo, filtrarlo o exportarlo como cualquier otra (no se actualiza sola)
async function ixToSheet() {
  await ixLoad();
  const d = ixData();
  const rows = ordenar(ixFiles.map((f) => [f.id, { c: f.created }])).map((x) => ixFiles.find((f) => f.id === x[0]));
  const head = [IX_SYS.num, IX_SYS.name, IX_SYS.hojas, IX_SYS.created, IX_SYS.updated, IX_SYS.loc, IX_SYS.oc, ...d.cols.map((c) => c.n)];
  const now = Date.now();
  const f = blankFile(`Índice de planillas ${fechaHora(now).slice(0, 10)}`);
  head.forEach((t, c) => { f.cells[ref(0, c)] = t; f.styles[ref(0, c)] = { b: 1 }; });
  rows.forEach((r, i) => {
    const u = d.v[r.id] || {};
    const vals = [String(i + 1), r.name, r.nh > 1 ? `${r.nh} Hojas` : '', fechaHora(r.created), fechaHora(r.updated), r.loc, ocIs(r.id) ? 'Oculta' : '–', ...d.cols.map((c) => u[c.id] || '')];
    vals.forEach((v, c) => { if (v !== '') f.cells[ref(i + 1, c)] = v; });
  });
  f.rows = Math.max(f.rows, rows.length + 5); f.cols = Math.max(f.cols, head.length + 1);
  f.colW = { 1: 160, 3: 130, 4: 130, 5: 150 };
  f.view = 'reporte';
  await addFile(f);
  closeIndice(false);
  await openFile(f);
  snack('Planilla creada con el índice (es una copia: no se actualiza sola)');
}
function ixMenu() {
  showMenu('Índice de planillas', [
    { label: 'Agregar una columna…', fn: ixAddCol },
    '-',
    { label: 'Ordenar las pestañas por nombre (A → Z)', fn: () => ixSortTabs('name') },
    { label: 'Ordenar las pestañas por creación (la más vieja primero)', fn: () => ixSortTabs('created') },
    { label: 'Ordenar las pestañas por modificación (la más nueva primero)', fn: () => ixSortTabs('updated', -1) },
    '-',
    { label: 'Crear una planilla con el índice (copia editable)', fn: ixToSheet },
    { label: 'Ocultar el índice', fn: () => { prefSet(IX_SHOW_KEY, false); closeIndice(); paintFileBar(); snack('Índice oculto (se vuelve a mostrar en ⋮ → Configuración…)'); } },
    { label: 'Cerrar el índice', fn: () => closeIndice() },
  ]);
}
$('ix-more').addEventListener('click', ixMenu);
$('ix-q').addEventListener('input', () => ixPaint());
$('ix-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ix-q').blur(); } });
$('ix-orden').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'usar') ixUseOrder(); else { ixSort = null; ixPaint(); } });
// Arrastrar filas por ⠿ (con mouse o con el dedo, sin esperar: el ⠿ no desliza la tabla)
(() => {
  let dr = null; // { tr, id, y, to, rows }
  const tb = () => $('ix-table').tBodies[0];
  function mark(y) {
    const rows = [...tb().rows];
    let ins = rows.length;
    for (let i = 0; i < rows.length; i++) { const r = rows[i].getBoundingClientRect(); if (y < r.top + r.height / 2) { ins = i; break; } }
    rows.forEach((r) => r.classList.remove('ins-a', 'ins-d'));
    const from = rows.indexOf(dr.tr);
    const to = ins > from ? ins - 1 : ins;
    dr.to = to;
    if (to !== from) { if (ins < rows.length) rows[ins].classList.add('ins-a'); else rows[rows.length - 1].classList.add('ins-d'); }
    const sc = $('ix-scroll'); const R = sc.getBoundingClientRect();
    if (y < R.top + 40) sc.scrollTop -= 12; else if (y > R.bottom - 30) sc.scrollTop += 12;
  }
  function finish(ok) {
    if (!dr) return;
    const d = dr; dr = null;
    [...tb().rows].forEach((r) => r.classList.remove('ins-a', 'ins-d', 'alzada'));
    document.body.classList.remove('tab-drag');
    if (!ok) return;
    const ids = [...tb().rows].map((r) => r.dataset.id);
    const from = ids.indexOf(d.id);
    if (d.to == null || d.to === from) return;
    ids.splice(from, 1); ids.splice(d.to, 0, d.id);
    const f = ixFiles.find((x) => x.id === d.id);
    ordenAplicar(ids, `«${f ? f.name : ''}» movida`);
  }
  ixEl.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('td.ix-h');
    if (!h || h.classList.contains('off') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const tr = h.closest('tr');
    dr = { tr, id: tr.dataset.id, to: null };
    tr.classList.add('alzada'); document.body.classList.add('tab-drag');
    try { h.setPointerCapture(e.pointerId); } catch { /* nada */ }
  });
  ixEl.addEventListener('pointermove', (e) => { if (dr) { e.preventDefault(); mark(e.clientY); } });
  ixEl.addEventListener('pointerup', () => finish(true));
  ixEl.addEventListener('pointercancel', () => finish(false));
})();

async function start() {
  try { await recoverPending(); } catch { /* sin copia pendiente */ }
  let files = [];
  try { files = await listFiles(); } catch { files = []; }
  let last = null;
  try { last = localStorage.getItem(LAST_KEY); legacyView = localStorage.getItem(VIEW_KEY) === 'ficha' ? 'ficha' : 'tabla'; } catch { /* nada */ }
  fileBarInit(files); // tira de planillas (v0.0.34)
  let f = files.find((x) => x.id === last) || files.find((x) => !ceIs(x.id)) || files[0]; // v0.3.5: no una cerrada
  if (!f) f = await firstFile();
  await openFile(f);
  started = true;
  handleLink();
}
// ---------- Nube (v0.0.10): lo que nube.js le pide a la app ----------
async function reloadOpen() {
  const f = await getFile(sheet.id);
  if (!f) return;
  const top = wrap.scrollTop; const left = wrap.scrollLeft;
  const ha = sheet.ha; const v = sheet.view; const hn = (hojasOf(sheet).find((h) => h.id === ha) || {}).n;
  histRecord(); // lo propio todavía sin registrar, antes de tomar lo que llegó
  const w = normalize(f, ha);
  if (w.ha !== ha) {
    // La hoja que se veía se borró en otro dispositivo (v0.0.27): se pasa a la primera
    sheet = w; setHojaPref(); enterSheet();
    snack(`La hoja «${hn || ''}» se borró en otro dispositivo o por otra persona`);
    return true; // ya avisó
  }
  w.view = v;
  sheet = w;
  histReset();
  applyRO();
  refresh();
  paintHojas();
  wrap.scrollTop = top; wrap.scrollLeft = left;
}
async function openOther(msg) {
  clearTimeout(saveTimer); dirty = false;
  await saving;
  const rest = await listFiles();
  const next = rest.find((x) => !ceIs(x.id)) || blankFile(nextName(rest)); // v0.3.5: no una cerrada
  if (!rest.includes(next)) await addFile(next);
  sheet = null;
  await openFile(next);
  if (msg) snack(msg);
}
const filesOpen = () => !$('files').hidden;
const nubeHooks = {
  flush: async () => { commit('soft'); await flushNow(); },
  askUpload: async (n) => {
    // Espera a que no haya otro diálogo abierto (por ejemplo, el de «Iniciar sesión» o «Mi cuenta»)
    for (let i = 0; i < 2; i++) { while (!$('dialog').hidden) await new Promise((r) => setTimeout(r, 400)); await new Promise((r) => setTimeout(r, 700)); }
    const ok = await ask({
      title: 'Subir a tu cuenta',
      text: `${n === 1 ? 'Tenés 1 planilla guardada' : `Tenés ${n} planillas guardadas`} solo en este dispositivo. ¿${n === 1 ? 'Subirla' : 'Subirlas'} a tu cuenta, para verlas en todos tus dispositivos? Si no, quedan acá y podés subirlas después, de a una, desde Mis planillas (⋮ → Subir a mi cuenta).`,
      ok: n === 1 ? 'Subirla' : 'Subirlas', cancel: 'Ahora no',
    });
    return !!ok;
  },
  // quiet (v0.0.14): solo se vuelve a dibujar (lo de acá se fusionó con lo que había llegado), sin aviso
  remoteChanged: async (id, isNew, by, quiet) => {
    if (isNew) granted(id);
    if (sheet && sheet.id === id) { const told = await reloadOpen(); if (!quiet && !told) snack(`"${sheet.name}" se actualizó con cambios ${by ? `de ${by}` : 'de otro dispositivo'}`); }
    if (id === openWhenArrives) {
      openWhenArrives = null;
      const f = await getFile(id);
      if (f) { hideFiles(); closeMenu(); await openFile(f); snack(`Abierta: "${f.name}" (compartida con vos)`); }
    }
    if (filesOpen()) await renderFiles();
  },
  remoteDeleted: async (id, why) => {
    const msg = why && why.unshared
      ? `"${why.name}" ya no está compartida con vos${why.copy ? `: tus cambios sin subir quedaron en "${why.copy}"` : ''}`
      : sheet && sheet.id === id ? `"${sheet.name}" se borró en otro dispositivo` : '';
    if (sheet && sheet.id === id) await openOther(msg);
    else if (why && why.unshared) snack(msg);
    if (filesOpen()) await renderFiles();
  },
  shared: (id) => {
    if (sheet && sheet.id === id) { applyRO(); if (view === 'ficha') renderFicha(); }
    if (filesOpen()) renderFiles();
    if (shareOpen === id) drawShare();
  },
  invites: (list) => paintInvites(list),
  requests: (list) => paintRequests(list),
  ready: () => handleLink(),
  removedMany: async (ids) => {
    if (sheet && ids.includes(sheet.id)) await openOther();
    if (filesOpen()) await renderFiles();
  },
  conflict: (name, copy) => snack(`"${name}" cambió también en otro dispositivo: lo de acá quedó en "${copy}"`),
  error: (text) => snack(text),
  status: () => { if (filesOpen()) renderFiles(); if (sheet) applyRO(); },
};

// ---------- Compartir (Etapa 2b-2a, v0.0.11) ----------
// Banda arriba de la planilla abierta si está compartida: de quién es y qué permiso tengo (tocar = Personas con acceso).
function applyRO() {
  const ro = isRO();
  document.body.classList.toggle('ro', ro);
  formula.readOnly = ro;
  if (ro && editing) cancel();
  const b = $('share-banner');
  const sh = sheet && nubeInfo()?.shared.get(sheet.id);
  b.hidden = !sh;
  b.classList.toggle('ro', ro);
  if (!sh) return;
  b.innerHTML = sh.role === 'owner'
    ? `👥 Compartida con <b>${personas(sh.n - 1)}</b> · tocá para ver quiénes`
    : `👥 De <b>${esc(sh.ownerName || 'otra persona')}</b> · ${sh.role === 'view' ? '<b>Solo podés ver</b>' : 'Podés editar'}`;
}
$('share-banner').addEventListener('click', () => { if (sheet) showShare(sheet.id); });

// ---------- Hojas de Google en vivo (paso 22a, v0.0.32) ----------
// gsheets.js (cargado al usarlo) lee y escribe celda por celda con la API de Google Sheets y consulta cada 8 s
// mientras la hoja está abierta. Acá: abrirla desde Mis planillas, la banda de arriba y lo que el módulo le pide a la app.
function gsLoad() {
  if (!gsLoading) gsLoading = import('./gsheets.js').then((m) => { m.initGoogleSheets(gsHooks); gs = m; return m; }).catch((e) => { gsLoading = null; throw e; });
  return gsLoading;
}
const gsHooks = {
  // Sin cerrar la celda que se está escribiendo (commit): solo se guarda lo que ya está
  flush: async () => { await flushNow(); },
  // Celdas que se están escribiendo (en la Grilla o en un campo de la Ficha): lo de Google para esas, en la próxima vuelta
  busy: () => {
    const k = [];
    if (editing) k.push(ref(sel.r, sel.c));
    const fc = view === 'ficha' ? focusedField() : null;
    if (fc != null) k.push(ref(rec, fc));
    return k;
  },
  reload: async (id, n) => {
    if (sheet && sheet.id === id) {
      await reloadOpen();
      if (n) snack(n === 1 ? 'Llegó 1 cambio de la hoja de Google' : `Llegaron ${n} cambios de la hoja de Google`);
    }
    if (filesOpen()) await renderFiles();
  },
  status: (id) => { if (sheet && sheet.id === id) paintG(); },
};
// Insertar/borrar ya hecho en la planilla: cuando quedó guardada, la base de Google se corre igual y se manda (v0.0.33)
function gStruct(id, op) {
  flushNow().then(() => { if (gs) gs.structural(id, op); }, () => { if (gs) gs.holdOff(id); });
}
const gUrl = (g) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(g.id)}/edit${g.sid != null ? `#gid=${g.sid}` : ''}`;
function gWatch() {
  if (sheet && sheet.g) {
    gsLoad().then((G) => { G.watch(sheet && sheet.g ? sheet.id : null); G.preload(); paintG(); }).catch(() => snack('No se pudo cargar lo de Google (¿sin conexión?)'));
  } else if (gs) gs.watch(null);
  paintG();
}
const G_TXT = { idle: 'conectando…', sync: 'actualizando…', ok: 'al día', offline: 'sin conexión: lo escrito se manda al volver', auth: 'tocá para reconectar con Google' };
function paintG() {
  const b = $('g-banner');
  const on = !!(sheet && sheet.g);
  b.hidden = !on;
  if (!on) return;
  const st = gs ? gs.status() : { st: 'idle', msg: '' };
  b.classList.toggle('warn', st.st === 'auth' || st.st === 'error' || st.st === 'offline');
  b.innerHTML = `<b>Hoja de Google</b> · ${esc(sheet.g.tab || '')} · ${esc(st.st === 'error' ? st.msg : G_TXT[st.st] || '')}`;
}
function gErr(e) {
  if (e && e.cancel) return;
  console.warn('Planillas (Google Sheets)', e);
  snack(e && e.popup ? 'El navegador bloqueó la ventana de Google: permití ventanas emergentes para este sitio y probá de nuevo' : `Google: ${e && e.message ? e.message : e}`);
}
async function gReconnect() {
  let G;
  try { G = await gsLoad(); } catch { snack('No se pudo cargar lo de Google (¿sin conexión?)'); return; }
  try { await G.connect(); } catch (e) { gErr(e); return; }
  snack('Conectado con Google');
  G.syncNow();
}
$('g-banner').addEventListener('click', () => {
  if (!sheet || !sheet.g) return;
  const st = gs ? gs.status().st : 'idle';
  if (st === 'auth') { gReconnect(); return; }
  showMenu(sheet.name, [
    { label: 'Actualizar ahora', fn: () => { if (gs) gs.syncNow(); } },
    { label: 'Reconectar con Google', fn: gReconnect },
    { label: 'Abrir en Google Sheets', fn: () => window.open(gUrl(sheet.g), '_blank') },
  ]);
});
// Mis planillas → «Abrir hoja de Google…»: permiso, selector de Google y la hoja queda como planilla de la lista
async function openGoogleSheet() {
  let G;
  try { G = await gsLoad(); } catch { snack('No se pudo cargar lo de Google (¿sin conexión?)'); return; }
  let picked;
  try { picked = await G.pick(); } catch (e) { gErr(e); return; }
  if (!picked) return;
  const files = await listFiles();
  const old = files.find((x) => x.g && x.g.id === picked.id);
  if (old) { hideFiles(); if (!sheet || sheet.id !== old.id) await openFile(await getFile(old.id) || old); snack(`Ya estaba en la lista: "${old.name}"`); return; }
  snack('Leyendo la hoja de Google…');
  const id = newId();
  let d;
  try { d = await G.fetchNew(picked.id, id); } catch (e) { gErr(e); return; }
  const now = Date.now();
  const f = { id, name: d.name || picked.name || 'Hoja de Google', created: now, updated: now, rows: Math.max(d.rows, MIN_ROWS), cols: Math.max(d.cols, MIN_COLS), cells: d.cells, styles: d.styles || {}, colW: d.colW || {}, rowH: d.rowH || {}, view: 'tabla', g: d.g };
  if (d.merges && d.merges.length) f.merges = d.merges;
  await putFile(f, true); // no va a la nube propia
  hideFiles();
  await openFile(f);
  snack(d.tabs > 1 ? `Abierta: "${f.name}" (por ahora, solo su primera pestaña: «${d.g.tab}»)` : `Abierta: "${f.name}"`);
}
$('files-google').addEventListener('click', openGoogleSheet);
// En la web, la ventana de Google tiene que salir enseguida después del toque: se carga ya al apoyar el dedo
$('files-google').addEventListener('pointerdown', () => { if (!isNative) gsLoad().then((G) => G.preload()).catch(() => {}); });
function gFileMenu(f) {
  showMenu(f.name, [
    { label: 'Abrir', fn: async () => { hideFiles(); if (!sheet || f.id !== sheet.id) await openFile(await getFile(f.id) || f); } },
    ocItem(f), // v0.2.3
    ceItem(f), // v0.3.5
    { label: 'Abrir en Google Sheets', fn: () => window.open(gUrl(f.g), '_blank') },
    { label: 'Renombrar (solo en la app)', fn: () => renameFile(f) },
    { label: 'Duplicar (copia común de la app)', fn: () => duplicateFile(f) },
    '-',
    ...EXPORTS.map((x) => ({ label: x.label, fn: () => exportFile(f, x.kind) })),
    '-',
    { label: 'Quitar de la lista', fn: () => removeGFile(f), danger: true },
  ]);
}
async function removeGFile(f, after = null) {
  const ok = await ask({ title: `¿Quitar "${f.name}"?`, text: 'Deja de estar en Mis planillas de este dispositivo. La hoja sigue igual en Google Drive (para volver: «Abrir hoja de Google…»). Lo escrito que todavía no se mandó a Google se pierde.', ok: 'Quitar', danger: true });
  if (!ok) { if (after) await after(); return; }
  const open = sheet && f.id === sheet.id;
  if (open) { clearTimeout(saveTimer); dirty = false; await saving; if (gs) gs.watch(null); }
  await deleteFile(f.id, true);
  try { localStorage.removeItem(`planillas-g-${f.id}`); } catch { /* nada */ }
  if (open) await openOther();
  ceSet(ceGet().filter((x) => x !== f.id));
  await (after || showFiles)();
  snack(`"${f.name}" quitada de la lista (sigue en Google Drive)`);
}


// Invitaciones para mí: banda arriba, ⋮ → Invitaciones y Mis planillas
let invitesNow = [];
let openWhenArrives = null; // planilla recién aceptada: se abre cuando llega de la nube
function paintInvites(list) {
  invitesNow = list || [];
  const b = $('invites-banner');
  b.hidden = !invitesNow.length;
  if (invitesNow.length) {
    const i = invitesNow[0];
    $('invites-text').textContent = invitesNow.length === 1
      ? `${i.fromName || i.fromEmail} te compartió «${i.sheetName || 'una planilla'}»`
      : `Tenés ${invitesNow.length} planillas compartidas para aceptar`;
  }
  if (filesOpen()) renderFiles();
  if (!$('dialog').hidden && invitesOpen) drawInvites();
}
$('invites-action').addEventListener('click', showInvites);

let invitesOpen = false;
function showInvites() {
  if (dialogDone) closeDialog();
  invitesOpen = true;
  openDialog('Compartidas con vos', '<div id="inv-body"></div>', [{ label: 'Cerrar', value: null }]);
  dialogDone = () => { invitesOpen = false; };
  drawInvites();
}
function drawInvites() {
  const body = $('inv-body');
  if (!body) return;
  const info = nubeInfo();
  if (info && !info.verified) {
    body.innerHTML = '<p>Para ver las planillas que te compartan, primero verificá tu correo (botón de cuenta, arriba → «Ya lo verifiqué»).</p>';
    return;
  }
  body.innerHTML = invitesNow.length ? `<div class="sh-list">${invitesNow.map((i) => `
    <div class="sh-row">
      <span class="avatar">${esc((i.fromName || i.fromEmail || '?')[0].toUpperCase())}</span>
      <div class="sh-txt"><b>${esc(i.sheetName || 'Planilla')}</b><small>${esc(i.fromName || '')}${i.fromEmail ? ` (${esc(i.fromEmail)})` : ''} · ${ROLE_TXT[i.role] || ''}</small></div>
      <button class="text-btn" type="button" data-no="${esc(i.id)}">Rechazar</button>
      <button class="cta-btn" type="button" data-si="${esc(i.id)}">Aceptar</button>
    </div>`).join('')}</div>` : '<p>No hay invitaciones pendientes.</p>';
  const N = nubeMod();
  body.querySelectorAll('[data-si]').forEach((b) => b.addEventListener('click', async () => {
    const inv = invitesNow.find((x) => x.id === b.dataset.si);
    if (!inv || !N) return;
    b.disabled = true;
    try {
      await N.acceptInvite(inv);
      openWhenArrives = inv.sheetId;
      invitesNow = invitesNow.filter((x) => x.id !== inv.id);
      closeDialog();
      snack(`"${inv.sheetName || 'Planilla'}" se agrega a «Compartidas conmigo»…`);
    } catch (e) {
      b.disabled = false;
      snack(shareErr(e, 'aceptar'));
    }
  }));
  body.querySelectorAll('[data-no]').forEach((b) => b.addEventListener('click', async () => {
    const inv = invitesNow.find((x) => x.id === b.dataset.no);
    if (!inv || !N) return;
    try { await N.declineInvite(inv); invitesNow = invitesNow.filter((x) => x.id !== inv.id); drawInvites(); snack('Invitación rechazada'); } catch (e) { snack(shareErr(e, 'rechazar')); }
  }));
}
function shareErr(e, what) {
  const c = e?.code || '';
  if (c === 'unavailable') return `Sin conexión: no se pudo ${what}. Probá cuando tengas internet.`;
  if (c === 'gone') return 'Esa planilla ya no existe (la borró el dueño).';
  if (c === 'permission-denied') return `La nube no dejó ${what}. ¿Están pegadas en Firebase las reglas nuevas de Planillas (v0.0.12)?`;
  return `No se pudo ${what} (${c || e?.message || 'error'})`;
}

// Hoja «Compartir» / «Personas con acceso»
let shareOpen = null;
let sharePending = [];
let shareUnsub = null;
function stopShareWatch() { if (shareUnsub) { try { shareUnsub(); } catch { /* nada */ } } shareUnsub = null; shareOpen = null; sharePending = []; }
function showShare(id) {
  const N = nubeMod();
  if (dialogDone) closeDialog();
  stopShareWatch();
  if (!N || !N.role(id)) {
    const user = cuentaUser();
    openDialog('Compartir', user
      ? '<p>Para compartirla, primero tiene que estar en tu cuenta: Mis planillas → ⋮ → <b>Subir a mi cuenta</b>.</p>'
      : '<p>Para compartir planillas hace falta iniciar sesión (botón de persona, arriba). Sin cuenta, las planillas quedan solo en este dispositivo.</p>',
    user ? [{ label: 'Cerrar', value: null }] : [{ label: 'Cerrar', value: null }, { label: 'Iniciar sesión', value: 'login' }]);
    dialogDone = (v) => { if (v === 'login') openAccount(); };
    return;
  }
  shareOpen = id;
  const owner = N.role(id) === 'owner';
  openDialog(owner ? 'Compartir' : 'Personas con acceso', '<div id="sh-body"></div>', [{ label: 'Cerrar', value: null }]);
  dialogDone = () => stopShareWatch();
  if (owner) shareUnsub = N.watchSheetInvites(id, (list) => { sharePending = list; if (shareOpen === id) drawShare(); });
  drawShare();
}
function drawShare() {
  const N = nubeMod();
  const id = shareOpen;
  const body = $('sh-body');
  if (!N || !id || !body) return;
  const x = N.shareInfo(id);
  if (!x) { closeDialog(); return; }
  const name = (showFiles.list || []).find((f) => f.id === id)?.name || (sheet && sheet.id === id ? sheet.name : '');
  const owner = x.role === 'owner';
  const keepMail = body.querySelector('#sh-mail')?.value || '';
  const keepRole = body.querySelector('#sh-role')?.value || 'edit';
  if (owner && !x.uploaded) {
    body.innerHTML = `<p><b>${esc(name)}</b> todavía no terminó de subirse a tu cuenta${nubeInfo()?.offline ? ' (sin conexión)' : ''}. Probá de nuevo en unos segundos.</p>`;
    return;
  }
  const rows = x.people.map((p) => `
    <div class="sh-row">
      <span class="avatar">${esc((p.name || p.email || '?')[0].toUpperCase())}</span>
      <div class="sh-txt"><b>${esc(p.me ? `${p.name || 'Vos'} (vos)` : (p.name || p.email || 'Persona'))}</b><small>${esc(p.email || '')}</small></div>
      ${owner && p.role !== 'owner'
        ? `<select data-rol="${esc(p.uid)}" aria-label="Permiso de ${esc(p.name || p.email)}"><option value="edit"${p.role === 'edit' ? ' selected' : ''}>Puede editar</option><option value="view"${p.role === 'view' ? ' selected' : ''}>Solo puede ver</option></select>
           <button class="sh-x" type="button" data-quitar="${esc(p.uid)}" aria-label="Quitar el acceso de ${esc(p.name || p.email)}">✕</button>`
        : `<small>${ROLE_TXT[p.role]}</small>`}
    </div>`).join('') + (owner ? sharePending.map((p) => `
    <div class="sh-row pend">
      <span class="avatar">✉</span>
      <div class="sh-txt"><b>${esc(p.email)}</b><small>Invitación sin aceptar · ${ROLE_TXT[p.role]}</small></div>
      <button class="sh-x" type="button" data-cancelar="${esc(p.id)}" aria-label="Cancelar la invitación a ${esc(p.email)}">✕</button>
    </div>`).join('') : '');
  const reqs = owner ? requestsNow.filter((q) => q.sheetId === id) : [];
  const link = N.linkFor(id);
  const linkHtml = link ? `
    <div class="sh-link">
      <button class="text-btn" id="sh-copy" type="button">🔗 Copiar link</button>${canShareText() ? '<button class="text-btn" id="sh-send" type="button">Enviar link…</button>' : ''}
    </div>
    <p class="dialog-sub">${owner ? 'Quien abra el link con su cuenta y no tenga acceso te lo puede pedir (lo ves acá y en una banda arriba).' : 'Quien abra el link y no tenga acceso se lo puede pedir al dueño.'}</p>` : '';
  body.innerHTML = `<p class="dialog-sub"><b>${esc(name)}</b></p>${reqs.length ? `<p class="sh-head">Pedidos de acceso</p><div class="sh-list">${reqRowsHtml(reqs, false)}</div><p class="sh-head">Con acceso</p>` : ''}<div class="sh-list">${rows}</div>${linkHtml}${owner ? `
    <div class="sh-form">
      <input class="dialog-input" id="sh-mail" type="email" placeholder="Correo de la persona" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="email" value="${esc(keepMail)}">
      <select id="sh-role" aria-label="Permiso"><option value="edit"${keepRole === 'edit' ? ' selected' : ''}>Puede editar</option><option value="view"${keepRole === 'view' ? ' selected' : ''}>Solo puede ver</option></select>
      <button class="cta-btn" id="sh-go" type="button">Invitar</button>
    </div>
    <p class="dialog-sub">La persona la ve al abrir Planillas con esa cuenta (la misma de ANote...), con el correo verificado: avisale para que acepte la invitación. Si cambian la misma planilla a la vez, lo del que llega segundo queda en una copia (hasta que llegue la edición conjunta por celda).</p>`
    : `<p class="dialog-sub">Tu permiso: <b>${ROLE_TXT[x.role]}</b>. Solo el dueño invita o cambia permisos. ${x.role === 'view' ? 'Podés copiarla con ⋮ → Duplicar (queda una copia tuya).' : ''}</p>
    <div class="cta-acts"><button class="text-btn danger" id="sh-leave" type="button">Salir de la planilla</button></div>`}`;
  body.querySelectorAll('[data-rol]').forEach((sel2) => sel2.addEventListener('change', async () => {
    try { await N.setRole(id, sel2.dataset.rol, sel2.value); snack('Permiso cambiado'); } catch (e) { snack(shareErr(e, 'cambiar el permiso')); drawShare(); }
  }));
  body.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', async () => {
    const p = x.people.find((q) => q.uid === b.dataset.quitar);
    const who = p ? (p.name || p.email) : 'esa persona';
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = 'Quitar'; b.classList.add('danger'); snack(`Tocá «Quitar» otra vez para sacarle el acceso a ${who}`); return; }
    try { await N.removeMember(id, b.dataset.quitar); snack(`${who} ya no tiene acceso`); } catch (e) { snack(shareErr(e, 'quitar el acceso')); }
  }));
  body.querySelectorAll('[data-cancelar]').forEach((b) => b.addEventListener('click', async () => {
    try { await N.cancelInvite(b.dataset.cancelar); snack('Invitación cancelada'); } catch (e) { snack(shareErr(e, 'cancelar la invitación')); }
  }));
  const go = body.querySelector('#sh-go');
  if (go) {
    const send = async () => {
      const mail = body.querySelector('#sh-mail').value.trim().toLowerCase();
      const r = body.querySelector('#sh-role').value;
      if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail)) { snack('Escribí un correo válido'); return; }
      if (mail === x.myEmail) { snack('Ese es tu propio correo'); return; }
      if (x.people.some((p) => (p.email || '').toLowerCase() === mail)) { snack('Esa persona ya tiene acceso'); return; }
      go.disabled = true;
      try {
        await N.invite(id, mail, r);
        body.querySelector('#sh-mail').value = '';
        snack(`Invitación enviada a ${mail}. Avisale para que la acepte.`);
      } catch (e) { snack(shareErr(e, 'invitar')); }
      if (go.isConnected) go.disabled = false;
    };
    go.addEventListener('click', send);
    body.querySelector('#sh-mail').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  }
  wireReqRows(body, reqs, drawShare);
  const cp = body.querySelector('#sh-copy');
  if (cp) cp.addEventListener('click', async () => { snack((await clipboardWrite(link)) ? 'Link copiado' : 'No se pudo copiar el link'); });
  const sd = body.querySelector('#sh-send');
  if (sd) sd.addEventListener('click', () => shareText(name || 'Planilla', name ? `«${name}» en Planillas` : 'Planilla', link));
  const leave = body.querySelector('#sh-leave');
  if (leave) leave.addEventListener('click', async () => {
    const f = (await getFile(id)) || { id, name };
    closeDialog();
    await removeFile(f);
  });
}

// ---------- Link con pedido de acceso (Etapa 2b-2b-1, v0.0.12), como el de ANote... ----------
// El link (⋮ → Compartir → Copiar link) es https://luchorcompartidos.github.io/planillas/#/planilla/{id}?o={dueño}.
// Al abrirlo: si la tengo, se abre; si no tengo acceso, «Pedir acceso» (con la cuenta y el correo verificado); sin
// sesión, se pide iniciarla (el link queda guardado un día en `planillas-link` y sigue después del inicio de sesión).
// Pedidos que hice: `planillas-pedidos` (ids), para avisar «Te dieron acceso» cuando la planilla llega.
const LINK_KEY = 'planillas-link';
const ASKED_KEY = 'planillas-pedidos';
const lsJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsPut = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* nada */ } };
// Lee el link de un hash (`#/planilla/{id}?o=…`) y lo deja en `planillas-link`. Sin hash: el de la barra de direcciones (web).
function takeHashLink(hash) {
  const fromBar = hash == null;
  const m = /^#\/planilla\/([^?&/]+)(?:\?o=([^&]+))?/.exec((fromBar ? location.hash : hash) || '');
  if (!m) return false;
  if (fromBar) { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* nada */ } }
  let id = m[1]; let owner = m[2] || '';
  try { id = decodeURIComponent(id); owner = decodeURIComponent(owner); } catch { /* queda como vino */ }
  lsPut(LINK_KEY, { id, owner, at: Date.now() });
  return true;
}
takeHashLink();
window.addEventListener('hashchange', () => { takeHashLink(); handleLink(); });
// En el APK (App Links, v0.0.13): el link llega entero desde Android (al abrir la app o con la app abierta).
// El mismo link repetido en pocos segundos (arranque + appUrlOpen) se toma una sola vez.
let lastAppLink = { url: '', at: 0 };
onAppLink((url) => {
  if (url === lastAppLink.url && Date.now() - lastAppLink.at < 2000) return;
  lastAppLink = { url, at: Date.now() };
  const i = url.indexOf('#');
  // Sin `#/planilla/…` (por ejemplo «Continuar» de un correo de la cuenta): solo se abre la app
  if (i >= 0 && takeHashLink(url.slice(i))) handleLink();
});
let linkBusy = false;
async function handleLink() {
  const L = lsJson(LINK_KEY, null);
  if (!L || !L.id || linkBusy || !started) return;
  if (Date.now() - (L.at || 0) > 86400000) { lsPut(LINK_KEY, null); return; }
  linkBusy = true;
  try {
    const user = cuentaUser();
    const N = nubeMod();
    const local = await getFile(L.id).catch(() => null);
    if (local && (!user || (N && N.role(L.id)))) { lsPut(LINK_KEY, null); if (!sheet || sheet.id !== L.id) { hideFiles(); await openFile(local); } return; }
    if (!user) {
      let hadSession = false;
      try { hadSession = !!localStorage.getItem('planillas-cuenta'); } catch { /* nada */ }
      if (hadSession) return; // se está recuperando la sesión: sigue cuando llega la nube (ready)
      if (dialogDone) closeDialog();
      openDialog('Planilla compartida', '<p>Abriste el link de una planilla. Para verla (o pedir acceso), iniciá sesión con tu cuenta: es la misma de ANote....</p>',
        [{ label: 'Ahora no', value: null }, { label: 'Iniciar sesión', value: 'login' }]);
      dialogDone = (v) => { if (v === 'login') openAccount(); else lsPut(LINK_KEY, null); };
      return;
    }
    if (!N || !N.isReady()) return; // sigue en ready
    const st = await N.checkLink(L.id);
    if (st === 'offline') { snack('Sin conexión: el link de la planilla se abre cuando vuelva'); return; }
    lsPut(LINK_KEY, null);
    if (st === 'member') {
      const f = await getFile(L.id);
      if (f) { hideFiles(); await openFile(f); } else { openWhenArrives = L.id; snack('Abriendo la planilla…'); }
      return;
    }
    if (st === 'gone') { openDialog('Planilla compartida', '<p>Esa planilla ya no existe (la borró el dueño) o el link está incompleto.</p>'); return; }
    showNoAccess(L.id, L.owner);
  } catch (e) {
    console.warn('Link', e);
    snack(shareErr(e, 'abrir el link'));
  } finally { linkBusy = false; }
}
async function showNoAccess(id, owner) {
  const N = nubeMod();
  if (dialogDone) closeDialog();
  const info = nubeInfo();
  if (info && !info.verified) {
    openDialog('No tenés acceso a esta planilla', '<p>Para pedirle acceso al dueño, primero verificá tu correo (botón de cuenta, arriba → «Ya lo verifiqué»). Después volvé a abrir el link.</p>',
      [{ label: 'Cerrar', value: null }, { label: 'Mi cuenta', value: 'acc' }]);
    dialogDone = (v) => { if (v === 'acc') openAccount(); };
    return;
  }
  if (!owner) { openDialog('No tenés acceso a esta planilla', '<p>Pedile al dueño que te la comparta (el link está incompleto: le falta el dueño).</p>'); return; }
  const asked = lsJson(ASKED_KEY, []);
  const ok = await ask({
    title: 'No tenés acceso a esta planilla',
    text: asked.includes(id)
      ? 'Ya pediste acceso: el dueño lo ve al abrir Planillas. ¿Volver a pedirlo?'
      : 'Podés pedirle acceso al dueño. Cuando te lo dé, la planilla aparece en Mis planillas → «Compartidas conmigo».',
    ok: 'Pedir acceso',
  });
  if (!ok || !N) return;
  try {
    await N.requestAccess(id, owner);
    lsPut(ASKED_KEY, [...new Set([...asked, id])].slice(-50));
    snack('Pedido enviado. Te avisamos cuando te den acceso');
  } catch (e) {
    snack(e?.code === 'permission-denied' ? 'No se pudo pedir acceso: la planilla no existe o el link está incompleto' : shareErr(e, 'pedir acceso'));
  }
}
// Me dieron acceso a una planilla que pedí
function granted(id) {
  const asked = lsJson(ASKED_KEY, []);
  if (!asked.includes(id)) return;
  lsPut(ASKED_KEY, asked.filter((x) => x !== id));
  if (openWhenArrives === id) return;
  getFile(id).then((f) => {
    if (f) snack(`Te dieron acceso a "${f.name}"`, 'Abrir', async () => { hideFiles(); await openFile(f); });
  }).catch(() => {});
}

// Pedidos de acceso a mis planillas: banda arriba, ⋮ → Pedidos de acceso y la hoja «Compartir» de cada una
let requestsNow = [];
let requestsOpen = false;
const reqSheetName = (sid) => (showFiles.list || []).find((f) => f.id === sid)?.name || (sheet && sheet.id === sid ? sheet.name : '') || 'una planilla';
function paintRequests(list) {
  requestsNow = list || [];
  const b = $('requests-banner');
  b.hidden = !requestsNow.length;
  if (requestsNow.length) {
    const r = requestsNow[0];
    $('requests-text').textContent = requestsNow.length === 1
      ? `${r.name || r.email} pidió acceso a «${reqSheetName(r.sheetId)}»`
      : `${requestsNow.length} pedidos de acceso a tus planillas`;
  }
  if (!$('dialog').hidden && requestsOpen) drawRequests();
  if (!$('dialog').hidden && shareOpen) drawShare();
}
$('requests-action').addEventListener('click', () => showRequests());
function reqRowsHtml(list, withSheet) {
  return list.map((r) => `
    <div class="sh-row req">
      <span class="avatar">${esc((r.name || r.email || '?')[0].toUpperCase())}</span>
      <div class="sh-txt"><b>${esc(r.name || r.email)}</b><small>${esc(r.email || '')}${withSheet ? ` · «${esc(reqSheetName(r.sheetId))}»` : ''}</small></div>
      <div class="req-acts">
        <select data-req-rol="${esc(r.id)}" aria-label="Permiso para ${esc(r.name || r.email)}"><option value="edit">Puede editar</option><option value="view">Solo puede ver</option></select>
        <button class="text-btn" type="button" data-req-no="${esc(r.id)}">Rechazar</button>
        <button class="cta-btn" type="button" data-req-si="${esc(r.id)}">Dar acceso</button>
      </div>
    </div>`).join('');
}
function wireReqRows(body, list, redraw) {
  const N = nubeMod();
  body.querySelectorAll('[data-req-si]').forEach((b) => b.addEventListener('click', async () => {
    const r = list.find((x) => x.id === b.dataset.reqSi);
    if (!r || !N) return;
    const rol = body.querySelector(`[data-req-rol="${CSS.escape(r.id)}"]`).value;
    b.disabled = true;
    try {
      await N.approveRequest(r, rol);
      requestsNow = requestsNow.filter((x) => x.id !== r.id);
      paintRequests(requestsNow);
      snack(`Acceso dado a ${r.name || r.email} (${ROLE_TXT[rol].toLowerCase()})`);
      redraw();
    } catch (e) { b.disabled = false; snack(shareErr(e, 'dar acceso')); }
  }));
  body.querySelectorAll('[data-req-no]').forEach((b) => b.addEventListener('click', async () => {
    const r = list.find((x) => x.id === b.dataset.reqNo);
    if (!r || !N) return;
    try {
      await N.declineRequest(r);
      requestsNow = requestsNow.filter((x) => x.id !== r.id);
      paintRequests(requestsNow);
      snack('Pedido rechazado');
      redraw();
    } catch (e) { snack(shareErr(e, 'rechazar el pedido')); }
  }));
}
function showRequests() {
  if (dialogDone) closeDialog();
  stopShareWatch();
  requestsOpen = true;
  openDialog('Pedidos de acceso', '<div id="req-body"></div>', [{ label: 'Cerrar', value: null }]);
  dialogDone = () => { requestsOpen = false; };
  drawRequests();
}
function drawRequests() {
  const body = $('req-body');
  if (!body) return;
  body.innerHTML = requestsNow.length
    ? `<div class="sh-list">${reqRowsHtml(requestsNow, true)}</div><p class="dialog-sub">Elegí el permiso de cada persona antes de «Dar acceso». La planilla le aparece en «Compartidas conmigo».</p>`
    : '<p>No hay pedidos pendientes.</p>';
  wireReqRows(body, requestsNow.slice(), drawRequests);
}

const appReady = start();
initPwa({
  snack,
  // Atajos del ícono de la app instalada (v0.0.21)
  onAction: (a) => appReady.then(() => {
    if (!$('dialog').hidden) return;
    closeMenu();
    if (a === 'nueva') newSheetAsk(); else if (a === 'planillas') showFiles();
  }),
});
initCuenta({ $, esc, openDialog, closeDialog, snack, hideSnack, nube: nubeHooks });
checkUpdate({ force: true });
if (!isNative && 'serviceWorker' in navigator && location.protocol === 'https:') {
  // v0.3.0: sw.js?v=<versión>: cada Release cambia la URL y el service worker se reinstala solo
  navigator.serviceWorker.register(`./sw.js?v=${encodeURIComponent(APP_VERSION)}`, { updateViaCache: 'none' }).catch(() => {});
}
