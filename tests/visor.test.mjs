import test from 'node:test';
import assert from 'node:assert/strict';
import { sectorizar, MAX_SECTORES } from '../public/visualizador/sectores.mjs';
import { distanciaEncuadre } from '../public/visualizador/encuadre.mjs';

const item = (category, raw = {}) => ({ category, raw });

test('sectores: _sector, después grupo, después familia', () => {
  const r = sectorizar([
    item('vertical', { _sector: 'Torre PA', grupo: { nombre: 'X' } }),
    item('vertical', { grupo: { nombre: 'Torre 2,57' } }),
    item('diagonalLateral'), item('importada', { _importada: true }), item('rara'),
  ]);
  assert.deepEqual(r.de, ['Torre PA', 'Torre 2,57', 'Diagonales', 'Piezas especiales', 'Otras piezas']);
  assert.equal(r.nombres.reduce((s, n) => s + n.cantidad, 0), 5);
});

test('sectores: si hay demasiados conjuntos vuelve a las familias', () => {
  const r = sectorizar(Array.from({ length: MAX_SECTORES + 1 }, (_, i) => item('vertical', { _sector: `T${i}` })));
  assert.deepEqual(r.nombres, [{ nombre: 'Parantes', cantidad: MAX_SECTORES + 1 }]);
});

test('sectores: ignora valores inválidos sin fallar', () => {
  assert.deepEqual(sectorizar([item('base', { _sector: 4, grupo: 'x' }), item('base', { _sector: '  ', grupo: null })]).de, ['Apoyos y lastre', 'Apoyos y lastre']);
});

test('encuadre: las ocho esquinas entran en pantalla horizontal y vertical', () => {
  const min = [-10, 0, -18], max = [26, 13, 2], dir = [0.52, 0.42, 1], fov = 45;
  const n = Math.hypot(...dir), d = dir.map((v) => v / n), c = min.map((v, i) => (v + max[i]) / 2);
  const h = Math.hypot(d[0], d[2]), der = [d[2] / h, 0, -d[0] / h];
  const arr = [d[1] * der[2] - d[2] * der[1], d[2] * der[0] - d[0] * der[2], d[0] * der[1] - d[1] * der[0]];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  for (const aspect of [0.45, 1, 2.1]) {
    const dist = distanciaEncuadre(min, max, dir, fov, aspect), t = Math.tan(fov * Math.PI / 360);
    let borde = 0;
    for (let k = 0; k < 8; k++) {
      const p = [0, 1, 2].map((i) => ((k >> i) & 1 ? max[i] : min[i]) - c[i]);
      const z = dist - dot(p, d);
      borde = Math.max(borde, Math.abs(dot(p, der)) / (z * t * aspect), Math.abs(dot(p, arr)) / (z * t));
    }
    assert.ok(borde <= 1 && borde > 0.85, `aspect ${aspect}: ${borde}`);
  }
});

test('ejemplo con piezas especiales: existe y se representa completo', async () => {
  const { readFile } = await import('node:fs/promises');
  const { parseDesign } = await import('../public/visualizador/model.mjs');
  const r = parseDesign(await readFile(new URL('../public/visualizador/ejemplo-especiales.masalto.json', import.meta.url), 'utf8'));
  assert.ok(r.items.length > 0);
  assert.equal(r.items.filter((i) => i.rendered).length, r.items.length);
  assert.ok(r.items.some((i) => i.raw._importada), 'debe incluir piezas importadas');
});

test('zanca colocada a mano (solo alto) se ve en el visor 3D', async () => {
  const { parseDesign } = await import('../public/visualizador/model.mjs');
  const { CATALOGO } = await import('../src/catalogo/piezas.js');
  const def = CATALOGO.zancasEscalera[0];
  const o = parseDesign(JSON.stringify({ piezas: [{ ...def, tipoId: def.id, categoria: 'zanca', x: 0, y: 0, z: 0, orientacion: 'x' }] }));
  assert.equal(o.items[0].rendered, true);
});

test('límites y filas de una zanca respetan su sentido y lo que sube', async () => {
  const { piezaBounds, piezaBoundsXZ, cruzaFilaZ, piezaMinZ } = await import('../src/modelo/operaciones.js');
  const zz = { categoria: 'zanca', x: 1, y: 0.4, z: 10.28, largo: 2.57, desnivel: 2, orientacion: 'z', flip: true };
  const cerca = (a, b) => Object.keys(b).every(k => Math.abs(a[k] - b[k]) < 1e-9);
  assert.ok(cerca(piezaBoundsXZ(zz), { xMin: 1, xMax: 1, zMin: 7.71, zMax: 10.28 }));
  assert.ok(cruzaFilaZ(zz, 7.71) && cruzaFilaZ(zz, 10.28) && !cruzaFilaZ(zz, 12.85));
  assert.ok(Math.abs(piezaMinZ(zz) - 7.71) < 1e-9);
  assert.ok(cerca(piezaBounds(zz), { xMin: 1, xMax: 1, yMin: 0.4, yMax: 2.4 }));
  const zx = { categoria: 'zanca', x: 5, y: 0, z: 0, largo: 1.57, alto: 1, orientacion: 'x', flip: false };
  assert.ok(cerca(piezaBounds(zx), { xMin: 5, xMax: 6.57, yMin: 0, yMax: 1 }));
});
