// Tipos de columna de la Ficha (v0.0.24) ↔ validación de datos del .xlsx, y bordes/fuente/tamaño editados.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/tipos.mjs  (deja /tmp/xlsx-salida/tipos.xlsx para openpyxl/LibreOffice)
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let bad = 0;
const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const J = (x) => JSON.stringify(x);

const file = {
  id: 't', name: 'Tipos', created: Date.UTC(2026, 10, 29), updated: Date.UTC(2026, 10, 29), rows: 20, cols: 8,
  cells: { A1: 'Nombre', B1: 'Importe', C1: 'Fecha', D1: 'Pagado', E1: 'Prioridad', F1: 'Hecho', G1: 'Con coma', H1: 'Texto',
    A2: 'Ana', B2: '10,5', C2: '01/12/2026', D2: 'Sí', E2: 'Alta', F2: 'VERDADERO', G2: 'a, b',
    A3: 'Beto', B3: 'x', C3: '02/12/2026', D3: 'No', E3: 'Baja', F3: 'FALSO' },
  styles: { A1: { fn: 'Times New Roman', fs: 16, bd: { b: { st: 'thick', c: '#C00000' } } }, A2: { bd: { t: { st: 'thick', c: '#C00000' }, l: { st: 'dotted', c: '#0070C0' } } } },
  colW: {}, rowH: {},
  tipos: { 1: { t: 'n' }, 2: { t: 'd' }, 3: { t: 'b' }, 4: { t: 'l', o: ['Alta', 'Media', 'Baja'] }, 5: { t: 'b' }, 6: { t: 'l', o: ['a, b', 'c'] }, 7: { t: 't' } },
};
const blob = await toXlsx(file);
const buf = Buffer.from(await blob.arrayBuffer());
writeFileSync(`${OUT}/tipos.xlsx`, buf);
const back = (await importAny('tipos.xlsx', buf));
const f2 = back.files[0];
check('número, fecha, Sí/No, lista y VERDADERO/FALSO vuelven como tipos', J(f2.tipos) === J({ 1: { t: 'n' }, 2: { t: 'd' }, 3: { t: 'b' }, 4: { t: 'l', o: ['Alta', 'Media', 'Baja'] }, 5: { t: 'b' } }), J(f2.tipos));
check('sin aviso de validación perdida', !back.lost.some((x) => /Validación/.test(x)), J(back.lost));
check('bordes, fuente y tamaño vuelven', J(f2.styles.A1) === J(file.styles.A1) && J(f2.styles.A2) === J(file.styles.A2), `${J(f2.styles.A1)} ${J(f2.styles.A2)}`);

// Encabezado de 2 filas: la validación empieza en la fila 3
const f3 = { ...file, vista: { niveles: 2 }, tipos: { 4: { t: 'l', o: ['Alta', 'Baja'] } } };
const b3 = Buffer.from(await (await toXlsx(f3)).arrayBuffer());
writeFileSync(`${OUT}/tipos-niveles.xlsx`, b3);
const r3 = (await importAny('n.xlsx', b3)).files[0];
check('con 2 filas de encabezado también vuelve', J(r3.tipos) === J({ 4: { t: 'l', o: ['Alta', 'Baja'] } }), J(r3.tipos));

// Sin tipos: no hay validaciones ni tipos al volver
const r4 = (await importAny('s.xlsx', Buffer.from(await (await toXlsx({ ...file, tipos: {} })).arrayBuffer()))).files[0];
check('sin tipos no agrega nada', r4.tipos === undefined, J(r4.tipos));
console.log(bad ? `${bad} MAL` : 'Todo OK');
process.exit(bad ? 1 : 0);
