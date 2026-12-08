// v0.2.2: color de la pestaña de cada hoja (tc) → .xlsx (tabColor) → de vuelta igual.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/color-pestana.mjs
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const file = {
  id: 'x', name: 'Colores', created: 0, updated: 0, rows: 3, cols: 2, cells: { A1: 'uno' }, styles: {}, colW: {}, rowH: {}, tc: '#C00000',
  hojas: [{ id: 'h2', n: 'Sin color', o: 1, rows: 3, cols: 2, cells: { A1: 'dos' }, styles: {}, colW: {}, rowH: {} },
    { id: 'h3', n: 'Verde', o: 2, rows: 3, cols: 2, cells: { A1: 'tres' }, styles: {}, colW: {}, rowH: {}, tc: '#00b050' }],
};
const x = await toXlsx(file);
const buf = Buffer.from(await x.arrayBuffer());
writeFileSync(`${OUT}/color-pestana.xlsx`, buf);
const back = await importAny('color-pestana.xlsx', buf, { choose: async () => 'book' });
const f = back.files[0];
check('la primera vuelve con su color', f.tc === '#C00000', f.tc);
check('la sin color, sin color', f.hojas[0].tc === undefined, f.hojas[0].tc);
check('la verde vuelve (en mayúsculas)', f.hojas[1].tc === '#00B050', f.hojas[1].tc);
console.log(mal ? `${mal} MAL` : 'todo OK');
