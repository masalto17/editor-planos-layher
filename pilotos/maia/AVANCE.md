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
Pasaron maia.test.mjs (200 grillas y regresiones), npm run build, beta.mjs y persistencia.test.mjs (React con IndexedDB simulado, edición, deshacer y rehacer, guardado, JSON, autoguardado y reapertura). Para el último, instalar localmente con npm install --no-save react-test-renderer@18.3.1 fake-indexeddb. Se comprobó el aviso en 3 páginas de un PDF sintético sin imágenes. Prueba Android aprobada por Hugo. Queda la prueba visual con gráficos y logos.
Próximo paso: detectar coincidencias geométricas por eje y nivel entre vigas y horizontales, mostrar el detalle sin retirar piezas automáticamente. No implica verificación estructural. Revisión por Hugo y luego ingeniería.

## 15/12/2026 · Vigas y horizontales

Beta privada publicada con éxito en el mismo enlace. Versión appgver_1844e9691bcc81918d53a3a8d5a6ff3c. Respaldo y reversión en Sites mediante dist/index.html de 1bdbfce486dbeadf7237053b7548633a83df3ae7 y nueva publicación privada.
MAIA y Validar estructura agrupan tramos colineales en X o Z al milímetro, con nivel y coordenada transversal. El editor selecciona el par. Sin borrar piezas ni modificar cantidades. Se excluyen contactos de punta. El escenario 6 × 4 mantiene 502 piezas y presenta 30 pares completos, seis por fila A–E. El resultado geométrico no determina si corresponde retirar una pieza ni acredita estabilidad.
Pasaron maia.test.mjs (200 grillas, parciales y negativos), persistencia.test.mjs, npm run build y beta.mjs. Prueba React sin navegador con node_modules/.bin/esbuild pilotos/maia/coincidencias.test.jsx --bundle --platform=node --external:react --external:react-test-renderer --main-fields=module,main --jsx=automatic --outfile=widget.cjs y node widget.cjs. Sin prueba en Android físico.
Próximo paso: llevar al informe PDF un resumen por nivel y eje calculado al exportar sobre piezas vigentes, con pruebas de edición y reapertura. Mantener las dos revisiones, Hugo y luego ingeniería.

## 16/12/2026 · Informe PDF de coincidencias

Beta privada v5 publicada en el mismo enlace. Versión appgver_86f627a6dbb48191be7ca9be27e9c22c. Para revertir, recuperar dist/index.html del commit de Sites 332a47130f74ea551546f265d694fe62706902e9 y republicar privado.
El PDF recalcula las coincidencias al exportar, agrega tramos completos y parciales por eje y nivel, pagina el detalle y omite el anexo si no hay pares. Guía actualizada. El despiece queda intacto. Revisión de Hugo y después de ingeniería.
Pasaron maia.test.mjs, persistencia.test.mjs, coincidencias.test.jsx, npm run build y node pilotos/maia/beta.mjs. Nueva prueba node pilotos/maia/pdf.test.mjs con Poppler. Se exportaron 30 pares, 29 tras edición y reapertura JSON, 0 sin anexo y 220 repartidos en tres hojas de anexo. Comprobados los avisos y la numeración. PDF generado en Node sin imágenes ni prueba en Android físico.
Para reconciliar Brújula, D02 y continuidad de Layout beta v4 cerradas por Hugo el 16/12 a las 06:18 ART. Aplicar Nunito Sans e IBM Plex Mono. Sin autorización para producción sensible.
Próximo paso: detectar referencias ausentes y medidas inválidas que no se pudieron evaluar. Mostrar por separado en la vista previa y el informe para evitar interpretar datos incompletos como ausencia de coincidencias.

## 16/12/2026 · Beta v6 · Escenario + PA

Hugo ya probó y aprobó Android en v4. Decisión cerrada. No volver a solicitarla. Priorizar cambios visibles de conjunto y agrupar mejoras internas. La revisión de cada armado corresponde primero a Hugo y después a ingeniería.

Publicada en la misma URL privada. Sites appgver_2b8c8f60f2a881918afa78fb89b435cd, código de la beta bb297ce8488b7a303e18c4e5fabbf9db234ea1d0. Reversión a v5 recuperando dist/index.html de af453f33afe587c6b794c570d405cd6666f322a8 y republicando en privado.

MAIA abre el conjunto en 3D esquemático, planta y frente. Dos volúmenes de PA laterales de un módulo por lado con retiro común y plano de techo sobre la plataforma modulada. Alturas desde suelo editables, 10 y 8 m de ejemplo. JSON, Plantillas y anexo PDF conservan la referencia inicial independiente de ediciones. Solo el piso pasa al editor como piezas. No se calcularon uniones, apoyos ni cargas. Guía actualizada.

Pasaron maia.test.mjs (200 grillas y casos nuevos), persistencia.test.mjs, coincidencias.test.jsx, pdf.test.mjs con Poppler, npm run build y node pilotos/maia/beta.mjs. Chromium táctil emulado 360 × 780, tres vistas, retiro 5,14 m, Solo piso, apertura y recuperación del original desde Plantillas. El ejemplo mantiene 502 piezas con 20,56 m de ancho total.

Próximo paso: mostrar las envolventes como capa conmutable sobre las vistas del editor, distinguir desajustes tras edición y cotejar encuentros con evidencia privada antes de proponer piezas. Mantener el control de datos incompletos del informe en la lista.

## 17/12/2026 · Beta privada v7 · Conjunto en el editor y 3D táctil

Reproducido en v6 el fallo al pasar de MAIA al editor. En v7 Planta y Alzado encuadran y proyectan las dos torres y el techo de maia.conjunto en coordenadas del plano. Editar PA y techo cambia las dos alturas y el retiro común. Ocultar solo cambia la vista. El historial restaura piezas y configuración juntos. Se corrigió el origen de los fenólicos recortados de MAIA en planta. El visor interno proyecta la geometría vigente, permite giro y pinza y muestra la cantidad representada. Usa ejes y superficies esquemáticos. Puede omitir categorías ajenas al piloto. No depende del visor externo.

Comprobado en Chromium táctil emulado 360 y 390 × 780 sobre beta-dist/index.html, con revisión visual y aserciones de SVG y píxeles. Plantillas → 15 × 10 m, piso 1,50, PA 10, techo 8 → editor, dos vistas, 3D, ocultar y mostrar, cambios a 11 y 9 m con retiro 5,14, deshacer y rehacer. Cierre y reapertura del JSON del editor y del original de MAIA, mismo render 3D en cada caso, versión 2.1 y 502 piezas. También Solo piso y un proyecto común. La primera prueba de giro de un único elemento vertical no permitía detectar rotación alrededor de su propio eje. Se usó una horizontal como control. Sin prueba física de v7 ni integración en vivo con SitePlan.

Pasaron maia.test.mjs (200 grillas, escena y límites), persistencia.test.mjs (IndexedDB e historial mixto), pdf.test.mjs, coincidencias.test.jsx, npm run build, node pilotos/maia/beta.mjs y CHROMIUM=/ruta/a/chromium python pilotos/maia/movil.py con Playwright. Advertencia de tamaño del paquete único. Código GitHub f60f001e337d1c3bee2a7a0a0c6614867b5f980c. Sites appgver_b9c0ad41a0d4819199ea1e266c4b2c4a, despliegue appgdep_6b23c246208481919c38a43b5101e582 succeeded, mismo enlace privado. Para revertir, restaurar únicamente dist/index.html de bb297ce8488b7a303e18c4e5fabbf9db234ea1d0 en Sites y republicar privado.

Próximo paso: detectar si el piso editado se aparta de la huella original y señalar diferencias en el editor. Contrastar encuentros PA y techo con planos privados antes de generar componentes o uniones. La referencia sigue anclada a la modulación inicial. Sin validación estructural ni aportes al inventario de PA y techo. Revisión de Hugo y luego ingeniería.
