// ============================================================
// CATÁLOGO REAL LAYHER ALLROUND + COMPLEMENTOS + TÉCNICA
// Pesos y medidas del catálogo F4-2018-SP (Layher).
// Pesos aprox. marcados con ≈ — verificar contra catálogo.
// ============================================================

export const CATALOGO = {
  verticales: [
    { id: 'V050', nombre: 'Vertical 0.50m', largo: 0.50, peso: 2.0,  ref: '2601.050', color: '#1e40af' },
    { id: 'V100', nombre: 'Vertical 1.00m', largo: 1.00, peso: 3.9,  ref: '2601.100', color: '#1e40af' },
    { id: 'V150', nombre: 'Vertical 1.50m', largo: 1.50, peso: 5.8,  ref: '2601.150', color: '#1e40af' },
    { id: 'V200', nombre: 'Vertical 2.00m', largo: 2.00, peso: 7.7,  ref: '2601.200', color: '#1e40af' },
    { id: 'V300', nombre: 'Vertical 3.00m', largo: 3.00, peso: 11.6, ref: '2601.300', color: '#1e40af' },
    { id: 'V400', nombre: 'Vertical 4.00m', largo: 4.00, peso: 15.4, ref: '2601.400', color: '#1e40af' },
  ],
  horizontalesO: [
    { id: 'HO073', nombre: 'Horizontal O 0.73m', largo: 0.73, peso: 3.1,  ref: '2607.073', color: '#059669' },
    { id: 'HO109', nombre: 'Horizontal O 1.09m', largo: 1.09, peso: 4.3,  ref: '2607.109', color: '#059669' },
    { id: 'HO140', nombre: 'Horizontal O 1.40m', largo: 1.40, peso: 5.4,  ref: '2607.140', color: '#059669' },
    { id: 'HO157', nombre: 'Horizontal O 1.57m', largo: 1.57, peso: 5.9,  ref: '2607.157', color: '#059669' },
    { id: 'HO207', nombre: 'Horizontal O 2.07m', largo: 2.07, peso: 7.8,  ref: '2607.207', color: '#059669' },
    { id: 'HO257', nombre: 'Horizontal O 2.57m', largo: 2.57, peso: 9.7,  ref: '2607.257', color: '#059669' },
    { id: 'HO307', nombre: 'Horizontal O 3.07m', largo: 3.07, peso: 11.4, ref: '2607.307', color: '#059669' },
  ],
  vigasPuente: [
    { id: 'VP157', nombre: 'Viga Puente U 1.57m', largo: 1.57, peso: 9.4,  ref: '2624.157', color: '#b45309' },
    { id: 'VP207', nombre: 'Viga Puente U 2.07m', largo: 2.07, peso: 12.1, ref: '2624.207', color: '#b45309' },
    { id: 'VP257', nombre: 'Viga Puente U 2.57m', largo: 2.57, peso: 15.2, ref: '2624.257', color: '#b45309' },
    { id: 'VP307', nombre: 'Viga Puente U 3.07m', largo: 3.07, peso: 17.6, ref: '2624.307', color: '#b45309' },
  ],
  horizontalesU: [
    { id: 'HU045', nombre: 'Horizontal U 0.45m', largo: 0.45, peso: 2.1,  ref: '2613.045', color: '#92400e' },
    { id: 'HU073', nombre: 'Horizontal U 0.73m', largo: 0.73, peso: 3.1,  ref: '2613.073', color: '#92400e' },
    { id: 'HU109', nombre: 'Horizontal U 1.09m', largo: 1.09, peso: 4.4,  ref: '2613.108', color: '#92400e' },
  ],
  // ─── HORIZONTALES U REFORZADAS T14 (mayor capacidad de carga) ──
  // Pesos ≈ — verificar contra catálogo F4-2018-SP
  horizontalesUT14: [
    { id: 'HUT14_073', nombre: 'Horizontal U T14 0.73m', largo: 0.73, peso: 4.2,  ref: '2618.073', color: '#92400e' },
    { id: 'HUT14_109', nombre: 'Horizontal U T14 1.09m', largo: 1.09, peso: 6.0,  ref: '2618.109', color: '#92400e' },
    { id: 'HUT14_157', nombre: 'Horizontal U T14 1.57m', largo: 1.57, peso: 8.2,  ref: '2618.157', color: '#92400e' },
    { id: 'HUT14_207', nombre: 'Horizontal U T14 2.07m', largo: 2.07, peso: 10.8, ref: '2618.207', color: '#92400e' },
    { id: 'HUT14_257', nombre: 'Horizontal U T14 2.57m', largo: 2.57, peso: 13.0, ref: '2618.257', color: '#92400e' },
  ],
  plataformas: [
    { id: 'PL032_073', nombre: 'Plataforma 0.32×0.73m',  largo: 0.73, anchoPlat: 0.32, peso: 4.8,  ref: '3812.073', color: '#7f1d1d' },
    { id: 'PL032_109', nombre: 'Plataforma 0.32×1.09m',  largo: 1.09, anchoPlat: 0.32, peso: 6.5,  ref: '3812.109', color: '#7f1d1d' },
    { id: 'PL032_157', nombre: 'Plataforma 0.32×1.57m',  largo: 1.57, anchoPlat: 0.32, peso: 8.7,  ref: '3812.157', color: '#7f1d1d' },
    { id: 'PL032_207', nombre: 'Plataforma 0.32×2.07m',  largo: 2.07, anchoPlat: 0.32, peso: 11.2, ref: '3812.207', color: '#7f1d1d' },
    { id: 'PL032_257', nombre: 'Plataforma 0.32×2.57m',  largo: 2.57, anchoPlat: 0.32, peso: 13.5, ref: '3812.257', color: '#7f1d1d' },
    { id: 'PL032_307', nombre: 'Plataforma 0.32×3.07m',  largo: 3.07, anchoPlat: 0.32, peso: 15.8, ref: '3812.307', color: '#7f1d1d' },
    { id: 'PL061_073', nombre: 'Plataforma 0.61×0.73m',  largo: 0.73, anchoPlat: 0.61, peso: 7.0,  ref: '3835.073', color: '#7f1d1d' },
    { id: 'PL061_109', nombre: 'Plataforma 0.61×1.09m',  largo: 1.09, anchoPlat: 0.61, peso: 9.8,  ref: '3835.109', color: '#7f1d1d' },
    { id: 'PL061_157', nombre: 'Plataforma 0.61×1.57m',  largo: 1.57, anchoPlat: 0.61, peso: 13.4, ref: '3835.157', color: '#7f1d1d' },
    { id: 'PL061_207', nombre: 'Plataforma 0.61×2.07m',  largo: 2.07, anchoPlat: 0.61, peso: 17.0, ref: '3835.207', color: '#7f1d1d' },
    { id: 'PL061_257', nombre: 'Plataforma 0.61×2.57m',  largo: 2.57, anchoPlat: 0.61, peso: 20.5, ref: '3835.257', color: '#7f1d1d' },
    { id: 'PL061_307', nombre: 'Plataforma 0.61×3.07m',  largo: 3.07, anchoPlat: 0.61, peso: 24.0, ref: '3835.307', color: '#7f1d1d' },
  ],
  barandillas: [
    { id: 'BA073', nombre: 'Barandilla O 0.73m', largo: 0.73, peso: 3.1,  ref: '2607.073', color: '#0369a1' },
    { id: 'BA109', nombre: 'Barandilla O 1.09m', largo: 1.09, peso: 4.3,  ref: '2607.109', color: '#0369a1' },
    { id: 'BA157', nombre: 'Barandilla O 1.57m', largo: 1.57, peso: 5.9,  ref: '2607.157', color: '#0369a1' },
    { id: 'BA207', nombre: 'Barandilla O 2.07m', largo: 2.07, peso: 7.8,  ref: '2607.207', color: '#0369a1' },
    { id: 'BA257', nombre: 'Barandilla O 2.57m', largo: 2.57, peso: 9.7,  ref: '2607.257', color: '#0369a1' },
    { id: 'BA307', nombre: 'Barandilla O 3.07m', largo: 3.07, peso: 11.4, ref: '2607.307', color: '#0369a1' },
  ],
  rodapies: [
    { id: 'RP073', nombre: 'Rodapié 0.73m', largo: 0.73, peso: 1.4,  ref: '2640.073', color: '#a16207' },
    { id: 'RP109', nombre: 'Rodapié 1.09m', largo: 1.09, peso: 2.0,  ref: '2640.109', color: '#a16207' },
    { id: 'RP157', nombre: 'Rodapié 1.57m', largo: 1.57, peso: 2.7,  ref: '2640.157', color: '#a16207' },
    { id: 'RP207', nombre: 'Rodapié 2.07m', largo: 2.07, peso: 3.5,  ref: '2640.207', color: '#a16207' },
    { id: 'RP257', nombre: 'Rodapié 2.57m', largo: 2.57, peso: 4.2,  ref: '2640.257', color: '#a16207' },
    { id: 'RP307', nombre: 'Rodapié 3.07m', largo: 3.07, peso: 5.0,  ref: '2640.307', color: '#a16207' },
  ],
  diagonales: [
    { id: 'D109x200', nombre: 'Diagonal 1.09×2.00m', ancho: 1.09, alto: 2.00, peso: 5.8, ref: '2620.109', color: '#7c3aed' },
    { id: 'D157x200', nombre: 'Diagonal 1.57×2.00m', ancho: 1.57, alto: 2.00, peso: 6.7, ref: '2620.157', color: '#7c3aed' },
    { id: 'D207x200', nombre: 'Diagonal 2.07×2.00m', ancho: 2.07, alto: 2.00, peso: 7.6, ref: '2620.207', color: '#7c3aed' },
    { id: 'D257x100', nombre: 'Diagonal 2.57×1.00m', ancho: 2.57, alto: 1.00, peso: 6.0, ref: '2620.256', color: '#7c3aed' },
    { id: 'D257x150', nombre: 'Diagonal 2.57×1.50m', ancho: 2.57, alto: 1.50, peso: 7.5, ref: '2620.255', color: '#7c3aed' },
    { id: 'D257x200', nombre: 'Diagonal 2.57×2.00m', ancho: 2.57, alto: 2.00, peso: 8.5, ref: '2620.257', color: '#7c3aed' },
    { id: 'D307x200', nombre: 'Diagonal 3.07×2.00m', ancho: 3.07, alto: 2.00, peso: 9.5, ref: '2620.307', color: '#7c3aed' },
  ],
  diagonalesPlanta: [
    { id: 'DP157', nombre: 'Diagonal planta 1.57m', largo: 1.57, peso: 3.8, ref: '2622.157', color: '#7C3AED' },
    { id: 'DP207', nombre: 'Diagonal planta 2.07m', largo: 2.07, peso: 4.6, ref: '2622.207', color: '#7C3AED' },
    { id: 'DP257', nombre: 'Diagonal planta 2.57m', largo: 2.57, peso: 5.4, ref: '2622.257', color: '#7C3AED' },
    { id: 'DP307', nombre: 'Diagonal planta 3.07m', largo: 3.07, peso: 6.3, ref: '2622.307', color: '#7C3AED' },
    { id: 'DP363', nombre: 'Diagonal planta 3.63m (2.57×2.57)', largo: 3.634, peso: 7.4, ref: '2623.257', color: '#7C3AED' },
  ],
  bases: [
    { id: 'HUS060', nombre: 'Tornillón regulable 0.60m', largo: 0.60, peso: 4.5, ref: '4001.060', color: '#7c2d12' },
    { id: 'HUS080', nombre: 'Tornillón regulable 0.80m', largo: 0.80, peso: 5.8, ref: '4001.080', color: '#7c2d12' },
  ],
  collarines: [
    { id: 'CO', nombre: 'Collarín', largo: 0.02, peso: 1.3, ref: '2603.000', color: '#78350f' },
  ],

  // ─── TACOS DE MADERA (complemento bajo husillos, terreno blando) ──
  // Pesos ≈ — verificar contra proveedor local
  tacosMadera: [
    { id: 'TACO20', nombre: 'Taco madera 20×20×5cm', largo: 0.20, anchoTaco: 0.20, espesor: 0.05, peso: 1.0, ref: 'TACO-20', color: '#8B6914' },
    { id: 'TACO30', nombre: 'Taco madera 30×30×5cm', largo: 0.30, anchoTaco: 0.30, espesor: 0.05, peso: 2.2, ref: 'TACO-30', color: '#8B6914' },
    { id: 'TACO40', nombre: 'Tablón madera 40×20×5cm', largo: 0.40, anchoTaco: 0.20, espesor: 0.05, peso: 2.0, ref: 'TACO-40', color: '#8B6914' },
  ],

  // ─── MÉNSULAS (voladizo lateral desde vertical) ──────────
  // Pesos ≈ — verificar contra catálogo F4-2018-SP
  // `lado` default 'der' (derecha); `orientacion` default 'x' (a lo largo del alzado)
  mensulas: [
    { id: 'ME039',   nombre: 'Ménsula 0.39m',                  largo: 0.39, peso: 3.5, ref: '2630.039', color: '#6B21A8' },
    { id: 'ME073',   nombre: 'Ménsula 0.73m',                  largo: 0.73, peso: 5.8, ref: '2630.073', color: '#6B21A8' },
    { id: 'MEV039',  nombre: 'Ménsula c/vertical 0.39m',       largo: 0.39, peso: 5.2, ref: '2631.039', color: '#6B21A8' },
    { id: 'MEV073',  nombre: 'Ménsula c/vertical 0.73m',       largo: 0.73, peso: 7.5, ref: '2631.073', color: '#6B21A8' },
  ],

  // ─── ESCALERAS INTERNAS DE ACCESO (aluminio, ancho 0.64m) ──
  // Pesos ≈ — verificar contra catálogo Layher escaleras internas
  // `alto` = desnivel que salva; `largo` = proyección horizontal del tramo;
  // `ancho` = ancho interno estándar (0.64m); `orientacion` default 'x'
  escaleras: [
    { id: 'ESC100', nombre: 'Escalera 1.00m', alto: 1.00, largo: 0.73, ancho: 0.64, peso: 8.5,  ref: '2670.100', color: '#059669' },
    { id: 'ESC150', nombre: 'Escalera 1.50m', alto: 1.50, largo: 1.09, ancho: 0.64, peso: 11.0, ref: '2670.150', color: '#059669' },
    { id: 'ESC200', nombre: 'Escalera 2.00m', alto: 2.00, largo: 1.40, ancho: 0.64, peso: 14.5, ref: '2670.200', color: '#059669' },
  ],

  // ─── APOYA TECHOS (soporte cubierta cassette) ───────────
  // Pesos ≈ — verificar contra catálogo
  apoyaTechos: [
    { id: 'AT045', nombre: 'Apoyo celosía 0.45m', largo: 0.45, peso: 4.5, ref: '2656.000', color: '#6b7280' },
    { id: 'AT073', nombre: 'Apoyo celosía 0.73m', largo: 0.73, peso: 8.2, ref: '2656.073', color: '#6b7280' },
  ],

  // ─── PLACA FENÓLICO (no Layher, complemento) ────────────
  fenolicos: [
    { id: 'FEN18', nombre: 'Placa fenólico 18mm', largo: 2.44, anchoPlat: 1.22, espesor: 0.018, peso: 34.8, ref: 'FEN-1222', color: '#5D3A1A' },
  ],

  // ─── STRINGERS (suplemento entre viga puente y fenólico) ──
  // Caño estructural 40×80×2.50mm — peso 4.45 kg/m (no Layher, complemento comercial)
  // Van perpendiculares a las vigas puente, separados 0.60m, soportan el fenólico.
  // 5 stringers por cada viga puente de 2.57m (datos plano Ing. Balastegui).
  stringers: [
    { id: 'STR073', nombre: 'Stringer 0.73m',  largo: 0.73, peso: 3.2,  ref: 'STR-40x80-073', color: '#6b5b3a' },
    { id: 'STR109', nombre: 'Stringer 1.09m',  largo: 1.09, peso: 4.8,  ref: 'STR-40x80-109', color: '#6b5b3a' },
    { id: 'STR140', nombre: 'Stringer 1.40m',  largo: 1.40, peso: 6.2,  ref: 'STR-40x80-140', color: '#6b5b3a' },
    { id: 'STR157', nombre: 'Stringer 1.57m',  largo: 1.57, peso: 7.0,  ref: 'STR-40x80-157', color: '#6b5b3a' },
    { id: 'STR207', nombre: 'Stringer 2.07m',  largo: 2.07, peso: 9.2,  ref: 'STR-40x80-207', color: '#6b5b3a' },
    { id: 'STR257', nombre: 'Stringer 2.57m',  largo: 2.57, peso: 11.4, ref: 'STR-40x80-257', color: '#6b5b3a' },
  ],

  // ─── TARIMITAS (piso MasAlto) ──────────────────────────
  // MasAlto arma el piso con 4 tarimitas por módulo de 2,57 sobre las vigas puente y el fenólico
  // encima (dato MasAlto 30/12/2026). Ancho ≈ 0,30 m; alto, peso y encastre [A confirmar].
  // Vigas escalera (zancas) Layher LW del catálogo MasAlto (31/12/2026), para la escalera de escenario
  // de 2,57 m de ancho con escalones de plataforma perforada de acero 0,32 × 2,57.
  // alto = subida, largo = largo en planta, peldanos = escalones por tramo.
  zancasEscalera: [
    { id: 'VE2639009', nombre: 'Viga escalera 9 peldaños 2,00 × 2,57 m (500 kg/m²) LW', largo: 2.57, alto: 2.00, peldanos: 9, peso: 34.0, ref: '2.639.009', color: '#475569' },
    { id: 'VE2639008', nombre: 'Viga escalera 8 peldaños 1,50 × 2,57 m (750 kg/m²) LW', largo: 2.57, alto: 1.50, peldanos: 8, peso: 36.4, ref: '2.639.008', color: '#475569' },
    { id: 'VE2639005', nombre: 'Viga escalera 5 peldaños 1,00 × 1,57 m (750 kg/m²) LW', largo: 1.57, alto: 1.00, peldanos: 5, peso: 28.7, ref: '2.639.005', color: '#475569' },
  ],

  tarimitas: [
    { id: 'TAR257', nombre: 'Tarimita 2,57 m (≈0,30 m de ancho)', largo: 2.57, ancho: 0.30, alto: 0.08, peso: null, ref: 'A confirmar', color: '#8a6d3b' },
  ],

  // ─── STRINGERS DE RAMPA (especiales MasAlto) ────────────
  // La rampa baja 0,50 m cada módulo de 2,57 m. En lugar de stringers comunes van stringers
  // largos que copian la inclinación cada 2 módulos (dato MasAlto 30/12/2026, plano Landia).
  // Largo = largo real inclinado. Peso estimado con 4,45 kg/m del caño 40×80 [A confirmar].
  stringersRampa: [
    { id: 'STRR514', nombre: 'Stringer de rampa 2 módulos (5,24 m)', largo: 5.24, peso: 23.3, ref: 'A confirmar', color: '#6b5b3a' },
    { id: 'STRR257', nombre: 'Stringer de rampa 1 módulo (2,62 m)', largo: 2.62, peso: 11.7, ref: 'A confirmar', color: '#6b5b3a' },
  ],

  // ─── COMPLEMENTOS ───────────────────────────────────────
  // Vigas IPN para rigging de sonido, pantallas, etc.
  vigasIPN: [
    { id: 'IPN200_3', nombre: 'Viga IPN 200 × 3m', largo: 3.00, peso: 78.0,  ref: 'IPN-200-3', color: '#374151' },
    { id: 'IPN200_4', nombre: 'Viga IPN 200 × 4m', largo: 4.00, peso: 104.0, ref: 'IPN-200-4', color: '#374151' },
    { id: 'IPN200_6', nombre: 'Viga IPN 200 × 6m', largo: 6.00, peso: 156.0, ref: 'IPN-200-6', color: '#374151' },
    { id: 'IPN160_3', nombre: 'Viga IPN 160 × 3m', largo: 3.00, peso: 52.0,  ref: 'IPN-160-3', color: '#374151' },
    { id: 'IPN160_4', nombre: 'Viga IPN 160 × 4m', largo: 4.00, peso: 69.0,  ref: 'IPN-160-4', color: '#374151' },
  ],

  // ─── TRUSS DE ILUMINACIÓN (aluminio, 30×30cm) ─────────────
  truss: [
    { id: 'TRUSS100', nombre: 'Truss 30×30 × 1m', largo: 1.00, alto: 0.30, peso: 8.0,  ref: 'TRUSS-30-1', color: '#333333' },
    { id: 'TRUSS200', nombre: 'Truss 30×30 × 2m', largo: 2.00, alto: 0.30, peso: 15.0, ref: 'TRUSS-30-2', color: '#333333' },
    { id: 'TRUSS300', nombre: 'Truss 30×30 × 3m', largo: 3.00, alto: 0.30, peso: 22.0, ref: 'TRUSS-30-3', color: '#333333' },
  ],

  // ─── CELOSÍAS (vigas reticuladas Layher Allround U, ancho 0.50m) ──
  // Pesos = acero LW con 4 cabezales (catálogo Layher)
  celosias: [
    { id: 'CEL157', nombre: 'Celosía U 1.57m', largo: 1.57, alto: 0.50, peso: 15.0, ref: '2.656.157', color: '#4b5563' },
    { id: 'CEL207', nombre: 'Celosía U 2.07m', largo: 2.07, alto: 0.50, peso: 21.4, ref: '2.656.207', color: '#4b5563' },
    { id: 'CEL257', nombre: 'Celosía U 2.57m', largo: 2.57, alto: 0.50, peso: 24.9, ref: '2.656.257', color: '#4b5563' },
    // Solo medidas reales del catálogo Layher F4-2018-SP (ref 2.656.xxx)
  ],

  // ─── CUMBRERAS (techo a 2 aguas, pieza TURME/compatible) ──
  // altoSuperior = altura del pico desde la base horizontal de la cumbrera
  cumbreras: [
    { id: 'CUMB257', nombre: 'Cumbrera 2.57m', largo: 2.57, altoSuperior: 0.50, peso: 35.0, ref: 'CUMB-257', color: '#6d28d9' },
  ],

  // ─── TECHO A 2 AGUAS (pieza compuesta: celosías inclinadas + cumbrera) ──
  // Solo línea en ancho — profundidad se arma copiando cada 2.57m.
  // Despiece desglosa en celosías reales + cumbrera + parantes de unión.
  // Pendiente estándar: 11° (sistema techo Cassette Layher).
  // celosiasPorLado = celosías inclinadas en cada pendiente.
  // Parantes 0.50m unen celosías entre sí (chaveta → roseta).
  techos: [
    { id: 'TECHO_5', nombre: 'Techo 2 aguas 12.85m', largo: 12.85, modulosAncho: 5, celosiasPorLado: 2, peso: 138.6, ref: 'TECHO-1285', color: '#555',
      componentes: [
        { tipoId: 'CEL257', nombre: 'Celosía U 2.57m', ref: '2.656.257', peso: 24.9, cantidad: 4 },
        { tipoId: 'CUMB257', nombre: 'Cumbrera 2.57m', ref: 'CUMB-257', peso: 35.0, cantidad: 1 },
        { tipoId: 'V050', nombre: 'Parante 0.50m (unión)', ref: '2601.050', peso: 2.0, cantidad: 2 },
      ],
    },
    // 15.42m = mismas piezas que 12.85m, apoyando en voladizos/paredes de 1.09m
    { id: 'TECHO_6', nombre: 'Techo 2 aguas 15.42m', largo: 15.42, modulosAncho: 6, celosiasPorLado: 2, peso: 138.6, ref: 'TECHO-1542', color: '#555',
      componentes: [
        { tipoId: 'CEL257', nombre: 'Celosía U 2.57m', ref: '2.656.257', peso: 24.9, cantidad: 4 },
        { tipoId: 'CUMB257', nombre: 'Cumbrera 2.57m', ref: 'CUMB-257', peso: 35.0, cantidad: 1 },
        { tipoId: 'V050', nombre: 'Parante 0.50m (unión)', ref: '2601.050', peso: 2.0, cantidad: 2 },
      ],
    },
    { id: 'TECHO_7', nombre: 'Techo 2 aguas 17.99m', largo: 17.99, modulosAncho: 7, celosiasPorLado: 3, peso: 192.4, ref: 'TECHO-1799', color: '#555',
      componentes: [
        { tipoId: 'CEL257', nombre: 'Celosía U 2.57m', ref: '2.656.257', peso: 24.9, cantidad: 6 },
        { tipoId: 'CUMB257', nombre: 'Cumbrera 2.57m', ref: 'CUMB-257', peso: 35.0, cantidad: 1 },
        { tipoId: 'V050', nombre: 'Parante 0.50m (unión)', ref: '2601.050', peso: 2.0, cantidad: 4 },
      ],
    },
    // 20.56m = mismas piezas que 17.99m, apoyando en voladizos/paredes de 1.09m
    { id: 'TECHO_8', nombre: 'Techo 2 aguas 20.56m', largo: 20.56, modulosAncho: 8, celosiasPorLado: 3, peso: 192.4, ref: 'TECHO-2056', color: '#555',
      componentes: [
        { tipoId: 'CEL257', nombre: 'Celosía U 2.57m', ref: '2.656.257', peso: 24.9, cantidad: 6 },
        { tipoId: 'CUMB257', nombre: 'Cumbrera 2.57m', ref: 'CUMB-257', peso: 35.0, cantidad: 1 },
        { tipoId: 'V050', nombre: 'Parante 0.50m (unión)', ref: '2601.050', peso: 2.0, cantidad: 4 },
      ],
    },
  ],
};

// Datos aproximados sin fuente confirmada (autorizado por MasAlto 29/09/2026): se marcan
// como esquemáticos sin cambiar sus valores, hasta que se validen contra el proveedor.
for (const k of ['truss', 'vigasIPN']) CATALOGO[k].forEach(p => { p.estado = 'esquematico'; });

// Mapeo de categorías → sección de paleta. `vistas` limita en qué vista se muestra.
// Orden natural de armado: base → collarín → verticales → horizontales → diagonales → vigas → plataformas → protecciones → complementos
export const CAT_KEYS = [
  { key: 'bases',            cat: 'base',           label: '⚙️ Base Regulable (Tornillón)' },
  { key: 'collarines',       cat: 'collarin',       label: '🔗 Collarín' },
  { key: 'tacosMadera',      cat: 'tacoMadera',     label: '🪵 Tacos de madera' },
  { key: 'verticales',       cat: 'vertical',       label: '📐 Verticales (parantes)' },
  { key: 'horizontalesO',    cat: 'horizontalO',    label: '🟢 Horizontales O (tubo)' },
  { key: 'diagonales',       cat: 'diagonal',       label: '📏 Diagonales (alzado)',  vistas: ['alzado'] },
  { key: 'diagonalesPlanta', cat: 'diagonalPlanta', label: '📏 Diagonales (planta)',  vistas: ['planta'] },
  { key: 'vigasPuente',      cat: 'vigaPuente',     label: '🟠 Vigas Puente U' },
  { key: 'horizontalesU',    cat: 'horizontalU',    label: '🟤 Horizontales U' },
  { key: 'horizontalesUT14', cat: 'horizontalUT14', label: '🟤 Horizontales U T14 (reforzadas)' },
  { key: 'zancasEscalera',   cat: 'zanca',          label: '🪜 Zancas de escalera de escenario', tooltip: 'Escalera de 2,57 m de ancho con escalones de plataforma perforada' },
  { key: 'tarimitas',        cat: 'tarimita',       label: '🪵 Tarimitas (piso MasAlto)', tooltip: '4 por módulo de 2,57 sobre las vigas puente, fenólico encima' },
  { key: 'stringers',        cat: 'stringer',       label: '📏 Stringers (40×80)', tooltip: 'Caño estr. 40×80×2.50mm entre viga puente y fenólico, sep. 0.60m' },
  { key: 'plataformas',      cat: 'plataforma',     label: '🟥 Plataformas' },
  { key: 'rodapies',         cat: 'rodapie',        label: '🛡️ Rodapiés' },
  { key: 'barandillas',      cat: 'barandilla',     label: '🔵 Barandillas' },
  { key: 'mensulas',          cat: 'mensula',        label: '📐 Ménsulas (voladizo)' },
  { key: 'escaleras',         cat: 'escalera',       label: '🪜 Escaleras eventos' },
  { key: 'apoyaTechos',       cat: 'apoyaTecho',     label: '🔺 Apoya Techos' },
  { key: 'fenolicos',         cat: 'fenolico',       label: '🪵 Placa Fenólico' },
  { key: 'celosias',          cat: 'celosia',        label: '🔺 Celosías (reticuladas)' },
  { key: 'cumbreras',         cat: 'cumbrera',       label: '⛺ Cumbreras (techo)' },
  { key: 'techos',             cat: 'techo',          label: '🏠 Techo a 2 aguas' },
  { key: 'truss',             cat: 'truss',          label: '🎤 Truss (iluminación)' },
  { key: 'vigasIPN',         cat: 'vigaIPN',        label: '🔩 Vigas IPN (rigging)' },
];

// Elige la diagonal de planta cuya longitud mejor cubre el vector origen→destino en X-Z.
export function elegirDiagonalPlanta(dx, dz) {
  const largoObj = Math.hypot(dx, dz);
  let mejor = CATALOGO.diagonalesPlanta[0], mejorScore = Infinity;
  CATALOGO.diagonalesPlanta.forEach(d => {
    const score = Math.abs(d.largo - largoObj);
    if (score < mejorScore) { mejorScore = score; mejor = d; }
  });
  return mejor;
}

export function elegirDiagonal(anchoObj, altoObj) {
  let mejor = CATALOGO.diagonales[0]; let mejorScore = Infinity;
  CATALOGO.diagonales.forEach(d => {
    const score = Math.abs(d.ancho - anchoObj) + Math.abs(d.alto - altoObj) * 1.2;
    if (score < mejorScore) { mejorScore = score; mejor = d; }
  });
  return mejor;
}

// Re-export catálogo de elementos de evento (sonido, video, iluminación)
export { CATALOGO_EVENTO, CAT_KEYS_EVENTO } from './evento.js';
