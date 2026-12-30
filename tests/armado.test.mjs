import test from 'node:test';
import assert from 'node:assert/strict';
import { armarEscenario, FICHA_INICIAL, ALTURAS_RAPIDAS } from '../src/armado/armadoRapido.js';
import { generarEscenario, calcularRegulacion, EXT_MAX } from '../src/catalogo/estructuras.js';

const ids = () => { let n = 0; return () => 'p' + (n++); };
const k3 = v => Math.round(v * 1000);
const contar = (ps, pred) => ps.filter(pred).length;

// Clave de posición: dos piezas de la misma categoría con la misma clave están encimadas.
function clave(p) {
  switch (p.categoria) {
    case 'base': case 'collarin': return `${p.categoria}|${k3(p.x)}|${k3(p.z)}`;
    case 'vertical': return `v|${k3(p.x)}|${k3(p.y)}|${k3(p.z)}`;
    case 'horizontalO': case 'vigaPuente': case 'barandilla': case 'rodapie': case 'stringer':
      return `${p.categoria}|${p.orientacion}|${k3(p.x)}|${k3(p.y)}|${k3(p.z)}`;
    case 'diagonal': return `d|${k3(Math.min(p.x1, p.x2))}|${k3(Math.min(p.y1, p.y2))}|${k3(p.z)}`;
    case 'diagonalLateral': return `dl|${k3(p.x)}|${k3(p.y)}|${k3(p.z)}`;
    case 'diagonalPlanta': return `dp|${k3(Math.min(p.x1, p.x2))}|${k3(p.y)}|${k3(Math.min(p.z1, p.z2))}`;
    default: return null;
  }
}
function encimadas(ps) {
  const vistos = new Map(), dup = [];
  for (const p of ps) { const k = clave(p); if (!k) continue; if (vistos.has(k)) dup.push(k); else vistos.set(k, p); }
  return dup;
}

test('valores por defecto: arma sin piezas encimadas y cada parante tiene tornillón y collarín', () => {
  const r = armarEscenario(FICHA_INICIAL, ids());
  assert.deepEqual(encimadas(r.piezas), []);
  const bases = new Set(r.piezas.filter(p => p.categoria === 'base').map(p => `${k3(p.x)}|${k3(p.z)}`));
  const cols = new Set(r.piezas.filter(p => p.categoria === 'collarin').map(p => `${k3(p.x)}|${k3(p.z)}`));
  for (const v of r.piezas.filter(p => p.categoria === 'vertical' && p.grupo?.tipo !== 'baranda')) {
    assert.ok(bases.has(`${k3(v.x)}|${k3(v.z)}`) && cols.has(`${k3(v.x)}|${k3(v.z)}`), `parante sin base en ${v.x},${v.z}`);
  }
  assert.ok(r.piezas.some(p => p.grupo?.tipo === 'torre'));
  assert.ok(r.piezas.some(p => p.grupo?.tipo === 'pared'));
  assert.ok(r.piezas.some(p => p.grupo?.tipo === 'pantalla'));
  assert.ok(r.piezas.some(p => p.categoria === 'escalera'));
  assert.ok(r.faltantes.some(f => /Rampa/.test(f)));
});

test('stringer de borde entre vanos no se cuenta dos veces', () => {
  const r = generarEscenario({ modulacion: 2.57, modulosAncho: 5, modulosProfundidad: 3, alturaPiso: 1.5, grupoId: 'g', nuevoId: ids() });
  assert.equal(contar(r.piezas, p => p.categoria === 'stringer'), (4 * 5 + 1) * 3);
  assert.deepEqual(encimadas(r.piezas), []);
});

test('piso de 2,55 m o más: horizontal intermedia y sin diagonal faltante', () => {
  for (const h of [2.55, 2.6, 2.8, 3.0]) {
    const r = generarEscenario({ modulacion: 2.57, modulosAncho: 3, modulosProfundidad: 2, alturaPiso: h, grupoId: 'g', nuevoId: ids() });
    assert.deepEqual(r.faltantes, [], `h=${h}`);
    const reg = calcularRegulacion(h);
    const niveles = new Set(r.piezas.filter(p => p.categoria === 'horizontalO').map(p => k3(p.y)));
    if (h - reg.extension > 2.0 + 1e-9) assert.equal(niveles.size, 3, `h=${h}`);
  }
});

test('piso bajo (menos de 0,60 m): sin parante y un solo nivel de horizontales', () => {
  for (const h of [0.4, 0.45, 0.5, 0.55]) {
    const r = generarEscenario({ modulacion: 2.57, modulosAncho: 3, modulosProfundidad: 2, alturaPiso: h, grupoId: 'g', nuevoId: ids() });
    assert.equal(contar(r.piezas, p => p.categoria === 'vertical'), 0);
    const niveles = new Set(r.piezas.filter(p => p.categoria === 'horizontalO').map(p => k3(p.y)));
    assert.deepEqual([...niveles], [k3(h)]);
    assert.deepEqual(encimadas(r.piezas), []);
  }
});

test('el tornillón nunca supera la extensión máxima configurada', () => {
  for (let c = 40; c <= 300; c += 5) {
    const reg = calcularRegulacion(c / 100);
    assert.ok(reg, `sin regulación para ${c / 100}`);
    assert.ok(reg.extension <= EXT_MAX[reg.husiloId] + 1e-9, `${c / 100}: ${reg.extension} con ${reg.husiloId}`);
  }
});

test('todas las alturas y varias medidas arman sin encimar piezas', () => {
  for (const boca of [2, 6, 12]) for (const fondo of [2, 4]) for (let c = 40; c <= 300; c += 15) {
    for (const [torre, paredes, pantalla] of [[true, true, true], [false, true, false], [true, false, true], [false, false, false]]) {
      const r = armarEscenario({ ...FICHA_INICIAL, boca, fondo, altura: c / 100, torre, paredes, pantalla }, ids());
      assert.deepEqual(encimadas(r.piezas), [], `${boca}x${fondo} h=${c / 100} ${torre}/${paredes}/${pantalla}`);
    }
  }
});

test('alturas rápidas: todas válidas', () => {
  for (const h of ALTURAS_RAPIDAS) assert.ok(armarEscenario({ ...FICHA_INICIAL, altura: h }, ids()).piezas.length > 0);
});

test('ficha inválida da error claro', () => {
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, boca: 1 }, ids()), /boca/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, altura: 1.23 }, ids()), /altura/);
});
