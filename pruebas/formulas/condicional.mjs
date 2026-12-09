// Prueba de src/condicional.js (v0.2.3: formato condicional). Uso: node pruebas/formulas/condicional.mjs
import { cfCompute, cfRanges, cfRangeOk, cfShift, cfDesc, cfToExcel, cfFromExcel, cfRangeXlsx, cfNum } from '../../src/condicional.js';
import { makeCalc, isFormula, offsetRefs, FErr, valueText } from '../../src/formulas.js';
let mal = 0;
const check = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${ok ? '' : ` → ${JSON.stringify(got)} (esperado ${JSON.stringify(want)})`}`); };
// Hoja de prueba
function run(cells, rules, rows = 20, cols = 6) {
  const calc = makeCalc(cells);
  return cfCompute(rules, {
    rows, cols,
    cell: (r, c) => { const k = String.fromCharCode(65 + c) + (r + 1); const raw = cells[k]; if (!raw) return null; if (isFormula(raw)) { const v = calc.get(k); return v instanceof FErr ? { v: null, t: v.code, err: true } : { v, t: valueText(v) }; } return { v: raw, t: raw }; },
    formula: (f, dr, dc) => { try { const x = calc.evalText(offsetRefs(f, dr, dc)); return x instanceof FErr || (x && x.rng) ? null : x; } catch { return null; } },
  });
}
const keys = (m) => [...m.keys()].sort();
// Rangos
check('rango simple', cfRanges('B2:C3', 10, 5), [{ r1: 1, c1: 1, r2: 2, c2: 2 }]);
check('columna entera recortada', cfRanges('A:A', 10, 5), [{ r1: 0, r2: 9, c1: 0, c2: 0 }]);
check('filas enteras', cfRanges('2:3', 10, 5), [{ r1: 1, r2: 2, c1: 0, c2: 4 }]);
check('varios y $', cfRanges('$A$1:A2, C5', 10, 5), [{ r1: 0, c1: 0, r2: 1, c2: 0 }, { r1: 4, c1: 2, r2: 4, c2: 2 }]);
check('mal escrito', cfRangeOk('A1:ZZZZ'), false);
check('bien escrito', cfRangeOk('b2:b20, D:D'), true);
check('número con coma y %', [cfNum('1,5'), cfNum('50%'), cfNum('01/01/2026'), cfNum('hola')], [1.5, 0.5, 46023, null]);
// Comparaciones
const cells = { A1: '5', A2: '12', A3: 'texto', A4: '', A5: '10', A6: '=A1*3', B1: 'Pagado', B2: 'pendiente', B3: 'PAGADO', B4: 'Pago parcial' };
const R = { bg: '#FFC7CE' };
check('mayor que 9 (sin texto ni vacías; fórmula cuenta)', keys(run(cells, [{ r: 'A1:A6', t: 'gt', v: '9', ...R }])), ['A2', 'A5', 'A6']);
check('entre 5 y 10', keys(run(cells, [{ r: 'A1:A6', t: 'bt', v: '10', v2: '5', ...R }])), ['A1', 'A5']);
check('no está entre', keys(run(cells, [{ r: 'A1:A6', t: 'nb', v: '5', v2: '10', ...R }])), ['A2', 'A6']);
check('igual (sin mayúsculas)', keys(run(cells, [{ r: 'B1:B4', t: 'eq', v: 'pagado', ...R }])), ['B1', 'B3']);
check('contiene «pag»', keys(run(cells, [{ r: 'B1:B4', t: 'tx', v: 'pag', ...R }])), ['B1', 'B3', 'B4']);
check('empieza con «pago»', keys(run(cells, [{ r: 'B1:B4', t: 'ts', v: 'Pago', ...R }])), ['B4']);
check('vacía', keys(run(cells, [{ r: 'A1:A6', t: 'emp', ...R }])), ['A4']);
check('repetidos', keys(run({ A1: 'x', A2: 'y', A3: 'X', A4: 'z' }, [{ r: 'A1:A4', t: 'dup', ...R }])), ['A1', 'A3']);
check('únicos', keys(run({ A1: 'x', A2: 'y', A3: 'X', A4: 'z' }, [{ r: 'A1:A4', t: 'uni', ...R }])), ['A2', 'A4']);
check('los 2 mayores', keys(run(cells, [{ r: 'A1:A6', t: 'top', v: '2', ...R }])), ['A2', 'A6']);
check('los 50 % menores', keys(run(cells, [{ r: 'A1:A6', t: 'bot', v: '50', p: 1, ...R }])), ['A1', 'A5']);
check('sobre el promedio', keys(run(cells, [{ r: 'A1:A6', t: 'avga', ...R }])), ['A2', 'A6']);
check('con valor fórmula (=$A$5)', keys(run(cells, [{ r: 'A1:A3', t: 'lt', v: '=$A$5', ...R }])), ['A1']);
check('fórmula de fila (=$B1="Pagado")', keys(run(cells, [{ r: 'A1:B4', t: 'fx', v: '=$B1="Pagado"', ...R }])), ['A1', 'A3', 'B1', 'B3']);
check('error', keys(run({ A1: '=1/0', A2: '3' }, [{ r: 'A1:A2', t: 'err', ...R }])), ['A1']);
// Prioridad: la de más arriba pisa; lo que no se pisa se suma
const m = run(cells, [{ r: 'A1:A6', t: 'gt', v: '9', bg: '#C6EFCE' }, { r: 'A1:A6', t: 'gt', v: '0', bg: '#FFC7CE', b: 1 }]);
check('prioridad y suma', [m.get('A2'), m.get('A1')], [{ bg: '#C6EFCE', b: 1 }, { bg: '#FFC7CE', b: 1 }]);
// Escalas y barras
const s2 = run({ A1: '0', A2: '5', A3: '10' }, [{ r: 'A1:A3', t: 'cs2', c1: '#000000', c2: '#FFFFFF' }]);
check('escala de 2 colores', [s2.get('A1').bg, s2.get('A2').bg, s2.get('A3').bg], ['#000000', '#808080', '#FFFFFF']);
const s3 = run({ A1: '0', A2: '1', A3: '10' }, [{ r: 'A1:A3', t: 'cs3', c1: '#FF0000', c2: '#FFFFFF', c3: '#00FF00' }]);
check('escala de 3 colores (mediana al medio)', [s3.get('A1').bg, s3.get('A2').bg, s3.get('A3').bg], ['#FF0000', '#FFFFFF', '#00FF00']);
const db = run({ A1: '0', A2: '5', A3: '10', A4: 'x' }, [{ r: 'A1:A4', t: 'db', dc: '#638EC6' }]);
check('barras de datos', [db.get('A1').db.p, db.get('A2').db.p, db.get('A3').db.p, db.has('A4')], [0, 50, 100, false]);
// Insertar / eliminar
check('insertar 2 filas arriba corre el rango', cfShift([{ r: 'A2:A5', t: 'emp' }], 'r', 0, 1, 2).map((x) => x.r), ['A4:A7']);
check('insertar adentro agranda', cfShift([{ r: 'A2:A5', t: 'emp' }], 'r', 3, 1, 1).map((x) => x.r), ['A2:A6']);
check('eliminar todo el rango saca la regla', cfShift([{ r: 'B2:B3', t: 'emp' }], 'c', 1, -1, 1), []);
check('columna entera no cambia al insertar filas', cfShift([{ r: 'A:A', t: 'emp' }], 'r', 0, 1, 1).map((x) => x.r), ['A:A']);
check('insertar columna corre «A:B»', cfShift([{ r: 'A:B', t: 'emp' }], 'c', 0, 1, 1).map((x) => x.r), ['B:C']);
check('descripción', [cfDesc({ t: 'gt', v: '10' }), cfDesc({ t: 'bt', v: '1', v2: '5' }), cfDesc({ t: 'tx', v: 'hola' }), cfDesc({ t: 'top', v: '10', p: 1 })], ['Mayor que 10', 'Entre 1 y 5', 'El texto contiene «hola»', 'Los 10 % mayores']);
// .xlsx
const toEn = (f) => f.replace('Pagado', 'Pagado'); const toEs = (f) => f;
const x1 = cfToExcel({ t: 'gt', v: '1,5', bg: '#FFC7CE', fc: '#9C0006', b: 1 }, 'A1', toEn, 1);
check('a Excel: mayor que', [x1.type, x1.operator, x1.formulae, x1.style.fill.bgColor.argb, x1.style.font.bold], ['cellIs', 'greaterThan', ['1.5'], 'FFFFC7CE', true]);
check('a Excel: texto', cfToExcel({ t: 'tx', v: 'si', bg: '#FFC7CE' }, 'B2', toEn, 2).formulae, ['NOT(ISERROR(SEARCH("si",B2)))']);
check('de Excel: mayor que', cfFromExcel(x1, 'A1:A9', toEs), { r: 'A1:A9', t: 'gt', v: '1,5', fc: '#9C0006', b: 1, bg: '#FFC7CE' });
check('de Excel: escala', cfFromExcel(cfToExcel({ t: 'cs3' }, 'A1', toEn, 1), 'A1:A3', toEs), { r: 'A1:A3', t: 'cs3', c1: '#F8696B', c2: '#FFEB84', c3: '#63BE7B' });
check('de Excel: íconos no', cfFromExcel({ type: 'iconSet' }, 'A1', toEs), null);
check('rango para Excel', cfRangeXlsx('A1:A3, C:C', 5, 4), 'A1:A3 C1:C5');
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');
process.exit(mal ? 1 : 0);
