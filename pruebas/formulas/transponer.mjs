// Prueba en Node de transposeRefs (v0.0.34, pegado especial «Transponer»): node pruebas/formulas/transponer.mjs
import { transposeRefs } from '../../src/formulas.js';
let mal = 0;
const check = (name, got, want) => { const ok = got === want; if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name} → ${got}${ok ? '' : ` (esperado ${want})`}`); };
// G2 (=G1*3) transpuesta a N1 (copiado desde G1): G1 pasa a M1
check('relativa: arriba → a la izquierda', transposeRefs('=G1*3', { r: 1, c: 6 }, { r: 0, c: 13 }), '=M1*3');
check('rango de arriba → a la izquierda', transposeRefs('=SUMA(A1:A3)', { r: 3, c: 0 }, { r: 0, c: 5 }), '=SUMA(C1:E1)');
check('absoluta queda', transposeRefs('=$B$1+A1', { r: 1, c: 0 }, { r: 0, c: 1 }), '=$B$1+A1');
check('mixta: la parte fija queda, la otra se corre', transposeRefs('=$A2', { r: 1, c: 1 }, { r: 3, c: 4 }), '=$A4');
check('otra hoja', transposeRefs('=Hoja2!B1', { r: 1, c: 1 }, { r: 1, c: 1 }), '=Hoja2!A2');
check('se sale de la planilla: #¡REF!', /#¡REF!/.test(transposeRefs('=A1', { r: 0, c: 3 }, { r: 0, c: 0 })) ? 'ref' : 'no', 'ref');
console.log(mal ? `${mal} MAL` : 'TODO OK');
