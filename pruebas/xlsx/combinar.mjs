// Celdas combinadas (v0.0.25, paso 9 / 3c-2) ↔ mergeCells del .xlsx.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/combinar.mjs  (deja /tmp/xlsx-salida/combinar.xlsx para openpyxl/LibreOffice)
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let bad = 0;
const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const J = (x) => JSON.stringify(x);
// Sin importar el orden de las claves (los bordes vuelven en el orden t, r, b, l)
const S = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));

const thick = { st: 'thick', c: '#C00000' };
const file = {
  id: 'm', name: 'Combinadas', created: Date.UTC(2026, 10, 29), updated: Date.UTC(2026, 10, 29), rows: 10, cols: 6,
  cells: { A1: 'Ventas 2026', A2: 'Zona', B2: 'Enero', C2: 'Febrero', A3: 'Norte', B3: '10', C3: '20', A5: 'Sur', B5: '5', E2: 'Nota larga' },
  // Contorno grueso de A1:C1: la de arriba a la izquierda y las tapadas guardan cada una su parte (como Excel)
  styles: {
    A1: { b: 1, ha: 'center', bd: { t: thick, l: thick, b: thick } }, B1: { bd: { t: thick, b: thick } }, C1: { bd: { t: thick, r: thick, b: thick } },
    A5: { bg: '#FFF2CC' },
  },
  colW: {}, rowH: {},
  merges: ['A1:C1', 'A5:A6', 'E2:F4'],
};
const blob = await toXlsx(file);
const buf = Buffer.from(await blob.arrayBuffer());
writeFileSync(`${OUT}/combinar.xlsx`, buf);
const back = await importAny('combinar.xlsx', buf);
const f2 = back.files[0];
check('las combinadas vuelven', J([...(f2.merges || [])].sort()) === J(['A1:C1', 'A5:A6', 'E2:F4']), J(f2.merges));
check('sin aviso de combinadas separadas', !back.lost.some((x) => /combinadas/.test(x)), J(back.lost));
check('el valor queda en la de arriba a la izquierda', f2.cells.A1 === 'Ventas 2026' && f2.cells.E2 === 'Nota larga' && !f2.cells.B1 && !f2.cells.F4, J(f2.cells));
check('las tapadas conservan su formato (bordes del contorno)', S(f2.styles.C1) === S(file.styles.C1) && S(f2.styles.B1) === S(file.styles.B1), `${J(f2.styles.B1)} ${J(f2.styles.C1)}`);
check('la de arriba a la izquierda conserva el suyo', S(f2.styles.A1) === S(file.styles.A1), J(f2.styles.A1));
check('filas y columnas llegan hasta la combinada', f2.rows >= 6 && f2.cols >= 6, `${f2.rows} × ${f2.cols}`);

// Sin combinadas: no aparece la clave
const r4 = (await importAny('s.xlsx', Buffer.from(await (await toXlsx({ ...file, merges: [] })).arrayBuffer()))).files[0];
check('sin combinadas no agrega nada', r4.merges === undefined, J(r4.merges));
// Una combinada con un valor escondido en una tapada (de otra versión): el .xlsx lleva solo el de la primera
const r5 = (await importAny('t.xlsx', Buffer.from(await (await toXlsx({ ...file, cells: { ...file.cells, B1: 'escondido' } })).arrayBuffer()))).files[0];
check('un valor en una tapada no aparece', !r5.cells.B1 && r5.cells.A1 === 'Ventas 2026', J(r5.cells.B1));
console.log(bad ? `${bad} MAL` : 'Todo OK');
process.exit(bad ? 1 : 0);
