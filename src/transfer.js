// Importar y exportar planillas: Excel (.xlsx, con ExcelJS) y CSV.
// No depende de Android: entregar el archivo (descargar o compartir/guardar) está en native.js.
// Archivo = { id, name, created, updated, rows, cols,
//   cells:  { "A1": "texto" },                 lo que se ve (números con punto o coma, fechas dd/mm/aaaa)
//   styles: { "A1": { b, i, u, s, fc, bg, fn, fs, ha, va, wr, bd: { t, r, b, l: { st, c } }, nf } },
//   colW:   { 0: ancho en caracteres de Excel },  rowH: { 0: alto en puntos },
//   frz:    { r, c } filas y columnas inmovilizadas (v0.0.15; se lee y se escribe en views de la hoja),
//   tipos:  { "2": { t, o } } tipo de cada columna para la Ficha (v0.0.24; va y viene como «validación de datos»:
//           lista y Sí/No = lista desplegable, número = decimal, fecha = fecha; ver validationsOf / readTipos),
//   merges: ['A1:C1', …] celdas combinadas (v0.0.25; el valor queda en la de arriba a la izquierda, las tapadas
//           guardan solo su formato, por ejemplo los bordes del contorno) }
import { parseRef, ref, toNumber, toDate, colName, parseRange, rangeName } from './refs.js';
import { translateFormula, isFormula, makeBook, exportResult, valueText, autoNf, dateLook } from './formulas.js';
import { hojasData, checkName, nextName as nextHojaName, NAME0 } from './hojas.js';
import { isDateNf, formatNumber } from './formato.js';
import { runsToChars, charsToRuns } from './texto-rico.js';
import { cfToExcel, cfFromExcel, cfRangeXlsx, cfRanges } from './condicional.js';

export { toNumber, toDate };

export const MAX_ROWS = 10000;
export const MAX_COLS = 702; // hasta la columna ZZ (como el cuadro de nombre)

// ExcelJS pesa ~1 MB: se carga recién al importar o exportar un .xlsx
async function loadExcel() {
  const mod = await import('exceljs');
  return mod.default || mod;
}

/* ---------- Números y fechas ---------- */
const numStr = (n) => String(Number(n.toPrecision(15)));
const pad = (n) => String(n).padStart(2, '0');
function fmtDate(d) {
  const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${d.getUTCSeconds() ? `:${pad(d.getUTCSeconds())}` : ''}`;
  if (d.getUTCFullYear() < 1900) return time; // solo hora (Excel la guarda como 30/12/1899)
  const day = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return d.getUTCHours() || d.getUTCMinutes() || d.getUTCSeconds() ? `${day} ${time}` : day;
}
const isPctFormat = (nf) => !!nf && /%/.test(nf.replace(/"[^"]*"|\\./g, ''));

/* ---------- Colores de Excel (rgb, tema e índice viejo) ---------- */
const THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];
const INDEXED = ('000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF '
  + '800000 008000 000080 808000 800080 008080 C0C0C0 808080 9999FF 993366 FFFFCC CCFFFF 660066 FF8080 0066CC CCCCFF '
  + '000080 FF00FF FFFF00 00FFFF 800080 800000 008080 0000FF 00CCFF CCFFFF CCFFCC FFFF99 99CCFF FF99CC CC99FF FFCC99 '
  + '3366FF 33CCCC 99CC00 FFCC00 FF9900 FF6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333').split(' ');

function tint(hex, t) {
  if (!t) return hex;
  let [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  let h = 0; let s = 0; let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  l = t < 0 ? l * (1 + t) : l * (1 - t) + t;
  const f = (p, q, x) => { if (x < 0) x += 1; if (x > 1) x -= 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < 1 / 2 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; };
  if (s === 0) { r = g = b = l; } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s; const p = 2 * l - q;
    r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3);
  }
  return [r, g, b].map((x) => pad(Math.round(x * 255).toString(16)).toUpperCase()).join('');
}
function colorOf(c) {
  if (!c) return null;
  let hex = null;
  if (typeof c.argb === 'string' && /^[0-9a-f]{6,8}$/i.test(c.argb)) hex = c.argb.slice(-6).toUpperCase();
  else if (c.theme != null && THEME[c.theme]) hex = THEME[c.theme];
  else if (c.indexed != null && INDEXED[c.indexed]) hex = INDEXED[c.indexed];
  if (!hex) return null;
  return `#${tint(hex, c.tint || 0)}`;
}
const argb = (hex) => ({ argb: `FF${hex.replace('#', '').toUpperCase()}` });

/* ---------- Estilo de una celda ---------- */
const SIDES = { t: 'top', r: 'right', b: 'bottom', l: 'left' };

function readStyle(cell, def, lost) {
  const st = {};
  const f = cell.font || {};
  if (f.bold) st.b = 1;
  if (f.italic) st.i = 1;
  if (f.underline && f.underline !== 'none') st.u = f.underline === true || f.underline === 'single' ? 1 : f.underline;
  if (f.strike) st.s = 1;
  const fc = colorOf(f.color);
  if (fc && fc !== '#000000') st.fc = fc;
  if (f.name && f.name !== def.name) st.fn = f.name;
  if (f.size && f.size !== def.size) st.fs = f.size;
  const fill = cell.fill;
  if (fill && fill.type === 'pattern' && fill.pattern && fill.pattern !== 'none') {
    const bg = colorOf(fill.fgColor) || colorOf(fill.bgColor);
    if (bg) st.bg = bg;
    if (fill.pattern !== 'solid') lost.patterns++;
  } else if (fill && fill.type === 'gradient') {
    const bg = colorOf(fill.stops?.[0]?.color);
    if (bg) st.bg = bg;
    lost.gradients++;
  }
  const a = cell.alignment || {};
  if (a.horizontal && a.horizontal !== 'general') st.ha = a.horizontal;
  if (a.vertical && a.vertical !== 'bottom') st.va = a.vertical;
  if (a.wrapText) st.wr = 1;
  if (a.textRotation || a.indent) lost.rotation++;
  const bd = {};
  for (const [k, side] of Object.entries(SIDES)) {
    const b = cell.border?.[side];
    if (b && b.style) bd[k] = { st: b.style, c: colorOf(b.color) || '#000000' };
  }
  if (Object.keys(bd).length) st.bd = bd;
  if (cell.border?.diagonal?.style && (cell.border.diagonal.up || cell.border.diagonal.down)) lost.diagonal++;
  if (cell.numFmt && cell.numFmt !== 'General') st.nf = cell.numFmt;
  return Object.keys(st).length ? st : null;
}

// Hojas del libro que se importan juntas (v0.0.28): nombre en Excel en minúsculas → nombre en la app (null = ninguna)
let readSheets = null;
function readValue(v, cell, lost) {
  if (v == null) return '';
  if (typeof v === 'number') return isPctFormat(cell.numFmt) ? `${numStr(v * 100)}%` : numStr(v);
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : fmtDate(v);
  if (typeof v === 'object') {
    if (v.formula != null || v.sharedFormula != null) {
      // Fórmula (v0.0.18): se traduce al castellano («=SUMA(A1:A3)»); si usa algo que la app no tiene (otra hoja,
      // una función que no está, una matriz), queda su último resultado como antes
      let en = null;
      try { en = cell.formula || v.formula || null; } catch { en = v.formula || null; }
      const es = en && v.shareType !== 'array' ? translateFormula(String(en), 'es', readSheets) : null;
      if (es) { lost.fxOk = (lost.fxOk || 0) + 1; return es; }
      lost.formulas++;
      return readValue(v.result, cell, lost);
    }
    if (v.richText) return v.richText.map((r) => r.text).join(''); // el formato de cada parte: richRuns (v0.2.1)
    if (v.hyperlink != null) { lost.links++; return typeof v.text === 'string' ? v.text : readValue(v.text, cell, lost); }
    if (v.error) return v.error;
  }
  return String(v);
}

// Partes de un texto enriquecido de Excel → tramos (solo lo que difiere del formato de la celda)
function richRuns(parts, st, n, def, lost) {
  const runs = []; let at = 0; let other = false;
  for (const fr of parts) {
    const t = String(fr.text || ''); const f = fr.font;
    if (f && t) {
      const o = {};
      const b = !!f.bold; const i = !!f.italic; const u = !!(f.underline && f.underline !== 'none'); const x = !!f.strike;
      if (b !== !!st.b) o.b = b ? 1 : 0;
      if (i !== !!st.i) o.i = i ? 1 : 0;
      if (u !== !!st.u) o.u = u ? 1 : 0;
      if (x !== !!st.s) o.s = x ? 1 : 0;
      const fc = colorOf(f.color) || '#000000';
      if (fc.toUpperCase() !== String(st.fc || '#000000').toUpperCase()) o.fc = fc;
      if ((f.name && f.name !== (st.fn || def.name)) || (f.size && f.size !== (st.fs || def.size))) other = true;
      if (Object.keys(o).length) runs.push([at, at + t.length, o]);
    }
    at += t.length;
  }
  if (other) lost.rich++;
  return charsToRuns(runsToChars(runs, n));
}

/* ---------- Importar ---------- */
function emptyLost() {
  return {
    formulas: 0, merges: 0, images: 0, charts: 0, pivots: 0, macros: 0, tables: 0, condFormats: 0, validations: 0,
    notes: 0, notesAny: 0, links: 0, rich: 0, hiddenRows: 0, hiddenCols: 0, frozen: 0, patterns: 0, gradients: 0, rotation: 0,
    diagonal: 0, truncRows: 0, truncCols: 0, sheets: 0,
  };
}

// Lo que no se pudo traer tal cual, en frases cortas para el aviso
export function lostMessages(lost) {
  const out = [];
  const add = (n, one, many) => { if (n) out.push(n === 1 ? one : many.replace('#', n)); };
  if (lost.firstOnly) out.push(`El libro tiene ${lost.sheets} hojas: se importó solo la primera («${lost.firstOnly}»).`);
  else add(lost.sheets, '', 'El libro tiene # hojas: cada una quedó como una planilla aparte.');
  add(lost.truncRows, 'Se importaron solo las primeras 10.000 filas.', 'Se importaron solo las primeras 10.000 filas.');
  add(lost.truncCols, 'Se importaron solo las columnas hasta la ZZ.', 'Se importaron solo las columnas hasta la ZZ.');
  add(lost.formulas, '1 fórmula usa algo que la app todavía no tiene (otra hoja o una función que no está): quedó su último resultado.', '# fórmulas usan algo que la app todavía no tiene (otra hoja o funciones que no están): quedó su último resultado.');
  add(lost.merges, '1 grupo de celdas combinadas: se separó (el contenido queda en la primera).', '# grupos de celdas combinadas: se separaron (el contenido queda en la primera).');
  add(lost.charts, 'Gráficos: no se importan.', 'Gráficos: no se importan.');
  add(lost.pivots, 'Tablas dinámicas: queda solo lo que se veía (como texto y números).', 'Tablas dinámicas: queda solo lo que se veía (como texto y números).');
  add(lost.macros, 'Macros: no se importan.', 'Macros: no se importan.');
  add(lost.images, '1 imagen: no se importa.', '# imágenes: no se importan.');
  add(lost.tables, 'Formato de "tabla" de Excel (franjas y filtros): no se importa; los datos sí.', 'Formato de "tabla" de Excel (franjas y filtros): no se importa; los datos sí.');
  add(lost.condFormats, 'Formato condicional: 1 regla que la app no maneja (íconos, fechas u otra) no se importó.', 'Formato condicional: # reglas que la app no maneja (íconos, fechas u otras) no se importaron.');
  add(lost.validations, 'Validación de datos: las listas, números y fechas de una columna pasan a ser el tipo del campo (Ficha); el resto no se importa.', 'Validación de datos: las listas, números y fechas de una columna pasan a ser el tipo del campo (Ficha); el resto no se importa.');
  add(lost.notes, '1 comentario: no se importa.', '# comentarios: no se importan.');
  add(lost.notesAny, 'Comentarios: no se importan.', '');
  add(lost.links, '1 hipervínculo: queda solo el texto.', '# hipervínculos: queda solo el texto.');
  add(lost.rich, '1 celda con partes en otra fuente o tamaño: quedan con la de la celda (negrita, cursiva, subrayado, tachado y color sí).', '# celdas con partes en otra fuente o tamaño: quedan con la de la celda (negrita, cursiva, subrayado, tachado y color sí).');
  add(lost.hiddenRows, '1 fila oculta: ahora se ve.', '# filas ocultas: ahora se ven.');
  add(lost.hiddenCols, '1 columna oculta: ahora se ve.', '# columnas ocultas: ahora se ven.');
  add(lost.patterns + lost.gradients, '1 relleno con trama o degradé: quedó como color liso.', '# rellenos con trama o degradé: quedaron como color liso.');
  add(lost.rotation, '1 celda con texto girado o con sangría: quedó derecho.', '# celdas con texto girado o con sangría: quedaron derechas.');
  add(lost.diagonal, '1 borde diagonal: no se importa.', '# bordes diagonales: no se importan.');
  return out.filter(Boolean);
}

// Busca nombres de partes dentro del zip (los nombres van sin comprimir): gráficos, tablas dinámicas, macros…
function zipParts(bytes) {
  const text = new TextDecoder('latin1').decode(bytes);
  const has = (s) => text.indexOf(s) >= 0;
  return {
    charts: has('xl/charts/chart'), pivots: has('xl/pivotTables/'), macros: has('vbaProject.bin'), tables: has('xl/tables/table'),
    comments: has('xl/comments'),
  };
}

// Copia del .xlsx que ExcelJS sí puede leer: sin dibujos (imágenes, gráficos, formas) ni comentarios, que la app
// no usa (ExcelJS solo los entiende en las rutas que escribe Excel),
// y con las rutas absolutas de los .rels ("/xl/comments/…", como las escribe openpyxl) pasadas a relativas.
function relPath(fromDir, target) {
  const from = fromDir.split('/').filter(Boolean);
  const to = target.split('/').filter(Boolean);
  while (from.length && to.length && from[0] === to[0]) { from.shift(); to.shift(); }
  return [...from.map(() => '..'), ...to].join('/');
}
async function withoutDrawings(buffer) {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(buffer);
  for (const n of Object.keys(zip.files)) {
    if (/^xl\/worksheets\/[^/]+\.xml$/.test(n)) {
      const xml = await zip.file(n).async('string');
      zip.file(n, xml.replace(/<(drawing|legacyDrawing|legacyDrawingHF)\b[^>]*\/>/g, ''));
    } else if (/^xl\/.*_rels\/[^/]+\.rels$/.test(n)) {
      const dir = n.replace(/_rels\/[^/]+$/, '');
      let xml = await zip.file(n).async('string');
      if (n.startsWith('xl/worksheets/')) xml = xml.replace(/<Relationship\b[^>]*\/(drawing|vmlDrawing|comments)"[^>]*\/>/g, '');
      zip.file(n, xml.replace(/Target="\/([^"]+)"/g, (m, t) => `Target="${relPath(dir, t)}"`));
    } else if (/^xl\/(drawings|charts|comments)/.test(n)) zip.remove(n);
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}

const isZip = (b) => b[0] === 0x50 && b[1] === 0x4b;
const isOle = (b) => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;

export class ImportError extends Error {}

// Devuelve { files: [ { name, rows, cols, cells, styles, colW, rowH } ], lost: [...frases] }
// Varias hojas (v0.0.28): opts.choose(n, nombres) → 'book' (un archivo con todas las hojas: files[0] trae hn y hojas =
// [{ n, …lo de la hoja }]), 'first' (solo la primera) o null (cancelar: files vacío, canceled). Sin choose: una
// planilla por hoja (como antes).
export async function importXlsx(buffer, baseName, opts = {}) {
  const bytes = new Uint8Array(buffer);
  if (isOle(bytes)) throw new ImportError('Es un archivo .xls viejo o un .xlsx con contraseña. Abrilo en Excel o Google Sheets, guardalo como .xlsx (sin contraseña) y volvé a importarlo.');
  if (!isZip(bytes)) throw new ImportError('El archivo no es un .xlsx válido.');
  const ExcelJS = await loadExcel();
  let wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch (e) {
    // ExcelJS no puede con algunos dibujos (gráficos de openpyxl, formas): se reintenta sin ellos
    try {
      wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await withoutDrawings(buffer));
    } catch {
      throw new ImportError(`No se pudo leer el .xlsx (${e?.message || e}). Probá abrirlo y guardarlo de nuevo en Excel o Google Sheets.`);
    }
  }
  const lost = emptyLost();
  const parts = zipParts(bytes);
  lost.charts = +parts.charts; lost.pivots = +parts.pivots; lost.macros = +parts.macros; lost.tables = +parts.tables;
  const sheets = wb.worksheets.filter((ws) => ws.state !== 'veryHidden');
  if (!sheets.length) throw new ImportError('El libro no tiene hojas.');
  let mode = 'each';
  if (sheets.length > 1 && opts.choose) {
    mode = await opts.choose(sheets.length, sheets.map((ws) => ws.name));
    if (!mode) return { files: [], lost: [], canceled: true };
  }
  let files;
  try {
    if (sheets.length === 1 || mode === 'first') {
      // Una sola hoja: en la app se llama «Hoja1» (las fórmulas que la nombran, también)
      readSheets = new Map([[String(sheets[0].name).toLowerCase(), NAME0]]);
      if (sheets.length > 1) { lost.sheets = sheets.length; lost.firstOnly = sheets[0].name; }
      files = [readSheet(sheets[0], baseName, lost)];
    } else if (mode === 'book') {
      // Un archivo con todas las hojas: cada una con su nombre (si Excel tiene uno que la app no acepta, «HojaN»)
      const names = [];
      readSheets = new Map();
      for (const ws of sheets) {
        const r = checkName(names, ws.name);
        const n = r.name || nextHojaName(names);
        names.push({ id: String(names.length), n });
        readSheets.set(String(ws.name).toLowerCase(), n);
      }
      const all = sheets.map((ws, i) => ({ n: names[i].n, ...readSheet(ws, baseName, lost) }));
      const first = all[0];
      const file = { ...first };
      delete file.n;
      if (first.n !== NAME0) file.hn = first.n;
      file.hojas = all.slice(1).map((h) => { const x = { ...h }; delete x.name; return x; });
      files = [file];
    } else {
      readSheets = null;
      lost.sheets = sheets.length;
      files = sheets.map((ws) => readSheet(ws, `${baseName} - ${ws.name}`, lost));
    }
  } finally { readSheets = null; }
  if (parts.comments && !lost.notes) lost.notesAny = 1; // se sacaron al reintentar
  return { files, lost: lostMessages(lost) };
}

function readSheet(ws, name, lost) {
  const file = { name, rows: 0, cols: 0, cells: {}, styles: {}, colW: {}, rowH: {} };
  const lastRow = Math.min(ws.rowCount, MAX_ROWS);
  if (ws.rowCount > MAX_ROWS) lost.truncRows++;
  // Fuente más usada = la normal del libro (no se guarda en cada celda)
  const fonts = {};
  for (let rn = 1; rn <= Math.min(lastRow, 300); rn++) {
    ws.findRow(rn)?.eachCell((cell) => { const f = cell.font || {}; const k = `${f.name}|${f.size}`; fonts[k] = (fonts[k] || 0) + 1; });
  }
  const top = Object.entries(fonts).sort((a, b) => b[1] - a[1])[0]?.[0]?.split('|') || [];
  const def = { name: top[0] && top[0] !== 'undefined' ? top[0] : 'Calibri', size: top[1] && top[1] !== 'undefined' ? +top[1] : 11 };
  const defH = ws.properties?.defaultRowHeight || 15;
  let mr = -1; let mc = -1;
  for (let rn = 1; rn <= lastRow; rn++) {
    const row = ws.findRow(rn);
    if (!row) continue;
    const r = rn - 1;
    if (row.height && Math.abs(row.height - defH) > 0.5) { file.rowH[r] = Math.round(row.height * 100) / 100; mr = Math.max(mr, r); }
    if (row.hidden) lost.hiddenRows++;
    const n = row.cellCount;
    if (n > MAX_COLS) lost.truncCols++;
    for (let cn = 1; cn <= Math.min(n, MAX_COLS); cn++) {
      const cell = row.findCell(cn);
      if (!cell) continue;
      const c = cn - 1;
      const k = ref(r, c);
      // Tapada por una combinada (v0.0.25): solo su formato (el valor está en la de arriba a la izquierda)
      if (cell.isMerged && cell.master !== cell) {
        const sc = readStyle(cell, def, lost);
        if (sc) { file.styles[k] = sc; mr = Math.max(mr, r); mc = Math.max(mc, c); }
        continue;
      }
      const text = readValue(cell.value, cell, lost);
      let st = readStyle(cell, def, lost);
      // Texto con partes en otro formato (v0.2.1): tramos en st.rt (negrita, cursiva, subrayado, tachado y color)
      if (cell.value && Array.isArray(cell.value.richText) && text) {
        const rt = richRuns(cell.value.richText, st || {}, text.length, def, lost);
        if (rt) st = { ...(st || {}), rt };
      }
      if (cell.note) lost.notes++;
      if (text !== '') file.cells[k] = text;
      if (st) file.styles[k] = st;
      if (text !== '' || st) { mr = Math.max(mr, r); mc = Math.max(mc, c); }
    }
  }
  const lastCol = Math.min(Math.max(ws.columns?.length || 0, ws.columnCount || 0, mc + 1), MAX_COLS);
  for (let cn = 1; cn <= lastCol; cn++) {
    const col = ws.getColumn(cn);
    if (col.width) { file.colW[cn - 1] = Math.round(col.width * 100) / 100; mc = Math.max(mc, cn - 1); }
    if (col.hidden) lost.hiddenCols++;
  }
  // Celdas combinadas (v0.0.25): se conservan (antes se separaban)
  const merges = [];
  for (const m of Object.values(ws._merges || {})) {
    const R = parseRange(m && (m.range || (m.model && m.model.range) || ''));
    if (!R || (R.r1 === R.r2 && R.c1 === R.c2)) continue;
    if (R.c2 >= MAX_COLS || R.r2 >= MAX_ROWS) { lost.merges++; continue; }
    merges.push(rangeName(R));
    mr = Math.max(mr, R.r2); mc = Math.max(mc, R.c2);
  }
  if (merges.length) file.merges = merges;
  try { lost.images += ws.getImages().length; } catch { /* sin imágenes */ }
  // Formato condicional (v0.2.3): las reglas que la app entiende se importan; las demás (íconos, fechas…) se avisan
  const cfs = [];
  for (const g of ws.conditionalFormattings || []) {
    const rg = String((g && g.ref) || '').trim().split(/\s+/).filter(Boolean).join(', ');
    for (const x of (g && g.rules) || []) {
      let o = null;
      try { o = rg ? cfFromExcel(x, rg, (f) => translateFormula(f, 'es', readSheets) || '=FALSO') : null; } catch { o = null; }
      if (o) cfs.push({ ...o, _p: Number(x.priority) || 999 }); else lost.condFormats++;
    }
  }
  if (cfs.length) file.cf = cfs.sort((a, b) => a._p - b._p).map(({ _p, ...o }, i) => ({ id: `x${i + 1}`, ...o }));
  // Validación de datos (v0.0.24): la de una columna (desde la fila 2) pasa a ser el tipo del campo; la que no, se pierde
  const tv = readTipos(ws);
  if (tv.tipos) file.tipos = tv.tipos;
  if (tv.lost) lost.validations++;
  // Filas y columnas inmovilizadas (v0.0.15): xSplit = columnas, ySplit = filas
  const fv = (ws.views || []).find((v) => v && v.state === 'frozen');
  if (fv) {
    const fr = Math.max(0, Math.min(Math.round(+fv.ySplit || 0), 1000)); const fc = Math.max(0, Math.min(Math.round(+fv.xSplit || 0), MAX_COLS));
    if (fr || fc) file.frz = { r: fr, c: fc };
  }
  // Color de la pestaña (v0.2.2; solo el RGB, no los colores del tema)
  const tca = ws.properties && ws.properties.tabColor && ws.properties.tabColor.argb;
  if (/^[0-9A-F]{8}$/i.test(tca || '')) file.tc = `#${tca.slice(2).toUpperCase()}`;
  file.rows = mr + 1;
  file.cols = mc + 1;
  return file;
}

// Tipos de columna desde la validación de datos de la hoja. ExcelJS deja una entrada por celda (el mismo objeto para
// todo un rango): se cuenta por columna, desde la fila 2, y gana la validación más usada de cada columna.
const BOOLS = [['sí', 'no'], ['si', 'no'], ['verdadero', 'falso'], ['true', 'false']];
export function readTipos(ws) {
  const model = (ws.dataValidations && ws.dataValidations.model) || {};
  const byCol = new Map(); let any = false;
  for (const [addr, dv] of Object.entries(model)) {
    if (!dv) continue;
    any = true;
    const p = parseRef(addr.replace(/\$/g, ''));
    if (!p || p.r < 1 || p.c >= MAX_COLS) continue;
    let m = byCol.get(p.c);
    if (!m) { m = new Map(); byCol.set(p.c, m); }
    m.set(dv, (m.get(dv) || 0) + 1);
  }
  const tipos = {}; let lost = false;
  for (const [c, m] of byCol) {
    const dv = [...m.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const t = tipoFromDv(dv, ws);
    if (t) tipos[c] = t; else lost = true;
  }
  if (any && !byCol.size) lost = true;
  return { tipos: Object.keys(tipos).length ? tipos : null, lost };
}
function tipoFromDv(dv, ws) {
  if (dv.type === 'decimal' || dv.type === 'whole') return { t: 'n' };
  if (dv.type === 'date') return { t: 'd' };
  if (dv.type !== 'list' || !dv.formulae || dv.formulae[0] == null) return null;
  const f = String(dv.formulae[0]).trim().replace(/^=/, '');
  let o = null;
  if (/^".*"$/s.test(f)) o = f.slice(1, -1).split(',');
  else {
    // Rango de la misma hoja ($H$2:$H$9): sus valores
    const m = /^(?:(?:'([^']+)'|([^!]+))!)?\$?([A-Z]{1,3})\$?(\d+)(?::\$?([A-Z]{1,3})\$?(\d+))?$/i.exec(f);
    if (!m || ((m[1] || m[2]) && (m[1] || m[2]) !== ws.name)) return null;
    const a = parseRef(`${m[3]}${m[4]}`); const b = parseRef(`${m[5] || m[3]}${m[6] || m[4]}`);
    if (!a || !b || (b.r - a.r + 1) * (b.c - a.c + 1) > 500) return null;
    o = [];
    for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) { const v = ws.getCell(r + 1, c + 1).text; if (v != null) o.push(String(v)); }
  }
  const seen = new Set();
  o = o.map((x) => x.trim()).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, 200);
  if (!o.length) return null;
  const low = o.map((x) => x.toLowerCase());
  if (o.length === 2 && BOOLS.some(([y, n]) => low[0] === y && low[1] === n)) return { t: 'b' };
  return { t: 'l', o };
}
// Validación de datos de cada columna con tipo, desde la fila de los registros hasta un poco más allá de los datos.
// Avisa sin bloquear (errorStyle «warning»), como la Ficha. Una lista que Excel no acepta escrita en la regla (una opción
// con coma o comillas, o más de 255 letras en total) queda afuera.
export function validationsOf(file) {
  const out = [];
  const tipos = file.tipos || {};
  const H = file.vista && file.vista.niveles >= 2 && file.vista.niveles <= 5 ? Math.floor(file.vista.niveles) : 1;
  let mr = -1;
  for (const k of Object.keys(file.cells || {})) { const p = parseRef(k); if (p && p.r > mr) mr = p.r; }
  const end = Math.min(MAX_ROWS, Math.max(1000, mr + 1 + 200));
  for (const [ck, t] of Object.entries(tipos)) {
    const c = +ck;
    if (!t || !(c >= 0) || t.t === 't') continue;
    const range = `${colName(c)}${H + 1}:${colName(c)}${end}`;
    const warn = { allowBlank: true, showErrorMessage: true, errorStyle: 'warning' };
    if (t.t === 'n') out.push([range, { type: 'decimal', operator: 'between', formulae: [-999999999999999, 999999999999999], ...warn, error: 'No es un número' }]);
    else if (t.t === 'd') out.push([range, { type: 'date', operator: 'between', formulae: [new Date(Date.UTC(1900, 0, 1)), new Date(Date.UTC(9999, 11, 31))], ...warn, error: 'No es una fecha' }]);
    else if (t.t === 'b' || t.t === 'l') {
      let o = t.o || [];
      if (t.t === 'b') {
        let w = ['Sí', 'No'];
        for (let r = H; r <= mr; r++) { const v = String(file.cells[ref(r, c)] || '').trim(); if (/^(verdadero|falso)$/i.test(v)) { w = ['VERDADERO', 'FALSO']; break; } }
        o = w;
      }
      const lit = o.join(',');
      if (!o.length || o.some((x) => /[,"]/.test(x)) || lit.length > 255) continue;
      out.push([range, { type: 'list', formulae: [`"${lit}"`], ...warn, error: 'No está en la lista' }]);
    }
  }
  return out;
}

/* ---------- Exportar a .xlsx ---------- */
export function sheetName(name) {
  return String(name || '').replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Hoja1';
}
export const safeName = (t) => (String(t || '').replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').trim().slice(0, 80) || 'planilla');

// Valor de Excel para un texto de la app (número, porcentaje, fecha, VERDADERO/FALSO o texto)
export function excelValue(text, nf) {
  if (text == null || text === '') return { value: null };
  const num = toNumber(text);
  if (num) return { value: num.n, nf: nf || (num.pct ? (/[.,]\d/.test(text) ? '0.00%' : '0%') : undefined) };
  const d = toDate(text);
  if (d) return { value: d.date, nf: nf || d.nf };
  if (text === 'VERDADERO' || text === 'FALSO') return { value: text === 'VERDADERO' };
  return { value: String(text) };
}

// Varias hojas (v0.0.28): una hoja de Excel por hoja, en el orden de las pestañas, con las fórmulas que usan otra hoja
// (=Hoja2!A1). file puede estar guardado o en memoria (hojas.js). Una sola hoja con el nombre de siempre («Hoja1»): la
// hoja de Excel se llama como la planilla (como antes de la v0.0.28).
export async function toXlsx(file) {
  const ExcelJS = await loadExcel();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Planillas';
  wb.created = new Date(file.created || Date.now());
  wb.modified = new Date(file.updated || Date.now());
  const list = hojasData(file);
  const xname = (h) => (list.length === 1 && h.n === NAME0 ? sheetName(file.name) : h.n);
  const names = new Map(list.map((h) => [String(h.n).toLowerCase(), xname(h)]));
  const book = makeBook(list.map((h) => ({ id: h.id, n: h.n, cells: h.data.cells || {} })));
  for (const h of list) writeSheet(wb.addWorksheet(xname(h)), h.data, book.calc(h.id), names);
  const act = list.findIndex((h) => h.id === (file.ha !== undefined ? file.ha : list[0].id));
  if (act > 0) wb.views = [{ activeTab: act, firstSheet: 0, visibility: 'visible' }];
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function writeSheet(ws, file, calc, names) {
  for (const [c, w] of Object.entries(file.colW || {})) ws.getColumn(+c + 1).width = w;
  for (const [r, h] of Object.entries(file.rowH || {})) ws.getRow(+r + 1).height = h;
  const styles = file.styles || {};
  const keys = new Set([...Object.keys(file.cells || {}), ...Object.keys(styles)]);
  const look = dateLook(file.cells || {}, styles);
  for (const k of keys) {
    const p = parseRef(k);
    if (!p) continue;
    const cell = ws.getCell(p.r + 1, p.c + 1);
    const st = styles[k] || {};
    const raw = (file.cells || {})[k];
    // Fórmula (v0.0.18): en inglés y con «,», con el último resultado (Excel y Sheets la recalculan).
    // Mal escrita o con algo que Excel no entendería: va el texto tal cual.
    const en = isFormula(raw) ? translateFormula(raw, 'en', names) : null;
    if (en) {
      const result = exportResult(calc.get(k));
      cell.value = result === undefined ? { formula: en } : { formula: en, result };
      const nf = st.nf || autoNf(raw, look); // =HOY() sin formato: va con formato de fecha, como lo deja Excel (v0.0.22)
      if (nf) cell.numFmt = nf;
    } else {
      const { value, nf } = isFormula(raw) ? { value: raw } : excelValue(raw, st.nf);
      if (value != null) cell.value = value;
      if (nf) cell.numFmt = nf;
    }
    const font = {};
    if (st.b) font.bold = true;
    if (st.i) font.italic = true;
    if (st.u) font.underline = st.u === 1 ? true : st.u;
    if (st.s) font.strike = true;
    if (st.fc) font.color = argb(st.fc);
    if (st.fn) font.name = st.fn;
    if (st.fs) font.size = st.fs;
    if (Object.keys(font).length) cell.font = { name: 'Calibri', size: 11, ...font };
    // Partes del texto con otro formato (v0.2.1): texto enriquecido de Excel
    if (st.rt && typeof cell.value === 'string' && cell.value === raw) {
      const chars = runsToChars(st.rt, raw.length);
      const fontAt = (f) => {
        const o = { name: st.fn || 'Calibri', size: st.fs || 11 };
        const g = (k) => (f && f[k] !== undefined ? f[k] : st[k]);
        if (g('b')) o.bold = true;
        if (g('i')) o.italic = true;
        if (g('u')) o.underline = (f && f.u !== undefined) || st.u === 1 ? true : st.u;
        if (g('s')) o.strike = true;
        const fc = (f && f.fc) || st.fc;
        if (fc) o.color = argb(fc);
        return o;
      };
      const parts = []; let i = 0;
      while (i < raw.length) {
        let j = i + 1;
        while (j < raw.length && JSON.stringify(chars[j]) === JSON.stringify(chars[i])) j++;
        parts.push({ text: raw.slice(i, j), font: fontAt(chars[i]) });
        i = j;
      }
      if (parts.length > 1) cell.value = { richText: parts };
    }
    if (st.bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: argb(st.bg) };
    // Texto con renglones (v0.0.33): con «Ajustar texto», si no Excel lo muestra en una sola línea
    const nl = typeof raw === 'string' && raw.indexOf('\n') >= 0 && !isFormula(raw);
    if (st.ha || st.va || st.wr || nl) {
      cell.alignment = { ...(st.ha ? { horizontal: st.ha } : {}), ...(st.va ? { vertical: st.va } : {}), ...(st.wr || nl ? { wrapText: true } : {}) };
    }
    if (st.bd) {
      const border = {};
      for (const [s, side] of Object.entries(SIDES)) if (st.bd[s]) border[side] = { style: st.bd[s].st, color: argb(st.bd[s].c || '#000000') };
      cell.border = border;
    }
  }
  for (const [range, dv] of validationsOf(file)) ws.dataValidations.add(range, dv);
  // Celdas combinadas (v0.0.25): sin copiar el formato de la primera a las tapadas (cada una guarda el suyo: bordes)
  for (const s of file.merges || []) {
    const R = parseRange(s);
    if (!R || (R.r1 === R.r2 && R.c1 === R.c2)) continue;
    try { ws.mergeCellsWithoutStyle(R.r1 + 1, R.c1 + 1, R.r2 + 1, R.c2 + 1); } catch (e) { console.warn('Planillas: combinar', s, e); }
  }
  // Formato condicional (v0.2.3): cada regla con su rango; la prioridad, el orden de la lista
  (file.cf || []).forEach((rule, i) => {
    try {
      const R = cfRanges(rule.r, Math.max(file.rows || 0, 1), Math.max(file.cols || 0, 1));
      if (!R || !R.length) return;
      const first = ref(R[0].r1, R[0].c1);
      const toEn = (f) => { const en = translateFormula(String(f), 'en', names); return `=${en || 'FALSE'}`; };
      const abs = R.map((A) => `$${colName(A.c1)}$${A.r1 + 1}:$${colName(A.c2)}$${A.r2 + 1}`);
      const x = cfToExcel(rule, first, toEn, i + 1, abs);
      if (x) ws.addConditionalFormatting({ ref: cfRangeXlsx(rule.r, Math.max(file.rows || 0, 1), Math.max(file.cols || 0, 1)), rules: [x] });
    } catch (e) { console.warn('Planillas: formato condicional', rule, e); }
  });
  // Color de la pestaña (v0.2.2)
  if (/^#[0-9A-F]{6}$/i.test(file.tc || '')) ws.properties.tabColor = { argb: `FF${file.tc.slice(1).toUpperCase()}` };
  const fz = file.frz || {};
  if (fz.r > 0 || fz.c > 0) {
    const xs = Math.max(0, fz.c | 0); const ys = Math.max(0, fz.r | 0);
    ws.views = [{ state: 'frozen', xSplit: xs, ySplit: ys, topLeftCell: ref(ys, xs), activeCell: 'A1' }];
  }
}

/* ---------- CSV ---------- */
function extent(file) {
  let mr = -1; let mc = -1;
  for (const k of Object.keys(file.cells || {})) {
    const p = parseRef(k);
    if (p) { mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); }
  }
  return { mr, mc };
}

// sep ";" (Excel en español: decimales con coma) o "," (Google Sheets y otros: decimales con punto)
// Varias hojas (v0.0.28): la hoja de arriba (la que se ve, o la primera de un archivo guardado), con las fórmulas que
// usan otras hojas ya calculadas
export function toCsv(file, sep = ';') {
  const { mr, mc } = extent(file);
  const lines = [];
  const list = hojasData(file);
  const top = list.find((h) => h.data === file) || list[0];
  const calc = makeBook(list.map((h) => ({ id: h.id, n: h.n, cells: h.data.cells || {} }))).calc(top.id);
  const look = dateLook(file.cells || {}, file.styles);
  for (let r = 0; r <= mr; r++) {
    const row = [];
    for (let c = 0; c <= mc; c++) {
      let v = file.cells[ref(r, c)] || '';
      if (isFormula(v)) { // el CSV lleva el resultado (v0.0.18); una fecha (=HOY(), o con formato de fecha) como fecha (v0.0.22)
        const x = calc.get(ref(r, c)); const nf = (file.styles && file.styles[ref(r, c)] && file.styles[ref(r, c)].nf) || autoNf(v, look);
        v = typeof x === 'number' && nf && isDateNf(nf) ? formatNumber(x, nf) : valueText(x);
      }
      if (toNumber(v)) v = sep === ';' ? v.trim().replace('.', ',') : v.trim().replace(',', '.');
      if (/["\r\n]/.test(v) || v.includes(sep) || /^\s|\s$/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
      row.push(v);
    }
    lines.push(row.join(sep));
  }
  // BOM: así Excel abre bien los acentos y la ñ
  return new Blob([`﻿${lines.join('\r\n')}${lines.length ? '\r\n' : ''}`], { type: 'text/csv;charset=utf-8' });
}

export function decodeText(buffer) {
  const bytes = new Uint8Array(buffer);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, ''); } catch {
    return new TextDecoder('windows-1252').decode(bytes); // CSV viejo de Excel en Windows
  }
}

// Separador más probable: el que aparece la misma cantidad de veces (y más de cero) en las primeras líneas
export function detectSep(text) {
  const lines = text.split(/\r\n|\n|\r/).filter((l) => l.trim()).slice(0, 10);
  let best = ','; let bestScore = -1;
  for (const s of [';', ',', '\t', '|']) {
    const counts = lines.map((l) => l.replace(/"[^"]*"/g, '').split(s).length - 1);
    if (!counts.length || !counts[0]) continue;
    const same = counts.filter((n) => n === counts[0]).length;
    const score = same * 1000 + counts[0];
    if (score > bestScore) { best = s; bestScore = score; }
  }
  return best;
}

export function parseCsv(text, sep = detectSep(text)) {
  const rows = [];
  let row = []; let field = ''; let q = false; let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i += 2; continue; } q = false; i++; continue; }
      field += ch; i++; continue;
    }
    if (ch === '"' && field === '') { q = true; i++; continue; }
    if (ch === sep) { row.push(field); field = ''; i++; continue; }
    if (ch === '\r' || ch === '\n') {
      row.push(field); rows.push(row); row = []; field = '';
      i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1;
      continue;
    }
    field += ch; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return { rows, sep };
}

export function importCsv(buffer, baseName, isTsv = false) {
  const text = decodeText(buffer);
  const { rows, sep } = parseCsv(text, isTsv ? '\t' : undefined);
  const lost = emptyLost();
  const file = { name: baseName, rows: 0, cols: 0, cells: {}, styles: {}, colW: {}, rowH: {} };
  let mr = -1; let mc = -1;
  if (rows.length > MAX_ROWS) lost.truncRows++;
  rows.slice(0, MAX_ROWS).forEach((cols, r) => {
    if (cols.length > MAX_COLS) lost.truncCols++;
    cols.slice(0, MAX_COLS).forEach((v, c) => {
      if (v === '') return;
      file.cells[ref(r, c)] = v;
      mr = Math.max(mr, r); mc = Math.max(mc, c);
    });
  });
  file.rows = mr + 1; file.cols = mc + 1;
  return { files: [file], lost: lostMessages(lost), sep };
}

// Importa un archivo elegido por el usuario (.xlsx, .xlsm, .csv, .tsv, .txt)
export async function importAny(name, buffer, opts = {}) {
  const base = String(name || 'Importada').replace(/\.[^.]+$/, '') || 'Importada';
  const ext = (/\.([^.]+)$/.exec(name || '') || [])[1]?.toLowerCase() || '';
  const bytes = new Uint8Array(buffer.slice(0, 8));
  if (ext === 'ods' || ext === 'numbers') throw new ImportError(`Los .${ext} todavía no se importan: guardalo como .xlsx o .csv y volvé a importarlo.`);
  if (isZip(bytes) || isOle(bytes) || ext === 'xlsx' || ext === 'xlsm' || ext === 'xls') return importXlsx(buffer, base, opts);
  return importCsv(buffer, base, ext === 'tsv');
}

