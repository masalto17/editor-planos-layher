import test from 'node:test';
import assert from 'node:assert/strict';
import { armarEscenario, FICHA_INICIAL, ALTURAS_RAPIDAS, RAMPA_BAJA, MOD, normalizarFicha, revisarAccesos, escaleraArmada, ESC_SUBE } from '../src/armado/armadoRapido.js';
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
  assert.ok(r.piezas.some(p => p.categoria === 'zanca'));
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

const sinNada = { torre: false, paredes: false, pantalla: false };
const ESC = (lado, modulo) => ({ tipo: 'escalera', lado, modulo });
const RAM = (lado, modulo) => ({ tipo: 'rampa', lado, modulo });

test('fichas viejas (escaleras y rampa en esquinas) pasan solas a la lista de accesos', () => {
  const vieja = { boca: 5, fondo: 3, altura: 1.5, escaleras: 2, ladoEscalera: 'atras-der', rampa: false };
  assert.deepEqual(normalizarFicha(vieja).accesos, [ESC('fondo', 5), ESC('fondo', 1)]);
  assert.deepEqual(normalizarFicha({ boca: 4, ladoRampa: 'izq' }).accesos, [ESC('fondo', 4), RAM('fondo', 1)]);
  assert.deepEqual(normalizarFicha({ boca: 4, escaleras: 0, rampa: true, ladoRampa: 'atras-der' }).accesos, [RAM('fondo', 4)]);
  const f = normalizarFicha({ boca: 6 });
  assert.deepEqual(f.accesos, [ESC('fondo', 6), RAM('fondo', 1)]);
  assert.ok(!('escaleras' in f) && !('ladoRampa' in f));
  // Una ficha vieja con escalera y rampa en la misma esquina sigue dando error.
  assert.throws(() => armarEscenario({ boca: 5, fondo: 3, escaleras: 2, rampa: true }, ids()), /mismo módulo/);
});

test('accesos: choques que no se arman', () => {
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, accesos: [ESC('fondo', 2), RAM('fondo', 2)] }, ids()), /mismo módulo/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, accesos: [ESC('izq', 1)] }, ids()), /torre de PA izquierda/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, torre: false, paredes: false, accesos: [RAM('der', 1)] }, ids()), /pantalla derecha/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, boca: 3, accesos: [ESC('fondo', 5)] }, ids()), /módulo 5 no existe/);
  assert.throws(() => armarEscenario({ ...FICHA_INICIAL, accesos: [{ tipo: 'tobogán', lado: 'fondo', modulo: 1 }] }, ids()), /escalera o rampa/);
  // Una rampa en el costado izquierdo del último módulo y otra en el fondo del primero no se tocan.
  assert.doesNotThrow(() => armarEscenario({ ...FICHA_INICIAL, accesos: [RAM('izq', 3), RAM('fondo', 1)] }, ids()));
  // Dos rampas en la misma esquina, una por cada lado, tampoco.
  assert.deepEqual(revisarAccesos(normalizarFicha({ ...FICHA_INICIAL, ...sinNada, accesos: [RAM('frente', 1), RAM('izq', 1)] })).errores, []);
});

test('escalera de escenario: vigas escalera del catálogo según la subida, escalones de plataforma perforada y baranda', () => {
  const zancasDe = sube => ({ 2: ['VE2639009', 9, 2.57], 1.5: ['VE2639008', 8, 2.57], 1: ['VE2639005', 5, 1.57] })[sube];
  for (let c = 40; c <= 300; c += 5) {
    const h = c / 100, reg = calcularRegulacion(h);
    for (const descanso of [false, true]) {
      const arm = escaleraArmada(h, descanso);
      const r = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [{ ...ESC('fondo', 2), descanso }] }, ids());
      const sin = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [] }, ids());
      const zancas = r.piezas.filter(p => p.categoria === 'zanca');
      const tag = `h=${h} descanso=${descanso}`;
      if (reg.verticalH < 1 - 1e-9) {
        assert.equal(arm, null, tag);
        assert.equal(zancas.length, 0, tag);
        assert.equal(contar(r.piezas, p => p.categoria === 'escalera'), 1, `${tag}: escalera chica`);
        continue;
      }
      const F = FICHA_INICIAL.fondo * MOD;
      assert.ok(Math.abs(arm.tramos.reduce((t, x) => t + x.sube, 0) - reg.verticalH) < 1e-6, `${tag}: los tramos suman la subida`);
      assert.ok(Math.abs(arm.nivel(arm.n) - reg.extension) < 1e-6, `${tag}: el último tramo termina en el collarín`);
      assert.equal(zancas.length, 2 * arm.tramos.length, tag);
      let peldanos = 0;
      for (const sg of arm.segs.filter(x => x.tipo === 'tramo')) {
        const [id, p, largo] = zancasDe(sg.t.sube);
        const zs = zancas.filter(z => Math.abs(z.z - (F + arm.dist[sg.k])) < 1e-6);
        assert.equal(zs.length, 2, `${tag} línea ${sg.k}`);
        for (const z of zs) {
          assert.equal(z.tipoId, id, tag);
          assert.ok(Math.abs(z.largo - largo) < 1e-6 && z.flip, tag);
          assert.ok(Math.abs(z.y - arm.nivel(sg.k)) < 1e-6 && Math.abs(z.y + z.desnivel - arm.nivel(sg.k - 1)) < 1e-6, `${tag}: niveles`);
        }
        peldanos += p;
      }
      assert.equal(r.piezas.filter(p => p.peldano).length, peldanos, tag);
      // Descanso: plataformas de línea a línea a la altura del descanso, solo si hay más de un tramo.
      const desc = r.piezas.filter(p => p.descanso);
      assert.equal(desc.length, descanso && arm.tramos.length > 1 ? 8 * (arm.tramos.length - 1) : 0, tag);
      // Baranda: una diagonal por costado y por tramo (si hay diagonal de catálogo de ese tamaño).
      const bar = r.piezas.filter(p => p.baranda);
      const conDiag = arm.tramos.filter(t => t.largo === MOD).length;
      assert.equal(bar.length, 2 * conDiag, tag);
      assert.equal(r.faltantes.some(t => /baranda de la escalera/.test(t)), arm.tramos.some(t => t.largo !== MOD), tag);
      if (h >= 1) assert.equal(contar(r.piezas, p => p.categoria === 'barandilla') - contar(r.piezas, p => p.categoria === 'barandilla' && p.grupo?.tipo === 'escalera'), contar(sin.piezas, p => p.categoria === 'barandilla') - 2, `${tag}: baranda abierta`);
      assert.deepEqual(encimadas(r.piezas), [], tag);
      assert.ok(Math.abs(arm.recorrido - (arm.tramos.reduce((t, x) => t + x.largo, 0) + (arm.descanso ? MOD * (arm.tramos.length - 1) : 0))) < 1e-6, tag);
    }
  }
});

test('torres, paredes y pantalla sin tope de módulos: arman sin encimar y avisan pasando los 12 m', () => {
  const r = armarEscenario({ ...FICHA_INICIAL, boca: 8, fondo: 4, pisosTorre: 15, pisosParedes: 10, pantallaAncho: 8, pantallaPisos: 12, accesos: [ESC('izq', 3), RAM('der', 3)] }, ids());
  assert.deepEqual(encimadas(r.piezas), []);
  const altos = g => Math.max(...r.piezas.filter(p => p.grupo?.tipo === g && p.categoria === 'vertical').map(p => p.y + p.largo));
  assert.ok(Math.abs(altos('torre') - (calcularRegulacion(FICHA_INICIAL.altura).extension + 30)) < 1e-6);
  assert.equal(r.avisos.filter(a => /pasa los 12,00 m/.test(a)).length, 3);
  const chico = armarEscenario({ ...FICHA_INICIAL, pisosTorre: 1, pisosParedes: 1, pantallaPisos: 1, pantallaAncho: 1 }, ids());
  assert.deepEqual(encimadas(chico.piezas), []);
  assert.ok(!chico.avisos.some(a => /pasa los 12/.test(a)));
});

test('escalera de escenario al lado de la rampa: comparten la línea de columnas sin repetir piezas', () => {
  for (const h of [1.5, 2.3, 3.0]) {
    for (const lado of ['fondo', 'izq', 'frente', 'der']) {
      const r = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [RAM(lado, 2), ESC(lado, 3)] }, ids());
      assert.deepEqual(encimadas(r.piezas), [], `h=${h} ${lado}`);
    }
  }
});

test('accesos en los cuatro lados: escaleras al borde y rampas que bajan 0,50 por módulo hasta el suelo', () => {
  const boca = 5, fondo = 3, B = boca * MOD, F = fondo * MOD;
  // Dónde está el borde y hacia dónde es "afuera" en cada lado.
  const borde = { fondo: [p => p.z, F, 1], frente: [p => p.z, 0, -1], izq: [p => p.x, 0, -1], der: [p => p.x, B, 1] };
  for (const h of [0.6, 1.0, 1.5, 2.0, 2.3, 3.0]) {
    for (const [torre, paredes, pantalla] of [[false, false, false], [true, true, true], [false, true, false]]) {
      const accesos = [RAM('fondo', 2), ESC('fondo', 4), RAM('izq', 2), ESC('izq', 3), RAM('der', 3), ESC('der', 2), RAM('frente', 2), ESC('frente', 4)];
      const r = armarEscenario({ ...FICHA_INICIAL, boca, fondo, altura: h, torre, paredes, pantalla, accesos }, ids());
      const tag = `h=${h} ${torre}/${paredes}/${pantalla}`;
      assert.deepEqual(encimadas(r.piezas), [], tag);
      assert.equal(r.rampas.length, 4, tag);
      // Escaleras de escenario: cada zanca llega al borde a la altura del piso en su primer tramo.
      const arm = escaleraArmada(h);
      const zancas = r.piezas.filter(p => p.categoria === 'zanca');
      assert.equal(zancas.length, arm ? 4 * 2 * arm.n : 0, tag);
      assert.equal(contar(r.piezas, p => p.categoria === 'escalera'), arm ? 0 : 4, tag);
      for (const zc of zancas) {
        const lado = zc.orientacion === 'x' ? (zc.x < B / 2 ? 'izq' : 'der') : (zc.z < F / 2 ? 'frente' : 'fondo');
        const [coord, pos] = borde[lado];
        const punta = coord(zc) + (zc.flip ? -1 : 1) * zc.largo;
        if (Math.abs(zc.y + zc.desnivel - h) < 1e-6) assert.ok(Math.abs(punta - pos) < 1e-6, `${tag} zanca ${lado}`);
      }
      for (const R of r.rampas) {
        const grupo = r.piezas.filter(p => p.grupo?.tipo === 'rampa' && p.grupo.nombre.includes(`módulo ${R.modulo}`) && p.grupo.nombre.includes(R.lado === 'izq' ? 'izquierdo' : R.lado === 'der' ? 'derecho' : R.lado));
        const [coord, pos, sgn] = borde[R.lado];
        const vps = grupo.filter(p => p.categoria === 'vigaPuente');
        assert.equal(vps.length, R.n, `${tag} ${R.lado}`);
        for (const vp of vps) {
          const k = Math.round(sgn * (coord(vp) - pos) / MOD);
          assert.ok(Math.abs(vp.y - (h - RAMPA_BAJA * k)) < 1e-6, `${tag} ${R.lado} línea ${k}`);
        }
        // Stringers: punta alta en el borde, a la altura del piso; punta baja en el suelo, a 'recorrido' del borde.
        const strs = grupo.filter(p => p.categoria === 'stringer');
        const puntas = strs.flatMap(s => [[coord(s), s.y], [coord(s) + s.largo, s.y - s.desnivel]]);
        const lejos = puntas.reduce((a, b) => (sgn * (b[0] - pos) > sgn * (a[0] - pos) ? b : a));
        const cerca = puntas.reduce((a, b) => (sgn * (b[0] - pos) < sgn * (a[0] - pos) ? b : a));
        assert.ok(Math.abs(sgn * (lejos[0] - pos) - R.recorrido) < 0.01 && Math.abs(lejos[1]) < 0.01, `${tag} ${R.lado}: no llega al suelo`);
        assert.ok(Math.abs(cerca[0] - pos) < 0.01 && Math.abs(cerca[1] - h) < 0.01, `${tag} ${R.lado}: no arranca en el piso`);
      }
    }
  }
});

test('acceso por un costado con pared: se abre el paso en la pared lateral', () => {
  for (const h of [1.0, 1.5, 2.0]) {
    const r = armarEscenario({ ...FICHA_INICIAL, altura: h, accesos: [RAM('izq', 2)] }, ids());
    const z0 = MOD; // módulo 2 del costado
    const cruzan = r.piezas.filter(p => p.grupo?.tipo === 'pared' && p.categoria === 'horizontalO' && p.orientacion === 'z' && Math.abs(p.z - z0) < 1e-6 &&
      ((Math.abs(p.x) < 1e-6 && p.y > h + 0.01) || (Math.abs(p.x + MOD) < 1e-6 && p.y > h - RAMPA_BAJA + 0.01)) && p.y < h + 2.0 - 0.01);
    assert.deepEqual(cruzan.map(p => `${p.x},${p.y}`), [], `h=${h}`);
    assert.ok(r.avisos.some(a => /pared lateral izquierda/.test(a)), `h=${h}`);
  }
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

test('rampas en módulos vecinos comparten el stringer del medio sin encimarse', () => {
  for (const h of [1, 1.5, 2, 3]) {
    const r = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [RAM('fondo', 1), RAM('fondo', 2)] }, ids());
    assert.deepEqual(encimadas(r.piezas), [], `h=${h}`);
    const uno = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [RAM('fondo', 1)] }, ids());
    const str = x => contar(x.piezas, p => p.categoria === 'stringer');
    const porTramo = Math.max(2, Math.round(MOD / 0.60) + 1);
    assert.equal(str(r), 2 * str(uno) - str(uno) / porTramo, `h=${h}: un stringer compartido por tramo`);
  }
});

test('una diagonal de apoyo por cara compartida: no la saca un acceso que no la necesita', () => {
  for (const h of [1, 1.5, 2, 2.5, 3]) for (const [mr, me] of [[2, 3], [3, 2]]) {
    const d = x => contar(x.piezas, p => /diagonal/.test(p.categoria) && !p.baranda);
    const S = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [] }, ids());
    const A = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [RAM('fondo', mr)] }, ids());
    const C = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [ESC('fondo', me)] }, ids());
    const B = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [RAM('fondo', mr), ESC('fondo', me)] }, ids());
    assert.deepEqual(encimadas(B.piezas), [], `h=${h}`);
    // Cada acceso conserva sus diagonales; si los dos necesitan la de la cara del medio, va una sola.
    assert.ok(d(B) >= Math.max(d(A), d(C)) && d(B) >= d(A) + d(C) - d(S) - 1 && d(B) <= d(A) + d(C) - d(S), `h=${h} rampa ${mr} escalera ${me}`);
  }
  // Piso de 2,00: el primer tramo de la escalera no lleva diagonal y la rampa conserva la suya.
  const conRampa = d => contar(d.piezas, p => /diagonal/.test(p.categoria) && !p.baranda && p.grupo?.tipo === 'rampa');
  const sola = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: 2, accesos: [RAM('fondo', 2)] }, ids());
  const junto = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: 2, accesos: [RAM('fondo', 2), ESC('fondo', 3)] }, ids());
  assert.equal(conRampa(junto), conRampa(sola));
});

test('cada línea de parantes de un acceso tiene su fila, también por el frente', () => {
  for (const acc of [RAM('frente', 2), ESC('frente', 2), RAM('fondo', 2), ESC('fondo', 1), RAM('izq', 1)]) for (const h of [1.5, 3]) {
    const r = armarEscenario({ ...FICHA_INICIAL, ...sinNada, altura: h, accesos: [acc] }, ids());
    const zs = new Set(r.piezas.filter(p => p.categoria === 'vertical').map(p => k3(p.z)));
    for (const z of zs) assert.ok(r.filas.some(f => k3(f.z) === z), `${acc.tipo} ${acc.lado} h=${h}: falta fila en Z=${z / 1000}`);
    assert.equal(new Set(r.filas.map(f => f.id)).size, r.filas.length);
    assert.ok(r.filas.some(f => f.id === 'A' && f.z === 0));
  }
});
