// ============================================================
// Armado rápido de escenarios (entrega 1).
// Recibe la ficha del formulario y devuelve las piezas Layher reales del escenario completo:
// piso, torre de PA por lado, paredes laterales y de fondo, estructura para pantalla,
// barandas, escalera, rampa y avisos de lo que falta confirmar.
//
// Todo va con la misma regulación de tornillón que el piso, así las rosetas de las torres y
// paredes coinciden con las horizontales del piso. Las columnas, horizontales y diagonales
// que comparten dos partes se cuentan una sola vez.
//
// Ejes: X = boca (0 = borde izquierdo visto desde el público), Z = fondo (0 = boca), Y = alto.
// Unidades de grilla: i (a lo ancho) y j (a lo fondo), en módulos de 2,57 m.
// ============================================================

import { CATALOGO, elegirDiagonalPlanta } from '../catalogo/piezas.js';
import { generarEscenario, calcularRegulacion, piezaFenolico, ALTURA_ESC_MIN, ALTURA_ESC_MAX } from '../catalogo/estructuras.js';

export const MOD = 2.57;
export const PISO_TORRE = 2.00; // alto de cada piso de torre, pared y pantalla

export const LIMITES = {
  boca: [2, 20], fondo: [2, 10], altura: [ALTURA_ESC_MIN, ALTURA_ESC_MAX],
  pisosTorre: [1, 40], pisosParedes: [1, 40], pantallaAncho: [1, 20], pantallaPisos: [1, 40],
};

const MAX_PISOS = 41; // cubre el máximo de pisos de torre, paredes y pantalla

// Valores por defecto aprobados por MasAlto (30/12/2026).
export const FICHA_INICIAL = {
  boca: 5, fondo: 3, altura: 1.50,
  torre: true, pisosTorre: 6,
  paredes: true, pisosParedes: 5,
  pantalla: true, pantallaAncho: 3, pantallaPisos: 5,
  // Escalera atrás a la derecha (último módulo del fondo) y rampa atrás a la izquierda.
  accesos: [{ tipo: 'escalera', lado: 'fondo', modulo: -1 }, { tipo: 'rampa', lado: 'fondo', modulo: 1 }],
};

// La rampa baja 0,50 m por cada módulo de 2,57 m (regla MasAlto 30/12/2026, plano Landia).
export const RAMPA_BAJA = 0.50;

// ── Accesos ──
// Cada acceso es { tipo: 'escalera' | 'rampa', lado: 'frente' | 'fondo' | 'izq' | 'der', modulo }.
// El módulo cuenta desde 1: de izquierda a derecha (vista desde el público) en frente y fondo, y
// desde el frente hacia el fondo en los costados. Un módulo negativo cuenta desde el final
// (−1 = el último), y normalizarFicha lo pasa a número. La rampa sale siempre perpendicular al borde.
export const LADOS_ACCESO = ['frente', 'fondo', 'izq', 'der'];
export const NOMBRE_LADO = { frente: 'el frente', fondo: 'el fondo', izq: 'el costado izquierdo', der: 'el costado derecho' };
export const modulosLado = (f, lado) => (lado === 'frente' || lado === 'fondo' ? f.boca : f.fondo);
export const escaleraPara = h => [...CATALOGO.escaleras].sort((a, b) => a.alto - b.alto).find(e => e.alto >= h - 1e-9) ?? null;
// Escalera de escenario (MasAlto 31/12/2026): armada con piezas Layher, 2,57 m de ancho, vigas escalera
// (zancas) que enganchan en horizontales y escalones de plataforma perforada de acero. Zancas del
// catálogo MasAlto: 2,00 × 2,57 (9 peldaños), 1,50 × 2,57 (8) y 1,00 × 1,57 (5), subida × largo en
// planta. Del piso baja tramo a tramo (primero los de 2,00) y el último termina en la roseta del
// collarín. Se usa cuando el parante sube 1,00 m o más; en pisos más bajos va la escalera chica.
export const ESC_SUBE = 2.00;
export const ALTO_BARANDA_ESC = 1.00;
export function tramosEscalera(sube) {
  const r = Math.round(sube * 2) / 2, n2 = Math.floor(r / 2 + 1e-9), resto = r3(r - 2 * n2);
  if (resto < 1e-9) return Array(n2).fill(2);
  if (Math.abs(resto - 1) < 1e-9) return [...Array(n2).fill(2), 1];
  if (Math.abs(resto - 1.5) < 1e-9) return [...Array(n2).fill(2), 1.5];
  return n2 >= 1 ? [...Array(n2 - 1).fill(2), 1.5, 1] : null; // 0,5 de resto: 2,50 = 1,50 + 1,00
}
// Con descanso, entre tramo y tramo va un descanso plano de 1 módulo (se decide en obra; MasAlto 31/12/2026).
export function escaleraArmada(h, descanso = false) {
  const reg = calcularRegulacion(h);
  if (!reg || reg.verticalH < 1.00 - 1e-9) return null;
  const subidas = tramosEscalera(reg.verticalH);
  if (!subidas) return null;
  const tramos = subidas.map(sube => {
    const def = CATALOGO.zancasEscalera.find(z => Math.abs(z.alto - sube) < 0.01);
    return { sube, largo: def.largo, def };
  });
  // Tramos (y descansos) en orden desde el borde; dist y niveles de cada línea de apoyo.
  const segs = [], dist = [0], niveles = [r3(h)];
  tramos.forEach((t, i) => {
    if (i > 0 && descanso) { segs.push({ tipo: 'descanso', k: dist.length }); dist.push(r3(dist.at(-1) + MOD)); niveles.push(niveles.at(-1)); }
    segs.push({ tipo: 'tramo', t, k: dist.length }); dist.push(r3(dist.at(-1) + t.largo)); niveles.push(r3(niveles.at(-1) - t.sube));
  });
  return { tramos, segs, n: dist.length - 1, dist, nivel: k => niveles[k], ext: reg.extension, recorrido: dist.at(-1), descanso: descanso && tramos.length > 1 };
}
const paredEnLado = (f, lado) => !!f.paredes && lado !== 'frente';
const NOMBRE_PARED = { fondo: 'la pared de fondo', izq: 'la pared lateral izquierda', der: 'la pared lateral derecha' };

// Marco de un lado: a = índice de módulo a lo largo del borde, k = línea hacia afuera (0 = borde).
// cell(a, k) → [i, j] de grilla; w(u, d) → punto en metros a u del arranque del borde y d hacia afuera.
export function marcoLado(f, lado) {
  const B = r3(f.boca * MOD), F = r3(f.fondo * MOD);
  if (lado === 'fondo') return { al: 'x', out: 'z', sgn: 1, cell: (a, k) => [a, f.fondo + k], w: (u, d) => ({ x: u, z: F + d }) };
  if (lado === 'frente') return { al: 'x', out: 'z', sgn: -1, cell: (a, k) => [a, -k], w: (u, d) => ({ x: u, z: -d }) };
  if (lado === 'izq') return { al: 'z', out: 'x', sgn: -1, cell: (a, k) => [-k, a], w: (u, d) => ({ x: -d, z: u }) };
  return { al: 'z', out: 'x', sgn: 1, cell: (a, k) => [f.boca + k, a], w: (u, d) => ({ x: B + d, z: u }) };
}
// Lugar que ocupa un acceso en planta, en metros.
export function huellaAcceso(f, A) {
  const m = marcoLado(f, A.lado), arm = A.tipo === 'escalera' ? escaleraArmada(f.altura, A.descanso) : null, esc = escaleraPara(f.altura);
  const ancho = A.tipo === 'rampa' || arm ? MOD : (esc?.ancho ?? 0.64), off = (MOD - ancho) / 2, u0 = (A.modulo - 1) * MOD;
  const largo = A.tipo === 'rampa' ? r3(f.altura / RAMPA_BAJA * MOD) : arm ? arm.recorrido : (esc?.largo ?? 1.40);
  const p = m.w(u0 + off, 0), q = m.w(u0 + off + ancho, largo);
  return { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z) };
}
const seCruzan = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.02 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.02;
// Borde del piso (baranda) que abre un acceso.
function bordeDeAcceso(f, A) {
  const a = A.modulo - 1;
  if (A.lado === 'fondo') return `x,${a},${f.fondo}`;
  if (A.lado === 'izq') return `z,0,${a}`;
  if (A.lado === 'der') return `z,${f.boca},${a}`;
  return null;
}

// Torres, paredes y estructuras para pantalla como rectángulos de vanos [i0, i1] × [j0, j1].
export function planEstructuras(f) {
  const est = [];
  if (f.torre) {
    const nom = `Torre de PA 2,57 × 2,57 × ${fmt(f.pisosTorre * PISO_TORRE)} m`;
    est.push({ i0: -1, i1: 0, j0: 0, j1: 1, pisos: f.pisosTorre, regla: 'torre', tipo: 'torre', prefijo: 'PA', uso: 'pa', nombre: nom + ' (izq.)', que: 'la torre de PA izquierda' });
    est.push({ i0: f.boca, i1: f.boca + 1, j0: 0, j1: 1, pisos: f.pisosTorre, regla: 'torre', tipo: 'torre', prefijo: 'PA', uso: 'pa', nombre: nom + ' (der.)', que: 'la torre de PA derecha' });
  }
  if (f.paredes) {
    const j0 = f.torre ? 1 : 0, alto = fmt(f.pisosParedes * PISO_TORRE);
    est.push({ i0: -1, i1: 0, j0, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', tipo: 'pared', prefijo: 'PL', nombre: `Pared lateral izq. ${alto} m`, que: NOMBRE_PARED.izq });
    est.push({ i0: f.boca, i1: f.boca + 1, j0, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', tipo: 'pared', prefijo: 'PL', nombre: `Pared lateral der. ${alto} m`, que: NOMBRE_PARED.der });
    est.push({ i0: 0, i1: f.boca, j0: f.fondo, j1: f.fondo + 1, pisos: f.pisosParedes, regla: 'pared', tipo: 'pared', prefijo: 'PF', nombre: `Pared de fondo ${alto} m`, que: NOMBRE_PARED.fondo });
  }
  if (f.pantalla) {
    const banda = (f.torre || f.paredes) ? 1 : 0, A = f.pantallaAncho;
    const nom = `Estructura para pantalla ${fmt(A * MOD)} × ${fmt(f.pantallaPisos * PISO_TORRE)} m`;
    est.push({ i0: -banda - A, i1: -banda, j0: 0, j1: 1, pisos: f.pantallaPisos, regla: 'pared', tipo: 'pantalla', prefijo: 'PE', nombre: nom + ' (izq.)', que: 'la estructura para pantalla izquierda' });
    est.push({ i0: f.boca + banda, i1: f.boca + banda + A, j0: 0, j1: 1, pisos: f.pantallaPisos, regla: 'pared', tipo: 'pantalla', prefijo: 'PE', nombre: nom + ' (der.)', que: 'la estructura para pantalla derecha' });
  }
  return est;
}

// Revisa los accesos de una ficha ya normalizada: errores (no se arma) y avisos (se arma igual).
export function revisarAccesos(f) {
  const errores = [], avisos = [];
  if (!Array.isArray(f.accesos)) return { errores: ['accesos: tiene que ser una lista'], avisos };
  const est = planEstructuras(f).filter(e => e.tipo !== 'pared').map(e => ({ ...e, r: { x0: e.i0 * MOD, x1: e.i1 * MOD, z0: e.j0 * MOD, z1: e.j1 * MOD } }));
  const hs = [];
  f.accesos.forEach((A, i) => {
    const nom = `Acceso ${i + 1} (${A?.tipo ?? '?'})`;
    hs.push(null);
    if (!['escalera', 'rampa'].includes(A?.tipo)) { errores.push(`Acceso ${i + 1}: el tipo es escalera o rampa`); return; }
    if (!LADOS_ACCESO.includes(A.lado)) { errores.push(`${nom}: el lado es frente, fondo, izq o der`); return; }
    const max = modulosLado(f, A.lado);
    if (!Number.isInteger(A.modulo) || A.modulo < 1 || A.modulo > max) { errores.push(`${nom}: el módulo ${A.modulo} no existe en ${NOMBRE_LADO[A.lado]} (tiene ${max})`); return; }
    const h = hs[i] = huellaAcceso(f, A);
    for (const e of est) if (seCruzan(h, e.r)) errores.push(`${nom}: choca con ${e.que}`);
    for (let j = 0; j < i; j++) {
      const B = f.accesos[j];
      if (!hs[j]) continue;
      if (B.lado === A.lado && B.modulo === A.modulo) errores.push(`Acceso ${j + 1} y acceso ${i + 1}: están en el mismo módulo`);
      else if (seCruzan(h, hs[j])) errores.push(`Acceso ${j + 1} y acceso ${i + 1}: se pisan`);
    }
    if (paredEnLado(f, A.lado) && (A.tipo === 'rampa' || escaleraArmada(f.altura) || escaleraPara(f.altura))) avisos.push(`${nom}: cruza ${NOMBRE_PARED[A.lado]}; se abre el paso en ese vano hasta 2,00 m sobre el piso. A confirmar.`);
    if (A.lado === 'frente') avisos.push(`${nom}: sube por el frente, del lado del público.`);
  });
  return { errores, avisos };
}

// Fichas guardadas antes de la lista de accesos: escaleras (0 a 2) y rampa en esquinas de atrás.
const LADO_RAMPA_VIEJO = { izq: 'atras-izq', der: 'atras-der', atras: 'atras-izq' };
const CLAVES_VIEJAS = ['escaleras', 'ladoEscalera', 'rampa', 'ladoRampa'];
function accesosDeFichaVieja(v) {
  const esquina = l => (l === 'atras-izq' ? 1 : -1);
  const ladoE = v.ladoEscalera === 'atras-izq' ? 'atras-izq' : 'atras-der';
  const ladoR = (LADO_RAMPA_VIEJO[v.ladoRampa] ?? v.ladoRampa) === 'atras-der' ? 'atras-der' : 'atras-izq';
  const n = v.escaleras ?? 1, out = [];
  if (n > 0) out.push({ tipo: 'escalera', lado: 'fondo', modulo: esquina(ladoE) });
  if (n > 1) out.push({ tipo: 'escalera', lado: 'fondo', modulo: esquina(ladoE === 'atras-izq' ? 'atras-der' : 'atras-izq') });
  if (v.rampa ?? true) out.push({ tipo: 'rampa', lado: 'fondo', modulo: esquina(ladoR) });
  return out;
}
export function normalizarFicha(ficha = {}) {
  const vieja = !Array.isArray(ficha.accesos) && CLAVES_VIEJAS.some(k => k in ficha);
  const f = { ...FICHA_INICIAL, ...ficha };
  if (vieja) f.accesos = accesosDeFichaVieja(ficha);
  for (const k of CLAVES_VIEJAS) delete f[k];
  if (Array.isArray(f.accesos)) f.accesos = f.accesos.map(A => {
    const max = modulosLado(f, A?.lado);
    const out = { tipo: A?.tipo, lado: A?.lado, modulo: Number.isInteger(A?.modulo) && A.modulo < 0 && Number.isInteger(max) ? max + 1 + A.modulo : A?.modulo };
    if (A?.tipo === 'escalera' && A.descanso) out.descanso = true;
    return out;
  });
  return f;
}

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
  entero('boca'); entero('fondo');
  if (f.torre) entero('pisosTorre');
  if (f.paredes) entero('pisosParedes');
  if (f.pantalla) { entero('pantallaAncho'); entero('pantallaPisos'); }
  const [hMin, hMax] = LIMITES.altura;
  if (!(f.altura >= hMin - 1e-9 && f.altura <= hMax + 1e-9) || Math.abs(f.altura * 20 - Math.round(f.altura * 20)) > 1e-6) err.push(`altura: de ${fmt(hMin)} a ${fmt(hMax)} m, cada 5 cm`);
  if (!err.length) err.push(...revisarAccesos(f).errores);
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
  const f = normalizarFicha(fichaEntrada);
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
  const est = planEstructuras(f).map(e => ({ ...e, grupo: { ...g(e.tipo, e.prefijo, e.nombre), ...(e.uso ? { uso: e.uso } : {}) } }));

  const grilla = armarGrilla(est, ext);
  const X = i => r3(i * MOD), Z = j => r3(j * MOD);

  // ── Rampas: líneas de apoyo ──
  // Cada rampa sale perpendicular a su borde, con 1 módulo de ancho. Cada línea de apoyo k
  // (a k módulos del borde) tiene el piso de la rampa a h − 0,50·k. Como la altura del piso es
  // tornillón + parantes (múltiplo de 0,50), todas las líneas usan la misma regulación y el último
  // apoyo queda en la roseta del collarín. De ahí al suelo sigue un tramo final con la misma pendiente.
  const escaleras = f.accesos.filter(A => A.tipo === 'escalera');
  const rampas = f.accesos.filter(A => A.tipo === 'rampa').map(A => {
    const n = Math.round(reg.verticalH / RAMPA_BAJA);
    const cola = r3(ext / RAMPA_BAJA * MOD);
    return { ...A, m: marcoLado(f, A.lado), a: A.modulo - 1, n, cola, recorrido: r3(n * MOD + cola) };
  });
  const revision = revisarAccesos(f);

  // Donde un acceso cruza una pared se abre el paso en su vano: se sacan las horizontales,
  // diagonales y diagonales de planta que lo cruzan hasta 2,00 m sobre el piso.
  const abrirPaso = (A, pisoAfuera) => {
    if (!paredEnLado(f, A.lado)) return;
    const m = marcoLado(f, A.lado), a = A.modulo - 1, techo = r3(h + 2.0);
    const caras = [[m.cell(a, 0), h], [m.cell(a, 1), pisoAfuera]];
    const enCara = (i, j) => caras.find(([[ci, cj]]) => ci === i && cj === j);
    for (const [k, e] of grilla.ho) {
      const c = e.o === m.al && enCara(e.i, e.j);
      if (c && e.y > c[1] + 0.01 && e.y < techo - 0.01) grilla.ho.delete(k);
    }
    for (const [k, d] of grilla.diag) {
      const c = d.cara === m.al && enCara(d.i, d.j);
      if (c && d.y0 + PISO_TORRE > c[1] + 0.01 && d.y0 < techo - 0.01) grilla.diag.delete(k);
    }
    const [p0, p1] = [m.cell(a, 0), m.cell(a + 1, 1)];
    const pi = Math.min(p0[0], p1[0]), pj = Math.min(p0[1], p1[1]);
    for (const [k, p] of grilla.plan) {
      if (p.i === pi && p.j === pj && p.y > pisoAfuera + 0.01 && p.y < techo - 0.01) grilla.plan.delete(k);
    }
  };
  for (const R of rampas) abrirPaso(R, r3(h - RAMPA_BAJA));
  const armada = escaleras.length ? escaleraArmada(h) : null;
  const esc = escaleras.length && !armada ? escaleraPara(h) : null;
  // Nivel de la escalera en la cara de afuera de la pared (a 2,57 del borde): el de esa línea de apoyo,
  // o la roseta del collarín si la escalera termina antes.
  if (armada) for (const A of escaleras) {
    const arm = escaleraArmada(h, A.descanso), kp = arm.dist.findIndex(d => Math.abs(d - MOD) < 1e-6);
    abrirPaso(A, kp > 0 ? arm.nivel(kp) : ext);
  }
  else if (esc) for (const A of escaleras) abrirPaso(A, 0);
  const extra = [];
  const add = (p, grupo) => extra.push({ id: nuevoId(), ...p, ...(grupo ? { grupo } : {}) });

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
      return ![...Array(MAX_PISOS).keys()].some(q => grilla.diag.has(`fz,${i},${j},${q}`));
    }
    if (p.categoria === 'diagonal') {
      const i = Math.round(Math.min(p.x1, p.x2) / MOD), j = Math.round(p.z / MOD);
      return ![...Array(MAX_PISOS).keys()].some(q => grilla.diag.has(`fx,${i},${j},${q}`));
    }
    return true;
  });

  // ── Barandas y rodapiés (bordes libres del piso, boca libre) [A confirmar] ──
  const bordes = [];
  const libreLateral = j => !(f.paredes || (f.torre && j === 0));
  for (let j = 0; j < f.fondo; j++) { if (libreLateral(j)) { bordes.push({ o: 'z', i: 0, j }); bordes.push({ o: 'z', i: f.boca, j }); } }
  if (!f.paredes) for (let i = 0; i < f.boca; i++) bordes.push({ o: 'x', i, j: f.fondo });
  // Cada acceso deja libre el vano de su borde. La escalera se elige antes de las barandas:
  // si no hay escalera de catálogo para esta altura, la baranda de ese vano se queda.
  const abiertos = new Set([...rampas, ...(armada || esc ? escaleras : [])].map(A => bordeDeAcceso(f, A)).filter(Boolean));
  const bordesFinal = bordes.filter(b => !abiertos.has(`${b.o},${b.i},${b.j}`));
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

  // ── Accesos: escaleras y rampas, cada una en su lado y módulo ──
  // Apoyos de un acceso que sale del borde: columnas en cada línea k (a k módulos del borde) hasta
  // nivel(k), travesaño a lo ancho en ese nivel, horizontales a lo largo en la base y en el nivel
  // de abajo, y diagonales en los costados cuando hay diagonal de catálogo (0,50 m no lleva).
  const hk = (o, [i, j], y) => `${o},${i},${j},${Math.round(y * 100)}`;
  // Dos accesos en módulos vecinos comparten la línea de columnas del medio: cada columna se
  // arma una vez con el alto mayor, y las horizontales y diagonales de esa cara, una vez.
  const colsAcceso = new Map(), hoAcceso = new Map(), diagAcceso = new Map();
  // dist[k] = distancia de la línea k al borde (dist[0] = 0); en la grilla de 2,57 o fuera de ella.
  const apoyos = ({ m, a, dist, nivel, travesano, grupo }) => {
    const n = dist.length - 1;
    const enGrilla = d => Math.abs(d / MOD - Math.round(d / MOD)) < 1e-6;
    const celda = (ii, d) => (enGrilla(d) ? m.cell(ii, Math.round(d / MOD)) : null);
    const W = (ii, d) => { const p = m.w(ii * MOD, d); return { x: r3(p.x), z: r3(p.z) }; };
    for (let k = 1; k <= n; k++) {
      for (const ii of [a, a + 1]) {
        const c = celda(ii, dist[k]);
        if (c && grilla.cols.has(`${c[0]},${c[1]}`)) continue;
        const p = W(ii, dist[k]), key = `${p.x},${p.z}`, prev = colsAcceso.get(key);
        if (!prev || nivel(k) > prev.alto) colsAcceso.set(key, { ...p, alto: nivel(k), grupo: prev?.grupo ?? grupo });
      }
      const c = celda(a, dist[k]), p = W(a, dist[k]);
      if (!(travesano.categoria === 'horizontalO' && c && grilla.ho.has(hk(m.al, c, nivel(k))))) add(pieza(travesano.def, travesano.categoria, { largo: MOD, x: p.x, y: nivel(k), z: p.z, orientacion: m.al }), grupo);
      if (nivel(k) - ext > 0.01 && !(c && grilla.ho.has(hk(m.al, c, ext)))) add(pieza(hoMod, 'horizontalO', { largo: MOD, x: p.x, y: ext, z: p.z, orientacion: m.al }), grupo);
    }
    for (let k = 0; k < n; k++) {
      const yBajo = nivel(k + 1), L = r3(dist[k + 1] - dist[k]);
      const niveles = [...new Set([ext, yBajo])].filter(y => y >= ext - 1e-9);
      const dIni = m.sgn > 0 ? dist[k] : dist[k + 1]; // las piezas arrancan en la punta de menor coordenada
      // Tramo fuera de la grilla (dentro de un vano de pared): se mira la horizontal del vano que lo contiene.
      const g0 = Math.floor(dist[k] / MOD + 1e-9) * MOD;
      const hoL = cat('horizontalesO', q => Math.abs(q.largo - L) < 0.01);
      for (const ii of [a, a + 1]) {
        const c = Math.abs(L - MOD) < 1e-6 ? celda(ii, dIni) : celda(ii, m.sgn > 0 ? g0 : g0 + MOD);
        const p = W(ii, dIni);
        for (const y of niveles) {
          if (c && grilla.ho.has(hk(m.out, c, y))) continue;
          if (!hoL) { faltantes.push(`Horizontal de ${fmt(L)} m (costado de un acceso): no está en catálogo`); continue; }
          // Se juntan por línea y nivel: la horizontal que queda dentro de otra más larga no se repite.
          const lk = `${m.out}|${m.out === 'z' ? p.x : p.z}|${Math.round(y * 100)}`, ini = m.out === 'z' ? p.z : p.x;
          if (!hoAcceso.has(lk)) hoAcceso.set(lk, []);
          hoAcceso.get(lk).push({ ini, fin: r3(ini + L), def: hoL, L, x: p.x, y, z: p.z, o: m.out, grupo });
        }
        const alto = r3(yBajo - ext);
        const dR = alto > RAMPA_BAJA + 1e-9 ? cat('diagonales', q => Math.abs(q.ancho - L) < 0.01 && Math.abs(q.alto - alto) < 0.01) : null;
        const cara = m.out === 'z' ? 'fz' : 'fx';
        const yaTiene = c && Math.abs(L - MOD) < 1e-6 && [...Array(MAX_PISOS).keys()].some(q => grilla.diag.has(`${cara},${c[0]},${c[1]},${q}`));
        if (yaTiene || alto <= RAMPA_BAJA + 1e-9) continue;
        // Dos accesos vecinos comparten esta cara: queda una sola diagonal, la del acceso que más
        // sube ahí. Se arma al final, cuando ya se vieron todos los accesos.
        const kd = `${cara},${p.x},${p.z},${L}`, prev = diagAcceso.get(kd);
        if (!prev || alto > prev.alto + 1e-9) diagAcceso.set(kd, { dR, alto, L, x: p.x, z: p.z, o: m.out, inv: k % 2 === 1, grupo: prev?.grupo ?? grupo });
      }
    }
  };

  if (armada) {
    // Escalera de escenario de 2,57 m de ancho: por tramo, dos vigas escalera y escalones de
    // plataforma perforada de acero 0,32 × 2,57. Baranda a cada lado: parante vertical en cada línea
    // y una diagonal Layher como pasamanos inclinado, a 1,00 m sobre la zanca.
    const pl = cat('plataformas', q => q.id === 'PL032_257');
    const v100 = cat('verticales', v => v.largo === 1);
    const B = ALTO_BARANDA_ESC;
    const ba = cat('barandillas', q => Math.abs(q.largo - MOD) < 0.01), rp = cat('rodapies', q => Math.abs(q.largo - MOD) < 0.01);
    let conDescanso = false;
    for (const A of escaleras) {
      const arm = escaleraArmada(h, A.descanso);
      if (arm.descanso) conDescanso = true;
      const m = marcoLado(f, A.lado), a = A.modulo - 1, u0 = a * MOD;
      const grupo = g('escalera', 'ES', `Escalera de escenario por ${NOMBRE_LADO[A.lado]}, módulo ${A.modulo}${arm.descanso ? ', con descanso' : ''}: ${fmt(MOD)} m de ancho, vigas escalera Layher y escalones de plataforma perforada`);
      apoyos({ m, a, dist: arm.dist, nivel: arm.nivel, travesano: { def: hoMod, categoria: 'horizontalO' }, grupo });
      for (const sg of arm.segs) {
        const k = sg.k, d0 = arm.dist[k - 1], d1 = arm.dist[k];
        const yArriba = arm.nivel(k - 1), yAbajo = arm.nivel(k);
        const dIni = m.sgn > 0 ? d0 : d1; // punta de menor coordenada
        if (sg.tipo === 'descanso') {
          // Descanso: plataformas perforadas 0,32 × 2,57 de línea a línea, y baranda doble con rodapié a los costados.
          const nPl = Math.round(MOD / pl.anchoPlat);
          for (let q = 0; q < nPl; q++) {
            const pos = m.w(r3(u0 + pl.anchoPlat * (q + 0.5)), dIni);
            add(pieza(pl, 'plataforma', { largo: MOD, anchoPlat: pl.anchoPlat, x: r3(pos.x), y: r3(yAbajo - 0.055), z: r3(pos.z), orientacion: m.out, descanso: true }), grupo);
          }
          for (const ii of [a, a + 1]) {
            const pos = m.w(ii * MOD, dIni);
            for (const y of [r3(yAbajo + 0.5), r3(yAbajo + 1.0)]) add(pieza(ba, 'barandilla', { largo: MOD, x: r3(pos.x), y, z: r3(pos.z), orientacion: m.out }), grupo);
            add(pieza(rp, 'rodapie', { largo: MOD, x: r3(pos.x), y: yAbajo, z: r3(pos.z), orientacion: m.out }), grupo);
          }
          continue;
        }
        const t = sg.t;
        // Zancas: arrancan abajo, en la línea k, y suben hacia el borde.
        for (const u of [r3(u0 + 0.06), r3(u0 + MOD - 0.06)]) {
          const pos = m.w(u, d1);
          add(pieza(t.def, 'zanca', { largo: t.largo, alto: t.sube, desnivel: t.sube, x: r3(pos.x), y: yAbajo, z: r3(pos.z), orientacion: m.out, flip: m.sgn > 0 }), grupo);
        }
        const p = t.def.peldanos;
        for (let st = 1; st <= p; st++) {
          const d = r3(d1 - t.largo * st / (p + 1)), y = r3(yAbajo + t.sube * st / (p + 1));
          const pos = m.w(u0, d);
          // La plataforma se dibuja apoyada 0,055 m sobre su nivel y tiene 0,06 m de espesor.
          add(pieza(pl, 'plataforma', { largo: MOD, anchoPlat: pl.anchoPlat, x: r3(pos.x), y: r3(y - 0.115), z: r3(pos.z), orientacion: m.al, peldano: true }), grupo);
        }
        // Pasamanos: diagonal a 1,00 m sobre la zanca en cada costado.
        const dB = cat('diagonales', q => Math.abs(q.ancho - t.largo) < 0.01 && Math.abs(q.alto - t.sube) < 0.01);
        if (!dB) { faltantes.push(`Diagonal ${fmt(t.largo)} × ${fmt(t.sube)} m (baranda de la escalera): no está en catálogo`); continue; }
        const yIni = r3((m.sgn > 0 ? yArriba : yAbajo) + B), yFin = r3((m.sgn > 0 ? yAbajo : yArriba) + B);
        for (const ii of [a, a + 1]) {
          const pos = m.w(ii * MOD, dIni);
          // Donde el costado es cara de una pared, la pared ya cierra: no va pasamanos.
          const enG = Math.abs(t.largo - MOD) < 1e-6 && Math.abs(dIni / MOD - Math.round(dIni / MOD)) < 1e-6;
          const cc = enG ? m.cell(ii, Math.round(dIni / MOD)) : null, cara = m.out === 'z' ? 'fz' : 'fx';
          if (cc && [...Array(MAX_PISOS).keys()].some(q => grilla.diag.has(`${cara},${cc[0]},${cc[1]},${q}`))) continue;
          if (m.out === 'z') add(pieza(dB, 'diagonalLateral', { ancho: t.largo, alto: t.sube, x: r3(pos.x), y: Math.min(yIni, yFin), z: r3(pos.z), invertida: yIni > yFin, baranda: true }), grupo);
          else add(pieza(dB, 'diagonal', { ancho: t.largo, alto: t.sube, x1: r3(pos.x), y1: yIni, x2: r3(pos.x + t.largo), y2: yFin, z: r3(pos.z), baranda: true }), grupo);
        }
      }
      // Parantes de baranda: las columnas de apoyo suben 1,00 m más; arriba, en el borde del piso,
      // un parante de 1,00 m donde no hay columna que siga para arriba.
      for (let k = 1; k <= arm.n; k++) for (const ii of [a, a + 1]) {
        const p = m.w(ii * MOD, arm.dist[k]), key = `${r3(p.x)},${r3(p.z)}`, c = colsAcceso.get(key);
        if (c && c.alto < r3(arm.nivel(k) + B)) c.alto = r3(arm.nivel(k) + B);
      }
      for (const ii of [a, a + 1]) {
        const [i, j] = m.cell(ii, 0);
        if (grilla.cols.has(`${i},${j}`)) continue;
        const ya = extra.some(q => q.categoria === 'vertical' && Math.abs(q.x - X(i)) < 1e-6 && Math.abs(q.z - Z(j)) < 1e-6 && Math.abs(q.y - h) < 1e-6);
        if (!ya) add(pieza(v100, 'vertical', { largo: 1, x: X(i), y: h, z: Z(j) }), grupo);
      }
    }
    avisos.push(`Escalera de escenario: ${armada.tramos.map(t => `viga escalera ${fmt(t.sube)} × ${fmt(t.largo)} (${t.def.peldanos} peldaños)`).join(' + ')} por acceso, escalones de plataforma perforada 0,32 × 2,57 y baranda con parante y diagonal a ${fmt(B)} m.`);
    if (armada.tramos.length > 1) avisos.push(conDescanso ? 'Escalera de escenario con descanso: 1 módulo de plataforma perforada entre tramos, con baranda doble y rodapié.' : 'Escalera de escenario de más de un tramo: va seguida, sin descanso (se puede elegir con descanso en cada escalera).');
  } else if (escaleras.length) {
    if (!esc) faltantes.push(`Escalera para piso de ${fmt(h)} m: no hay en catálogo (a confirmar cuál usa MYD). La baranda de ese borde se deja puesta.`);
    else {
      if (Math.abs(esc.alto - h) > 0.01) avisos.push(`Escalera de ${fmt(esc.alto)} m para un piso de ${fmt(h)} m: a confirmar.`);
      const grupoEsc = g('escalera', 'ES', 'Escaleras de acceso');
      for (const A of escaleras) {
        const m = marcoLado(f, A.lado);
        // La escalera arranca en el suelo a 'largo' del borde y sube hasta el piso en el borde.
        const pos = m.w((A.modulo - 1) * MOD + MOD / 2, esc.largo);
        add(pieza(esc, 'escalera', { largo: esc.largo, alto: esc.alto, desnivel: esc.alto, ancho: esc.ancho, anchoEscalera: esc.ancho, x: r3(pos.x), y: 0, z: r3(pos.z), orientacion: m.out, flip: m.sgn > 0 }), grupoEsc);
      }
      avisos.push('Piso bajo: va la escalera chica de catálogo (0,64 m de ancho). A confirmar.');
    }
  }
  const strRampa = new Set();
  for (const R of rampas) {
    const { m, a } = R;
    const grupoRampa = g('rampa', 'RA', `Rampa de acceso por ${NOMBRE_LADO[R.lado]}, módulo ${R.modulo}: ${fmt(MOD)} m de ancho, baja ${fmt(RAMPA_BAJA)} m cada ${fmt(MOD)} m`);
    const vpR = cat('vigasPuente', v => Math.abs(v.largo - MOD) < 0.01);
    apoyos({ m, a, dist: Array.from({ length: R.n + 1 }, (_, k) => r3(k * MOD)), nivel: k => r3(h - RAMPA_BAJA * k), travesano: { def: vpR, categoria: 'vigaPuente' }, grupo: grupoRampa });
    // Stringers especiales que copian la pendiente: de a 2 módulos desde el borde del piso;
    // si queda un módulo suelto, uno de 1 módulo; el tramo final hasta el suelo, a medida.
    // Hacia el frente o la izquierda la pieza arranca en la punta de afuera y sube (desnivel negativo).
    const pend = RAMPA_BAJA / MOD;
    const inclinada = (d0, largo, u) => {
      const dIni = m.sgn > 0 ? d0 : r3(d0 + largo);
      const pos = m.w(u, dIni);
      return { largo, desnivel: r3(m.sgn * largo * pend), x: r3(pos.x), y: r3(h - dIni * pend), z: r3(pos.z), orientacion: m.out };
    };
    const tramosStr = [];
    let k = 0;
    while (k < R.n) { const mm = R.n - k >= 2 ? 2 : 1; tramosStr.push({ d0: r3(MOD * k), largo: r3(mm * MOD), tipo: mm === 2 ? 'STRR514' : 'STRR257' }); k += mm; }
    if (R.cola > 0.01) tramosStr.push({ d0: r3(MOD * R.n), largo: R.cola, tipo: Math.abs(R.cola - MOD) < 0.01 ? 'STRR257' : null });
    const nStr = Math.max(2, Math.round(MOD / 0.60) + 1);
    const u0 = a * MOD;
    for (const t of tramosStr) {
      const real = Math.hypot(t.largo, t.largo * pend);
      const def = t.tipo ? cat('stringersRampa', s => s.id === t.tipo)
        : { id: `STRR-${Math.round(real * 100)}`, nombre: `Stringer de rampa tramo final (${fmt(real)} m)`, peso: Math.round(real * 4.45 * 10) / 10, ref: 'A confirmar', color: '#6b5b3a' };
      for (let si = 0; si < nStr; si++) {
        // Dos rampas en módulos vecinos comparten el stringer del borde del medio.
        const q = inclinada(t.d0, t.largo, r3(u0 + si * MOD / (nStr - 1))), ks = `${q.orientacion}|${q.x}|${q.y}|${q.z}|${q.largo}`;
        if (strRampa.has(ks)) continue;
        strRampa.add(ks);
        add(pieza(def, 'stringer', q), grupoRampa);
      }
    }
    // Fenólico sobre toda la rampa, con la misma pendiente (largo 2,44 a lo largo de la rampa).
    const fen = CATALOGO.fenolicos[0];
    const cos = MOD / Math.hypot(MOD, RAMPA_BAJA);
    const paso = r3(fen.largo * cos);
    for (let d = 0; d < R.recorrido - 0.01; d = r3(d + paso)) {
      const largo = r3(Math.min(paso, R.recorrido - d));
      for (let uu = u0; uu < u0 + MOD - 0.01; uu = r3(uu + fen.anchoPlat)) {
        const ancho = r3(Math.min(fen.anchoPlat, u0 + MOD - uu));
        // La placa va inclinada: su largo real es el de planta dividido por el coseno.
        add(piezaFenolico(fen, r3(largo / cos), ancho, inclinada(d, largo, r3(uu + ancho / 2))), grupoRampa);
      }
    }
    avisos.push(`Rampa por ${NOMBRE_LADO[R.lado]}, módulo ${R.modulo}: ${R.n} módulo${R.n === 1 ? '' : 's'} con apoyos y un tramo final de ${fmt(R.cola)} m apoyado en el suelo (${fmt(R.recorrido)} m en total, pendiente ${Math.round(pend * 100)} %). Stringers de rampa: largo y peso a confirmar; barandas de la rampa a confirmar.`);
  }
  for (const lista of hoAcceso.values()) {
    const vistas = new Set();
    for (const hz of lista) {
      const dentro = lista.some(o => o !== hz && o.ini <= hz.ini + 1e-6 && o.fin >= hz.fin - 1e-6 && (o.L > hz.L + 1e-6 || vistas.has(o)));
      if (dentro) continue;
      vistas.add(hz);
      add(pieza(hz.def, 'horizontalO', { largo: hz.L, x: hz.x, y: hz.y, z: hz.z, orientacion: hz.o }), hz.grupo);
    }
  }
  for (const d of diagAcceso.values()) {
    if (!d.dR) { faltantes.push(`Diagonal ${fmt(d.L)} × ${fmt(d.alto)} m (costado de un acceso): no está en catálogo`); continue; }
    if (d.o === 'z') add(pieza(d.dR, 'diagonalLateral', { ancho: d.L, alto: d.alto, x: d.x, y: ext, z: d.z, invertida: d.inv }), d.grupo);
    else add(pieza(d.dR, 'diagonal', { ancho: d.L, alto: d.alto, x1: d.x, y1: d.inv ? r3(ext + d.alto) : ext, x2: r3(d.x + d.L), y2: d.inv ? ext : r3(ext + d.alto), z: d.z }), d.grupo);
  }
  for (const c of colsAcceso.values()) {
    add(pieza(husillo, 'base', { largo: ext, x: c.x, y: 0, z: c.z }), c.grupo);
    add(pieza(collarin, 'collarin', { largo: collarin.largo, x: c.x, y: ext, z: c.z }), c.grupo);
    let y = ext;
    for (const l of tramos(r3(c.alto - ext))) { add(pieza(cat('verticales', v => v.largo === l), 'vertical', { largo: l, x: c.x, y, z: c.z }), c.grupo); y = r3(y + l); }
  }
  for (const t of revision.avisos) avisos.push(t);
  // Sin tope de módulos (MasAlto 31/12/2026): pasando los 12 m se avisa, porque Layout no calcula cargas.
  const ALTO_AVISO = 12.0;
  for (const [usa, pisos, que] of [[f.torre, f.pisosTorre, 'La torre de PA'], [f.paredes, f.pisosParedes, 'Las paredes'], [f.pantalla, f.pantallaPisos, 'La estructura para pantalla']]) {
    const alto = r3(pisos * PISO_TORRE);
    if (usa && alto > ALTO_AVISO + 1e-9) avisos.push(`${que} mide ${fmt(alto)} m: pasa los ${fmt(ALTO_AVISO)} m. Layout no calcula cargas: hace falta verificación estructural, lastre y arriostramiento.`);
  }
  if (reg.husiloId === 'HUS080') avisos.push(`Con piso de ${fmt(h)} m va el tornillón de 0,80 m extendido ${fmt(reg.extension)} m (límite: marca roja del tornillón).`);

  // Filas (líneas de parantes en Z) para el editor.
  // Las de la grilla se llaman A, B, C…; las que agregan los accesos fuera de ella (rampa o escalera
  // por el frente, con Z negativa, o líneas de la viga de 1,57) se nombran por su Z.
  const nFilas = Math.max(f.fondo + (f.paredes ? 2 : 1), ...rampas.filter(R => R.lado === 'fondo').map(R => f.fondo + R.n + 1));
  const filas = Array.from({ length: nFilas }, (_, k) => ({ id: String.fromCharCode(65 + k), nombre: String.fromCharCode(65 + k), z: Z(k) }));
  const zsExtra = [...new Set([...pisoFinal, ...extra].filter(p => p.categoria === 'vertical').map(p => r3(p.z)))]
    .filter(z => !filas.some(fl => Math.abs(fl.z - z) < 0.01)).sort((a, b) => a - b);
  for (const z of zsExtra) filas.push({ id: `Z${Math.round(z * 100)}`, nombre: z < 0 ? `Frente ${fmt(-z)}` : `Z ${fmt(z)}`, z });
  filas.sort((a, b) => a.z - b.z);

  // Donde hay viga puente no va horizontal en la misma roseta y dirección (MasAlto 30/12/2026):
  // vale también cuando una pared o la rampa ponen su horizontal a la altura de una viga.
  const kVP = p => `${p.orientacion}|${Math.round(p.x * 1000)}|${Math.round(p.y * 1000)}|${Math.round(p.z * 1000)}`;
  const conViga = new Set([...pisoFinal, ...extra].filter(p => p.categoria === 'vigaPuente').map(kVP));
  const piezas = [...pisoFinal, ...extra].filter(p => !(p.categoria === 'horizontalO' && conViga.has(kVP(p))));
  avisos.push('Piso con 4 tarimitas por módulo: ancho (≈0,30 m), alto y peso de la tarimita a confirmar.');
  return {
    piezas, filas, faltantes: [...new Set(faltantes)], avisos,
    nombre: `Escenario ${fmt(B)} × ${fmt(F)} m, piso ${fmt(h)} m`,
    regulacion: reg,
    rampas: rampas.map(({ tipo, lado, modulo, n, cola, recorrido }) => ({ tipo, lado, modulo, n, cola, recorrido })),
    rampa: rampas[0] ? { n: rampas[0].n, cola: rampas[0].cola, recorrido: rampas[0].recorrido } : null,
  };
}

