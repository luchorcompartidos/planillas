# DESARROLLO — Planillas (nombre definitivo a elegir)

> Archivo para retomar el trabajo en un chat nuevo.
> Uso: *"Seguimos con Planillas, paso [X]. Leé `DESARROLLO.md` del repo luchorcompartidos/planillas."*
> Estructura según `plantilla/DESARROLLO.md` del repo home. Es **el resumen**: el detalle completo (pruebas paso a paso, todas las decisiones, pendientes, datos técnicos e historial) está en **`DESARROLLO-TECNICO.md`**. Leer de ese archivo **solo el tema que se va a tocar** (`grep -n "tema" DESARROLLO-TECNICO.md`), no entero (pesa ~100 KB).
> Al cerrar cada etapa: actualizar secciones 1, 2, 3 y 7 de este archivo y sumar el detalle en `DESARROLLO-TECNICO.md` (A a E); subir los dos al repo. Además, revisar si lo hecho deja algo nuevo para `plantilla/APK-DISPOSITIVOS-VIEJOS.md` del repo home y, si corresponde, actualizarla (sección del tema + Historial) y subirla. No hace falta que el usuario lo pida.

---

## 1. Ficha rápida
| Campo | Valor |
|---|---|
| App | Planillas (nombre definitivo a elegir) |
| Repo | luchorcompartidos/planillas |
| URL publicada | https://luchorcompartidos.github.io/planillas/ |
| Tipo | Web + Android (Capacitor, un solo código, como ANote...) + Windows como **PWA** (la misma web instalada desde Edge/Chrome) |
| Estado | Prototipo (paso 9 terminado: de la 3c-1 a la 3c-3c-2 publicadas; sigue elegir el próximo paso, sección 3) |
| Última versión (Release) | v0.0.30 — 2026-11-29 |
| Se conecta con | Firebase, proyecto **notas-pro-2026** (el mismo de ANote..., mismas cuentas; datos separados) |
| Dispositivos viejos (Android 5/6) | **Sí**: aplicar `plantilla/APK-DISPOSITIVOS-VIEJOS.md` del repo home (sección 8, Capacitor) en cada cambio y, al cerrar cada etapa, revisar si lo hecho deja algo nuevo para esa guía y, si corresponde, actualizarla (sección del tema + Historial) y subirla al repo home. Meta: un solo APK universal para el celular y las dos tablets, como ANote... |

## 2. Etapa actual
**v0.0.30 — Paso 9, parte 3c-3c-2: dibujar solo lo visible, resto** (2026-11-29; Release Patch; hecha entera en un chat). Con esto el **paso 9 queda terminado**.
- **Grilla, columnas:** desde **30 columnas** dibuja las inmovilizadas y una ventana de ±8 columnas alrededor de lo que se ve; a cada lado, una celda espaciadora con el ancho de las que faltan (en el encabezado y en cada fila). Se combina con la ventana de filas de la v0.0.29. Sigue andando: ir lejos (cuadro de nombre, flechas, Tab), inmovilizar columnas estando a la derecha, rangos anchos, combinadas a lo ancho (entran enteras), zoom, insertar columnas.
- **Reporte:** desde **200 renglones** (filas y títulos de grupo, después de buscar, filtrar y plegar) dibuja las filas fijas y una ventana de ±30; el resto, dos filas espaciadoras. Anda con filtros, buscador, grupos plegables, filas fijas, encabezado de varias filas, zoom e ir a la Ficha y volver. El ancho de las columnas se calcula midiendo el texto de **todas** las filas, así no cambia al desplazar.
- 80 columnas: ~12 en el DOM; 3000 registros en el Reporte: ~43 filas en el DOM. Código: `colIdx`, `cWindow`, `cMeasure` y demás después de `vBring()` (que ahora trae fila y columna); `repBodyHtml`, `repBody`, `rCheck`, `repAutoWidths` antes de `renderReport()` en `main.js`. Prueba nueva: `pruebas/app/grilla-reporte-3c3c2.mjs`; las anteriores siguen igual. Detalle: `DESARROLLO-TECNICO.md` (A paso 20, B, C, D y E, «3c-3c-2»).

## 3. Próximos pasos
1. **Usuario — probar** (paso a paso en `DESARROLLO-TECNICO.md`, sección A, con la misma numeración de antes):
   - Reglas de Firestore (bloque v0.0.12): comprobar que estén pegadas (A, paso 1).
   - Sin probar todavía: v0.0.3 a v0.0.13 (pasos 1 y 2), fusión por celda v0.0.14 (3), 3a v0.0.15/17 (4), 3b v0.0.16 (5), 4a v0.0.18 (6), Deshacer v0.0.19 (7), Google v0.0.20 (8), Windows PWA v0.0.21 (11), 4b-1 v0.0.22 (12), 4b-2 v0.0.23 (13), 3c-1 v0.0.24 (14), 3c-2 v0.0.25 (15), 3c-3a v0.0.26 (16), 3c-3b-1 v0.0.27 (17), 3c-3b-2 v0.0.28 (18), 3c-3c-1 v0.0.29 (19) y **3c-3c-2 v0.0.30 (20)**, sobre todo en las tablets con una planilla de miles de filas y una muy ancha.
2. **Elegir el próximo paso** (el paso 9 quedó terminado): por ejemplo, entre los pendientes de la sección 5 —nombre de la app y logo, límite razonable de filas/columnas, «Abrir con…» `.xlsx`/`.csv`, Deshacer de las hojas—, o algo nuevo. Para retomar: «Seguimos con Planillas. Leé DESARROLLO.md» y decir el paso.

## 4. Decisiones tomadas (las principales; todas en `DESARROLLO-TECNICO.md`, sección B)
- 2026-11-29 (v0.0.30) 3c-3c-2 entera en un chat. Columnas de la Grilla desde 30: inmovilizadas + ventana ±8 + una celda espaciadora a cada lado por fila (cada fila sigue con una celda por columna dibujada: `colIdx`). Reporte desde 200 renglones: filas fijas + ventana ±30 + filas espaciadoras; anchos de columna calculados con el texto de todas las filas (la tabla del Reporte toma el ancho de su contenido); medidas con decimales.
- 2026-11-29 (v0.0.29) 3c-3c partida en 3c-3c-1 → 3c-3c-2. Grilla desde 150 filas: inmovilizadas + ventana ±40 filas + filas espaciadoras con el alto del resto (tabla de siempre, así `sticky`, combinadas y bordes no cambian); altos medidos y guardados; fila de arriba quieta al volver a dibujar.
- 2026-11-29 (v0.0.28) 3c-3b-2 entera en un chat. Fórmulas con otra hoja como Excel (`makeBook`: una calculadora por hoja, por nombre sin importar mayúsculas); se actualizan al insertar/borrar/mover, renombrar y borrar hojas. Exportar `.xlsx` con todas las hojas; importar de varias con pregunta (decidida antes de leer, para traducir las fórmulas). Duplicar y mover renumeran el orden.
- 2026-11-26 App nueva de planillas tipo Excel para pantallas chicas; mismo stack que ANote... (Vite + Capacitor 7), grilla propia con celdas `"A1"` (no Tiptap), mismo Firebase **notas-pro-2026** sin tocar lo de ANote...; APK universal desde Android 5.0.
- 2026-11-27 Datos en IndexedDB (`planillas` → `files`); formato con claves cortas (`styles["A1"] = { b, i, u, s, fc, bg, fn, fs, ha, va, wr, bd, nf }`, `colW`, `rowH`); importar/exportar `.xlsx` con ExcelJS (cargado al usarlo) y `.csv`.
- 2026-11-27 Tres vistas: Reporte (por defecto) / Ficha / Grilla; cada planilla recuerda la suya.
- 2026-11-28 Nube: Firestore `sheets` + partes; desde la v0.0.14 fusión por celda con **Yjs** (`hoja-y.js`); compartir por invitación y por link con pedido de acceso; App Links.
- 2026-11-28 Fórmulas con motor propio en castellano y «;» (`formulas.js`), al `.xlsx` en inglés; Deshacer general con pila propia (`historial.js`).
- 2026-11-29 Windows como **PWA**; pasos de a uno por chat nuevo, cada uno con Release Patch.
- 2026-11-29 (v0.0.27) 3c-3b partida en 3c-3b-1 → 3c-3b-2. Varias hojas opcional y de cada dispositivo; lo guardado tiene arriba siempre la primera hoja y las demás en `hojas` (los archivos de antes no cambian); en Yjs, mapas `h:X:…` y lista `hl`; Deshacer, zoom y candado por hoja.
- 2026-11-29 (v0.0.26) 3c-3 partida en 3c-3a → 3c-3b → 3c-3c. Inmovilizar del Reporte aparte (`vista.frz`, sincronizado, con Deshacer); candado Movilizar / Volver a inmovilizar **de cada dispositivo**; «Varias hojas» será opcional (propuesta en `DESARROLLO-TECNICO.md`, B).
- 2026-11-29 (v0.0.25) Combinar como Excel (queda el valor de arriba a la izquierda; las tapadas guardan su formato y siguen escondidas en la tabla); ordenar como Excel (filas enteras, números antes que texto, vacías al final, bloque o rango elegido, fórmulas con su fila).
- 2026-11-29 (v0.0.24) Bordes guardados en las dos celdas y dibujados una vez; tipos de columna que avisan sin bloquear, `{}` = sin tipos (para que sacarlos se sincronice), al `.xlsx` como validación de datos con `errorStyle: warning`.

## 5. Pendientes / dudas abiertas (las principales; todas en `DESARROLLO-TECNICO.md`, sección C)
- [ ] Nombre de la app (y logo).
- [ ] (3c-3b-2) Deshacer en una hoja no vuelve las fórmulas de otras hojas que se corrieron; tocar celdas de otra hoja para armar la fórmula. (3c-3b-1) Agregar/renombrar/borrar/mover hojas sin Deshacer; la opción es de cada dispositivo. Dibujar solo lo visible: en un deslizamiento muy rápido puede verse un instante en blanco (3c-3c-1 y 3c-3c-2); fluidez a confirmar en las tablets; límite razonable de filas/columnas para Firebase gratis y las tablets. Pruebas `hojas-3c3b2` (5 MAL) e `importar-exportar` (falta `dificil.ods`) fallan en este entorno también con la v0.0.29: revisarlas.
- [ ] (3c-2) Copiar/pegar y rellenar no llevan las combinadas; el Reporte las muestra en su primera columna; ordenar por un solo nivel.
- [ ] (3c-1) Lista y casilla solo en la Ficha (no en la Grilla ni el Reporte); lista con coma/comillas o de más de 255 letras se exporta sin validación; ¿hay «−» en el teclado de números de Android?
- [ ] (4b) Sin matrices «derramadas»; cuadradito solo hacia abajo/derecha; sin flechas para señalar celdas al armar fórmulas.
- [ ] (2c) Insertar/borrar filas mientras otro escribe abajo puede correr lo del otro (claves "A1"); el historial se pierde al cerrar.
- [ ] «Abrir con…» `.xlsx`/`.csv` desde Android y Windows (no pedido).

## 6. Datos técnicos clave (lo esencial; todo en `DESARROLLO-TECNICO.md`, sección D)
- Archivos: `index.html`, `src/main.js` (~280 KB: vistas, grilla —con ventana de filas (v0.0.29, `vWindow`/`vCheck`) y de columnas (v0.0.30, `cWindow`/`colIdx`)—, Reporte —con ventana de filas desde la v0.0.30, `repBodyHtml`/`rCheck`—, Ficha, Reporte, formato, tipos, combinadas, ordenar, inmovilizar, candado y pestañas de hojas), `hojas.js` (varias hojas: guardado ↔ memoria, `hojasData`), `formulas.js` (también `makeBook`: fórmulas con otra hoja), `formato.js`, `relleno.js`, `transfer.js` (xlsx/csv), `historial.js`, `hoja-y.js` (Yjs), `nube.js`, `cuenta.js` / `cuenta-ui.js`, `pwa.js`, `native.js`, `store.js`, `styles.css`; `firestore-planillas.rules` (las pega el usuario en la consola).
- Publicación: push a `main` → GitHub Actions compila la web (Pages) y el APK; `[patch]` en el commit crea la Release; los commits que solo cambian `.md` no compilan. Estado de la CI: `curl -s https://api.github.com/repos/luchorcompartidos/planillas/actions/runs?per_page=3`.
- Pruebas (sin `npm install`, ver `pruebas/README.md`): Node (`pruebas/formulas/*.mjs`, `pruebas/deshacer/historial.mjs`, `bash pruebas/y/correr.sh`), xlsx (`bash pruebas/xlsx/correr.sh pruebas/xlsx/<x>.mjs`, arma ExcelJS desde GitHub) y app en Chrome (`bash pruebas/app/armar.sh` y `node pruebas/app/<x>.mjs`).
- Firma del APK: la misma de `notas` (huellas en la sección D). App Links en `luchorcompartidos.github.io/.well-known/assetlinks.json`.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home.

## 7. Historial (resumido; completo en `DESARROLLO-TECNICO.md`, sección E)
- v0.0.1–v0.0.4 (2026-11-27) — Etapa 1: esqueleto web + APK, grilla, Ficha, Mis planillas, importar/exportar `.xlsx`/`.csv`.
- v0.0.5–v0.0.8 (2026-11-27/28) — Etapas 1d y 1e: vista Reporte (filtros, etiquetas, grupos, Configurar vista) y edición cómoda (escribir en la celda, anchos/altos, rangos, copiar/pegar).
- v0.0.9–v0.0.14 (2026-11-28) — Etapa 2: cuenta, nube, compartir (invitación y link), App Links y fusión por celda con Yjs.
- v0.0.15–v0.0.19 (2026-11-28) — 3a (alineación, inmovilizar, zoom), 3b (Reporte y Ficha), 4a (fórmulas y formatos), 2c-2 (Deshacer general).
- v0.0.20–v0.0.23 (2026-11-29) — Google, Windows PWA, 4b-1 (funciones nuevas) y 4b-2 (tocar celdas, rellenar, mover con referencias).
- v0.0.24 (2026-11-29) — Paso 9, 3c-1: bordes, fuente y tamaño, tipos de columna de la Ficha (con validación de datos en el `.xlsx`).
- v0.0.25 (2026-11-29) — Paso 9, 3c-2: combinar y separar celdas, y ordenar las filas por una columna.
- v0.0.26 (2026-11-29) — Paso 9, 3c-3a: Inmovilizar del Reporte aparte de la Grilla y candado Movilizar / Volver a inmovilizar.
- v0.0.27 (2026-11-29) — Paso 9, 3c-3b-1: varias hojas por archivo, opcional (pestañas abajo, sincronizadas).
- v0.0.28 (2026-11-29) — Paso 9, 3c-3b-2: fórmulas con otra hoja, duplicar y mover hojas, `.xlsx` con todas las hojas (pregunta al importar).
- v0.0.29 (2026-11-29) — Paso 9, 3c-3c-1: la Grilla dibuja solo las filas que se ven (planillas de miles de filas).
- v0.0.30 (2026-11-29) — Paso 9, 3c-3c-2: la Grilla dibuja solo las columnas que se ven y el Reporte solo las filas que se ven (paso 9 terminado).

---
*Al cerrar cada sesión: actualizar secciones 1, 2, 3 y 7 de este archivo, sumar el detalle en `DESARROLLO-TECNICO.md` y subir los dos. "Dispositivos viejos" es **Sí**: revisar también `plantilla/APK-DISPOSITIVOS-VIEJOS.md` (repo home) y actualizarla si corresponde.*
