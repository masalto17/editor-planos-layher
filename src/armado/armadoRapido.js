// ============================================================
// Armado rápido de escenarios (entrega 1).
// Recibe la ficha del formulario y devuelve las piezas Layher reales del escenario completo:
// piso, torre de PA por lado, paredes laterales y de fondo, estructura para pantalla,
// barandas, escalera y avisos de lo que falta confirmar.
//
// Todo va con la misma regulación de tornillón que el piso, así las rosetas de las torres y
// paredes coinciden con las horizontales del piso. Las columnas, horizontales y diagonales
// que comparten dos partes se cuentan una sola vez.
//
// Ejes: X = boca (0 = borde izquierdo visto desde el público), Z = fondo (0 = boca), Y = alto.
// Unidades de grilla: i (a lo ancho) y j (a lo fondo), en módulos de 2,57 m.
// ============================================================

import { CATALOGO, elegirDiagonalPlanta } from '../catalogo/piezas.js';
import { generarEscenario, calcularRegulacion, ALTURA_ESC_MIN, ALTURA_ESC_MAX } from '../catalogo/estructuras.js';

export const MOD = 2.57;
export const PISO_TORRE = 2.00; // alto de cada piso de torre, pared y pantalla

export const LIMITES = {
  boca: [2, 20], fondo: [2, 10], altura: [ALTURA_ESC_MIN, ALTURA_ESC_MAX],
  pisosTorre: [2, 8], pisosParedes: [2, 8], pantallaAncho: [1, 6], pantallaPisos: [2, 8], escaleras: [0, 2],
};

// Valores por defecto aprobados por MasAlto (30/12/2026).
export const FICHA_INICIAL = {
  boca: 5, fondo: 3, altura: 1.50,
  torre: true, pisosTorre: 6,
  paredes: true, pisosParedes: 5,
  pantalla: true, pantallaAncho: 3, pantallaPisos: 5,
  escaleras: 1, ladoEscalera: 'atras-der',
  rampa: true, ladoRampa: 'izq',
};

export const ALTURAS_RAPIDAS = [0.40, 0.50, 0.60, 0.80, 1.00, 1.20, 1.50, 1.80, 2.00, 2.50];

const r3 = v => Math.round(v * 1000) / 1000;
const fmt = v => Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cat = (key, pred) => CATALOGO[key]?.find(pred) ?? null;
const pieza = (c, categoria, extra) => ({ tipoId: c.id, nombre: c.nombre, categoria, peso: c.peso, ref: c.ref, color: c.color, ...extra });

// Tramos de parante para una altura, de mayor a menor largo de catálogo.
function tramos(alto) {
  const largos = CATALOGO.verticales.map(v => v.largo).sort((a, b) => b - a);
  const out = []; let resto = r3(alto);
  for (const l of largos) while (resto >= l - 1e-9) { out.push(l); resto = r3(resto - l); }
  if (resto > 1e-9) throw Error(`La altura ${fmt(alto)} m no se arma con parantes de catálogo.`);
  return out;
}

export function validarFicha(f) {
  const err = [];
  const entero = (k) => { const [a, b] = LIMITES[k]; if (!Number.isInteger(f[k]) || f[k] < a || f[k] > b) err.push(`${k}: de ${a} a ${b}`); };
  entero('boca'); entero('fondo'); entero('escaleras');
  if (f.torre) entero('pisosTorre');
  if (f.paredes) entero('pisosParedes');
  if (f.pantalla) { entero('pantallaAncho'); entero('pantallaPisos'); }
  const [hMin, hMax] = LIMITES.altura;
  if (!(f.altura >= hMin - 1e-9 && f.altura <= hMax + 1e-9) || Math.abs(f.altura * 20 - Math.round(f.altura * 20)) > 1e-6) err.push(`altura: de ${fmt(hMin)} a ${fmt(hMax)} m, cada 5 cm`);
  return err;
}

// ── Estructuras en grilla (torres, paredes, pantalla) ─────────────────────
// Cada estructura es un rectángulo de vanos [i0, i1] × [j0, j1] con N pisos de 2,00 m.
// Regla 'torre' (MasAlto 29/09/2026): diagonales en todos los pisos en las dos caras de frente
// (planos j0 y j1), horizontales en las 4 caras, sin diagonal de planta.
// Regla 'pared' (andamio): diagonales en todas las caras exteriores y todos los pisos;
// diagonal de planta en la base en todos los vanos y arriba 1 de cada 5 vanos [A confirmar].
function armarGrilla(estructuras, ext) {
  const cols = new Map();           // "i,j" → { alto, grupo }
  const ho = new Map(), diag = new Map(), plan = new Map();
  const nivelKey = y => Math.round(y * 100);

  for (const e of estructuras) {
    const alto = r3(e.pisos * PISO_TORRE);
    for (let i = e.i0; i <= e.i1; i++) for (let j = e.j0; j <= e.j1; j++) {
      const k = `${i},${j}`, c = cols.get(k);
      if (!c) cols.set(k, { i, j, alto, grupo: e.grupo });
      else if (alto > c.alto) c.alto = alto;
    }
    for (let p = 0; p <= e.pisos; p++) {
      const y = r3(ext + p * PISO_TORRE);
      for (let i = e.i0; i < e.i1; i++) for (let j = e.j0; j <= e.j1; j++) {
        const k = `x,${i},${j},${nivelKey(y)}`; if (!ho.has(k)) ho.set(k, { o: 'x', i, j, y, grupo: e.grupo });
      }
      for (let j = e.j0; j < e.j1; j++) for (let i = e.i0; i <= e.i1; i++) {
        const k = `z,${i},${j},${nivelKey(y)}`; if (!ho.has(k)) ho.set(k, { o: 'z', i, j, y, grupo: e.grupo });
      }
    }
    for (let p = 0; p < e.pisos; p++) {
      const y0 = r3(ext + p * PISO_TORRE), sube = p % 2 === 0;
      for (let i = e.i0; i < e.i1; i++) for (const j of [e.j0, e.j1]) {
        const k = `fx,${i},${j},${p}`; if (!diag.has(k)) diag.set(k, { cara: 'x', i, j, y0, sube, grupo: e.grupo });
      }
      if (e.regla === 'pared') for (let j = e.j0; j < e.j1; j++) for (const i of [e.i0, e.i1]) {
        const k = `fz,${i},${j},${p}`; if (!diag.has(k)) diag.set(k, { cara: 'z', i, j, y0, sube, grupo: e.grupo });
      }
    }
    if (e.regla === 'pared') for (let p = 0; p <= e.pisos; p++) {
      const y = r3(ext + p * PISO_TORRE);
      for (let i = e.i0; i < e.i1; i++) {
        if (p > 0 && (i - e.i0) % 5 !== 0) continue;
        for (let j = e.j0; j < e.j1; j++) {
          const k = `p,${i},${j},${nivelKey(y)}`; if (!plan.has(k)) plan.set(k, { i, j, y, inv: (i + j + p) % 2 === 1, grupo: e.grupo });
        }
      }
    }
  }
  return { cols, ho, diag, plan };
}

export function armarEscenario(fichaEntrada, nuevoId) {
  const f = { ...FICHA_INICIAL, ...fichaEntrada };
  const errores = validarFicha(f);
  if (errores.length) throw Error('Ficha inválida: ' + errores.join('; '));

  const reg = calcularRegulacion(f.altura);
  if (!reg) throw Error(`La altura ${fmt(f.altura)} m no se arma con tornillón y parantes de catálogo.`);
  const ext = reg.extension, h = r3(f.altura);
  const B = r3(f.boca * MOD), F = r3(f.fondo * MOD);
  const faltantes = [], avisos = [];
  const gid = (() => { let n = 0; const base = nuevoId(); return () => `${base}_g${n++}`; })();

  // ── Piso ──
  const piso = generarEscenario({ modulacion: MOD, modulosAncho: f.boca, modulosProfundidad: f.fondo, alturaPiso: h, x: 0, z: 0, grupoId: gid(), nuevoId });
  for (const m of new Set(piso.faltantes)) faltantes.push(m);
  if (!reg.tramos.length) avisos.push('Piso bajo (menos de 0,60 m): sin parante, la viga puente va en la roseta del collarín. A confirmar.');

  // ── Torres, paredes y pantalla ──
  const g = (tipo, prefijo, nombre) => ({ id: gid(), tipo, prefijo, nombre });
  const est = [];
  if (f.torre) {
    const nom = `Torre de PA 2,57 × 2,57 × ${fmt(f.pisosTorre * PISO_TORRE)} m`;
    est.push({ i0: -1, i1: 0, j0: 0, j1: 1, pisos: f.pisosTorre, regla: 'torre', grupo: { ...g('torre', 'PA', nom + ' (izq.)'), uso: 'pa' } });
    est.push({ i0: f.boca, i1: f.boca + 1, j0: 0, j1: 1, pisos: f.pisosTorre, regla: 'torre', grupo: { ...g('torre', 'PA', nom + ' (der.)'), uso: 'pa' } });
  }
  if (f.paredes) {
    const j0 = f.torre ? 1 : 0, alto = fmt(f.pisosParedes * PISO_TORRE);
    est.push({ i0: -1, i1: 0, j0, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', grupo: g('pared', 'PL', `Pared lateral izq. ${alto} m`) });
    est.push({ i0: f.boca, i1: f.boca + 1, j0, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', grupo: g('pared', 'PL', `Pared lateral der. ${alto} m`) });
    est.push({ i0: 0, i1: f.boca, j0: f.fondo, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', grupo: g('pared', 'PF', `Pared de fondo ${alto} m`) });
  }
  if (f.pantalla) {
    const banda = (f.torre || f.paredes) ? 1 : 0, A = f.pantallaAncho;
    const nom = `Estructura para pantalla ${fmt(A * MOD)} × ${fmt(f.pantallaPisos * PISO_TORRE)} m`;
    est.push({ i0: -banda - A, i1: -banda, j0: 0, j1: 1, pisos: f.pantallaPisos, regla: 'pared', grupo: g('pantalla', 'PE', nom + ' (izq.)') });
    est.push({ i0: f.boca + banda, i1: f.boca + banda + A, j0: 0, j1: 1, pisos: f.pantallaPisos, regla: 'pared', grupo: g('pantalla', 'PE', nom + ' (der.)') });
  }

  const grilla = armarGrilla(est, ext);
  const extra = [];
  const add = (p, grupo) => extra.push({ id: nuevoId(), ...p, ...(grupo ? { grupo } : {}) });
  const X = i => r3(i * MOD), Z = j => r3(j * MOD);

  const husillo = cat('bases', b => b.id === reg.husiloId), collarin = cat('collarines', c => c.id === 'CO');
  for (const c of grilla.cols.values()) {
    add(pieza(husillo, 'base', { largo: ext, x: X(c.i), y: 0, z: Z(c.j) }), c.grupo);
    add(pieza(collarin, 'collarin', { largo: collarin.largo, x: X(c.i), y: ext, z: Z(c.j) }), c.grupo);
    let y = ext;
    for (const l of tramos(c.alto)) { add(pieza(cat('verticales', v => v.largo === l), 'vertical', { largo: l, x: X(c.i), y, z: Z(c.j) }), c.grupo); y = r3(y + l); }
  }
  const hoMod = cat('horizontalesO', q => Math.abs(q.largo - MOD) < 0.01);
  for (const e of grilla.ho.values()) add(pieza(hoMod, 'horizontalO', { largo: MOD, x: X(e.i), y: e.y, z: Z(e.j), orientacion: e.o }), e.grupo);
  const d200 = cat('diagonales', q => Math.abs(q.ancho - MOD) < 0.01 && Math.abs(q.alto - PISO_TORRE) < 0.01);
  for (const d of grilla.diag.values()) {
    const y1 = d.sube ? d.y0 : r3(d.y0 + PISO_TORRE), y2 = d.sube ? r3(d.y0 + PISO_TORRE) : d.y0;
    if (d.cara === 'x') add(pieza(d200, 'diagonal', { ancho: MOD, alto: PISO_TORRE, x1: X(d.i), y1, x2: X(d.i + 1), y2, z: Z(d.j) }), d.grupo);
    else add(pieza(d200, 'diagonalLateral', { ancho: MOD, alto: PISO_TORRE, x: X(d.i), y: d.y0, z: Z(d.j), invertida: !d.sube }), d.grupo);
  }
  const dp = elegirDiagonalPlanta(MOD, MOD);
  for (const p of grilla.plan.values()) {
    add(pieza(dp, 'diagonalPlanta', { largo: dp.largo, x1: X(p.inv ? p.i + 1 : p.i), z1: Z(p.j), x2: X(p.inv ? p.i : p.i + 1), z2: Z(p.j + 1), y: p.y, orientacion: 'planta' }), p.grupo);
  }

  // ── Lo compartido entre el piso y las estructuras se cuenta una vez ──
  const enGrilla = (x, z) => grilla.cols.has(`${Math.round(x / MOD)},${Math.round(z / MOD)}`) && Math.abs(x / MOD - Math.round(x / MOD)) < 1e-6 && Math.abs(z / MOD - Math.round(z / MOD)) < 1e-6;
  const nk = y => Math.round(y * 100);
  const pisoFinal = piso.piezas.filter(p => {
    if (['base', 'collarin', 'vertical'].includes(p.categoria)) return !enGrilla(p.x, p.z);
    if (p.categoria === 'horizontalO') {
      const k = `${p.orientacion},${Math.round(p.x / MOD)},${Math.round(p.z / MOD)},${nk(p.y)}`;
      return !grilla.ho.has(k);
    }
    if (p.categoria === 'diagonalLateral') {
      const i = Math.round(p.x / MOD), j = Math.round(p.z / MOD);
      return ![...Array(8).keys()].some(q => grilla.diag.has(`fz,${i},${j},${q}`));
    }
    if (p.categoria === 'diagonal') {
      const i = Math.round(Math.min(p.x1, p.x2) / MOD), j = Math.round(p.z / MOD);
      return ![...Array(8).keys()].some(q => grilla.diag.has(`fx,${i},${j},${q}`));
    }
    return true;
  });

  // ── Barandas y rodapiés (bordes libres del piso, boca libre) [A confirmar] ──
  const bordes = [];
  const libreLateral = j => !(f.paredes || (f.torre && j === 0));
  for (let j = 0; j < f.fondo; j++) { if (libreLateral(j)) { bordes.push({ o: 'z', i: 0, j }); bordes.push({ o: 'z', i: f.boca, j }); } }
  if (!f.paredes) for (let i = 0; i < f.boca; i++) bordes.push({ o: 'x', i, j: f.fondo });
  // La escalera deja libre su vano.
  const vanoEsc = [];
  if (f.escaleras > 0) {
    vanoEsc.push(f.ladoEscalera === 'atras-izq' ? 0 : f.boca - 1);
    if (f.escaleras > 1) vanoEsc.push(f.ladoEscalera === 'atras-izq' ? f.boca - 1 : 0);
  }
  const bordesFinal = bordes.filter(b => !(b.o === 'x' && vanoEsc.includes(b.i)));
  const grupoBaranda = g('baranda', 'BR', 'Barandas y rodapiés');
  if (h >= 1.00 - 1e-9 && bordesFinal.length) {
    const ba = cat('barandillas', q => Math.abs(q.largo - MOD) < 0.01), rp = cat('rodapies', q => Math.abs(q.largo - MOD) < 0.01);
    const v100 = cat('verticales', v => v.largo === 1);
    const postes = new Set();
    for (const b of bordesFinal) {
      for (const y of [r3(h + 0.5), r3(h + 1.0)]) add(pieza(ba, 'barandilla', { largo: MOD, x: X(b.i), y, z: Z(b.j), orientacion: b.o }), grupoBaranda);
      add(pieza(rp, 'rodapie', { largo: MOD, x: X(b.i), y: h, z: Z(b.j), orientacion: b.o }), grupoBaranda);
      const ends = b.o === 'x' ? [[b.i, b.j], [b.i + 1, b.j]] : [[b.i, b.j], [b.i, b.j + 1]];
      for (const [i, j] of ends) if (!grilla.cols.has(`${i},${j}`)) postes.add(`${i},${j}`);
    }
    for (const k of postes) { const [i, j] = k.split(',').map(Number); add(pieza(v100, 'vertical', { largo: 1, x: X(i), y: h, z: Z(j) }), grupoBaranda); }
    avisos.push('Barandas dobles (a +0,50 y +1,00 m) con rodapié en los bordes libres, boca libre: regla propuesta, a confirmar.');
  } else if (bordesFinal.length) {
    avisos.push('Con piso de menos de 1,00 m no se ponen barandas (regla propuesta, a confirmar).');
  }
  if (f.paredes) avisos.push('Paredes: diagonales en todas las caras y diagonal de planta en la base y 1 de cada 5 vanos arriba. A confirmar.');

  // ── Escaleras ──
  if (f.escaleras > 0) {
    const esc = [...CATALOGO.escaleras].sort((a, b) => a.alto - b.alto).find(e => e.alto >= h - 1e-9);
    if (!esc) faltantes.push(`Escalera para piso de ${fmt(h)} m: no hay en catálogo (a confirmar cuál usa MYD).`);
    else {
      if (Math.abs(esc.alto - h) > 0.01) avisos.push(`Escalera de ${fmt(esc.alto)} m para un piso de ${fmt(h)} m: a confirmar.`);
      const grupoEsc = g('escalera', 'ES', 'Escaleras de acceso');
      for (const i of vanoEsc) add(pieza(esc, 'escalera', { largo: esc.largo, alto: esc.alto, desnivel: esc.alto, ancho: esc.ancho, anchoEscalera: esc.ancho, x: r3(X(i) + MOD / 2), y: 0, z: r3(F + esc.largo), orientacion: 'z', flip: true }), grupoEsc);
      if (f.paredes) avisos.push('La escalera sube por atrás: hay que dejar un paso en la pared de fondo. A confirmar.');
    }
  }
  if (f.rampa) faltantes.push(`Rampa de acceso (${{ izq: 'lateral izquierdo', der: 'lateral derecho', atras: 'atrás' }[f.ladoRampa] ?? f.ladoRampa}): faltan pendiente, ancho y material para despiezarla.`);
  if (reg.husiloId === 'HUS080') avisos.push(`Con piso de ${fmt(h)} m hace falta el tornillón de 0,80 m extendido ${fmt(reg.extension)} m. El máximo de extensión se toma del catálogo y está a confirmar.`);

  // Filas (líneas de parantes en Z) para el editor.
  const nFilas = f.fondo + (f.paredes ? 2 : 1);
  const filas = Array.from({ length: nFilas }, (_, k) => ({ id: String.fromCharCode(65 + k), nombre: String.fromCharCode(65 + k), z: Z(k) }));

  const piezas = [...pisoFinal, ...extra];
  return {
    piezas, filas, faltantes: [...new Set(faltantes)], avisos,
    nombre: `Escenario ${fmt(B)} × ${fmt(F)} m, piso ${fmt(h)} m`,
    regulacion: reg,
  };
}

