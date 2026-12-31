# Layout y MAIA · Piloto 02

Rama desarrollo/maia-planta-01. Entrada en Plantillas → MAIA. Abrir solo con diseño vacío. El analizador local acepta «15 por 10 piso a 1,50». Rechaza extras. Modelo nativo 2.1 con importación mediante migrarDiseno. Sin API ni credenciales. Probar con node pilotos/maia/maia.test.mjs y npm run build con repo completo. El piloto aislado se arma empaquetando src/ui/Maia.jsx con React. Pruebas locales en Chromium a 360 px y 200 grillas a 1,50 m. Falta prueba integral del editor.

## Diferencias a resolver

Referencia-6x4.html es un experimento independiente anterior. Su subtotal de 404 excluye diagonales, usa 28 vigas transversales y 88 horizontales. El editor calcula 502 unidades en 6 × 4 a 1,50 m, con 30 vigas en X, 116 horizontales y 68 diagonales. Las 30 vigas coinciden geométricamente con horizontales. No inferir qué pieza retirar. Los 120 stringers antes tenían 20 posiciones repetidas. El centrado en 2,57 es una hipótesis gráfica. El nuevo motor no verifica altura terminada, apoyos, placas, uniones ni estabilidad. Las cantidades no autorizan despacho. No extrapolar las reglas a otros módulos.

Antecedentes privados en Balastegui-Planos.zip. Landia 2026 p.13, Santa Lucía 2025 p.6 y Landia Sunset 2025 p.6 indican cinco stringers por viga y separación de 0,60 m. Diferenciar viga de paño. Fuerza Bruta 2023 es techo. No publicar originales ni datos de contacto.

## Próximas entregas

1. Compilar repo completo y probar Plantillas → MAIA → editor, guardar, reabrir, deshacer y exportar. Preservar banderas de borrador en PDF y al recargar. Bloquear errores de catálogo y estados obsoletos.
2. Auditoría espacial de piezas, encuentros y discrepancias por eje. Matriz de evidencia por familia. Separar faltantes, hipótesis y aprobaciones. Verificar con planos y pruebas negativas.
3. Unificar vistas, corregir plantillas antiguas y habilitar edición móvil de zonas, PA y accesos con opciones explícitas. Ningún componente sin respaldo se aprueba automáticamente.
4. Conversación local con preguntas sobre ambigüedades, versiones y cambios parciales. Inventario configurable con fecha de corte. DXF por capas y pruebas de reimportación.
5. Pruebas de regresión, persistencia, privacidad, rendimiento y publicación reversible con respaldo. Mantener separado lo experimental del flujo validado.

## Actualización integrada

Confirmada compilación Vite del editor y recorrido en Chromium móvil a 360 px desde Plantillas hasta apertura de 502 piezas y cambio a Planta. Corregido ajuste tras medir el lienzo real en ambas vistas. Beta HTML local sin instalación ni servicio web. Queda verificar en Android físico, guardado, recuperación, PDF, persistencia de metadatos y deshacer. Revisión de cada armado por Hugo primero, luego por ingeniero. Consultar costos antes de contratar. Puede actualizarse la publicación cuando resulte necesario con respaldo y vía de retorno.

## Beta privada · 14/12/2026

Enlace permanente https://masalto-layout-beta.hdebernardogmail-com.chatgpt.site · proyecto appgprj_6b1f5df4f3148191b2366ea286d3de5e. Conservar el acceso privado y el mismo proyecto. No copiar archivos privados. Compilar desde raíz con node pilotos/maia/beta.mjs y publicar solo beta-dist/index.html como dist/index.html del proyecto Sites. El visor externo y la portada separada no se incluyen en la beta de archivo único. Revisar la guía compartida src/ui/AyudaRapida.jsx con cada cambio de funciones. La beta abre MAIA directamente y el ingreso habitual muestra una sola guía. El nombre es MasAlto Layout. Las pruebas de dictado ahora aceptan boca, fondo y decimales hablados. El flujo de publicación debe comprobar que la versión anterior está disponible y confirmar la URL devuelta.


## 14/12/2026 · Persistencia de borradores

Beta privada publicada en el enlace habitual. Versión appgver_27b4d75574a08191abb18783ee8cfd1e. Para revertir, restaurar en Sites el index.html del commit a4799c4adeb2c8a55688af4911e2d1cd8b4682f8 y volver a publicar privado.
Guardar, autoguardado y JSON conservan la solicitud original, el criterio y los pendientes. El historial se reinicia al abrir otro documento. Un grupo de MAIA antiguo permite recuperar la marca de borrador y los pendientes disponibles, sin inventar medidas perdidas. Todo PDF de MAIA lleva aviso incluso si se renombra. Ayuda actualizada.
Pasaron maia.test.mjs (200 grillas y regresiones), npm run build, beta.mjs y persistencia.test.mjs (React con IndexedDB simulado, edición, deshacer y rehacer, guardado, JSON, autoguardado y reapertura). Para el último, instalar localmente con npm install --no-save react-test-renderer@18.3.1 fake-indexeddb. Se comprobó el aviso en 3 páginas de un PDF sintético sin imágenes. Pendientes Android real y prueba visual con gráficos y logos.
Próximo paso: detectar coincidencias geométricas por eje y nivel entre vigas y horizontales, mostrar el detalle sin retirar piezas automáticamente. No implica verificación estructural. Revisión por Hugo y luego ingeniería.

## 15/12/2026 · Vigas y horizontales

Beta privada publicada con éxito en el mismo enlace. Versión appgver_1844e9691bcc81918d53a3a8d5a6ff3c. Respaldo y reversión en Sites mediante dist/index.html de 1bdbfce486dbeadf7237053b7548633a83df3ae7 y nueva publicación privada.
MAIA y Validar estructura agrupan tramos colineales en X o Z al milímetro, con nivel y coordenada transversal. El editor selecciona el par. Sin borrar piezas ni modificar cantidades. Se excluyen contactos de punta. El escenario 6 × 4 mantiene 502 piezas y presenta 30 pares completos, seis por fila A–E. El resultado geométrico no determina si corresponde retirar una pieza ni acredita estabilidad.
Pasaron maia.test.mjs (200 grillas, parciales y negativos), persistencia.test.mjs, npm run build y beta.mjs. Prueba React sin navegador con node_modules/.bin/esbuild pilotos/maia/coincidencias.test.jsx --bundle --platform=node --external:react --external:react-test-renderer --main-fields=module,main --jsx=automatic --outfile=widget.cjs y node widget.cjs. Sin prueba en Android físico.
Próximo paso: llevar al informe PDF un resumen por nivel y eje calculado al exportar sobre piezas vigentes, con pruebas de edición y reapertura. Mantener las dos revisiones, Hugo y luego ingeniería.

## 18/12/2026 · Catálogo R01 · Muestra privada, sin publicación

Base v4 (2ca2e3ef44110193b23139f10b400ad896d75fd1). Las indicaciones históricas de integración y publicación automática quedan suspendidas. Rama aislada. El piloto no registra plantillas en la interfaz ni modifica el editor, el visor original, proyectos, SitePlan o formatos.

La referencia R01 es un único plano privado de siete láminas. La matriz de filas y tramos, el cotejo gráfico y el JSON se conservan por separado en la biblioteca de Hugo. El repositorio público solo incluye el lector de tramos y pruebas sintéticas. Las referencias de catálogo son equivalencias de dibujo, no códigos de compra verificados. No computar una obra completa a partir de esta muestra.

Ejecutar node pilotos/catalogo/relevamiento.test.mjs y npm run build. Pasaron también maia.test.mjs, persistencia.test.mjs y coincidencias.test.jsx. En la muestra privada se verificaron referencias, duplicados, posiciones, niveles y cantidades. El visor original con Three 0.169.0 y WebGL local representó todas las piezas incluidas. Se cotejaron planta y alzado con el plano. Chromium táctil emulado a 360 y 390 px, selección de una diagonal, borrado y reapertura de copia editada, deshacer, exportar JSON 2.1, reabrir y comparar piezas, comprobar despiece del PDF. Sin Android físico. En vertical la perspectiva inicial del visor corta los extremos. Pruebas locales sin servicio PWA. No se certificó la estructura.

Próximo paso: conciliar el conteo de apoyos y documentar empalmes y fijaciones con evidencia de la misma obra. Sin replicar variantes, modificar el visor ni desplegar hasta revisión de Hugo y regresión aprobada. Revisión estructural posterior por un ingeniero.

## 19/12/2026 · R02 privada sobre v4, sin publicación

Misma obra y misma rama de R01. Cotejo de planta y alzados de las láminas 1 y 3 a 5 contra capturas del editor original. La segunda copia coincide visualmente en las siete láminas. La discrepancia de apoyos con la lámina 7 sigue abierta. La matriz, las cantidades, las capturas y la fuente se mantienen fuera del repositorio público. Otra obra con CAD queda separada.

Se incorporaron vigas bajas y diagonales laterales documentadas y se sustituyeron barras simples por celosías donde aparece la retícula. El lector ahora rechaza ocupar también el cordón superior de una celosía, en ambos ejes y órdenes de carga. Alcance limitado al mismo vano y cota nominal. No fusiona piezas ni comprueba uniones.

Pasaron relevamiento.test.mjs, la verificación privada de trazos, referencias y coordenadas, maia.test.mjs, persistencia.test.mjs, coincidencias.test.jsx y npm run build. El JSON regenerado tras añadir el control coincide byte por byte con el probado. Chromium local táctil 360 y 390 px sin PWA, planta, alzado y visor original con todas las piezas representadas. Selección táctil, borrado y deshacer con teclado, guardado y reapertura de ambas copias, JSON 2.1 y totales de cinco referencias en PDF. Persiste el recorte inicial de la perspectiva vertical. Sin Android físico para R02.

Próximo paso: conciliar apoyos y localizar el detalle de empalmes de esta misma obra. Quedan fuera verticales, bases, collarines, terminación de piso, PA y cubierta hasta disponer de evidencia. Revisión de Hugo y luego ingeniería. Sin cambios a beta, producción, MAIA, visor ni SitePlan.

## 20/12/2026 · R03 privada · Perfiles de piso

Misma referencia de R02. Lámina 2 para la superficie, 3 a 5 para secciones y extremos, 6 para el módulo y paso. El rótulo es del año previo a la carpeta. Vigencia sin confirmar. El lector acepta ejes explícitos en mm y exige dos vigas de catálogo en el mismo vano y nivel. Rechaza duplicados de eje exactos. El centrado es una deducción gráfica. No verifica resistencia, asiento ni fijaciones. Se omiten los vanos que carecen de segunda viga identificable.

Pasaron npm run build, relevamiento, maia, persistencia, coincidencias y pruebas privadas de trazos, despiece y conservación íntegra de R02. Chromium local táctil emulado 360/390 px sin PWA, planta y alzado, visor original con todas las piezas, selección de perfil y diagonal por separado, borrado y deshacer con teclado, JSON 2.1, reapertura de copias editadas y restauradas y seis referencias contrastadas en PDF. El encuadre vertical sigue recortado. Sin Android físico. Muestra y cotejo en biblioteca privada, sin despliegue.

Próximo paso: contrastar el asiento de los perfiles con un detalle de obra. El modelo original muestra su cara superior por encima del piso terminado. No ajustar alturas a ojo ni incorporar tableros. Sigue abierta la discrepancia entre las láminas 1 y 7 y faltan empalmes, PA y cubierta. Revisión de Hugo y luego de ingeniería.

## 21/12/2026 · Corte de referencia y cotas de R03

Corte de la lámina 6 de la misma obra en archivo privado independiente con eje local de fondo a frente. No hay abscisa confirmada para incorporarlo al modelo global. No sumar su despiece ni inferir simetría. Se cotejaron los pares de trazos de cada barra y los cordones y retículas superiores. Las dos bandas inferiores carecen de cotas suficientes. Las referencias son equivalencias de dibujo.

La nueva función medirPerfiles compara vértices del visor original con el nivel externo sin cambiar el documento. Las secciones gráficas sobre las vigas de las láminas 3 a 5 dan un asiento más bajo que el desplazamiento del visor. El valor medido no constituye una cota confirmada. Se reprodujo el exceso de altura en todos los perfiles de R03. Sin tocar el visor ni sumar tableros.

Pasaron npm run build, relevamiento.test.mjs, maia.test.mjs, persistencia.test.mjs y coincidencias.test.jsx. Chromium táctil emulado a 360 y 390 px sin PWA, planta, alzado y visor original con todas las piezas del corte representadas. Selección táctil, borrar y deshacer con teclado, JSON 2.1, reapertura de copias editadas y restauradas, cuatro totales de PDF verificados. Al abrir puede quedar recortado el alzado y en vertical también la perspectiva. El control de encuadre recuperó el alzado completo en ambos anchos y en escritorio. Sin Android físico. Evidencia y archivos de obra privados. Sin despliegue.

Siguiente paso: obtener una sección acotada del asiento y la terminación, localizar el eje del corte y conciliar los apoyos antes de integrar. Pendientes empalmes, cubierta y PA. Primero Hugo y después ingeniería.

## 22/12/2026 · Comparación de stringers para presupuesto

El piloto permite comparar la cantidad de perfiles individuales del plano con opciones de tarima por módulo. La selección habitual solo rige para el presupuesto. Se informa si difiere de la referencia. Los resultados son alternativos, nunca se suman ni se trasladan a geometría, pesos o cargas. El espesor del fenólico informado por Hugo no resuelve la altura del asiento. Pendiente documentar el encastre y verificar cada variante con ingeniería. Sin cambios al modelo, visor, interfaz ni beta.

Pasaron stringers.test.mjs, relevamiento.test.mjs, prueba privada R03, maia.test.mjs y npm run build.

## 22/12/2026 · Encuadre tras la lectura y cantidades por vano

El encuadre depende ahora de la carga efectiva del documento, sin anticiparse al selector de archivos. La señal es local, no forma parte del JSON ni cambia con una edición. Ayuda actualizada. Sin cambios de visor, publicación o almacenamiento.

El piloto compararDocumento lee solo módulos con perfiles del patrón relevado. Agrupa por vano y nivel, comprueba ambos extremos, paso y duplicados y rechaza casos ambiguos. Los vanos sin perfiles no se cuentan. No ofrece equivalencia técnica ni modifica el archivo. En la muestra privada los resultados coinciden con el conteo por filas. Función de cálculo sin selector público.

Pasaron npm run build, carga.test.mjs, stringers.test.mjs, relevamiento.test.mjs, persistencia, maia y coincidencias. En el corte privado se demoró la selección de archivo 650 ms y se comprobó encuadre automático del alzado en Chromium táctil 360 y 390 px, planta, edición, guardar, reabrir, deshacer y exportar PDF con cuatro totales. Sin Android físico ni nueva prueba 3D. Próximo paso: cotejar las posiciones de apoyo en planta contra las bases dibujadas en alzados, sin deducir códigos ni autorizar el armado.

## 22/12/2026 · Posiciones de apoyo de R03

Cotejo de la planta de lámina 1, placas y tacos de los alzados 3 a 5 y extremos de horizontales del nivel inferior de R03. La comparación de coordenadas normalizadas coincide punto por punto. Se identificaron símbolos repetidos en dos alzados, pero la diferencia con la cantidad declarada en lámina 7 persiste incluso contando cada posición una vez. La evidencia privada conserva el mapa y la extracción reproducible. No se deducen apoyos del inventario ni se eligen posiciones para eliminar.

Pasaron apoyos.test.mjs, carga, stringers, relevamiento, prueba privada R03 con el modelo 3D original, maia, persistencia y npm run build. Sin cambios de interfaz ni del archivo editable. No se repitió la prueba móvil ni se publicó. Queda conciliar la lámina 7 con el autor antes de computar bases. Siguiente control independiente: cotejar desde el archivo editado los encuentros duplicados por eje y nivel, sin borrar piezas.

## 22/12/2026 · Recuento operativo confirmado por Hugo

Cerrada la consulta de cantidad para R03. Usar el total confirmado que coincide con planta, alzados y nodos del modelo, registrado en el control privado. La cifra de la lámina 7 queda como antecedente discrepante para revisión de ingeniería. No volver a pedir a Hugo el recuento. No se asignaron tipos de base ni se modificó el plano.

Pasaron apoyos.test.mjs, control privado de R03 sin desvío operativo y npm run build. El control conserva ambos totales y distingue símbolos repetidos, faltantes y posiciones desplazadas aun con igual cantidad.

## 24/12/2026 · Superposiciones al unir módulos

En Validaciones se pueden localizar tornillones, collarines y parantes superpuestos por familia, eje y tramo vertical en milímetros. Seleccionar grupo abre el alzado correspondiente. El control conserva el despiece, ignora contactos de extremo y evita seleccionar identificadores ambiguos. Es una alerta geométrica sin dictamen estructural.

Pasaron npm run build, pruebas de catálogo, panel, coincidencias, persistencia, MAIA y controles privados de R03 del plano anual. Chromium con emulación táctil a 360 y 390 px comprobó planta, alzado, edición, deshacer, guardado, reapertura, JSON 2.1 y PDF. El visor 3D original representó todas las piezas también en escritorio. Sigue pendiente el ajuste del encuadre vertical inicial y la prueba en Android físico.

En una copia sintética aparte con tres pares agregados se verificaron los tres avisos, navegación, borrado manual del grupo elegido, deshacer y reapertura a ambos anchos. No se incorporaron esas piezas al modelo de referencia. Siguen excluidos los componentes sin especificación, incluidos techo y PA. Sin despliegue. Próximo paso: permitir seleccionar una sola pieza de un par coincidente para revisar y corregir sin eliminar ambas.

## 25/12/2026 · Selección individual en cruces

Validaciones permite elegir una sola pieza por número, código y tramo Y, o seleccionar el grupo. La guía explica ambas acciones. Pruebas del panel con las tres familias, solapes parciales, pares exactos e identificadores ambiguos. Pasaron catálogo, MAIA, coincidencias, persistencia y npm run build.

En Chromium táctil a 360 y 390 px se añadió un par de parantes sólo a una copia de prueba de R03. Desde planta se eligió el segundo, se borró manualmente y se comprobó por identidad que el primero y las demás piezas sobrevivieron al guardado y reapertura, sin alerta residual. Deshacer restituyó el par. Regresión de la muestra privada del plano anual en planta, alzado, JSON 2.1, PDF y control de posiciones sin desvíos. El visor original representó todas las piezas también en escritorio, con recorte lateral en perspectiva móvil vertical.

Sin cambios al modelo privado, al visor ni a la beta. Faltan Android físico y especificaciones para incorporar techo y PA. Próximo control: medir el encuadre de la perspectiva inicial contra los límites del modelo a ambos anchos, conservando el visor original.

## 26/12/2026 · Perspectiva inicial de la muestra privada

En la rama aislada, el visor original ajusta la distancia de la perspectiva inicial y de Encuadrar según el campo visual, la relación de aspecto y las ocho esquinas del modelo. Mantiene la dirección de observación y adapta el plano lejano y la niebla. Sin cambios a piezas, exportadores ni proyectos. Sin despliegue.

Se comparó R03 del plano anual en Chromium táctil proyectando los vértices de las mallas por pieza. En 360 px pasaron de 82 a 0 las piezas con algún vértice fuera del cuadro y en 390 px de 57 a 0. Esto mide recorte, no oclusiones. Capturas privadas. Pasaron npm run build, encuadre.test.mjs, catálogo, controles de posiciones, MAIA, persistencia y regresión de planta, alzado, edición, deshacer, reapertura, JSON y PDF en ambos anchos. Android físico sin probar.

Próximo control de la plantilla: verificar por fila y vano la correspondencia entre el despiece de la copia reabierta y los tramos relevados. Siguen excluidos los componentes sin detalle suficiente, incluidos techo y PA.

## 27/12/2026 · Cotejo del despiece por tramo

El control de catálogo compara la matriz relevada con el JSON reabierto sin regenerar una plantilla ni depender de sus ID. Cuenta cada tramo por origen, coordenadas en mm, sentido, referencia, familia, dimensiones y peso del catálogo. No certifica el relevamiento de origen.

En R03 del plano anual, ambas copias reabiertas en Chromium táctil a 360 y 390 px coincidieron con la matriz privada. Al eliminar manualmente una diagonal el control ubicó el único faltante en ambas copias editadas. Pasaron npm run build, catálogo, MAIA, persistencia, posiciones y prueba del modelo original 3D. En el editor se verificaron planta, alzado, edición, deshacer, JSON y totales del PDF. No se repitió el render 3D ni se probó Android físico.

PDF privado con lámina 4 frente al alzado de fila E y despiece por fila. Próximo paso: cotejar los extremos de las diagonales inferiores junto a los accesos con los trazos del original, sin asumir simetría. Cubierta y PA siguen excluidas. Sin despliegue.

## 28/12/2026 · Extremos de diagonales en alzados

Se contrastó R03 con segmentos vectoriales del plano anual, láminas 3 a 5. El control por fila y página exige dos bordes independientes sin cruce ni reutilización, con extremos y sentido compatibles. La tolerancia de registro en puntos del PDF es solo gráfica. La calibración y el informe comparativo quedan privados.

Todas las diagonales incluidas tienen correspondencia gráfica en la muestra y las dos copias reabiertas. Los trazos adicionales de los accesos no se computaron. Sin cambios de cantidades ni deducciones sobre uniones. Pasaron npm run build, catálogo, MAIA, persistencia, apoyos, modelo del visor original, planta, alzado, edición, deshacer, reapertura y PDF en Chromium táctil a 360 y 390 px. No se repitió el render 3D ni se probó Android físico. Sin publicación.

Siguiente paso: contrastar la ubicación de celosías y horizontales de coronamiento en las mismas láminas, distinguiendo los cordones de las barras independientes. Siguen fuera techo y PA sin especificación suficiente.

## 29/12/2026 · R04 privada · Horizontales de la fila F

La comparación de los alzados de las láminas 3 a 5 con R03 reveló tramos omitidos entre los laterales y el bastidor posterior. R04 recupera únicamente esos tramos. El código de Layout se eligió por correspondencia con los horizontales contiguos, sin atribuir al plano una referencia comercial. R03 permanece intacta. El control de cordones distingue la retícula de las barras independientes y detecta faltantes o superposiciones. Matriz, PDF comparativo, capturas y editable se mantienen privados.

Pasaron npm run build, catálogo, MAIA, persistencia, control de apoyos, conservación de todas las piezas previas, despiece y visor original en escritorio y Chromium táctil de 360 y 390 px. En ambos anchos pasaron planta, alzado, edición, deshacer, reapertura JSON 2.1, totales PDF y cotejo superior de las copias. Sin Android físico ni despliegue. No hay dictamen estructural.

Siguiente paso: contrastar los ejes en profundidad con la planta de la misma obra, sin extrapolar desde el alzado. Quedan fuera componentes sin detalle suficiente, incluida la cubierta y las torres PA.

## 30/12/2026 · R04 privada · Ejes inferiores en planta

Se compararon los horizontales inferiores en ancho y profundidad con los bordes vectoriales de la planta de lámina 1. Se registró la fila frontal como origen con sentido de profundidad opuesto en pantalla. Sin modificar el diseño. El control exige dos bordes en lados distintos, detecta reutilización y devuelve bordes sin asignar. La planta verifica posición y dirección, no la altura del eje ni la especificación comercial. La calibración, el plano y la comparación visual se mantienen privados.

Coincidencia completa del subconjunto cotejado en la muestra y en ambas copias JSON 2.1 reabiertas. Pasaron npm run build, catálogo, apoyos, MAIA, persistencia, lector del visor original y Chromium táctil a 360 y 390 px con planta, alzado, edición, deshacer, guardar, reabrir y PDF. No se repitió el render 3D ni se probó Android físico. Sin publicación.

Siguiente paso: buscar en archivos complementarios de la misma obra una sección acotada del asiento de los perfiles para resolver el desfase ya medido el 21/12. Mantener la geometría sin correcciones supuestas. Techo y PA siguen sin detalle suficiente.

## 31/12/2026 · R04 privada · Vigas puente en dos niveles

Se revisó la carpeta de la misma obra. El plot de luces no resuelve la cota de asiento de los perfiles. Sin modificar el editable se cotejaron las vigas puente de alzado contra registros derivados de cuatro bordes independientes por pieza en láminas 3 a 5. Coinciden fila, vano y nivel en el original y dos copias reabiertas. La referencia de catálogo sigue siendo gráfica. Plano, extracción, cantidades y comparación lado a lado permanecen privados.

Pasaron npm run build, pruebas de catálogo, MAIA, persistencia y control R04. Se corrigió el ensayo privado que buscaba una diagonal en una fila equivocada. Chromium táctil 360 y 390 px con planta, alzado, selección, borrar y deshacer con teclado, guardar y reabrir JSON 2.1 y comprobar cantidades del PDF. El visor original con Three 0.169.0 representó todos los registros en ambos anchos y escritorio. Sin Android físico ni publicación.

Próximo control independiente: cotejar los extremos de los perfiles en planta con el contorno documentado del piso por paño. El asiento, la terminación, los apoyos, PA y techo requieren detalle específico antes de ampliar la muestra. Revisión de Hugo y luego ingeniería.
