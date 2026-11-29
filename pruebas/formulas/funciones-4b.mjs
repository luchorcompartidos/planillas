// Prueba de las funciones del paso 10 / 4b-1 (v0.0.22): condicionales, búsqueda, fechas, CONCAT y UNIRCADENAS.
// En Node, sin nada más. Uso (desde la raíz del repo): node pruebas/formulas/funciones-4b.mjs
import { makeCalc, displayValue, translateFormula, autoNf, dateLook, shiftRefs, FErr, FUNCS } from '../../src/formulas.js';
import { formatNumber } from '../../src/formato.js';

let mal = 0; let ok = 0;
const eq = (name, got, want) => {
  const g = got instanceof FErr ? got.code : got;
  const good = JSON.stringify(g) === JSON.stringify(want);
  if (good) ok++; else { mal++; console.log(`MAL ${name} → ${JSON.stringify(g)} (esperaba ${JSON.stringify(want)})`); }
};
const f = (formula, extra = {}) => makeCalc({ ...extra, Z99: formula }).get('Z99');

// Tabla de ejemplo: A = categoría, B = producto, C = importe, D = fecha
const T = {
  A1: 'Categoría', B1: 'Producto', C1: 'Importe', D1: 'Fecha',
  A2: 'Bebidas', B2: 'Agua', C2: '100', D2: '05/01/2026',
  A3: 'Almacén', B3: 'Arroz', C3: '1500', D3: '20/01/2026',
  A4: 'Bebidas', B4: 'Jugo', C4: '800', D4: '03/02/2026',
  A5: 'Limpieza', B5: 'Lavandina', C5: '1200', D5: '15/02/2026',
  A6: 'Bebidas', B6: 'Gaseosa', C6: '=C2*20', D6: '01/03/2026',
  A7: '', B7: 'Sin categoría', C7: '50',
};
const t = (formula) => f(formula, T);

// SUMAR.SI / CONTAR.SI / PROMEDIO.SI
eq('SUMAR.SI texto', t('=SUMAR.SI(A2:A7;"Bebidas";C2:C7)'), 2900);
eq('SUMAR.SI sin mayúsculas', t('=SUMAR.SI(A2:A7;"bebidas";C2:C7)'), 2900);
eq('SUMAR.SI >', t('=SUMAR.SI(C2:C7;">1000")'), 4700);
eq('SUMAR.SI >= coma decimal', t('=SUMAR.SI(C2:C7;">=1200,0")'), 4700);
eq('SUMAR.SI <>', t('=SUMAR.SI(A2:A7;"<>Bebidas";C2:C7)'), 2750);
eq('SUMAR.SI comodín', t('=SUMAR.SI(B2:B7;"A*";C2:C7)'), 1600);
eq('SUMAR.SI ?', t('=SUMAR.SI(B2:B7;"J???";C2:C7)'), 800);
eq('SUMAR.SI con criterio en celda', f('=SUMAR.SI(A2:A7;E1;C2:C7)', { ...T, E1: 'Almacén' }), 1500);
eq('SUMAR.SI rango_suma de una celda (se extiende)', t('=SUMAR.SI(A2:A7;"Bebidas";C2)'), 2900);
eq('SUMAR.SI columnas enteras', t('=SUMAR.SI(A:A;"Bebidas";C:C)'), 2900);
eq('SUMAR.SI fechas', t('=SUMAR.SI(D2:D7;">=01/02/2026";C2:C7)'), 4000);
eq('SUMAR.SI número', t('=SUMAR.SI(C2:C7;800)'), 800);
eq('CONTAR.SI texto', t('=CONTAR.SI(A2:A7;"Bebidas")'), 3);
eq('CONTAR.SI vacías ""', t('=CONTAR.SI(A2:A7;"")'), 1);
eq('CONTAR.SI vacías en rango grande', f('=CONTAR.SI(A1:A100;"")', { A1: 'x', A2: 'y' }), 98);
eq('CONTAR.SI no vacías "<>"', t('=CONTAR.SI(A2:A7;"<>")'), 5);
eq('CONTAR.SI <', t('=CONTAR.SI(C2:C7;"<1000")'), 3);
eq('CONTAR.SI <> número (cuenta textos y vacías)', f('=CONTAR.SI(A1:A4;"<>5")', { A1: '5', A2: 'x', A4: '6' }), 3);
eq('CONTAR.SI texto "5" = número', f('=CONTAR.SI(A1:A3;"5")', { A1: '5', A2: '5,0', A3: 'cinco' }), 2);
eq('CONTAR.SI VERDADERO', f('=CONTAR.SI(A1:A3;VERDADERO)', { A1: 'VERDADERO', A2: 'FALSO', A3: '=1=1' }), 2);
eq('CONTAR.SI sin rango', t('=CONTAR.SI(5;5)'), '#¡VALOR!');
eq('PROMEDIO.SI', t('=PROMEDIO.SI(A2:A7;"Bebidas";C2:C7)'), 2900 / 3 > 0 ? Number((2900 / 3).toPrecision(15)) : 0);
eq('PROMEDIO.SI sin datos', t('=PROMEDIO.SI(A2:A7;"Nada";C2:C7)'), '#¡DIV/0!');
eq('SUMAR.SI error en lo sumado', f('=SUMAR.SI(A1:A2;"x";B1:B2)', { A1: 'x', B1: '=1/0', A2: 'y' }), '#¡DIV/0!');

// .CONJUNTO
eq('SUMAR.SI.CONJUNTO', t('=SUMAR.SI.CONJUNTO(C2:C7;A2:A7;"Bebidas";C2:C7;">500")'), 2800);
eq('SUMAR.SI.CONJUNTO con fechas', t('=SUMAR.SI.CONJUNTO(C2:C7;D2:D7;">=01/01/2026";D2:D7;"<01/02/2026")'), 1600);
eq('SUMAR.SI.CONJUNTO tamaños distintos', t('=SUMAR.SI.CONJUNTO(C2:C7;A2:A6;"Bebidas")'), '#¡VALOR!');
eq('SUMAR.SI.CONJUNTO pares incompletos', t('=SUMAR.SI.CONJUNTO(C2:C7;A2:A7)'), '#¡VALOR!');
eq('CONTAR.SI.CONJUNTO', t('=CONTAR.SI.CONJUNTO(A2:A7;"Bebidas";C2:C7;"<1000")'), 2);
eq('CONTAR.SI.CONJUNTO vacías en los dos', f('=CONTAR.SI.CONJUNTO(A1:A10;"";B1:B10;"")', { A1: 'x', B2: 'y' }), 8);

// BUSCARV
eq('BUSCARV exacto', t('=BUSCARV("Jugo";B2:C7;2;FALSO)'), 800);
eq('BUSCARV exacto con 0', t('=BUSCARV("jugo";B2:C7;2;0)'), 800);
eq('BUSCARV exacto argumento vacío = FALSO', t('=BUSCARV("Arroz";B2:C7;2;)'), 1500);
eq('BUSCARV comodín', t('=BUSCARV("Lav*";B2:D7;2;FALSO)'), 1200);
eq('BUSCARV no está', t('=BUSCARV("Pan";B2:C7;2;FALSO)'), '#N/D');
eq('BUSCARV columna de más', t('=BUSCARV("Jugo";B2:C7;3;FALSO)'), '#¡REF!');
eq('BUSCARV columna 0', t('=BUSCARV("Jugo";B2:C7;0;FALSO)'), '#¡VALOR!');
eq('BUSCARV columnas enteras', t('=BUSCARV("Gaseosa";B:C;2;FALSO)'), 2000);
eq('BUSCARV resultado vacío = 0', t('=BUSCARV("Sin categoría";B2:D7;3;FALSO)'), 0);
eq('BUSCARV buscado vacío', t('=BUSCARV(Z1;B2:C7;2;FALSO)'), '#N/D');
const TR = { A1: '0', B1: 'Insuficiente', A2: '4', B2: 'Aprobado', A3: '7', B3: 'Muy bien', A4: '9', B4: 'Excelente' };
eq('BUSCARV aproximado (por defecto)', f('=BUSCARV(8;A1:B4;2)', TR), 'Muy bien');
eq('BUSCARV aproximado justo', f('=BUSCARV(4;A1:B4;2;VERDADERO)', TR), 'Aprobado');
eq('BUSCARV aproximado mayor', f('=BUSCARV(100;A1:B4;2)', TR), 'Excelente');
eq('BUSCARV aproximado menor que todo', f('=BUSCARV(-1;A1:B4;2)', TR), '#N/D');
eq('BUSCARV número no encuentra texto', f('=BUSCARV(5;A1:B2;2;FALSO)', { A1: 'a5', B1: 'x', A2: '5', B2: 'y' }), 'y');

// BUSCARX
eq('BUSCARX', t('=BUSCARX("Arroz";B2:B7;C2:C7)'), 1500);
eq('BUSCARX hacia la izquierda', t('=BUSCARX("Lavandina";B2:B7;A2:A7)'), 'Limpieza');
eq('BUSCARX no está', t('=BUSCARX("Pan";B2:B7;C2:C7)'), '#N/D');
eq('BUSCARX si_no_está', t('=BUSCARX("Pan";B2:B7;C2:C7;"no hay")'), 'no hay');
eq('BUSCARX desde el final', t('=BUSCARX("Bebidas";A2:A7;B2:B7;;0;-1)'), 'Gaseosa');
eq('BUSCARX desde el principio', t('=BUSCARX("Bebidas";A2:A7;B2:B7)'), 'Agua');
eq('BUSCARX siguiente menor', f('=BUSCARX(8;A1:A4;B1:B4;;-1)', TR), 'Muy bien');
eq('BUSCARX siguiente mayor', f('=BUSCARX(8;A1:A4;B1:B4;;1)', TR), 'Excelente');
eq('BUSCARX siguiente mayor sin orden', f('=BUSCARX(5;A1:A4;B1:B4;;1)', { A1: '9', B1: 'a', A2: '6', B2: 'b', A3: '1', B3: 'c', A4: '7', B4: 'd' }), 'b');
eq('BUSCARX comodín (modo 2)', t('=BUSCARX("G*";B2:B7;C2:C7;;2)'), 2000);
eq('BUSCARX sin comodín (modo 0)', t('=BUSCARX("G*";B2:B7;C2:C7)'), '#N/D');
eq('BUSCARX horizontal', f('=BUSCARX("feb";A1:C1;A2:C2)', { A1: 'ene', B1: 'feb', C1: 'mar', A2: '1', B2: '2', C2: '3' }), 2);
eq('BUSCARX largos distintos', t('=BUSCARX("Agua";B2:B7;C2:C6)'), '#¡VALOR!');
eq('BUSCARX varias columnas dentro de SUMA', f('=SUMA(BUSCARX("b";A1:A2;B1:C2))', { A1: 'a', B1: '1', C1: '2', A2: 'b', B2: '10', C2: '20' }), 30);
eq('BUSCARX varias columnas sola', f('=BUSCARX("b";A1:A2;B1:C2)', { A1: 'a', B1: '1', C1: '2', A2: 'b', B2: '10', C2: '20' }), '#¡VALOR!');

// COINCIDIR e INDICE
eq('COINCIDIR exacto', t('=COINCIDIR("Jugo";B2:B7;0)'), 3);
eq('COINCIDIR aproximado', f('=COINCIDIR(8;A1:A4)', TR), 3);
eq('COINCIDIR descendente', f('=COINCIDIR(5;A1:A4;-1)', { A1: '9', A2: '7', A3: '4', A4: '0' }), 2);
eq('COINCIDIR no está', t('=COINCIDIR("Pan";B2:B7;0)'), '#N/D');
eq('COINCIDIR en fila', f('=COINCIDIR("mar";A1:C1;0)', { A1: 'ene', B1: 'feb', C1: 'mar' }), 3);
eq('INDICE fila y columna', t('=INDICE(A2:C7;3;2)'), 'Jugo');
eq('INDICE vector', t('=INDICE(C2:C7;2)'), 1500);
eq('INDICE fila', f('=INDICE(A1:C1;2)', { A1: 'ene', B1: 'feb', C1: 'mar' }), 'feb');
eq('INDICE + COINCIDIR', t('=INDICE(C2:C7;COINCIDIR("Lavandina";B2:B7;0))'), 1200);
eq('INDICE fuera', t('=INDICE(A2:C7;9;1)'), '#¡REF!');
eq('INDICE columna entera en SUMA', t('=SUMA(INDICE(A2:C7;0;3))'), 5650);
eq('INDICE fila entera en CONTARA', t('=CONTARA(INDICE(A2:D7;2;0))'), 4);
eq('INDICE vacía = 0', t('=INDICE(D2:D7;6)'), 0);

// Fechas
const hoy = new Date();
const serialHoy = (Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(1899, 11, 30)) / 86400000;
eq('HOY', t('=HOY()'), serialHoy);
eq('AHORA (mismo día)', Math.floor(t('=AHORA()')), serialHoy);
eq('HOY con argumentos', t('=HOY(1)'), '#¡VALOR!');
eq('FECHA', t('=FECHA(2026;12;25)'), 46381);
eq('FECHA mes 13', t('=FECHA(2026;13;1)'), t('=FECHA(2027;1;1)'));
eq('FECHA día 0', t('=FECHA(2026;3;0)'), t('=FECHA(2026;2;28)'));
eq('FECHA año corto', t('=FECHA(26;1;1)'), t('=FECHA(1926;1;1)'));
eq('FECHA año malo', t('=FECHA(10000;1;1)'), '#¡NUM!');
eq('DIA de texto', t('=DIA(D4)'), 3);
eq('MES de texto', t('=MES(D4)'), 2);
eq('AÑO de texto', t('=AÑO(D4)'), 2026);
eq('AÑO sin acento', t('=ANO(FECHA(2030;5;6))'), 2030);
eq('DÍA con acento', t('=DÍA(FECHA(2030;5;6))'), 6);
eq('MES de AHORA', t('=MES(AHORA())'), hoy.getMonth() + 1);
eq('DIA negativo', t('=DIA(-1)'), '#¡NUM!');
eq('DIA de texto que no es fecha', t('=DIA("hola")'), '#¡VALOR!');
eq('resta de fechas', t('=FECHA(2026;12;25)-FECHA(2026;12;1)'), 24);
eq('autoNf HOY', autoNf('=HOY()'), 'dd/mm/yyyy');
eq('autoNf HOY+30', autoNf('=HOY()+30'), 'dd/mm/yyyy');
eq('autoNf 30+FECHA', autoNf('=30+FECHA(2026;1;1)'), 'dd/mm/yyyy');
eq('autoNf AHORA', autoNf('=AHORA()'), 'dd/mm/yyyy hh:mm');
eq('autoNf resta de fechas', autoNf('=HOY()-FECHA(2026;1;1)'), null);
eq('autoNf DIA', autoNf('=DIA(HOY())'), null);
eq('autoNf texto', autoNf('hola'), null);
{ // celda con fecha + días (como Excel): fecha escrita, con formato propio o de otra fórmula
  const cells = { A1: '05/01/2026', A2: '=A1+30', A3: '=A2+1', A4: '=A1-A2', B1: '46000', A5: '=B1+1', A6: '=C1+1', C1: '7', A7: '=7+A1' };
  const look = dateLook(cells, { B1: { nf: 'dd/mm/yyyy' }, C1: { nf: '#,##0.00' } });
  eq('fecha escrita + días', autoNf(cells.A2, look), 'dd/mm/yyyy');
  eq('cadena de fechas', autoNf(cells.A3, look), 'dd/mm/yyyy');
  eq('resta de dos fechas = días', autoNf(cells.A4, look), null);
  eq('formato de fecha propio', autoNf(cells.A5, look), 'dd/mm/yyyy');
  eq('formato de número no se pasa', autoNf(cells.A6, look), null);
  eq('días + fecha', autoNf(cells.A7, look), 'dd/mm/yyyy');
  eq('circular no cuelga', autoNf('=Z1+1', dateLook({ Z1: '=Z1+1' }, {})), null);
}
eq('se ve como fecha', displayValue(t('=FECHA(2026;12;25)'), autoNf('=FECHA(2026;12;25)')), '25/12/2026');
eq('AHORA se ve con hora', /^\d\d\/\d\d\/\d{4} \d\d:\d\d$/.test(formatNumber(t('=AHORA()'), 'dd/mm/yyyy hh:mm')), true);
eq('volátil', makeCalc({ A1: '=HOY()+1' }).hasVolatile(), true);
eq('no volátil', makeCalc({ A1: '=SUMA(B1:B2)', A2: 'HOY()' }).hasVolatile(), false);

// CONCAT y UNIRCADENAS
eq('CONCAT', t('=CONCAT(B2;" - ";A2)'), 'Agua - Bebidas');
eq('CONCAT rango', f('=CONCAT(A1:C1)', { A1: 'a', B1: '1', C1: 'c' }), 'a1c');
eq('UNIRCADENAS ignora vacías', f('=UNIRCADENAS(", ";VERDADERO;A1:A4)', { A1: 'a', A2: '', A3: 'b', A4: 'c' }), 'a, b, c');
eq('UNIRCADENAS con vacías', f('=UNIRCADENAS("-";FALSO;A1:A4)', { A1: 'a', A3: 'b', A4: 'c' }), 'a--b-c');
eq('UNIRCADENAS sueltos', t('=UNIRCADENAS("/";1;"x";B2;5)'), 'x/Agua/5');
eq('UNIRCADENAS pocos argumentos', t('=UNIRCADENAS("/";1)'), '#¡VALOR!');
eq('UNIRCADENAS error', f('=UNIRCADENAS("/";1;A1)', { A1: '=1/0' }), '#¡DIV/0!');

// Ida y vuelta con el .xlsx (inglés; las funciones nuevas de Excel con _xlfn.)
const ida = [
  ['=SUMAR.SI(A2:A7;"Bebidas";C2:C7)', 'SUMIF(A2:A7,"Bebidas",C2:C7)'],
  ['=SUMAR.SI.CONJUNTO(C:C;A:A;"x";B:B;">5")', 'SUMIFS(C:C,A:A,"x",B:B,">5")'],
  ['=CONTAR.SI.CONJUNTO(A1:A5;"<>")', 'COUNTIFS(A1:A5,"<>")'],
  ['=PROMEDIO.SI(A1:A5;">0")', 'AVERAGEIF(A1:A5,">0")'],
  ['=BUSCARV(E1;A1:C9;3;FALSO)', 'VLOOKUP(E1,A1:C9,3,FALSE)'],
  ['=BUSCARX(E1;A1:A9;C1:C9;"no";0;-1)', '_xlfn.XLOOKUP(E1,A1:A9,C1:C9,"no",0,-1)'],
  ['=INDICE(C1:C9;COINCIDIR(E1;A1:A9;0))', 'INDEX(C1:C9,MATCH(E1,A1:A9,0))'],
  ['=FECHA(AÑO(HOY());MES(A1);DIA(A1))+AHORA()', 'DATE(YEAR(TODAY()),MONTH(A1),DAY(A1))+NOW()'],
  ['=CONCAT(A1;"-";B1)', '_xlfn.CONCAT(A1,"-",B1)'],
  ['=UNIRCADENAS(", ";VERDADERO;A1:A9)', '_xlfn.TEXTJOIN(", ",TRUE,A1:A9)'],
];
for (const [es, en] of ida) {
  eq(`a inglés ${es}`, translateFormula(es, 'en'), en);
  eq(`desde inglés ${en}`, translateFormula(en, 'es'), es);
}
eq('desde inglés sin prefijo', translateFormula('XLOOKUP(A1,B:B,C:C)', 'es'), '=BUSCARX(A1;B:B;C:C)');
eq('desde inglés minúsculas', translateFormula('_xlfn.textjoin(",",1,A1:A2)', 'es'), '=UNIRCADENAS(",";1;A1:A2)');
eq('insertar fila corre los rangos', shiftRefs('=SUMAR.SI(A2:A7;"x";C2:C7)', 'r', 4, 1), '=SUMAR.SI(A2:A8;"x";C2:C8)');

// Lista de la barra fx: grupos seguidos (sin repetir un grupo más abajo) y nombres únicos
const grupos = []; for (const x of FUNCS) if (grupos[grupos.length - 1] !== x.g) grupos.push(x.g);
eq('grupos de fx sin repetir', grupos.length, new Set(grupos).size);
eq('nombres únicos', new Set(FUNCS.map((x) => x.es)).size, FUNCS.length);
eq('cantidad de funciones', FUNCS.length, 46);

console.log(`${ok} bien, ${mal} mal`);
if (mal) process.exit(1);
