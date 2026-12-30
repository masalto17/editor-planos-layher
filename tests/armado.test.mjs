import test from 'node:test';
import assert from 'node:assert/strict';
import { armarEscenario, FICHA_INICIAL, ALTURAS_RAPIDAS, RAMPA_BAJA, MOD } from '../src/armado/armadoRapido.js';
import { generarEscenario, calcularRegulacion, EXT_MAX } from '../src/catalogo/estructuras.js';

const ids = () => { let n = 0; return () => 'p' + (n++); };
const k3 = v => Math.round(v * 1000);
const contar = (ps, pred) => ps.filter(pred).length;

// Clave de posición: dos piezas de la misma categoría con la misma clave están encimadas.
function clave(p) {
  switch (p.categoria) {
    case 'base': case 'collarin': return `${p.categoria}|${k3(p.x)}|${k3(p.z)}`;
    case 'vertical': return `v|${k3(p.x)}|${k3(p.y)}|${k3(p.z)}`;
    case 'horizontalO': case 'vigaPuente': case 'barandilla': case 'rodapie': case 'stringer': case 'tarimita':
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
  assert.ok(r.piezas.some(p => p.grupo?.tipo === 'rampa'));
  assert.ok(!r.faltantes.some(f => /Rampa/.test(f)));
});

test('piso MasAlto: 4 tarimitas por módulo, ninguna sobre la línea de parantes', () => {
  const r = generarEscenario({ modulacion: 2.57, modulosAncho: 6, modulosProfundidad: 4, alturaPiso: 1.5, grupoId: 'g', nuevoId: ids() });
  assert.equal(contar(r.piezas, p => p.categoria === 'tarimita'), 4 * 6 * 4);
  assert.equal(contar(r.piezas, p => p.categoria === 'stringer'), 0);
  for (const t of r.piezas.filter(p => p.categoria === 'tarimita')) {
    const resto = ((t.x % 2.57) + 2.57) % 2.57;
    assert.ok(resto - t.ancho / 2 > 0.1 && resto + t.ancho / 2 < 2.47, `tarimita en x=${t.x}`);
  }
  assert.deepEqual(encimadas(r.piezas), []);
  // El sistema con stringers sigue disponible y sin duplicar el de borde.
  const s = generarEscenario({ modulacion: 2.57, modulosAncho: 5, modulosProfundidad: 3, alturaPiso: 1.5, grupoId: 'g', nuevoId: ids(), sistemaPiso: 'stringers' });
  assert.equal(contar(s.piezas, p => p.categoria === 'stringer'), (4 * 5 + 1) * 3);
});

test('a nivel de piso solo va la viga puente: ninguna horizontal en la misma posición', () => {
  const r = generarEscenario({ modulacion: 2.57, modulosAncho: 6, modulosProfundidad: 4, alturaPiso: 1.5, grupoId: 'g', nuevoId: ids() });
  assert.equal(contar(r.piezas, p => p.categoria === 'horizontalO'), 116 - 30);
  const k = p => `${p.orientacion}|${k3(p.x)}|${k3(p.y)}|${k3(p.z)}`;
  for (let c = 40; c <= 300; c += 5) for (const [torre, paredes] of [[true, true], [false, false]]) {
    const a = armarEscenario({ ...FICHA_INICIAL, altura: c / 100, torre, paredes }, ids());
    const vp = new Set(a.piezas.filter(p => p.categoria === 'vigaPuente').map(k));
    assert.equal(contar(a.piezas, p => p.categoria === 'horizontalO' && vp.has(k(p))), 0, `h=${c / 100}`);
  }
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

test('tramos de 0,50 m no llevan diagonal ni la piden como faltante', () => {
  for (let c = 60; c <= 105; c += 5) {
    const r = generarEscenario({ modulacion: 2.57, modulosAncho: 3, modulosProfundidad: 2, alturaPiso: c / 100, grupoId: 'g', nuevoId: ids() });
    assert.ok(!r.faltantes.some(f => /Diagonal/.test(f)), `h=${c / 100}: ${r.faltantes}`);
  }
});

test('rampa: baja 0,50 por módulo, último apoyo en el collarín y llega al suelo con la misma pendiente', () => {
  for (let c = 40; c <= 300; c += 5) {
    const h = c / 100, reg = calcularRegulacion(h);
    const r = armarEscenario({ ...FICHA_INICIAL, altura: h, paredes: false }, ids());
    const F = FICHA_INICIAL.fondo * MOD;
    const vps = r.piezas.filter(p => p.grupo?.tipo === 'rampa' && p.categoria === 'vigaPuente').sort((a, b) => a.z - b.z);
    assert.equal(vps.length, r.rampa.n, `h=${h}`);
    vps.forEach((vp, k) => assert.ok(Math.abs(vp.y - (h - RAMPA_BAJA * (k + 1))) < 1e-6, `h=${h} línea ${k + 1}`));
    if (vps.length) assert.ok(Math.abs(vps.at(-1).y - reg.extension) < 1e-6, `h=${h}: último apoyo`);
    else assert.equal(reg.verticalH, 0, `h=${h}: sin apoyos solo en piso bajo`);
    // Stringers: cubren todo el recorrido y terminan en el suelo.
    const strs = r.piezas.filter(p => p.grupo?.tipo === 'rampa' && p.categoria === 'stringer');
    const fin = Math.max(...strs.map(p => p.z + p.largo));
    assert.ok(Math.abs(fin - (F + r.rampa.recorrido)) < 0.01, `h=${h}: recorrido`);
    for (const s of strs) assert.ok(Math.abs(s.desnivel / s.largo - RAMPA_BAJA / MOD) < 1e-3, `h=${h}: pendiente`);
    const ultimo = strs.find(p => Math.abs(p.z + p.largo - fin) < 0.01);
    assert.ok(Math.abs(ultimo.y - ultimo.desnivel) < 0.01, `h=${h}: no llega al suelo`);
    assert.ok(!r.faltantes.some(f => /rampa/i.test(f)), `h=${h}: ${r.faltantes}`);
  }
});

test('rampa con stringers de 2 módulos: piso de 2,32 m como en Landia', () => {
  const r = armarEscenario({ ...FICHA_INICIAL, altura: 2.30, paredes: false }, ids());
  assert.equal(r.rampa.n, 4);
  const strs = r.piezas.filter(p => p.grupo?.tipo === 'rampa' && p.categoria === 'stringer');
  assert.equal(contar(strs, p => p.tipoId === 'STRR514'), 2 * 5);
});

test('rampa bajo la pared de fondo: paso libre hasta 2,00 m sobre el piso', () => {
  for (const h of [0.6, 1.0, 1.5, 2.0, 2.5, 3.0]) {
    const r = armarEscenario({ ...FICHA_INICIAL, altura: h }, ids());
    const F = FICHA_INICIAL.fondo * MOD, x0 = 0;
    const cruzan = r.piezas.filter(p => p.grupo?.tipo === 'pared' && (
      (p.categoria === 'horizontalO' && p.orientacion === 'x' && Math.abs(p.x - x0) < 1e-6 &&
        ((Math.abs(p.z - F) < 1e-6 && p.y > h + 0.01) || (Math.abs(p.z - F - MOD) < 1e-6 && p.y > h - RAMPA_BAJA + 0.01)) && p.y < h + 2.0 - 0.01) ||
      (p.categoria === 'diagonal' && Math.abs(Math.min(p.x1, p.x2) - x0) < 1e-6 &&
        ((Math.abs(p.z - F) < 1e-6 && Math.max(p.y1, p.y2) > h + 0.01) || (Math.abs(p.z - F - MOD) < 1e-6 && Math.max(p.y1, p.y2) > h - RAMPA_BAJA + 0.01)) &&
        Math.min(p.y1, p.y2) < h + 2.0 - 0.01)));
    assert.deepEqual(cruzan.map(p => `${p.categoria} y=${p.y ?? p.y1} z=${p.z}`), [], `h=${h}`);
    assert.deepEqual(encimadas(r.piezas), [], `h=${h}`);
  }
});

test('rampa y escalera no van en la misma esquina; fichas viejas se adaptan', () => {
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, ladoRampa: 'atras-der' }, ids()), /rampa/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, escaleras: 2 }, ids()), /rampa/);
  for (const viejo of ['izq', 'atras']) assert.ok(armarEscenario({ ...FICHA_INICIAL, ladoRampa: viejo }, ids()).rampa);
});

test('escalera que no existe para la altura: la baranda de ese borde se queda', () => {
  for (const h of [2.05, 2.5, 3.0]) {
    const con = armarEscenario({ ...FICHA_INICIAL, altura: h, paredes: false, torre: false, pantalla: false, rampa: false, escaleras: 1 }, ids());
    const sin = armarEscenario({ ...FICHA_INICIAL, altura: h, paredes: false, torre: false, pantalla: false, rampa: false, escaleras: 0 }, ids());
    assert.equal(contar(con.piezas, p => p.categoria === 'escalera'), 0);
    assert.equal(contar(con.piezas, p => p.categoria === 'barandilla'), contar(sin.piezas, p => p.categoria === 'barandilla'), `h=${h}`);
    assert.ok(con.faltantes.some(f => /Escalera/.test(f)));
  }
  const ok = armarEscenario({ ...FICHA_INICIAL, altura: 1.5, paredes: false, torre: false, pantalla: false, rampa: false, escaleras: 1 }, ids());
  const sin = armarEscenario({ ...FICHA_INICIAL, altura: 1.5, paredes: false, torre: false, pantalla: false, rampa: false, escaleras: 0 }, ids());
  assert.equal(contar(ok.piezas, p => p.categoria === 'escalera'), 1);
  assert.equal(contar(ok.piezas, p => p.categoria === 'barandilla'), contar(sin.piezas, p => p.categoria === 'barandilla') - 2);
});

test('fenólico: recortes con peso por superficie y en su propio renglón', () => {
  const r = generarEscenario({ modulacion: 2.57, modulosAncho: 6, modulosProfundidad: 4, alturaPiso: 1.5, grupoId: 'g', nuevoId: ids() });
  const fen = r.piezas.filter(p => p.categoria === 'fenolico');
  const enteras = fen.filter(p => p.tipoId === 'FEN18'), recortes = fen.filter(p => p.tipoId === 'FEN18-REC');
  assert.equal(enteras.length + recortes.length, fen.length);
  assert.equal(recortes.length, 15);
  for (const p of enteras) assert.equal(p.peso, 34.8);
  for (const p of recortes) assert.ok(Math.abs(p.peso - 34.8 * p.largo * p.anchoPlat / (2.44 * 1.22)) < 0.06, `${p.largo}x${p.anchoPlat}: ${p.peso}`);
  const area = fen.reduce((s, p) => s + p.largo * p.anchoPlat, 0), peso = fen.reduce((s, p) => s + p.peso, 0);
  assert.ok(Math.abs(peso - 34.8 * area / (2.44 * 1.22)) < 1, `peso ${peso}`);
});
