// ============================================================
// Estructuras generales como conjuntos de piezas Layher reales.
// Dos tipos:
//   1. Andamio (estructura de módulos sin piso): solo parantes, horizontales,
//      bases, collarines y diagonales.
//   2. Escenario (módulo con piso): parantes, horizontales, vigas puente,
//      stringers, fenólico, bases, collarines y diagonales.
//
// Reglas de diagonales de planta (manual de armado Layher):
//   - Andamio de fachada: 1 de cada 5 módulos; si hay plataformas con anti-levantamiento
//     en ese nivel, no hace falta (las plataformas rigidizan la planta).
//     Se coloca siempre en la base (replanteo) para asegurar escuadra.
//   - Torres independientes: en todas las caras y en toda su altura, alternando dirección.
//
// Tipos de diagonales de planta:
//   - De replanteo: sin cabezas cuña, se conectan por tetones en roseta del collarín.
//   - Estructurales con cabeza Allround: tienen cuña, se usan para niveles bajo carga.
//
// Ejes: X = ancho (frente), Z = profundidad, Y = alto.
// (x, z) es la esquina de menor X y menor Z del conjunto.
// ============================================================

import { CATALOGO, elegirDiagonalPlanta } from './piezas.js';

const r3 = v => Math.round(v * 1000) / 1000;
const cat = (key, pred) => CATALOGO[key]?.find(pred) ?? null;
const pieza = (c, categoria, extra) => ({
  tipoId: c.id, nombre: c.nombre, categoria, peso: c.peso, ref: c.ref, color: c.color, ...extra,
});

// Fenólico: una placa entera lleva su peso de catálogo. Un recorte va en su propio renglón
// (FEN18-REC) con el peso proporcional a su superficie, así el total no cuenta placas enteras
// donde hay recortes.
export function piezaFenolico(fen, largo, ancho, extra) {
  const entera = largo >= fen.largo - 0.005 && ancho >= fen.anchoPlat - 0.005;
  if (entera) return pieza(fen, 'fenolico', { largo, anchoPlat: ancho, ...extra });
  const peso = Math.round(fen.peso * (largo * ancho) / (fen.largo * fen.anchoPlat) * 10) / 10;
  return pieza({ ...fen, id: `${fen.id}-REC`, nombre: `Recorte de fenólico 18mm (de placa ${String(fen.largo).replace('.', ',')} × ${String(fen.anchoPlat).replace('.', ',')})`, peso }, 'fenolico', { largo, anchoPlat: ancho, ...extra });
}

// Modulaciones disponibles = largos de horizontal O del catálogo.
export const MODULACIONES = CATALOGO.horizontalesO.map(h => h.largo);

// Alturas de piso del andamio (espaciado entre rosetas, múltiplo de 0.50m).
export const ALTURAS_PISO = [0.50, 1.00, 1.50, 2.00];

// Extensión mínima segura del husillo y extensión fija para andamio.
const EXT_MIN = 0.10;
const EXT_ANDAMIO = 0.15;

// Extensión máxima de cada tornillón (recorrido sobre la placa base).
// Valores del catálogo público Layher: base 60 = 0,41 m, base 80 reforzada = 0,55 m.
// En obra el límite es la marca roja del tornillón, según el manual Layher (MasAlto 30/12/2026).
export const EXT_MAX = { HUS060: 0.41, HUS080: 0.55 };

// Rango de altura libre para escenario (con regulación de husillo).
// Debajo de 0,60 m no hay parante: viga puente sobre la roseta del collarín [A confirmar].
export const ALTURA_ESC_MIN = 0.40;
export const ALTURA_ESC_MAX = 3.00;
export const ALTURA_ESC_STEP = 0.05;

// Máximos razonables.
export const MAX_MODULOS_ANCHO = 20;
export const MAX_MODULOS_PROFUNDIDAD = 10;
export const MAX_PISOS = 16;

// Tramos de vertical para una altura dada.
function tramosVertical(alto) {
  if (alto < 1e-9) return [];
  const largos = CATALOGO.verticales.map(v => v.largo).sort((a, b) => b - a);
  const out = [];
  let resto = r3(alto);
  for (const l of largos) while (resto >= l - 1e-9) { out.push(l); resto = r3(resto - l); }
  if (resto > 1e-9) return null;
  return out;
}

// Calcula la combinación vertical + extensión de husillo para una altura deseada.
// Retorna { verticalH, extension, husiloId, tramos } o null si no es alcanzable.
export function calcularRegulacion(alturaDeseada) {
  const ad = r3(alturaDeseada);
  for (let vertH = Math.floor(ad / 0.50) * 0.50; vertH >= 0; vertH = r3(vertH - 0.50)) {
    const ext = r3(ad - vertH);
    if (ext < EXT_MIN) continue;
    const husId = ext <= EXT_MAX.HUS060 + 1e-9 ? 'HUS060' : ext <= EXT_MAX.HUS080 + 1e-9 ? 'HUS080' : null;
    if (!husId) continue;
    const tramos = tramosVertical(vertH);
    if (tramos !== null) return { verticalH: vertH, extension: ext, husiloId: husId, tramos };
  }
  return null;
}

// Divide el tramo entre la horizontal de base y la del piso en partes que tengan diagonal de
// catálogo (por ejemplo 2,50 m = 1,00 + 1,50). Devuelve las alturas de las horizontales
// intermedias, contadas desde la base. Si no hay forma (p. ej. 0,50 m), devuelve [] y el
// faltante se informa al poner las diagonales.
export function horizontalesIntermedias(tramo, modulacion = 2.57) {
  const t = Math.round(tramo * 2);
  const altos = [...new Set(CATALOGO.diagonales
    .filter(d => Math.abs(d.ancho - modulacion) < 0.01)
    .map(d => Math.round(d.alto * 2)))].filter(a => a > 0).sort((a, b) => b - a);
  if (t <= 0 || altos.includes(t)) return [];
  // Menor cantidad de partes (programación dinámica en medios metros).
  const mejor = Array(t + 1).fill(null); mejor[0] = [];
  for (let s = 1; s <= t; s++) for (const a of altos) {
    if (a <= s && mejor[s - a] && (!mejor[s] || mejor[s - a].length + 1 < mejor[s].length)) mejor[s] = [...mejor[s - a], a];
  }
  if (!mejor[t]) return [];
  const partes = mejor[t].sort((a, b) => b - a);
  const out = []; let acc = 0;
  for (let i = 0; i < partes.length - 1; i++) { acc += partes[i]; out.push(r3(acc / 2)); }
  return out;
}

// Niveles Y donde van horizontales, con offset de base (extensión de husillo).
function nivelesHorizontales(altoRosetas, alturaPiso, base = 0) {
  const niveles = [];
  for (let y = base; y < base + altoRosetas - 1e-9; y = r3(y + alturaPiso)) niveles.push(y);
  niveles.push(r3(base + altoRosetas));
  return niveles;
}

// ── Diagonales de fachada (alzado) ──────────────────────────
// Efecto espejo: módulos 1..centro suben en una dirección, centro+1..N en la opuesta.
// Esto neutraliza la torsión global de la estructura.
// Todas las diagonales de un mismo piso van en la misma dirección dentro de su mitad.
function agregarDiagonalesFachada(piezas, faltantes, colXs, colZs, niveles, add) {
  const fmt = v => v.toLocaleString('es-AR', { minimumFractionDigits: 2 });
  const nModX = colXs.length - 1;
  const nModZ = colZs.length - 1;
  const centroX = nModX / 2;
  const centroZ = nModZ / 2;

  // Caras en X (frente/contrafrente): una diagonal por cada módulo de ancho, en cada piso.
  for (let i = 1; i < niveles.length; i++) {
    const y0 = niveles[i - 1], h = r3(niveles[i] - y0);
    for (let mx = 0; mx < nModX; mx++) {
      const x1 = colXs[mx], x2 = colXs[mx + 1], ancho = r3(x2 - x1);
      // Espejo: módulos de la primera mitad suben, los de la segunda bajan.
      const sube = mx < centroX;
      // Tramos de 0,50 m o menos no llevan diagonal (regla MasAlto 30/12/2026).
      if (h <= 0.5 + 1e-9) continue;
      const d = cat('diagonales', q => Math.abs(q.ancho - ancho) < 0.01 && Math.abs(q.alto - h) < 0.01);
      if (d) {
        for (const cz of [colZs[0], colZs[colZs.length - 1]]) {
          add(pieza(d, 'diagonal', { ancho, alto: h, x1, y1: sube ? y0 : r3(y0 + h), x2, y2: sube ? r3(y0 + h) : y0, z: cz }));
        }
      } else {
        faltantes.push(`Diagonal ${fmt(ancho)} × ${fmt(h)} m (frente/contrafrente, piso ${fmt(y0)}–${fmt(niveles[i])} m): no está en catálogo`);
      }
    }
    // Caras laterales (en Z): espejo desde el centro de profundidad.
    for (let mz = 0; mz < nModZ; mz++) {
      const z1 = colZs[mz], z2 = colZs[mz + 1], fondo = r3(z2 - z1);
      const sube = mz < centroZ;
      if (h <= 0.5 + 1e-9) continue;
      const d = cat('diagonales', q => Math.abs(q.ancho - fondo) < 0.01 && Math.abs(q.alto - h) < 0.01);
      if (d) {
        for (const cx of [colXs[0], colXs[colXs.length - 1]]) {
          add(pieza(d, 'diagonalLateral', { ancho: fondo, alto: h, x: cx, y: y0, z: z1, invertida: !sube }));
        }
      } else {
        faltantes.push(`Diagonal ${fmt(fondo)} × ${fmt(h)} m (laterales, piso ${fmt(y0)}–${fmt(niveles[i])} m): no está en catálogo`);
      }
    }
  }
}

// ── Diagonales de planta ────────────────────────────────────
// Regla andamio fachada: 1 de cada 5 módulos en X, siempre en la base (nivel 0).
// Si tienePlataformas en ese nivel, solo obligatoria en base.
// Regla estructura independiente: en todos los módulos, todos los niveles, alternando dirección.
function agregarDiagonalesPlanta(piezas, faltantes, colXs, colZs, niveles, tipo, add) {
  const fmt = v => v.toLocaleString('es-AR', { minimumFractionDigits: 2 });

  if (tipo === 'andamio') {
    // Base (nivel 0) siempre, y luego 1 de cada 5 módulos en X en cada nivel sin plataforma.
    // Como el andamio no tiene plataformas, se aplican en todos los niveles con la regla 1/5.
    for (const y of niveles) {
      for (let mx = 0; mx < colXs.length - 1; mx++) {
        // En la base: todos los módulos; en niveles superiores: 1 de cada 5.
        const enBase = Math.abs(y - niveles[0]) < 0.01;
        if (!enBase && mx % 5 !== 0) continue;
        for (let mz = 0; mz < colZs.length - 1; mz++) {
          const x1 = colXs[mx], z1 = colZs[mz];
          const x2 = colXs[mx + 1], z2 = colZs[mz + 1];
          const dx = r3(x2 - x1), dz = r3(z2 - z1);
          const dp = elegirDiagonalPlanta(dx, dz);
          if (dp) {
            // Alternar dirección según paridad del módulo.
            const invertir = (mx + mz) % 2 === 1;
            add(pieza(dp, 'diagonalPlanta', {
              largo: dp.largo,
              x1: invertir ? x2 : x1,
              z1: invertir ? z1 : z1,
              x2: invertir ? x1 : x2,
              z2: invertir ? z2 : z2,
              y,
              orientacion: 'planta',
            }));
          } else {
            faltantes.push(`Diagonal planta ${fmt(dx)} × ${fmt(dz)} m (nivel ${fmt(y)} m): no hay medida adecuada`);
          }
        }
      }
    }
  } else {
    // Escenario / estructura independiente: en todos los módulos de cada nivel, alternando.
    for (let ni = 0; ni < niveles.length; ni++) {
      const y = niveles[ni];
      for (let mx = 0; mx < colXs.length - 1; mx++) {
        for (let mz = 0; mz < colZs.length - 1; mz++) {
          const x1 = colXs[mx], z1 = colZs[mz];
          const x2 = colXs[mx + 1], z2 = colZs[mz + 1];
          const dx = r3(x2 - x1), dz = r3(z2 - z1);
          const dp = elegirDiagonalPlanta(dx, dz);
          if (dp) {
            const invertir = (mx + mz + ni) % 2 === 1;
            add(pieza(dp, 'diagonalPlanta', {
              largo: dp.largo,
              x1: invertir ? x2 : x1,
              z1: invertir ? z1 : z1,
              x2: invertir ? x1 : x2,
              z2: invertir ? z2 : z2,
              y,
              orientacion: 'planta',
            }));
          } else {
            faltantes.push(`Diagonal planta ${fmt(dx)} × ${fmt(dz)} m (nivel ${fmt(y)} m): no hay medida adecuada`);
          }
        }
      }
    }
  }
}

// ============================================================
// 1. ANDAMIO — estructura de módulos sin piso
// ============================================================
export function generarAndamio({
  modulacion = 2.57,
  modulosAncho = 3,
  modulosProfundidad = 1,
  pisos = 3,
  alturaPiso = 2.00,
  x = 0, z = 0,
  grupoId, nuevoId,
}) {
  if (!MODULACIONES.includes(modulacion)) throw Error(`Modulación ${modulacion} no disponible en catálogo.`);
  if (modulosAncho < 1 || modulosAncho > MAX_MODULOS_ANCHO) throw Error(`Módulos de ancho: 1 a ${MAX_MODULOS_ANCHO}.`);
  if (modulosProfundidad < 1 || modulosProfundidad > MAX_MODULOS_PROFUNDIDAD) throw Error(`Módulos de profundidad: 1 a ${MAX_MODULOS_PROFUNDIDAD}.`);
  if (pisos < 1 || pisos > MAX_PISOS) throw Error(`Pisos: 1 a ${MAX_PISOS}.`);
  if (!ALTURAS_PISO.includes(alturaPiso)) throw Error(`Altura de piso ${alturaPiso} m no disponible.`);

  const ext = EXT_ANDAMIO;
  const altoRosetas = r3(pisos * alturaPiso);
  const tramos = tramosVertical(altoRosetas);
  if (!tramos) throw Error(`La altura ${altoRosetas} m no se arma con verticales de catálogo.`);

  const altoTotal = r3(ext + altoRosetas);
  const anchoTotal = r3(modulosAncho * modulacion);
  const profTotal = r3(modulosProfundidad * modulacion);
  const fmt = v => v.toLocaleString('es-AR', { minimumFractionDigits: 2 });
  const grupo = {
    id: grupoId, tipo: 'andamio', prefijo: 'AN',
    nombre: `Andamio ${fmt(anchoTotal)} × ${fmt(profTotal)} × ${fmt(altoTotal)} m (${modulosAncho}×${modulosProfundidad}×${pisos} mód. ${fmt(modulacion)}, husillo ${fmt(ext)})`,
    modulacion, modulosAncho, modulosProfundidad, pisos, alturaPiso, altoTotal, extension: ext,
  };

  const piezas = [], faltantes = [];
  const add = p => piezas.push({ id: nuevoId(), ...p, grupo });

  const colXs = Array.from({ length: modulosAncho + 1 }, (_, i) => r3(x + i * modulacion));
  const colZs = Array.from({ length: modulosProfundidad + 1 }, (_, i) => r3(z + i * modulacion));

  // Bases: husillo de 0 a ext, collarín en ext, verticales desde ext.
  const husillo = cat('bases', b => b.id === 'HUS060');
  const collarin = cat('collarines', c => c.id === 'CO');
  for (const cx of colXs) {
    for (const cz of colZs) {
      add(pieza(husillo, 'base', { largo: ext, x: cx, y: 0, z: cz }));
      add(pieza(collarin, 'collarin', { largo: collarin.largo, x: cx, y: ext, z: cz }));
      let y = ext;
      for (const l of tramos) {
        add(pieza(cat('verticales', v => v.largo === l), 'vertical', { largo: l, x: cx, y, z: cz }));
        y = r3(y + l);
      }
    }
  }

  // Horizontales O en cada nivel (desplazados por extensión).
  const niveles = nivelesHorizontales(altoRosetas, alturaPiso, ext);
  const hoMod = cat('horizontalesO', h => Math.abs(h.largo - modulacion) < 0.01);
  for (const y of niveles) {
    // En X (frente/contrafrente y cada fila intermedia).
    for (let mx = 0; mx < colXs.length - 1; mx++) {
      for (const cz of colZs) {
        add(pieza(hoMod, 'horizontalO', { largo: modulacion, x: colXs[mx], y, z: cz, orientacion: 'x' }));
      }
    }
    // En Z (laterales y cada columna intermedia).
    for (let mz = 0; mz < colZs.length - 1; mz++) {
      for (const cx of colXs) {
        add(pieza(hoMod, 'horizontalO', { largo: modulacion, x: cx, y, z: colZs[mz], orientacion: 'z' }));
      }
    }
  }

  // Diagonales de fachada.
  agregarDiagonalesFachada(piezas, faltantes, colXs, colZs, niveles, add);

  // Diagonales de planta (regla andamio: 1/5 + siempre en base).
  agregarDiagonalesPlanta(piezas, faltantes, colXs, colZs, niveles, 'andamio', add);

  return { piezas, faltantes, grupo };
}

// ============================================================
// 2. ESCENARIO — módulo armado con piso completo
// ============================================================
export function generarEscenario({
  modulacion = 2.57,
  modulosAncho = 5,
  modulosProfundidad = 3,
  alturaPiso = 2.00,
  x = 0, z = 0,
  grupoId, nuevoId,
  // 'tarimitas' (MasAlto: 4 por módulo) o 'stringers' (5 por viga a 0,60 m, plano de ingeniería).
  sistemaPiso = 'tarimitas',
}) {
  if (!MODULACIONES.includes(modulacion)) throw Error(`Modulación ${modulacion} no disponible en catálogo.`);
  if (modulosAncho < 1 || modulosAncho > MAX_MODULOS_ANCHO) throw Error(`Módulos de ancho: 1 a ${MAX_MODULOS_ANCHO}.`);
  if (modulosProfundidad < 1 || modulosProfundidad > MAX_MODULOS_PROFUNDIDAD) throw Error(`Módulos de profundidad: 1 a ${MAX_MODULOS_PROFUNDIDAD}.`);

  const alturaDeseada = r3(alturaPiso);
  const reg = calcularRegulacion(alturaDeseada);
  if (!reg) throw Error(`Altura ${alturaDeseada} m no alcanzable con husillo + verticales de catálogo.`);

  const ext = reg.extension;
  const altoTotal = alturaDeseada;
  const anchoTotal = r3(modulosAncho * modulacion);
  const profTotal = r3(modulosProfundidad * modulacion);
  const fmt = v => v.toLocaleString('es-AR', { minimumFractionDigits: 2 });
  const grupo = {
    id: grupoId, tipo: 'escenario', prefijo: 'ES',
    nombre: `Escenario ${fmt(anchoTotal)} × ${fmt(profTotal)} m, piso a ${fmt(altoTotal)} m (${modulosAncho}×${modulosProfundidad} mód. ${fmt(modulacion)}, vert. ${fmt(reg.verticalH)} + hus. ${fmt(ext)})`,
    modulacion, modulosAncho, modulosProfundidad, alturaPiso: alturaDeseada, altoTotal,
    extension: ext, verticalH: reg.verticalH, husiloId: reg.husiloId,
  };

  const piezas = [], faltantes = [];
  const add = p => piezas.push({ id: nuevoId(), ...p, grupo });

  const colXs = Array.from({ length: modulosAncho + 1 }, (_, i) => r3(x + i * modulacion));
  const colZs = Array.from({ length: modulosProfundidad + 1 }, (_, i) => r3(z + i * modulacion));

  // Bases: husillo de 0 a ext, collarín en ext, verticales desde ext.
  const husillo = cat('bases', b => b.id === reg.husiloId);
  const collarin = cat('collarines', c => c.id === 'CO');
  for (const cx of colXs) {
    for (const cz of colZs) {
      add(pieza(husillo, 'base', { largo: ext, x: cx, y: 0, z: cz }));
      add(pieza(collarin, 'collarin', { largo: collarin.largo, x: cx, y: ext, z: cz }));
      let y = ext;
      for (const l of reg.tramos) {
        add(pieza(cat('verticales', v => v.largo === l), 'vertical', { largo: l, x: cx, y, z: cz }));
        y = r3(y + l);
      }
    }
  }

  // Horizontales O en la base (sobre el collarín) y en el nivel del piso. Piso bajo (sin parante):
  // un solo nivel, la viga puente va en la roseta del collarín. Si el tramo no tiene diagonal de
  // catálogo (p. ej. 2,50 m), se agregan horizontales intermedias.
  const niveles = reg.tramos.length === 0
    ? [altoTotal]
    : [ext, ...horizontalesIntermedias(r3(altoTotal - ext), modulacion).map(d => r3(ext + d)), altoTotal];
  const hoMod = cat('horizontalesO', h => Math.abs(h.largo - modulacion) < 0.01);
  const vpPiso = cat('vigasPuente', v => Math.abs(v.largo - modulacion) < 0.01);
  for (const y of niveles) {
    // En el nivel del piso la viga puente reemplaza a la horizontal en X (MasAlto 30/12/2026).
    const soloViga = vpPiso && Math.abs(y - altoTotal) < 1e-6;
    for (let mx = 0; mx < colXs.length - 1 && !soloViga; mx++) {
      for (const cz of colZs) {
        add(pieza(hoMod, 'horizontalO', { largo: modulacion, x: colXs[mx], y, z: cz, orientacion: 'x' }));
      }
    }
    for (let mz = 0; mz < colZs.length - 1; mz++) {
      for (const cx of colXs) {
        add(pieza(hoMod, 'horizontalO', { largo: modulacion, x: cx, y, z: colZs[mz], orientacion: 'z' }));
      }
    }
  }

  // Vigas puente U en el nivel del piso: van en X, en cada fila Z.
  const vp = cat('vigasPuente', v => Math.abs(v.largo - modulacion) < 0.01);
  if (vp) {
    for (let mx = 0; mx < colXs.length - 1; mx++) {
      for (const cz of colZs) {
        add(pieza(vp, 'vigaPuente', { largo: modulacion, x: colXs[mx], y: altoTotal, z: cz, orientacion: 'x' }));
      }
    }
  } else {
    faltantes.push(`Viga Puente U ${fmt(modulacion)} m: no está en catálogo`);
  }

  // Tarimitas (piso MasAlto): 4 por módulo, centradas en cada cuarto del vano, sobre las vigas
  // puente y a lo largo del fondo. Ninguna cae sobre la línea de parantes.
  const tar = sistemaPiso === 'tarimitas' ? cat('tarimitas', t => Math.abs(t.largo - modulacion) < 0.01) : null;
  if (sistemaPiso === 'tarimitas' && !tar) faltantes.push(`Tarimita ${fmt(modulacion)} m: no está en catálogo`);
  if (tar) {
    const porModulo = 4;
    for (let mx = 0; mx < colXs.length - 1; mx++) {
      const paso = (colXs[mx + 1] - colXs[mx]) / porModulo;
      for (let k = 0; k < porModulo; k++) {
        const tx = r3(colXs[mx] + paso * (k + 0.5));
        for (let mz = 0; mz < colZs.length - 1; mz++) {
          add(pieza(tar, 'tarimita', { largo: modulacion, ancho: tar.ancho, x: tx, y: altoTotal, z: colZs[mz], orientacion: 'z' }));
        }
      }
    }
  }

  // Stringers perpendiculares a las vigas puente (orientación Z), separados ~0.60m.
  // Van sobre las vigas puente, cubriendo cada módulo de profundidad.
  const strMod = sistemaPiso === 'stringers' ? cat('stringers', s => Math.abs(s.largo - modulacion) < 0.01) : null;
  if (sistemaPiso === 'stringers' && strMod) {
    for (let mx = 0; mx < colXs.length - 1; mx++) {
      const xIni = colXs[mx], xFin = colXs[mx + 1];
      const anchoMod = r3(xFin - xIni);
      // Stringers separados ~0.60m dentro del módulo de ancho.
      const nStr = Math.max(2, Math.round(anchoMod / 0.60) + 1);
      const sepStr = anchoMod / (nStr - 1);
      // El stringer del borde entre dos vanos es uno solo: el vano siguiente no lo repite.
      for (let si = mx === 0 ? 0 : 1; si < nStr; si++) {
        const sx = r3(xIni + si * sepStr);
        for (let mz = 0; mz < colZs.length - 1; mz++) {
          add(pieza(strMod, 'stringer', { largo: modulacion, x: sx, y: altoTotal, z: colZs[mz], orientacion: 'z' }));
        }
      }
    }
  } else if (sistemaPiso === 'stringers') {
    faltantes.push(`Stringer ${fmt(modulacion)} m: no está en catálogo`);
  }

  // Fenólico cubriendo toda la superficie del piso.
  // Placa estándar 2.44 × 1.22m; se recortan al perímetro de la estructura.
  const fen = CATALOGO.fenolicos[0];
  if (fen) {
    const fenLargo = fen.largo;       // 2.44m
    const fenAncho = fen.anchoPlat;   // 1.22m
    let fx = x;
    while (fx < x + anchoTotal - 0.01) {
      const largoReal = r3(Math.min(fenLargo, x + anchoTotal - fx));
      let fz = z;
      while (fz < z + profTotal - 0.01) {
        const anchoReal = r3(Math.min(fenAncho, z + profTotal - fz));
        add(piezaFenolico(fen, largoReal, anchoReal, { x: fx, y: altoTotal, z: fz, orientacion: 'x' }));
        fz = r3(fz + fenAncho);
      }
      fx = r3(fx + fenLargo);
    }
  }

  // Diagonales de fachada (un solo piso).
  agregarDiagonalesFachada(piezas, faltantes, colXs, colZs, niveles, add);

  // Diagonales de planta (estructura independiente: todos los módulos, todos los niveles).
  agregarDiagonalesPlanta(piezas, faltantes, colXs, colZs, niveles, 'escenario', add);

  return { piezas, faltantes, grupo };
}
