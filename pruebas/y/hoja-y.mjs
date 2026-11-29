// Prueba del modelo Yjs (src/hoja-y.js): dos "dispositivos" que parten de lo mismo, cambian cosas distintas (y la
// misma celda) sin conexión y se fusionan. Correr con: bash pruebas/y/correr.sh
import * as HY from '../../src/hoja-y.js';

let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const clone = (x) => JSON.parse(JSON.stringify(x));
// Comparar sin importar el orden de las claves (Yjs recorre los mapas en el orden en que llegó cada clave)
const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
const sync = (a, b) => { HY.merge(a, HY.stateBytes(b)); HY.merge(b, HY.stateBytes(a)); };
// Por la nube: texto base64 en partes, como nube.js
const viaCloud = (y) => HY.fromBytes(HY.fromB64(HY.toB64(HY.stateBytes(y))));

const base = {
  name: 'Precios', created: 1, updated: 1, rows: 50, cols: 12,
  cells: { A1: 'Producto', B1: 'Precio', A2: 'Yerba', B2: '1500', A3: 'Mate' },
  styles: { A1: { b: true, bg: 'FFEEEEEE' }, B2: { ha: 'right' } },
  colW: { 0: 18 }, rowH: { 0: 20 },
  vista: { franjas: false },
};

// 1. A arma el documento y lo sube; B lo baja
const A = HY.newDoc(); HY.applyFile(A, base);
const B = viaCloud(A);
const fB0 = HY.toFile(B);
check('B baja lo mismo que A', JSON.stringify(fB0.cells) === JSON.stringify(base.cells) && fB0.styles.A1.b === true && fB0.colW[0] === 18 && fB0.rowH[0] === 20 && fB0.vista.franjas === false && fB0.name === 'Precios');

// 2. Sin conexión: A cambia B2 y el formato de A1, borra A3 y ensancha la columna A; B escribe C1 y C2, pone formato en
//    C1 y cambia el alto de la fila 1. Los dos cambian A2 (la misma celda).
const fa = clone(base);
fa.cells.B2 = '1800'; fa.styles.A1 = { b: true, fc: 'FFFF0000' }; delete fa.cells.A3; fa.colW[0] = 30; fa.cells.A2 = 'Yerba (A)';
check('A: cambios contados', HY.applyFile(A, fa, base) >= 5);
const fb = clone(fB0);
fb.cells.C1 = 'Stock'; fb.cells.C2 = '12'; fb.styles.C1 = { i: true }; fb.rowH[0] = 32; fb.cells.A2 = 'Yerba (B)'; fb.name = 'Precios 2026';
HY.applyFile(B, fb, fB0);
sync(A, B);
const ra = HY.toFile(A); const rb = HY.toFile(B);
check('fusión: los dos quedan iguales', canon(ra) === canon(rb));
check('fusión: valores de los dos lados (B2 de A, C1/C2 de B)', ra.cells.B2 === '1800' && ra.cells.C1 === 'Stock' && ra.cells.C2 === '12');
check('fusión: lo borrado en A (A3) queda borrado', !('A3' in ra.cells));
check('fusión: formato de A (A1 rojo) y de B (C1 cursiva)', ra.styles.A1.fc === 'FFFF0000' && ra.styles.C1.i === true && ra.styles.B2.ha === 'right');
check('fusión: ancho de A y alto de B', ra.colW[0] === 30 && ra.rowH[0] === 32);
check('fusión: nombre cambiado en B', ra.name === 'Precios 2026');
check('misma celda: queda una de las dos, la misma en los dos', (ra.cells.A2 === 'Yerba (A)' || ra.cells.A2 === 'Yerba (B)') && ra.cells.A2 === rb.cells.A2, ra.cells.A2);

// 3. main.js guarda una copia vieja (todavía sin lo que llegó de B) con un cambio suyo: con prev no se deshace lo de B
const prevA = clone(fa); // lo último que guardó main.js en A
const stale = clone(fa); stale.cells.D1 = 'Nuevo de A';
HY.applyFile(A, stale, prevA);
const r3 = HY.toFile(A);
check('copia vieja de main.js: D1 entra', r3.cells.D1 === 'Nuevo de A');
check('copia vieja de main.js: no deshace C1, C2, el alto ni el nombre de B', r3.cells.C1 === 'Stock' && r3.cells.C2 === '12' && r3.rowH[0] === 32 && r3.name === 'Precios 2026');
check('sameContent detecta que el archivo quedó viejo', !HY.sameContent(A, stale) && HY.sameContent(A, { ...r3 }));
// Sin prev (lo que difiere del documento) sí lo pisaría: por eso nube.js usa el último guardado de main.js
const T = viaCloud(A); HY.applyFile(T, stale);
check('sin prev: el archivo viejo pisa (esperado)', !HY.toFile(T).cells.C1);

// 4. Filas y columnas: lo que llega de otro dispositivo más allá de lo guardado las agranda
const C = viaCloud(A); const fc = HY.toFile(C); fc.cells.Z120 = 'lejos'; HY.applyFile(C, fc, HY.toFile(C));
HY.merge(A, HY.stateBytes(C));
const r4 = HY.toFile(A);
check('filas/columnas crecen hasta Z120', r4.rows >= 120 && r4.cols >= 26, `${r4.rows} × ${r4.cols}`);

// 5. Sin cambios: 0; solo la vista (de cada dispositivo) no cuenta
HY.applyFile(A, { ...r4 }, null); // la primera vez guarda las filas/columnas que crecieron
check('mismo archivo: 0 cambios', HY.applyFile(A, { ...HY.toFile(A) }, null) === 0);
check('cambiar solo "view": 0 cambios', HY.applyFile(A, { ...r4, view: 'tabla' }, { ...r4, view: 'reporte' }) === 0);

// 6. Base64 con una planilla grande (con acentos y emojis) y orden de llegada distinto
const big = { name: 'Grande', created: 1, updated: 1, rows: 0, cols: 2, cells: {}, styles: {}, colW: {}, rowH: {} };
for (let i = 1; i <= 12000; i++) { big.cells[`A${i}`] = String(i); big.cells[`B${i}`] = `Artículo ${i} ñandú ${i % 7 ? '' : '🧉🧉'}`; }
const G = HY.newDoc(); HY.applyFile(G, big);
const text = HY.toB64(HY.stateBytes(G));
const G2 = HY.fromBytes(HY.fromB64(text));
check('grande: ida y vuelta por base64', JSON.stringify(HY.toFile(G2).cells) === JSON.stringify(big.cells), `${text.length} caracteres`);
const u1 = HY.newDoc(); const u2 = HY.newDoc();
HY.merge(u1, HY.stateBytes(A)); HY.merge(u1, HY.stateBytes(B)); HY.merge(u2, HY.stateBytes(B)); HY.merge(u2, HY.stateBytes(A));
check('orden de llegada distinto: mismo resultado', canon(HY.toFile(u1)) === canon(HY.toFile(u2)));

// Etapa 3a (v0.0.15): inmovilizar (frz) y alineación se sincronizan; «Movilizar» ({ r: 0, c: 0 }) también llega
{
  const P = HY.newDoc(); HY.applyFile(P, { ...base, frz: { r: 1, c: 1 } });
  const Q = viaCloud(P);
  check('frz baja igual', canon(HY.toFile(Q).frz) === '{"c":1,"r":1}');
  const fq = HY.toFile(Q); const fq2 = { ...clone(fq), frz: { r: 0, c: 0 }, styles: { ...clone(fq.styles), B2: { ha: 'center', va: 'top', wr: 1 } } };
  HY.applyFile(Q, fq2, fq);
  const fp = HY.toFile(P);
  HY.applyFile(P, { ...fp, cells: { ...fp.cells, D9: 'otro' } }, fp); // P cambia otra cosa a la vez
  sync(P, Q);
  const rp = HY.toFile(P);
  check('Movilizar en Q llega a P', canon(rp.frz) === '{"c":0,"r":0}', canon(rp.frz));
  check('alineación de Q y celda de P quedan las dos', rp.styles.B2.ha === 'center' && rp.styles.B2.wr === 1 && rp.cells.D9 === 'otro');
  // Un dispositivo con la v0.0.14 (archivo sin frz) no lo borra
  const R = viaCloud(P); const fr0 = HY.toFile(R); const fr1 = { ...clone(fr0) }; delete fr1.frz;
  HY.applyFile(R, { ...fr1, cells: { ...fr1.cells, A1: 'x' } }, { ...fr1 });
  check('sin frz en el archivo (v0.0.14) no se borra lo inmovilizado', canon(HY.toFile(R).frz) === '{"c":0,"r":0}');
}


// Etapa 3c-1 (v0.0.24): tipos de columna de la Ficha; sacar el último ({}) también llega; un archivo sin tipos no los borra
{
  const P = HY.newDoc(); HY.applyFile(P, { ...base, tipos: { 1: { t: 'n' }, 3: { t: 'l', o: ['Alta', 'Baja'] } } });
  const Q = viaCloud(P);
  check('tipos bajan igual', canon(HY.toFile(Q).tipos) === '{"1":{"t":"n"},"3":{"o":["Alta","Baja"],"t":"l"}}', canon(HY.toFile(Q).tipos));
  const fq = HY.toFile(Q); HY.applyFile(Q, { ...clone(fq), tipos: {} }, fq);
  const P2 = viaCloud(P); HY.merge(P2, HY.stateBytes(Q));
  check('sacar todos los tipos en Q llega a P', canon(HY.toFile(P2).tipos) === '{}', canon(HY.toFile(P2).tipos));
  // Una copia de main.js que no tiene tipos (abierta antes de que llegaran) no los borra: con prev, solo lo que cambió
  const R = viaCloud(Q); HY.applyFile(R, { ...clone(HY.toFile(R)), tipos: { 2: { t: 'd' } } }, HY.toFile(R));
  const old = clone(base); const old2 = { ...clone(base), cells: { ...base.cells, D9: 'x' } };
  HY.applyFile(R, old2, old);
  check('un archivo viejo sin tipos no los borra', canon(HY.toFile(R).tipos) === '{"2":{"t":"d"}}' && HY.toFile(R).cells.D9 === 'x', canon(HY.toFile(R).tipos));
}

// Paso 9 / 3c-2 (v0.0.25): celdas combinadas; separar todas ([]) también llega; un archivo sin merges no las borra
{
  const P = HY.newDoc(); HY.applyFile(P, { ...base, merges: ['A1:C1', 'B3:B5'] });
  const Q = viaCloud(P);
  check('combinadas bajan igual', canon(HY.toFile(Q).merges) === '["A1:C1","B3:B5"]', canon(HY.toFile(Q).merges));
  const fq = HY.toFile(Q); HY.applyFile(Q, { ...clone(fq), merges: [] }, fq);
  const P2 = viaCloud(P); HY.merge(P2, HY.stateBytes(Q));
  check('separar todas en Q llega a P', canon(HY.toFile(P2).merges) === '[]', canon(HY.toFile(P2).merges));
  const R = viaCloud(Q); HY.applyFile(R, { ...clone(HY.toFile(R)), merges: ['D2:E2'] }, HY.toFile(R));
  const old = clone(base); const old2 = { ...clone(base), cells: { ...base.cells, D9: 'y' } };
  HY.applyFile(R, old2, old);
  check('un archivo viejo sin combinadas no las borra', canon(HY.toFile(R).merges) === '["D2:E2"]' && HY.toFile(R).cells.D9 === 'y', canon(HY.toFile(R).merges));
  // Combinar en un dispositivo y escribir en otra celda en el otro, sin conexión: quedan las dos cosas
  const A = viaCloud(P); const B = viaCloud(P);
  const fa = HY.toFile(A); HY.applyFile(A, { ...clone(fa), merges: ['A1:C1', 'B3:B5', 'E7:F7'] }, fa);
  const fb = HY.toFile(B); HY.applyFile(B, { ...clone(fb), cells: { ...fb.cells, Z9: 'b' } }, fb);
  HY.merge(A, HY.stateBytes(B)); HY.merge(B, HY.stateBytes(A));
  check('combinar en A y escribir en B se fusionan', canon(HY.toFile(A).merges) === canon(HY.toFile(B).merges) && HY.toFile(A).cells.Z9 === 'b' && HY.toFile(B).merges.length === 3);
}

console.log(mal ? `${mal} MAL` : 'todo OK');
process.exit(mal ? 1 : 0);
