# Proyecto: Editor de Planos Layher — MásAlto Estructuras

## Qué es este proyecto
Editor visual interactivo de alzado frontal para estructuras temporales armadas con sistema Layher Allround. Permite a un técnico que conoce el armado real ir colocando piezas del catálogo oficial sobre un canvas SVG, con snap automático a rosetas y módulos estándar, generando un despiece en vivo.

**NO es un software CAD ni reemplaza el trabajo de un ingeniero estructural.** Es una herramienta de visualización preliminar para presupuestos y planificación.

## Quién lo usa
- **Huguito** — dueño de MásAlto Estructuras / MYD Estructuras SAS (San Juan, Argentina)
- El usuario del editor es un técnico que conoce el armado real Layher (no un administrativo)
- Trabaja en **Mac** (sin mouse, usa trackpad)

## Roadmap visual
Artifact publicado con el estado actual, la fase inmediata V2.0, el backlog de catálogo,
la arquitectura objetivo y los datos técnicos clave — vista de referencia rápida derivada
de este archivo, para compartir con Huguito sin abrir el repo:
https://claude.ai/artifact/SibpeVKg5TxaMMoy773tYD

Actualizar ese artifact cuando cambie el backlog de esta sección o el de más abajo
("Backlog priorizado").

## Estado actual: V2.0 (en curso)
Proyecto Vite + React en la raíz. `src/LayherEditor.jsx` es el orquestador (ya no monolito) —
ver "Arquitectura objetivo" abajo, ya aplicada. V1.3 original queda de referencia en
`files/LayherEditor_Alzado_V1_3.jsx`.

## Historial del piloto

El piloto online se construyó como snapshot aislado (branch `piloto-netlify-raw`,
commit `c30cbe1`, deploy `masalto-layout-piloto` en Netlify). Todo su código fuente
ya fue integrado a la app raíz; el directorio `piloto/` se eliminó en Fase 2.

Documentación histórica conservada en:
- `docs/historial-integracion-piloto.md` — changelog de las 6 entregas de integración
- `docs/estado-piloto-netlify.md` — datos del deploy Netlify (site ID, URL, estado)

Corré local:
```
npm install
npm run dev
```

### Funcionalidades implementadas
- Canvas SVG con coordenadas mundo/pantalla, zoom (pinch trackpad), pan (2 dedos, Space+drag, flechas, Alt+click)
- Catálogo completo de 9 categorías con datos reales del catálogo F4-2018-SP:
  - Verticales (2601.xxx): 0.50 a 4.00m
  - Horizontales O tubo (2607.xxx): 0.73 a 3.07m
  - Vigas Puente U (2624.xxx): 1.57 a 3.07m — perfil U para soportar plataformas
  - Horizontales U (2613.xxx): 0.45 a 1.09m
  - Plataformas (3812/3835.xxx): anchos 0.32m y 0.61m, largos 0.73 a 3.07m
  - Barandillas: mismas medidas que Horizontal O, se dibujan punteadas
  - Rodapiés (2640.xxx): 0.73 a 3.07m
  - Diagonales (2620.xxx): colocación en 2 clics, auto-selección de pieza más cercana
  - Bases: husillos regulables 0.60/0.80m + collarín
- Snap automático: Y a rosetas cada 0.50m, X a verticales existentes y módulos estándar
- Selección múltiple: click, Shift+click, rectángulo de selección
- Copy/Paste/Duplicar bloques enteros (Ctrl+C/V/D)
- Mover piezas y grupos con drag (snap durante arrastre)
- Undo/Redo ilimitado (Ctrl+Z/Y)
- Guardar/Cargar diseños con nombre (usa window.storage en artifact, migrar a localStorage o archivo)
- Despiece en vivo (panel derecho): cantidad, peso por pieza, peso total
- Z-order de dibujo por tipo de pieza
- Secciones colapsables en la paleta
- Aviso legal en canvas

### Representación visual de cada pieza
- **Vertical**: línea azul con puntos negros (rosetas) cada 0.50m
- **Horizontal O**: línea verde con cabezales cuña rectangulares en extremos
- **Viga Puente U**: línea ámbar gruesa con alas U visibles en extremos y centro + cabezales cuña
- **Horizontal U**: similar a Viga Puente pero más liviana
- **Plataforma**: rectángulo borravino relleno con textura de rejilla (solo visible en zoom alto)
- **Barandilla**: línea celeste punteada con cabezales cuña
- **Rodapié**: rectángulo bajo ámbar
- **Diagonal**: línea violeta con puntos en extremos (colocación 2 clics con preview)
- **Husillo**: línea marrón con placa base rectangular
- **Collarín**: rectángulo horizontal marrón oscuro con punto blanco central

## Backlog priorizado (V2.0+)

### Fase inmediata: V2.0
1. **Vista de planta sincronizada** — segunda vista que comparte el mismo modelo de datos ✅ arrancada
   (eje Z/profundidad agregado al modelo de pieza; toggle Alzado/Planta en Toolbar; snap y
   drag propios por vista, mismo `piezas`/historial/selección. Falta: pulir render en planta,
   grid de filas A-B-C, diagonales visibles en planta, selección compartida resaltada entre vistas)
2. **Export a PDF** con membrete corporativo MásAlto/MYD, cuadro de datos, sellos legales (stub en `src/export/pdfExporter.js`)

### Armado rápido de escenarios — entrega 1 (publicada dic 2026) + rampa (rama `claude/rampa-y-correcciones-02`)
- `src/armado/armadoRapido.js`: arma el escenario completo desde una ficha (boca y fondo en módulos de 2,57,
  altura libre 0,40–3,00 m cada 5 cm, torre de PA 1 por lado, paredes laterales + fondo, estructura para pantalla
  en módulos de ancho × pisos de 2,00 m, barandas, escaleras y rampa).
  Todo con la misma regulación de tornillón que el piso; lo compartido se cuenta una vez. Pruebas: `tests/armado.test.mjs`.
- Rampa (regla MasAlto, plano Landia): 1 módulo de ancho, sale del borde de atrás en una esquina y baja 0,50 m cada
  2,57 m (19 %). Líneas de apoyo con la misma regulación que el piso; el último apoyo queda en la roseta del collarín y
  sigue un tramo final hasta el suelo. Stringers especiales de 2 módulos (`stringersRampa`: STRR514, STRR257; tramo
  final a medida) con campo `desnivel` (el visor 3D los inclina). Con pared de fondo se abre el paso en su vano hasta
  2,00 m sobre el piso. Largo y peso de los stringers de rampa y sus barandas: a confirmar.
- `src/ui/ArmadoRapido.jsx`: asistente de 4 pasos para celular (menú móvil y barra: «Armado rápido»).
- Correcciones en `estructuras.js`: stringer de borde sin duplicar, horizontales intermedias cuando el tramo no tiene
  diagonal (2,50 m = 1,00 + 1,50), piso bajo (< 0,60 m) sin parante, tramos de 0,50 m sin diagonal (regla MasAlto),
  extensión máxima de tornillón `EXT_MAX` (0,41 / 0,55 m: marca roja del tornillón según manual Layher).
- Piso MasAlto (datos de Hugo 30/12/2026): 4 tarimitas por módulo (`tarimitas`, categoría `tarimita`, ancho ≈0,30, alto y
  peso a confirmar) en lugar de stringers (`generarEscenario({ sistemaPiso: 'stringers' })` mantiene el sistema viejo).
  A nivel de piso solo va la viga puente, sin horizontal O en la misma roseta y dirección. La altura de piso cargada
  es la de la viga puente.
- Accesos (Hugo 31/12/2026): `ficha.accesos` = lista de `{ tipo: 'escalera'|'rampa', lado: 'frente'|'fondo'|'izq'|'der',
  modulo }` con cantidad libre (módulo desde 1: izq→der en frente/fondo, frente→fondo en costados; negativo = desde el
  final). La rampa sale siempre perpendicular al borde (`marcoLado` da grilla y metros por lado). `revisarAccesos`
  da errores (mismo módulo, se pisan, torre o pantalla en el módulo 1 de un costado, módulo inexistente) y avisos
  (cruza pared: se abre el paso hasta piso + 2,00 m, también para escaleras; acceso por el frente). Las fichas viejas
  (`escaleras`, `ladoEscalera`, `rampa`, `ladoRampa`) se convierten en `normalizarFicha`.
- Escalera de escenario (Hugo 31/12/2026, fotos, plano Landia y catálogo MasAlto): 2,57 m de ancho, vigas escalera
  Layher LW (`zancasEscalera`, categoría `zanca`): 2.639.009 9 peldaños 2,00 × 2,57 (34,0 kg), 2.639.008 8 peldaños
  1,50 × 2,57 (36,4 kg), 2.639.005 5 peldaños 1,00 × 1,57 (28,7 kg), subida × largo en planta. Escalones de plataforma
  perforada PL032_257 (`peldano: true`, tantos como dice la viga). `escaleraArmada(h, descanso)` arma tramos desde el
  piso (primero los de 2,00, después 1,50 y 1,00) y el último termina en la roseta del collarín. Baranda: parante +
  diagonal Layher como pasamanos a 1,00 m sobre la zanca (no hay diagonal 1,57 × 1,00: queda faltante). Descanso
  opcional por escalera (se decide en obra): 1 módulo de plataformas perforadas con baranda doble y rodapié. Con
  parante de menos de 1,00 m va la escalera chica de catálogo. `apoyos()` trabaja con distancias en metros (la viga
  de 1,57 cae fuera de la grilla); las horizontales a lo largo se juntan por línea y nivel.
- Torre de PA, paredes y estructura para pantalla sin tope práctico (hasta 40 pisos y 20 módulos de ancho); pasando
  12 m de alto se avisa que hace falta verificación estructural, lastre y arriostramiento. El visor 3D admite hasta
  15.000 piezas.
- Pendientes: reglas de barandas y diagonales de paredes a confirmar.
  Entrega 2: plantillas nuevas, sonido colgado/volado y áreas de trabajo (referencia: plano Landia en
  /mnt/project-files/referencias/). Entrega 3: techos (Keder, cassette, celosías, techo propio a 2 aguas del plano Landia).

### Catálogo integral para festivales (requerimiento MasAlto 29/09/2026)
Diagnóstico, matriz de cobertura (133 filas) y plan: https://claude.ai/artifact/UDS22PNb66jdEN2ThiFja7

**Fase 1 — infraestructura + muestra vertical ✅**
- Fichas v2 en `src/catalogo/festival.js`; geometría y cómputo puros en `public/compartido/entidades.js`
  (compartido con el visor 3D, reexportado desde `src/modelo/entidades.js`).
- Tipos de entidad: pieza (`categoria: 'festival'`), área (`'area'`), recorrido (`'recorrido'`).
  Áreas y recorridos guardan `puntos` relativos a (x, z): mover/copiar/deshacer funcionan igual.
- Estados: esquemático, pendiente de referencia, validado por MasAlto, archivado.
- **Dato desconocido = `null`, se muestra «Sin dato», nunca 0.** Si falta un peso, no hay total:
  solo «Subtotal conocido» (`resumenPeso`).
- Ejes locales de pieza: u = frente (ancho), v = alto, w = fondo; anclaje en el centro de la huella;
  `rot` en grados alrededor de Y (R gira 90°, ⇧R 15°).
- Cada instancia guarda copia de su ficha (`_def`): cambiar el catálogo no altera proyectos guardados.
- Capas (ver/bloquear), zoom de predio (1,5 px/m), vallado por recorrido (módulos completos + remanente),
  panel de Propiedades por instancia, formato de guardado 2.1 (`migrarDiseno` no reescribe propiedades).
- Familias cargadas: vallado antiavalancha MasAlto negro 1,00×1,30×1,20 **validado** (chapa perforada, placa de piso
  del lado público, panel a 2/3 del fondo, 2 tornapuntas y escalón; unión con tornillo, paso real 1,00 m);
  antiavalancha de aluminio de uso habitual (no es de MasAlto, esquemático); reja 3,00×1,20 pesada galvanizada
  y reja 2,50×1,25 municipal apilable (base 0,60, pesos aprox. 24,0 y 16,5 kg según ficha de referencia), generador Himoinsa 200 kVA en dos variantes
  (insonorizado 3,30×1,965×1,20 m, 2.318 kg con líquidos; abierto 2,90×1,634×0,90 m, 1.558 kg en seco;
  ficha informada y validada por MasAlto; código de modelo y kW pendientes),
  tarima genérica paramétrica. Truss, vigas IPN y catálogo de evento marcados como esquemáticos.
- Pendientes de MasAlto: peso del antiavalancha, paso real de las rejas, código de modelo y kW del generador,
  navegador para la prueba de rendimiento. Otras familias con pesos «≈» (T14, ménsulas, escaleras…) sin marcar.

**Fase 2a — lo que no depende de datos de MasAlto (en curso)**
- Numeración con prefijos (`asignarCodigos` / `paraCopia` en `entidades.js`): GE-01, VA-001, AR-01…
  Estable al mover; duplicar o pegar asigna código nuevo; proyectos viejos lo reciben al abrir.
- Torres como conjuntos Layher (`src/catalogo/torres.js`): usos PA, delay, video, FOH, iluminación,
  vigilancia; frente y fondo = cualquier horizontal O; pisos de 2,00 m.
  Regla de MasAlto: diagonales en todos los pisos, en las 2 caras del lado largo (por defecto) o en las 4
  caras (opción válida); sin diagonal de planta, sin plataforma, barandas ni rodapiés en el tope.
  Las piezas llevan `grupo` {id, uso, codigo…}; clic en una pieza selecciona la torre entera (⇧clic, suelta).
  Lo que no se arma con catálogo (p. ej. diagonal 1,57 × 1,00) se informa como faltante, no se inventa.
- `diagonalLateral`: diagonal vertical en el plano X = x (caras laterales de la torre). Guarda x, y, z, ancho (en Z), alto, invertida; en el despiece suma con las diagonales.
- Portón y puerta de emergencia paramétricos (luz libre, alto, hojas, sentido de apertura), peso sin dato.
- Áreas: sector de carga de generadores, área de combustible. Recorridos: carril de acceso,
  bandeja portacables; `sentido` (ida/vuelta/doble) y `cota` (null = sin dato).

**Fase 2b — espera datos de MasAlto:** lastres, anclajes y vientos, motores, trusses por sistema,
bases de truss, eslingas, molinetes, tableros, cajas de potencia, transformadores/UPS, bobinas,
pasacables tipo Yellow Jacket, tanque auxiliar, roof grid con cargas.

**Fases siguientes:** 3 técnica/backstage/servicios ·
4 documentación integral (aforo, potencia por sector, PDF de predio, prueba 2.000 instancias).

### Mejoras de catálogo pendientes
- **Vigas reticuladas / celosías** — para luces grandes de escenarios
- ~~**Ménsulas** (2630/2631.xxx) — voladizos laterales~~ ✅ PR#7
- ~~**Horizontales U reforzadas T14** (2618.xxx) — para mayor capacidad de carga~~ ✅ PR#6
- ~~**Escaleras internas** de acceso~~ ✅ PR#7
- ~~**Diagonal en planta** (2622/2623.xxx)~~ ✅ PR#7
- ~~**Tacos de madera** bajo husillos (opción terreno blando)~~ ✅ PR#6

### Mejoras visuales (más adelante)
- Modo "plano técnico" para exportar: líneas simples estilo CAD, sin colores
- Diseño más realista de cada pieza (rosetas con 8 perforaciones, efecto metálico galvanizado)
- Grid alfabético de filas (A, B, C...) en planta
- Cotas automáticas entre elementos
- Cuadro de datos técnicos
- Formato hoja A2, escala 1:100
- Vistas por fila (cortes transversales)

### Referencia de estilo máximo a alcanzar
Un plano profesional del Ing. Martín Balastegui (Mat 7840) con:
- Plantas a nivel 0.00m y +2.32m con grid de filas A-G
- Vista de frente general
- Vistas por fila (B, C, D, E, F, G)
- Lateral izquierdo y corte
- Análisis de cargas (CIRSOC 301-2005, Cap A.4.2)
- Acción del viento (CIRSOC 102 Año 2005)
- Membretado con verificación de ingeniero

## Identidad visual
- **Rojo corporativo**: #E30613
- **Negro**: #000000
- **Gris**: #777777
- **Tipografía**: Nunito Sans
- Logos MásAlto y MYD disponibles como base64 (pedir a Huguito si se necesitan)

## Datos técnicos clave del sistema Layher
- Módulo estándar: 2.57m
- Ménsulas/extremos: 1.09m
- Voladizo sonido: 1.57m
- Rosetas cada 0.50m en verticales (8 perforaciones: 4 rectas + 4 angulares)
- Diámetro tubo vertical: 48.3mm, espesor pared 3.20mm
- Unión: cuña sobre roseta (AutoLock)
- Alturas de piso estándar: 0.50, 0.80, 1.00, 1.50, 1.80, 2.00m
- Carga máxima por vertical a compresión: 4.000 kg (según catálogo fabricante)
- Viga Puente U 2.57m: Q=5.12 kN/m (522 kg/m repartida), P=5.25 kN (535 kg concentrada al centro)
- Sobrecarga admisible pisos: 150 kg/m²
- Peso propio del piso: 19.50 kg/m²
- Torres PA: siempre laterales, 1.57×2.57m o 2.57×2.57m voladizo
- Transporte: <3t flete común, 3-10t chasis, >10t semi

## Documentación de referencia (en /docs)
- F4-2018-SP-Catalogo-SISTEMA-ALLROUND.pdf — catálogo completo de piezas
- Instrucciones_Montaje_Allround_-_Nuevas_ESP.pdf — instrucciones de montaje
- Catalogo_General_de_Bolsillo-2.pdf — catálogo de bolsillo
- Plano_y_cálculos_estructura.pdf — planos y cálculos de referencia
- Layher_-_NotebookLM.PDF — guía técnica compilada

## Sellos legales obligatorios
Todo plano debe incluir:
1. "Plano esquemático preliminar realizado únicamente con fines presupuestarios y comerciales. No utilizar como guía de armado ni documentación técnica definitiva."
2. "Debe ser verificado y aprobado por un ingeniero estructural matriculado antes de su construcción."

## Arquitectura objetivo (para V2.0+)
```
src/
  LayherEditor.jsx          ← componente principal (orquesta vistas)
  catalogo/
    piezas.js               ← catálogo completo de piezas Layher
    constantes.js            ← módulos estándar, snap, rosetas
  modelo/
    estado.js               ← estado del diseño (piezas, historial, selección)
    operaciones.js           ← colocar, mover, copiar, eliminar, snap
  vistas/
    Alzado.jsx              ← vista de alzado frontal (actual)
    Planta.jsx              ← vista de planta (V2.0)
    Compartidos.jsx         ← grilla, suelo, indicadores snap
  ui/
    Paleta.jsx              ← panel izquierdo con catálogo
    Despiece.jsx            ← panel derecho con tabla de materiales
    Toolbar.jsx             ← barra de herramientas superior
  export/
    pdfExporter.js          ← generador de PDF con membrete
  pieza-renders/
    Vertical.jsx
    HorizontalO.jsx
    VigaPuente.jsx
    Plataforma.jsx
    ...etc
docs/
  ← PDFs de referencia del catálogo Layher
```

## Cómo comunicarse
- Siempre en español
- El usuario conoce el sistema Layher a nivel experto (armado real)
- Priorizar viabilidad constructiva real sobre estética
- No inventar piezas que no existan en el catálogo
- Usar terminología de obra argentina: viga puente, parante, horizontal, ménsula, husillo, collarín
