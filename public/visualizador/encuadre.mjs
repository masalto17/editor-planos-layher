// Distancia mínima a la que un volumen entra completo en una cámara en perspectiva,
// también con la pantalla en vertical. Sin dependencias, para poder probarlo.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** dir: del centro hacia la cámara. fov vertical en grados. */
export function distanciaEncuadre(min, max, dir, fov, aspect, margen = 1.06) {
  const d = norm(dir), der = norm(cross([0, 1, 0], d)), arr = cross(d, der);
  const c = min.map((v, i) => (v + max[i]) / 2);
  const tv = Math.tan((fov * Math.PI) / 360), th = tv * Math.max(aspect, 0.05);
  let dist = 0;
  for (let k = 0; k < 8; k++) {
    const p = [0, 1, 2].map((i) => ((k >> i) & 1 ? max[i] : min[i]) - c[i]);
    dist = Math.max(dist, dot(p, d) + Math.max(Math.abs(dot(p, der)) / th, Math.abs(dot(p, arr)) / tv) * margen);
  }
  return dist;
}
