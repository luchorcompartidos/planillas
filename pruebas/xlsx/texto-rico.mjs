// v0.2.1: formato en una parte del texto (styles.rt) → .xlsx con texto enriquecido de Excel → de vuelta igual.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/texto-rico.mjs
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
const file = {
  id: 'x', name: 'Texto rico', created: 0, updated: 0, rows: 20, cols: 5,
  cells: { A1: 'Hola mundo lindo', A2: 'Todo en negrita menos esto', A3: 'Sin partes', B1: '=1+2' },
  styles: {
    A1: { rt: [[0, 4, { fc: '#C00000' }], [5, 10, { b: 1, u: 1 }]] },
    A2: { b: 1, rt: [[21, 26, { b: 0, i: 1 }]] },
    A3: { i: 1 },
  },
  colW: {}, rowH: {},
};
const x = await toXlsx(file);
const buf = Buffer.from(await x.arrayBuffer());
writeFileSync(`${OUT}/texto-rico.xlsx`, buf);
const back = await importAny('texto-rico.xlsx', buf);
const f2 = back.files[0];
let bad = 0;
const eq = (got, want, what) => { const A = JSON.stringify(want); const B = JSON.stringify(got); if (A !== B) { bad++; console.log('DIFERENTE', what, '\n  esperado', A, '\n  vuelto  ', B); } else console.log('OK', what); };
eq(f2.cells.A1, 'Hola mundo lindo', 'texto A1');
eq(f2.styles.A1 && f2.styles.A1.rt, file.styles.A1.rt, 'partes de A1 (rojo y negrita+subrayado)');
eq(f2.styles.A2 && f2.styles.A2.b, 1, 'A2 en negrita');
eq(f2.styles.A2 && f2.styles.A2.rt, file.styles.A2.rt, 'A2: «esto» sin negrita y en cursiva');
eq(f2.styles.A3, { i: 1 }, 'A3 sin partes');
console.log('avisos:', JSON.stringify(back.warnings || back.lost || ''));
console.log(bad ? `${bad} DIFERENTES` : 'TEXTO RICO IDA Y VUELTA OK');
