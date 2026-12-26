// Distancia mínima para mantener los ocho vértices dentro de la perspectiva.
// Los ejes unitarios corresponden a la cámara, con Z hacia el observador.
export function distanciaEncuadre({min,max,center}, ejes, aspecto, fov, inicial) {
  if (!(aspecto > 0 && Number.isFinite(aspecto))) return inicial;
  const tangente = Math.tan(fov * Math.PI / 360);
  let distancia = inicial;
  for (let i = 0; i < 8; i++) {
    const punto = center.map((c,k) => ((i & (1 << k)) ? max : min)[k] - c);
    const [x,y,z] = ejes.map(e => e.reduce((s,v,k) => s + v*punto[k], 0));
    const margen = 1.12 * Math.max(Math.abs(x)/aspecto, Math.abs(y));
    distancia = Math.max(distancia, z + margen/tangente);
  }
  return distancia;
}
