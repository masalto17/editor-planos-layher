import { ES_TIPO_VERTICAL, ES_TIPO_HORIZONTAL } from '../catalogo/constantes.js';
import { esFestival, esTrazo, boundsXZEntidad, boundsAlzadoEntidad, cruzaFilaEntidad } from './entidades.js';

export const uid = () => `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
export const roundTo = (v, step) => Math.round(v / step) * step;

// Modelo 3D: cada pieza vive en (x, y, z). x = ancho (común Alzado+Planta),
// y = altura (visible en Alzado), z = profundidad/fila (visible en Planta).
// Horizontales tienen `orientacion: 'x' | 'z'` que indica a qué eje se extienden.
// Diagonales de alzado guardan (x1,y1)-(x2,y2) a una única z.
// Diagonales de planta guardan (x1,z1)-(x2,z2) a una única y.
// Diagonales laterales (caras de fondo de una torre) viven en el plano X = x: van de (y, z) a
// (y + alto, z + ancho), o de (y + alto, z) a (y, z + ancho) si `invertida`.

// Zanca de escalera: sube 'desnivel' (o 'alto', si se colocó a mano) a lo largo de 'largo' en su
// orientación; con flip avanza en sentido negativo.
const tramoZanca = p => {
  const ini = p.orientacion === 'z' ? (p.z ?? 0) : p.x, fin = ini + p.largo * (p.flip ? -1 : 1);
  return { min: Math.min(ini, fin), max: Math.max(ini, fin), sube: p.desnivel ?? p.alto ?? 0 };
};

export const piezaMinX = p => {
  if (esFestival(p) || esTrazo(p)) return boundsXZEntidad(p).xMin;
  if (p.categoria === 'diagonal') return Math.min(p.x1, p.x2);
  if (p.categoria === 'diagonalPlanta') return Math.min(p.x1, p.x2);
  // Ménsula/escalera con flip extiende hacia la izquierda
  if ((p.categoria === 'mensula' || p.categoria === 'escalera') && p.flip) return p.x - p.largo;
  if (p.categoria === 'zanca' && p.orientacion !== 'z') return tramoZanca(p).min;
  return p.x;
};
export const piezaMinY = p => {
  if (p.categoria === 'diagonal') return Math.min(p.y1, p.y2);
  return p.y;
};
export const piezaMinZ = p => {
  if (esFestival(p) || esTrazo(p)) return boundsXZEntidad(p).zMin;
  if (p.categoria === 'diagonalPlanta') return Math.min(p.z1, p.z2);
  if (p.categoria === 'zanca' && p.orientacion === 'z') return tramoZanca(p).min;
  return p.z ?? 0;
};

// Bounds en plano X-Y (Alzado). Sólo tiene sentido para piezas que se ven en el alzado
// de una fila dada — el filtro de fila es responsabilidad del caller.
export const piezaBounds = p => {
  if (esFestival(p)) return boundsAlzadoEntidad(p);
  if (p.categoria === 'diagonal') return { xMin: Math.min(p.x1, p.x2), xMax: Math.max(p.x1, p.x2), yMin: Math.min(p.y1, p.y2), yMax: Math.max(p.y1, p.y2) };
  if (p.categoria === 'diagonalPlanta') return { xMin: Math.min(p.x1, p.x2), xMax: Math.max(p.x1, p.x2), yMin: p.y, yMax: p.y };
  if (p.categoria === 'diagonalLateral') return { xMin: p.x, xMax: p.x, yMin: p.y, yMax: p.y + p.alto };
  if (ES_TIPO_VERTICAL(p.categoria)) return { xMin: p.x, xMax: p.x, yMin: p.y, yMax: p.y + p.largo };
  if (p.categoria === 'zanca') {
    const t = tramoZanca(p);
    // A lo largo de Z se ve en el alzado como una línea vertical; a lo largo de X, inclinada.
    return p.orientacion === 'z' ? { xMin: p.x, xMax: p.x, yMin: p.y, yMax: p.y + t.sube } : { xMin: t.min, xMax: t.max, yMin: p.y, yMax: p.y + t.sube };
  }
  if (ES_TIPO_HORIZONTAL(p.categoria)) {
    // orientacion='z' se ve en el alzado como un punto (perpendicular al plano).
    if (p.orientacion === 'z') return { xMin: p.x, xMax: p.x, yMin: p.y, yMax: p.y };
    // Escalera sube desde (x,y) hasta (x+largo, y+desnivel); flip invierte dirección X
    if (p.categoria === 'escalera' && p.desnivel) {
      const dir = p.flip ? -1 : 1;
      const xEnd = p.x + p.largo * dir;
      return { xMin: Math.min(p.x, xEnd), xMax: Math.max(p.x, xEnd), yMin: p.y, yMax: p.y + p.desnivel };
    }
    // Ménsula: flip invierte dirección; diagonal baja 0.50m
    if (p.categoria === 'mensula') {
      const dir = p.flip ? -1 : 1;
      return { xMin: Math.min(p.x, p.x + p.largo * dir), xMax: Math.max(p.x, p.x + p.largo * dir), yMin: p.y - 0.50, yMax: p.y };
    }
    return { xMin: p.x, xMax: p.x + p.largo, yMin: p.y, yMax: p.y };
  }
  return { xMin: 0, xMax: 0, yMin: 0, yMax: 0 };
};

// Bounds en plano X-Z (Planta).
export const piezaBoundsXZ = p => {
  if (esFestival(p) || esTrazo(p)) return boundsXZEntidad(p);
  const z = p.z ?? 0;
  if (p.categoria === 'diagonal') { const xMin = Math.min(p.x1, p.x2), xMax = Math.max(p.x1, p.x2); return { xMin, xMax, zMin: z, zMax: z }; }
  if (p.categoria === 'diagonalPlanta') return { xMin: Math.min(p.x1, p.x2), xMax: Math.max(p.x1, p.x2), zMin: Math.min(p.z1, p.z2), zMax: Math.max(p.z1, p.z2) };
  if (p.categoria === 'diagonalLateral') return { xMin: p.x, xMax: p.x, zMin: z, zMax: z + p.ancho };
  if (ES_TIPO_VERTICAL(p.categoria)) return { xMin: p.x, xMax: p.x, zMin: z, zMax: z };
  if (p.categoria === 'zanca') {
    const t = tramoZanca(p);
    return p.orientacion === 'z' ? { xMin: p.x, xMax: p.x, zMin: t.min, zMax: t.max } : { xMin: t.min, xMax: t.max, zMin: z, zMax: z };
  }
  if (ES_TIPO_HORIZONTAL(p.categoria)) {
    if (p.orientacion === 'z') return { xMin: p.x, xMax: p.x, zMin: z, zMax: z + p.largo };
    // Ménsula: flip invierte dirección en X
    if (p.categoria === 'mensula') {
      const dir = p.flip ? -1 : 1;
      return { xMin: Math.min(p.x, p.x + p.largo * dir), xMax: Math.max(p.x, p.x + p.largo * dir), zMin: z, zMax: z };
    }
    // Escalera: tiene ancho en Z (anchoEscalera); flip invierte dirección X
    if (p.categoria === 'escalera') {
      const aE = (p.anchoEscalera || 0.75) / 2;
      const dir = p.flip ? -1 : 1;
      const xEnd = p.x + p.largo * dir;
      return { xMin: Math.min(p.x, xEnd), xMax: Math.max(p.x, xEnd), zMin: z - aE, zMax: z + aE };
    }
    // Fenólico: tiene ancho en Z (anchoPlat)
    if (p.categoria === 'fenolico') {
      const aF = (p.anchoPlat || 1.22) / 2;
      return { xMin: p.x, xMax: p.x + p.largo, zMin: z - aF, zMax: z + aF };
    }
    return { xMin: p.x, xMax: p.x + p.largo, zMin: z, zMax: z };
  }
  return { xMin: 0, xMax: 0, zMin: 0, zMax: 0 };
};

// Devuelve true si una horizontal orientada en Z cruza la fila Z=zFila. Para todo
// lo demás basta con p.z === zFila (verticales, diagonales alzado, horiz-x).
export const cruzaFilaZ = (p, zFila) => {
  if (esFestival(p) || esTrazo(p)) return cruzaFilaEntidad(p, zFila);
  if (p.categoria === 'zanca' && p.orientacion === 'z') { const t = tramoZanca(p); return zFila >= t.min - 0.001 && zFila <= t.max + 0.001; }
  if ((ES_TIPO_HORIZONTAL(p.categoria) && p.orientacion === 'z') || p.categoria === 'diagonalLateral') {
    const z0 = p.z ?? 0, largo = p.categoria === 'diagonalLateral' ? p.ancho : p.largo;
    return zFila >= z0 - 0.001 && zFila <= z0 + largo + 0.001;
  }
  return (p.z ?? 0) === zFila;
};

// Desplaza en los tres ejes. Diagonales mueven ambos extremos.
export const desplazarPieza = (p, dx = 0, dy = 0, dz = 0) => {
  if (p.categoria === 'diagonal') return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy, z: (p.z ?? 0) + dz };
  if (p.categoria === 'diagonalPlanta') return { ...p, x1: p.x1 + dx, x2: p.x2 + dx, z1: p.z1 + dz, z2: p.z2 + dz, y: p.y + dy };
  return { ...p, x: p.x + dx, y: p.y + dy, z: (p.z ?? 0) + dz };
};

// Extremos 3D de una diagonal lateral.
export const extremosDiagonalLateral = p => {
  const z0 = p.z ?? 0, z1 = z0 + p.ancho, yb = p.y, yt = p.y + p.alto;
  return p.invertida ? [[p.x, yt, z0], [p.x, yb, z1]] : [[p.x, yb, z0], [p.x, yt, z1]];
};
