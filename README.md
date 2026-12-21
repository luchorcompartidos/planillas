# Planillas

Planillas tipo Excel pensadas primero para el celular: web + Android (Capacitor, un solo código) y Windows (la misma web instalada como app, PWA).

- Web: https://luchorcompartidos.github.io/planillas/
- APK: en [Releases](https://github.com/luchorcompartidos/planillas/releases) (un solo APK universal, Android 5.0 o más).
- Estado y plan: [DESARROLLO.md](DESARROLLO.md) (resumen) y [DESARROLLO-TECNICO.md](DESARROLLO-TECNICO.md) (detalle completo).

| Versión | Contenido |
|---|---|
| v0.0.1 | Etapa 1a: esqueleto (Vite + Capacitor 7, CI con web y APK, mínimo Android 5.0) y grilla básica con borrador local |
| v0.0.2 | CI: la web se publica con un nombre de paquete por intento y reintenta sola si GitHub falla (la v0.0.1 no llegó a publicarse) |
| v0.0.3 | Etapa 1b: menú de celda (insertar/borrar filas y columnas, con Deshacer), vista Ficha (un registro por pantalla) y Mis planillas (varios archivos guardados en el dispositivo) |
| v0.0.4 | Etapa 1c: importar y exportar Excel (.xlsx, con formato: negrita, colores, alineación, bordes, anchos y altos) y CSV; en Android, "Guardar o enviar" |
| v0.0.5 | Etapa 1d-1a: vista Reporte (tabla presentable con franjas, encabezado destacado, primera columna fija, total y tema oscuro/claro) y selector Grilla / Reporte / Ficha; cada planilla recuerda su vista y las importadas abren en Reporte |
| v0.0.6 | Etapa 1d-1b: en el Reporte, etiquetas de color automáticas, buscador, filtros rápidos (chips) y ordenar tocando el título; el total y la cantidad siguen a lo filtrado |
| v0.0.7 | Etapa 1d-2: en el Reporte, agrupar con subtotales y grupos plegables, y **Configurar vista** (tema, densidad, franjas, encabezado, acento, columnas visibles y su orden, etiquetas y sus colores, buscador, filtros, orden, grupos y total con suma/promedio/cantidad/mínimo/máximo, resumen arriba), guardada en cada planilla; pestañas en orden Reporte / Ficha / Grilla y planillas nuevas en Reporte |
| v0.0.8 | Etapa 1e: escribir en la celda misma, ancho de columnas y alto de filas (arrastrando o desde el menú), elegir rangos, copiar/cortar/pegar (también con Excel y Sheets) y editar desde el Reporte |
| v0.0.9 | Etapa 2a: cuenta opcional con correo y contraseña (la misma de ANote...): iniciar sesión, crear cuenta con verificación del correo, olvidé mi contraseña, nombre visible, cambiar la contraseña y cerrar sesión. Las planillas siguen guardadas en el dispositivo (la nube llega en la 2b) |
| v0.0.10 | Etapa 2b-1: con la sesión iniciada, las planillas se guardan en la nube (Firestore) y se ven en todos tus dispositivos, también sin conexión (los cambios se suben al volver). La primera vez pregunta si subir las planillas del dispositivo; Mis planillas separa "En tu cuenta" y "Solo en este dispositivo" (⋮ → Subir a mi cuenta); al cerrar sesión se quitan del dispositivo las de la cuenta. Reglas nuevas: `firestore-planillas.rules` |
| v0.0.11 | Etapa 2b-2a: compartir planillas por invitación («Puede editar» / «Solo puede ver»), «Compartidas conmigo», modo solo lectura, cambiar permisos y salir de una compartida |
| v0.0.12 | Etapa 2b-2b-1: compartir por link con pedido de acceso («Copiar link» / «Enviar link…»; el dueño da acceso o rechaza) |
| v0.0.13 | Etapa 2b-2b-2: el link de una planilla abre la app de Android (App Links) |
| v0.0.14 | Etapa 2c-1: los cambios de varios dispositivos o personas se fusionan celda por celda (Yjs) |
| v0.0.15 | Etapa 3a: alineación de celdas y ajustar texto, inmovilizar filas y columnas, zoom de la Grilla y del Reporte |
| v0.0.16 | Etapa 3b: Reporte con ancho de columnas, valor completo y encabezado de varias filas; tipo de dato de cada campo en la Ficha |
| v0.0.17 | Grilla: «Inmovilizar la fila 1 y la columna A» juntas desde el menú de cualquier celda (también parado en A1, donde no aparece «Inmovilizar hasta…») |
| v0.0.18 | Etapa 4a: fórmulas en castellano (motor propio, botón «fx», ida y vuelta con Excel), formatos de número/fecha/moneda y panel «Formato de celda» |
| v0.0.19 | Etapa 2c-2: Deshacer / Rehacer general (↶ ↷, Ctrl+Z / Ctrl+Y) |
| v0.0.20 | Inicio de sesión con Google (web y Android) |
| v0.0.21 | Windows: instalar como app (PWA) desde Edge o Chrome, con atajos del ícono y de teclado |
| v0.0.22 | Más fórmulas: SUMAR.SI, CONTAR.SI, PROMEDIO.SI (y .CONJUNTO), BUSCARV, BUSCARX, COINCIDIR, INDICE, fechas, CONCAT, UNIRCADENAS |
| v0.0.23 | Tocar celdas para armar la fórmula, cuadradito para rellenar con series, Rellenar hacia abajo / a la derecha y cortar/pegar que corre las referencias |
| v0.0.24 | Bordes, fuente y tamaño de letra editables; tipo de cada campo en la Ficha (número, fecha con calendario, Sí/No, lista de opciones), con el .xlsx como validación de datos |
| v0.0.25 | Combinar y separar celdas (Más… o Ctrl+M; también con el .xlsx) y ordenar las filas por una columna (A → Z / Z → A) |
| v0.0.26 | Reporte con su propio Inmovilizar (encabezado, filas y columnas fijas; aparte de la Grilla) y candado en la barra de vistas para Movilizar / Volver a inmovilizar en esta pantalla |
| v0.0.27 | Varias hojas por archivo, opcional (⋮ → Configuración…): pestañas abajo para agregar, cambiar, renombrar y borrar hojas, sincronizadas con la nube |
| v0.0.28 | Varias hojas completas: fórmulas que usan otra hoja (=Hoja2!A1), duplicar y mover hojas, .xlsx con todas las hojas (al importar uno de varias, pregunta) |
| v0.0.29 | La Grilla dibuja solo las filas que se ven: planillas de miles de filas abren y se deslizan fluidas (también en tablets viejas) |
| v0.0.30 | La Grilla dibuja solo las columnas que se ven y el Reporte solo las filas que se ven: planillas muy anchas y reportes de miles de registros, fluidos |
| v0.0.31 | Deshacer de las hojas (agregar, duplicar, renombrar, mover y borrar hojas) |
| v0.0.32 | Hojas de Google en vivo (prueba chica): abrir una hoja de Google, leer y escribir celdas y ver los cambios de otros |
| v0.0.33 | Hojas de Google: el formato va y viene, insertar/borrar filas y columnas como en Google; renglones dentro de una celda |
| v0.0.34 | Barra de formatos, Copiar formato, asistente de fórmulas (lista al escribir «=»), pegado especial, «Varias hojas» de cada planilla, tira de planillas arriba y recálculo al borrar una celda |
| v0.1.0 | Cálculos al pie de la Grilla (Suma, Recuento, Promedio y más), ordenar pestañas de planillas y de hojas arrastrando, e Índice de planillas (vínculos, fechas, hojas, columnas propias, buscar y ordenar) |
| v0.1.1 | Pie con porcentajes (% y decimal), Largo y fechas en varios formatos; flechas ◀ ▶ en las pestañas de hojas y planillas; volver al mismo lugar al cambiar de hoja o planilla; Eliminar filas/columnas (también las vacías del final) y varias a la vez; insertar preguntando cuántas |
| v0.2.0 | Editar sin tapar celdas (la barra de fórmula crece), cálculo parcial de lo elegido en una fórmula (y copiado), selección más clara, áreas de la pantalla que se esconden de a una y «Despejar "Visual" de pantalla» |
| v0.2.1 | Formato en una parte del texto de una celda (negrita, cursiva, subrayado, tachado y color; también en el Reporte y el .xlsx) y botones de acción rápida en la barra de abajo (pegado especial, Brocha, Autosuma…) |
| v0.2.2 | Supr pregunta Eliminar o Borrar, Mayús + flechas sin mover la pantalla en el otro sentido, varios rangos con Ctrl (el pie los suma juntos), color de las pestañas de hojas, esconder y mostrar cada área desde la pantalla (botón Vista) y arreglo de «Pegar vínculo» desde otra hoja |
| v0.2.3 | Formato condicional (reglas por hoja, escalas de color y barras de datos; también en el Reporte y el .xlsx), pestaña de color elegida que se nota, bordes que cambian de línea o color, planillas ocultas en la tira |
| v0.2.4 | Confirmar lo escrito con ✓ (tocar fuera de una celda que tenía algo pregunta Confirmar o Cancelar) y reordenar registros y columnas del Reporte arrastrando |
| v0.2.5 | Al escribir una fórmula, tocar otra hoja u otra planilla deja elegir ahí la celda o el rango; fórmulas con otra planilla (`'[Planilla]Hoja'!A1`) |
| v0.2.6 | Las fórmulas con otra planilla siguen andando y se corrigen solas al renombrar la planilla o la hoja; mover celdas arrastrando desde el borde de lo elegido (como Excel y Google Sheets) |
| v0.3.0 | Aviso de versión nueva con la app abierta (al abrir, al volver y cada 30 min) en la web, la web instalada y el APK; la web recarga sola al abrir con una copia vieja; el APK baja e instala la nueva |
| v0.3.1 | Copiar el texto elegido de una fórmula (escribiendo en la celda) con Copiar/Cortar de la app lo pega tal cual, sin correr las referencias; Pegar escribiendo inserta en el cursor |
| v0.3.2 | Copiar texto con el navegador (Ctrl+C, clic derecho → Copiar) olvida la celda copiada antes: Pegar ya no pega esa celda cuando el navegador no deja leer el portapapeles |
| v0.3.5 | Planillas cerradas: sacar de la vista las que ya no se usan, sin borrarlas, y abrirlas desde una lista |
| v0.3.4 | Pegar tablas copiadas de ANote..., páginas web, Word o Google Docs: cada valor en su celda |
| v0.3.3 | Ctrl + clic sobre una celda, columna o fila ya elegida la saca de la selección (ir deseleccionando de a una) |
