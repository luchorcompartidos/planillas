// Prueba del historial de Deshacer/Rehacer (src/historial.js, v0.0.19), en Node sin nada más:
//   node pruebas/deshacer/historial.mjs
import { takeBase, diff, advance, apply, autoLabel, makeHistory, MAX_ENTRIES } from '../../src/historial.js';

let ok = 0; let mal = 0;
const t = (name, cond) => { if (cond) ok++; else { mal++; console.log('MAL', name); } };
const sheet0 = () => ({ id: 'x', rows: 50, cols: 12, cells: { A1: 'Nombre', B1: 'Precio', A2: 'Pan', B2: '100' }, styles: { A1: { b: 1 } }, colW: { 0: 20 }, rowH: {}, frz: { r: 0, c: 0 } });

// Registrar como main.js: base → cambio → diff → advance
function rec(h, s, base, label, opts) { const ch = diff(base, s, opts); advance(base, ch, s); return h.push(s.id, ch, label); }

{
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  s.cells.B2 = '120';
  const e = rec(h, s, base);
  t('una celda', e && e.ch.length === 1 && e.ch[0][1] === 'B2' && e.ch[0][2] === '100' && e.ch[0][3] === '120');
  t('etiqueta automática', autoLabel(e.ch) === 'Celda B2');
  t('sin cambios no registra', rec(h, s, base) === null);
  // Deshacer y rehacer
  let r = apply(s, e.ch, true);
  t('deshacer', s.cells.B2 === '100' && r.done === 1 && r.skipped === 0);
  r = apply(s, e.ch, false);
  t('rehacer', s.cells.B2 === '120' && r.done === 1);
  // Borrar una celda y deshacer
  const b2 = takeBase(s);
  delete s.cells.A2;
  const e2 = rec(h, s, b2);
  t('borrar: antes Pan, después null', e2.ch[0][2] === 'Pan' && e2.ch[0][3] === null);
  apply(s, e2.ch, true);
  t('deshacer el borrado', s.cells.A2 === 'Pan');
}

{
  // Lo que otro cambió después queda: se saltea
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  s.cells.B2 = '120'; s.cells.A2 = 'Pan lactal';
  const e = rec(h, s, base);
  s.cells.B2 = '999'; // llegó de otro dispositivo
  const r = apply(s, e.ch, true);
  t('salteado lo de otro', s.cells.B2 === '999' && s.cells.A2 === 'Pan' && r.done === 1 && r.skipped === 1);
  // Si el otro lo dejó igual a lo de antes, no cuenta como salteado
  const s2 = sheet0(); const b2 = takeBase(s2);
  s2.cells.B2 = '120'; const e2 = rec(h, s2, b2);
  s2.cells.B2 = '100';
  const r2 = apply(s2, e2.ch, true);
  t('ya estaba así', r2.done === 0 && r2.skipped === 0);
}

{
  // Formato, anchos, altos, inmovilizar, tamaño
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  s.styles.A1 = { ...s.styles.A1, i: 1 }; s.styles.B2 = { bg: '#FFFF00' }; s.colW[0] = 30; s.rowH[3] = 40; s.frz = { r: 1, c: 1 }; s.rows = 51;
  const e = rec(h, s, base, 'Varios');
  t('seis claves', e.ch.length === 6);
  apply(s, e.ch, true);
  t('formato vuelve', JSON.stringify(s.styles.A1) === '{"b":1}' && !s.styles.B2);
  t('ancho y alto vuelven', s.colW[0] === 20 && !(3 in s.rowH));
  t('inmovilizar vuelve', s.frz.r === 0 && s.frz.c === 0);
  t('filas vuelven', s.rows === 50);
  apply(s, e.ch, false);
  t('rehacer todo', s.styles.A1.i === 1 && s.styles.B2.bg === '#FFFF00' && s.colW[0] === 30 && s.rowH[3] === 40 && s.frz.r === 1 && s.rows === 51);
  // El tamaño se corre por la diferencia: otro lo agrandó a 60 mientras tanto
  s.rows = 60;
  apply(s, e.ch, true);
  t('filas: se resta lo propio', s.rows === 59);
}

{
  // Insertar una fila arriba = mover todo: deshacer lo vuelve a su lugar
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  const moved = {};
  for (const [k, v] of Object.entries(s.cells)) { const n = +k.slice(1); moved[k[0] + (n >= 2 ? n + 1 : n)] = v; }
  s.cells = moved; s.rows++;
  const e = rec(h, s, base, 'Fila insertada (2)');
  t('insertar: A2 vacía y A3 Pan', !s.cells.A2 && s.cells.A3 === 'Pan');
  apply(s, e.ch, true);
  t('deshacer insertar', s.cells.A2 === 'Pan' && s.cells.B2 === '100' && !s.cells.A3 && s.rows === 50);
}

{
  // vista: solo con { vista: true }
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  s.vista = { anchos: { 1: 200 } };
  t('vista sin opción no registra', rec(h, s, base) === null);
  t('pero la base queda al día', base.m.vista === '{"anchos":{"1":200}}');
  s.vista = { anchos: { 2: 200 } }; s.cells.C1 = 'x';
  const e = rec(h, s, base, 'Columna insertada', { vista: true });
  t('vista con opción', e.ch.some((x) => x[0] === 'm' && x[1] === 'vista'));
  s.vista = { anchos: { 2: 300 } }; // el usuario cambió un ancho después
  const r = apply(s, e.ch, true);
  t('vista distinta: no cuenta como salteado', r.skipped === 0 && s.vista.anchos[2] === 300 && !s.cells.C1);
}

{
  // Pila: juntar letras de un mismo campo, rehacer se vacía con un cambio nuevo, límite de entradas
  const h = makeHistory();
  const e1 = h.push('x', [['c', 'B5', null, 'a']], '', { now: 1000 });
  const e2 = h.push('x', [['c', 'B5', 'a', 'ab']], '', { now: 1500 });
  t('se juntan', e1 === e2 && h.of('x').undo.length === 1 && e1.ch[0][2] === null && e1.ch[0][3] === 'ab');
  h.push('x', [['c', 'B5', 'ab', 'abc']], '', { now: 4000 });
  t('pasado el tiempo, no', h.of('x').undo.length === 2);
  h.push('x', [['c', 'B6', null, 'x']], 'Con nombre', { now: 4100 });
  h.push('x', [['c', 'B6', 'x', 'y']], '', { now: 4200 });
  t('con nombre no se junta', h.of('x').undo.length === 4);
  const hx = h.of('x'); hx.redo.push(hx.undo.pop());
  h.push('x', [['c', 'C1', null, 'z']], '', { now: 9000 });
  t('cambio nuevo vacía rehacer', hx.redo.length === 0);
  // Escribir y borrar lo escrito: la entrada sobra
  const h2 = makeHistory();
  h2.push('y', [['c', 'A1', null, 'a']], '', { now: 1 });
  h2.push('y', [['c', 'A1', 'a', null]], '', { now: 2 });
  t('volvió a como estaba: sin entrada', h2.of('y').undo.length === 0);
  for (let i = 0; i < MAX_ENTRIES + 20; i++) h2.push('y', [['c', `A${i + 2}`, null, 'v']], `p${i}`);
  t('límite de entradas', h2.of('y').undo.length === MAX_ENTRIES && h2.of('y').undo[0].label === 'p20');
  t('por planilla', h.of('otra').undo.length === 0);
}

{
  // Paso 9 / 3c-2 (v0.0.25): combinar (celdas borradas + merges) y deshacer; sin clave y [] cuentan igual
  const s = sheet0(); const base = takeBase(s); const h = makeHistory();
  delete s.cells.B1; s.merges = ['A1:B1'];
  const e = rec(h, s, base, 'Combinadas A1:B1');
  t('combinar registra la celda y m:merges', e.ch.length === 2 && e.ch.some((x) => x[0] === 'm' && x[1] === 'merges' && x[2] === '[]' && x[3] === '["A1:B1"]'));
  apply(s, e.ch, true);
  t('deshacer combinar', s.cells.B1 === 'Precio' && Array.isArray(s.merges) && s.merges.length === 0);
  apply(s, e.ch, false);
  t('rehacer combinar', !s.cells.B1 && s.merges[0] === 'A1:B1');
  const s2 = sheet0(); const b2 = takeBase(s2); s2.merges = [];
  t('sin merges y [] cuentan igual', diff(b2, s2).length === 0);
  // Ordenar: celdas movidas (varias claves) en un paso
  const s3 = sheet0(); const b3 = takeBase(s3); const h3 = makeHistory();
  s3.cells.A3 = 'Ajo'; s3.cells.B3 = '50'; rec(h3, s3, b3);
  [s3.cells.A2, s3.cells.A3, s3.cells.B2, s3.cells.B3] = [s3.cells.A3, s3.cells.A2, s3.cells.B3, s3.cells.B2];
  const e3 = rec(h3, s3, b3, 'Ordenado');
  apply(s3, e3.ch, true);
  t('deshacer ordenar', s3.cells.A2 === 'Pan' && s3.cells.A3 === 'Ajo' && s3.cells.B2 === '100');
}
{
  // Rendimiento: planilla de 60.000 celdas, registrar un cambio
  const s = { id: 'g', rows: 3000, cols: 20, cells: {}, styles: {}, colW: {}, rowH: {} };
  for (let r = 1; r <= 3000; r++) for (let c = 0; c < 20; c++) s.cells[String.fromCharCode(65 + c) + r] = `v${r}-${c}`;
  for (let r = 1; r <= 3000; r++) s.styles[`A${r}`] = { b: 1 };
  const base = takeBase(s); const h = makeHistory();
  const t0 = Date.now();
  for (let i = 0; i < 20; i++) { s.cells.B7 = `x${i}`; rec(h, s, base); }
  const ms = (Date.now() - t0) / 20;
  console.log(`  registrar un cambio en 60.000 celdas: ${ms.toFixed(1)} ms`);
  t('rápido', ms < 60);
}

console.log(`${ok} OK, ${mal} MAL`);
process.exit(mal ? 1 : 0);
