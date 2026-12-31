// Sectores que se pueden mostrar u ocultar en el visor.
// Orden de preferencia: `_sector` guardado en la pieza, conjunto (`grupo`) y, si no hay
// ninguno, la familia de la pieza. Solo lee el archivo: nunca modifica el diseño.
const FAMILIAS = [
  ['Apoyos y lastre', ['base', 'collarin', 'tacoMadera']],
  ['Parantes', ['vertical']],
  ['Horizontales y vigas', ['horizontalO', 'horizontalU', 'horizontalUT14', 'vigaPuente', 'mensula', 'vigaIPN']],
  ['Diagonales', ['diagonal', 'diagonalPlanta', 'diagonalLateral']],
  ['Piso', ['plataforma', 'fenolico', 'stringer', 'tarimita']],
  ['Barandas y rodapiés', ['barandilla', 'rodapie']],
  ['Escaleras', ['escalera', 'zanca']],
  ['Celosías y techo', ['celosia', 'truss', 'techo', 'cumbrera', 'apoyaTecho']],
  ['Sonido, video y luz', ['lineArray', 'pantallaLED', 'luz']],
  ['Piezas especiales', ['importada']],
  ['Predio', ['festival', 'area', 'recorrido']],
];
export const MAX_SECTORES = 24;
const familia = (cat) => FAMILIAS.find(([, cats]) => cats.includes(cat))?.[0] ?? 'Otras piezas';
const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : null);

function propio(raw) {
  const g = raw.grupo;
  return texto(raw._sector)
    ?? (g && typeof g === 'object' ? texto(g.nombre) ?? texto([g.uso, g.codigo].filter(Boolean).join(' ')) : null);
}

/** Devuelve { nombres: [{nombre, cantidad}], de: [nombre por índice de pieza] }. */
export function sectorizar(items) {
  const cats = (item) => (item.raw._importada ? 'importada' : item.category);
  let de = items.map((item) => propio(item.raw) ?? familia(cats(item)));
  // Demasiados conjuntos no entran en pantalla: se vuelve a las familias.
  if (new Set(de).size > MAX_SECTORES) de = items.map((item) => familia(cats(item)));
  const cuenta = new Map();
  for (const n of de) cuenta.set(n, (cuenta.get(n) ?? 0) + 1);
  return { nombres: [...cuenta].map(([nombre, cantidad]) => ({ nombre, cantidad })), de };
}
