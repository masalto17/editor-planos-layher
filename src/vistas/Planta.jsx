import { useState, useRef, useEffect, useMemo, useCallback, memo } from 'react';
import { DRAG_UMBRAL_PX, ES_TIPO_VERTICAL, ES_TIPO_HORIZONTAL } from '../catalogo/constantes.js';
import { piezaBoundsXZ, roundTo } from '../modelo/operaciones.js';
import { elegirDiagonalPlanta } from '../catalogo/piezas.js';
import { Grilla, LineaBase, IndicadoresSnap, GuiasModulacion } from './Compartidos.jsx';
import CotasPlanta from './CotasPlanta.jsx';
import FlashColocacion from '../ui/FlashColocacion.jsx';
import PiezaTooltip from '../ui/PiezaTooltip.jsx';
import EntidadPlanta, { TrazoEnCurso, EtiquetasConjuntos } from './EntidadesPlanta.jsx';
import { PanelCapas, PanelPropiedades } from '../ui/PanelPredio.jsx';
import { esFestival, esTrazo, capaDe } from '../modelo/entidades.js';

// Escala de predio: 1,5 px/m permite ver ~600 m en una pantalla de notebook.
const ZOOM_MIN = 1.5, ZOOM_MAX = 220;
const TRAZOS = new Set(['area', 'recorrido', 'valladoRecorrido']);
const esHerramientaTrazo = h => TRAZOS.has(h?.categoria);
// Piezas de festival y trazos usan grilla simple: el snap a módulos Layher no aplica a un predio.
const usaGrillaPredio = h => esFestival(h) || esHerramientaTrazo(h);
const pasoGrilla = zoom => (zoom >= 10 ? 0.1 : zoom >= 3 ? 0.5 : 1);

// Extremos de una horizontal en X-Z, respetando su orientacion.
function extremosXZ(pieza) {
  const z = pieza.z ?? 0;
  if (pieza.orientacion === 'z') return { x1: pieza.x, z1: z, x2: pieza.x, z2: z + pieza.largo };
  return { x1: pieza.x, z1: z, x2: pieza.x + pieza.largo, z2: z };
}

const TECNICO_COLORS_PLANTA = {
  vertical: '#111', horizontalO: '#333', vigaPuente: '#222', horizontalU: '#333', horizontalUT14: '#222',
  plataforma: '#555', barandilla: '#444', rodapie: '#444', diagonal: '#333', diagonalPlanta: '#333',
  base: '#222', collarin: '#222', tacoMadera: '#333', vigaIPN: '#222', celosia: '#333', truss: '#333', cumbrera: '#444', techo: '#333',
  mensula: '#222', escalera: '#222', zanca: '#222', fenolico: '#444', stringer: '#333', tarimita: '#333',
  lineArray: '#333', pantallaLED: '#333', luz: '#333', apoyaTecho: '#222',
};

// ─── Helpers de dibujo para planta (estilo plano profesional) ───

// Doble línea paralela: desplaza perpendicular al eje de la pieza
function dobleLinea(pL, pR, sep, lineW, sc, dash) {
  const dx = pR.x - pL.x, dy = pR.y - pL.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len, ny = dx / len; // normal perpendicular
  const off = sep / 2;
  return <>
    <line x1={pL.x + nx * off} y1={pL.y + ny * off} x2={pR.x + nx * off} y2={pR.y + ny * off}
      stroke={sc} strokeWidth={lineW} strokeLinecap="butt" strokeDasharray={dash || 'none'} />
    <line x1={pL.x - nx * off} y1={pL.y - ny * off} x2={pR.x - nx * off} y2={pR.y - ny * off}
      stroke={sc} strokeWidth={lineW} strokeLinecap="butt" strokeDasharray={dash || 'none'} />
  </>;
}

// Achurado diagonal dentro de un rectángulo (para plataformas)
function achuradoDiagonal(px, py, w, h, sc, zoom) {
  if (zoom < 20 || w < 6 || h < 6) return null;
  const step = Math.max(5, zoom * 0.07);
  const lines = [];
  // Líneas 45° de esquina inferior-izq a esquina superior-der
  for (let d = -Math.max(w, h); d < Math.max(w, h) * 2; d += step) {
    const x1c = px + d, y1c = py;
    const x2c = px + d - h, y2c = py + h;
    // Clip al rectángulo
    const pts = clipLineToRect(x1c, y1c, x2c, y2c, px, py, px + w, py + h);
    if (pts) lines.push(
      <line key={d} x1={pts.x1} y1={pts.y1} x2={pts.x2} y2={pts.y2}
        stroke={sc} strokeWidth={Math.max(0.3, zoom * 0.004)} opacity="0.35" />
    );
  }
  return lines;
}

// Cohen-Sutherland line clipping simplificado
function clipLineToRect(x1, y1, x2, y2, xmin, ymin, xmax, ymax) {
  const INSIDE = 0, LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
  const code = (x, y) => {
    let c = INSIDE;
    if (x < xmin) c |= LEFT; else if (x > xmax) c |= RIGHT;
    if (y < ymin) c |= TOP; else if (y > ymax) c |= BOTTOM;
    return c;
  };
  let c1 = code(x1, y1), c2 = code(x2, y2);
  for (let i = 0; i < 10; i++) {
    if (!(c1 | c2)) return { x1, y1, x2, y2 };
    if (c1 & c2) return null;
    const c = c1 || c2;
    let x, y;
    if (c & BOTTOM) { x = x1 + (x2 - x1) * (ymax - y1) / (y2 - y1); y = ymax; }
    else if (c & TOP) { x = x1 + (x2 - x1) * (ymin - y1) / (y2 - y1); y = ymin; }
    else if (c & RIGHT) { y = y1 + (y2 - y1) * (xmax - x1) / (x2 - x1); x = xmax; }
    else { y = y1 + (y2 - y1) * (xmin - x1) / (x2 - x1); x = xmin; }
    if (c === c1) { x1 = x; y1 = y; c1 = code(x1, y1); }
    else { x2 = x; y2 = y; c2 = code(x2, y2); }
  }
  return null;
}

// Pieza de la capa memorizada: solo se vuelve a dibujar si cambia ella, el zoom o su selección.
const ItemPlanta = memo(function ItemPlanta({ pieza, worldToScreen, zoom, seleccionada, otraAltura, modoTecnico, bloqueada, handlersRef }) {
  return (
    <g style={bloqueada ? { pointerEvents: 'none' } : undefined}
      onMouseEnter={(e) => handlersRef.current.enter(e, pieza)}
      onMouseLeave={() => handlersRef.current.leave()}>
      <PiezaPlanta pieza={pieza} worldToScreen={worldToScreen} zoom={zoom} seleccionada={seleccionada}
        otraAltura={otraAltura} modoTecnico={modoTecnico} onMouseDown={(e) => handlersRef.current.down(e, pieza)} />
    </g>
  );
});

function PiezaPlanta({ pieza, worldToScreen, zoom, seleccionada, fantasma, otraAltura, onMouseDown, modoTecnico }) {
  if (esFestival(pieza) || esTrazo(pieza)) {
    return <EntidadPlanta pieza={pieza} worldToScreen={worldToScreen} zoom={zoom} seleccionada={seleccionada}
      fantasma={fantasma} onMouseDown={onMouseDown} modoTecnico={modoTecnico} />;
  }
  const op = fantasma ? 0.4 : otraAltura ? 0.18 : 1;
  const sc = seleccionada ? '#E30613' : (modoTecnico ? (TECNICO_COLORS_PLANTA[pieza.categoria] || '#333') : pieza.color);
  const cur = fantasma ? 'none' : 'pointer';
  const z = pieza.z ?? 0;

  // ── Vertical (parante) → cuadrado relleno con círculo interior (sección del tubo) ──
  if (pieza.categoria === 'vertical') {
    const p = worldToScreen(pieza.x, z);
    const s = Math.max(3.5, zoom * 0.06);  // media-lado del cuadrado
    const tubeR = s * 0.55;                 // radio del tubo interior
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={p.x - s - 3} y={p.y - s - 3} width={(s + 3) * 2} height={(s + 3) * 2}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Cuadrado exterior (sección roseta) */}
        <rect x={p.x - s} y={p.y - s} width={s * 2} height={s * 2}
          fill={sc} stroke="#000" strokeWidth={Math.max(0.5, zoom * 0.006)} />
        {/* Círculo interior (sección tubo hueco) */}
        <circle cx={p.x} cy={p.y} r={tubeR}
          fill="none" stroke="#fff" strokeWidth={Math.max(0.4, zoom * 0.005)} opacity="0.5" />
      </g>
    );
  }

  // ── Base regulable (husillo) → cuadrado con X (placa base vista desde arriba) ──
  if (pieza.categoria === 'base') {
    const p = worldToScreen(pieza.x, z);
    const s = Math.max(5, zoom * 0.08);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={p.x - s - 3} y={p.y - s - 3} width={(s + 3) * 2} height={(s + 3) * 2}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        <rect x={p.x - s} y={p.y - s} width={s * 2} height={s * 2}
          fill={sc} fillOpacity="0.6" stroke="#000" strokeWidth={Math.max(0.6, zoom * 0.007)} />
        {/* X diagonal (marca de placa base) */}
        <line x1={p.x - s * 0.7} y1={p.y - s * 0.7} x2={p.x + s * 0.7} y2={p.y + s * 0.7}
          stroke={sc} strokeWidth={Math.max(0.8, zoom * 0.01)} />
        <line x1={p.x + s * 0.7} y1={p.y - s * 0.7} x2={p.x - s * 0.7} y2={p.y + s * 0.7}
          stroke={sc} strokeWidth={Math.max(0.8, zoom * 0.01)} />
        {/* Agujeros esquinas */}
        {zoom > 30 && <>
          {[-0.6, 0.6].map(fx => [-0.6, 0.6].map(fy =>
            <circle key={`${fx}${fy}`} cx={p.x + s * fx} cy={p.y + s * fy} r={Math.max(0.6, zoom * 0.007)}
              fill="#000" opacity="0.25" />
          ))}
        </>}
      </g>
    );
  }

  // ── Collarín → anillo (círculo con hueco) ──
  if (pieza.categoria === 'collarin') {
    const p = worldToScreen(pieza.x, z);
    const r = Math.max(4, zoom * 0.065);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <circle cx={p.x} cy={p.y} r={r + 4} fill="none" stroke="#E30613" strokeWidth="2" />}
        <circle cx={p.x} cy={p.y} r={r}
          fill={sc} fillOpacity="0.5" stroke="#000" strokeWidth={Math.max(0.5, zoom * 0.006)} />
        <circle cx={p.x} cy={p.y} r={r * 0.45}
          fill="none" stroke="#000" strokeWidth={Math.max(0.4, zoom * 0.005)} opacity="0.4" />
      </g>
    );
  }

  // ── Plataforma → rectángulo con achurado diagonal (estilo plano profesional) ──
  if (pieza.categoria === 'plataforma') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pA = worldToScreen(x1, z1), pB = worldToScreen(x2, z2);
    const anchoW = pieza.anchoPlat || 0.32;
    const hor = pieza.orientacion !== 'z';
    const px = hor ? Math.min(pA.x, pB.x) : Math.min(pA.x, pB.x) - anchoW * zoom / 2;
    const py = hor ? Math.min(pA.y, pB.y) - anchoW * zoom / 2 : Math.min(pA.y, pB.y);
    const w = hor ? Math.abs(pB.x - pA.x) : anchoW * zoom;
    const h = hor ? anchoW * zoom : Math.abs(pB.y - pA.y);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={px - 3} y={py - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Relleno base */}
        <rect x={px} y={py} width={w} height={h}
          fill={sc} fillOpacity="0.15" stroke={sc} strokeWidth={Math.max(0.8, zoom * 0.01)} />
        {/* Achurado diagonal */}
        {achuradoDiagonal(px, py, w, h, sc, zoom)}
      </g>
    );
  }

  // ── Horizontales O (tubo) → doble línea (sección circular vista en planta) ──
  if (pieza.categoria === 'horizontalO') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(3, zoom * 0.04);      // separación entre líneas
    const lineW = Math.max(0.8, zoom * 0.012);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 8} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
      </g>
    );
  }

  // ── Viga Puente U → doble línea más gruesa (perfil U más ancho) ──
  if (pieza.categoria === 'vigaPuente') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(5, zoom * 0.06);
    const lineW = Math.max(1, zoom * 0.015);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 8} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
      </g>
    );
  }

  // ── Horizontal U → doble línea fina ──
  if (pieza.categoria === 'horizontalU') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(2.5, zoom * 0.035);
    const lineW = Math.max(0.6, zoom * 0.01);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 6} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
      </g>
    );
  }

  // ── Horizontal U T14 (reforzada) → doble línea más gruesa que HorizontalU ──
  if (pieza.categoria === 'horizontalUT14') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(3.5, zoom * 0.045);
    const lineW = Math.max(0.8, zoom * 0.013);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 6} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
        {/* Línea central fina (marca de refuerzo T14) */}
        <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke={sc} strokeWidth={Math.max(0.3, zoom * 0.004)} opacity="0.35" />
        {zoom > 35 && Math.hypot(pR.x - pL.x, pR.y - pL.y) > 20 && (
          <text x={(pL.x + pR.x) / 2} y={(pL.y + pR.y) / 2 - sep - 2}
            textAnchor="middle" fontSize={Math.max(6, zoom * 0.05)} fill={sc} fontFamily="monospace" opacity="0.5">T14</text>
        )}
      </g>
    );
  }

  // ── Taco de madera → cuadrado relleno (bloque visto desde arriba) ──
  if (pieza.categoria === 'tacoMadera') {
    const p = worldToScreen(pieza.x, z);
    const ancho = pieza.anchoTaco || pieza.largo || 0.20;
    const s = Math.max(4, ancho * zoom / 2);
    const sw = Math.max(0.5, zoom * 0.006);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={p.x - s - 3} y={p.y - s - 3} width={(s + 3) * 2} height={(s + 3) * 2}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Cuadrado de madera */}
        <rect x={p.x - s} y={p.y - s} width={s * 2} height={s * 2}
          fill={sc} fillOpacity="0.45" stroke={sc} strokeWidth={sw} />
        {/* Diagonales de veta */}
        {zoom > 25 && s > 4 && <>
          <line x1={p.x - s * 0.6} y1={p.y - s * 0.6} x2={p.x + s * 0.6} y2={p.y + s * 0.6}
            stroke={sc} strokeWidth={sw * 0.6} opacity="0.3" />
          <line x1={p.x + s * 0.6} y1={p.y - s * 0.6} x2={p.x - s * 0.6} y2={p.y + s * 0.6}
            stroke={sc} strokeWidth={sw * 0.6} opacity="0.3" />
        </>}
      </g>
    );
  }

  // ── Zanca de escalera → línea gruesa desde el arranque, en el sentido de subida (flip) ──
  if (pieza.categoria === 'zanca') {
    const dir = pieza.flip ? -1 : 1, l = (pieza.largo || 0) * dir;
    const pA = worldToScreen(pieza.x, z);
    const pB = pieza.orientacion === 'z' ? worldToScreen(pieza.x, z + l) : worldToScreen(pieza.x + l, z);
    const sw = Math.max(1.2, zoom * 0.03);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#E30613" strokeWidth={sw + 6} opacity="0.2" strokeLinecap="round" />}
        <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke={sc} strokeWidth={sw} strokeLinecap="round" />
      </g>
    );
  }

  // ── Stringer (caño 40×80) → rectángulo angosto (sección rectangular en planta) ──
  if (pieza.categoria === 'stringer' || pieza.categoria === 'tarimita') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    // Tarimita: se dibuja con su ancho real (≈0,30 m); stringer: caño angosto.
    const sep = pieza.categoria === 'tarimita' ? Math.max(2, zoom * (pieza.ancho ?? 0.30) / 2) : Math.max(2, zoom * 0.03);
    const lineW = Math.max(0.6, zoom * 0.01);
    const dx = pR.x - pL.x, dy = pR.y - pL.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * sep, ny = dx / len * sep;
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 6} opacity="0.2" strokeLinecap="round" />}
        <polygon
          points={`${pL.x + nx},${pL.y + ny} ${pR.x + nx},${pR.y + ny} ${pR.x - nx},${pR.y - ny} ${pL.x - nx},${pL.y - ny}`}
          fill={sc} fillOpacity="0.25" stroke={sc} strokeWidth={lineW} />
        {zoom > 30 && <text x={(pL.x + pR.x) / 2} y={(pL.y + pR.y) / 2}
          textAnchor="middle" dominantBaseline="central" fontSize={Math.max(6, zoom * 0.06)} fill={sc} fontWeight="bold" opacity="0.7">{pieza.categoria === 'tarimita' ? 'TAR' : 'STR'}</text>}
      </g>
    );
  }

  // ── Barandilla → doble línea punteada ──
  if (pieza.categoria === 'barandilla') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(2, zoom * 0.03);
    const lineW = Math.max(0.5, zoom * 0.008);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 6} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc, '6 3')}
      </g>
    );
  }

  // ── Viga IPN → doble línea gruesa (perfil I ancho) ──
  if (pieza.categoria === 'vigaIPN') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(5, zoom * 0.065);
    const lineW = Math.max(1.2, zoom * 0.018);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 8} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
        {/* Línea central alma (perfil I tiene alma visible) */}
        <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke={sc} strokeWidth={Math.max(0.4, zoom * 0.005)} opacity="0.4" />
      </g>
    );
  }

  // ── Celosía → doble línea con zigzag entre las dos líneas ──
  if (pieza.categoria === 'celosia') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(6, zoom * 0.07);
    const lineW = Math.max(0.8, zoom * 0.012);
    const dx = pR.x - pL.x, dy = pR.y - pL.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const off = sep / 2;
    // Zigzag
    const zigzag = [];
    if (zoom > 15) {
      const step = Math.max(8, zoom * 0.1);
      const segs = Math.max(2, Math.floor(len / step));
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cx = pL.x + dx * t, cy = pL.y + dy * t;
        const side = i % 2 === 0 ? 1 : -1;
        zigzag.push({ x: cx + nx * off * side, y: cy + ny * off * side });
      }
    }
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 8} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
        {zigzag.length > 1 && <polyline points={zigzag.map(p => `${p.x},${p.y}`).join(' ')}
          fill="none" stroke={sc} strokeWidth={Math.max(0.5, zoom * 0.007)} opacity="0.5" />}
      </g>
    );
  }

  // ── Truss iluminación → doble línea con zigzag (mismo render que celosía) ──
  if (pieza.categoria === 'truss') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const sep = Math.max(6, zoom * 0.07);
    const lineW = Math.max(0.8, zoom * 0.012);
    const dx = pR.x - pL.x, dy = pR.y - pL.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const off = sep / 2;
    const zigzag = [];
    if (zoom > 15) {
      const step = Math.max(8, zoom * 0.1);
      const segs = Math.max(2, Math.floor(len / step));
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cx = pL.x + dx * t, cy = pL.y + dy * t;
        const side = i % 2 === 0 ? 1 : -1;
        zigzag.push({ x: cx + nx * off * side, y: cy + ny * off * side });
      }
    }
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={sep + 8} opacity="0.2" strokeLinecap="round" />}
        {dobleLinea(pL, pR, sep, lineW, sc)}
        {zigzag.length > 1 && <polyline points={zigzag.map(p => `${p.x},${p.y}`).join(' ')}
          fill="none" stroke={sc} strokeWidth={Math.max(0.5, zoom * 0.007)} opacity="0.5" />}
      </g>
    );
  }

  // ── Cumbrera → triángulo isósceles en planta (vista desde arriba: base + pico) ──
  if (pieza.categoria === 'cumbrera') {
    const ANCHO_BASE = pieza.largo; // 2.20m
    // En planta la cumbrera se ve como un rectángulo angosto (la base) con línea central (cumbrera)
    // Profundidad en Z es el ancho del techo (~0.30m representativo)
    const PROF = 0.30;
    const pBL = worldToScreen(pieza.x, z - PROF / 2);
    const pBR = worldToScreen(pieza.x + ANCHO_BASE, z - PROF / 2);
    const pTL = worldToScreen(pieza.x, z + PROF / 2);
    const pTR = worldToScreen(pieza.x + ANCHO_BASE, z + PROF / 2);
    const pMidL = worldToScreen(pieza.x, z);
    const pMidR = worldToScreen(pieza.x + ANCHO_BASE, z);
    const sw = Math.max(0.8, zoom * 0.012);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={pBL.x - 3} y={Math.min(pBL.y, pTL.y) - 3}
          width={pBR.x - pBL.x + 6} height={Math.abs(pTL.y - pBL.y) + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Rectángulo exterior */}
        <rect x={pBL.x} y={Math.min(pBL.y, pTL.y)}
          width={pBR.x - pBL.x} height={Math.abs(pTL.y - pBL.y)}
          fill={sc} fillOpacity="0.12" stroke={sc} strokeWidth={sw} />
        {/* Línea central (cumbrera) */}
        <line x1={pMidL.x} y1={pMidL.y} x2={pMidR.x} y2={pMidR.y}
          stroke={sc} strokeWidth={sw * 1.5} strokeDasharray="4 2" />
        {/* Diagonales desde centro a esquinas (pendientes del techo) */}
        <line x1={pMidL.x} y1={pMidL.y} x2={pBL.x} y2={pBL.y} stroke={sc} strokeWidth={sw * 0.7} opacity="0.4" />
        <line x1={pMidL.x} y1={pMidL.y} x2={pTL.x} y2={pTL.y} stroke={sc} strokeWidth={sw * 0.7} opacity="0.4" />
        <line x1={pMidR.x} y1={pMidR.y} x2={pBR.x} y2={pBR.y} stroke={sc} strokeWidth={sw * 0.7} opacity="0.4" />
        <line x1={pMidR.x} y1={pMidR.y} x2={pTR.x} y2={pTR.y} stroke={sc} strokeWidth={sw * 0.7} opacity="0.4" />
        {/* Símbolo pico central */}
        {zoom > 30 && <text x={(pMidL.x + pMidR.x) / 2} y={pMidL.y - 4}
          fontSize={Math.max(7, zoom * 0.07)} fill={sc} textAnchor="middle" fontFamily="monospace" opacity="0.6">⛺</text>}
      </g>
    );
  }

  // ── Techo a 2 aguas → línea en ancho con marca central (cumbrera) ──
  if (pieza.categoria === 'techo') {
    // En planta: solo una línea horizontal (ancho) — NO profundidad
    const pL = worldToScreen(pieza.x, z);
    const pR = worldToScreen(pieza.x + pieza.largo, z);
    const pMid = worldToScreen(pieza.x + pieza.largo / 2, z);
    const sw = Math.max(1.5, zoom * 0.025);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={pL.x - 3} y={pL.y - 8} width={pR.x - pL.x + 6} height={16}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Línea principal (ancho total del techo) */}
        <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke={sc} strokeWidth={sw * 2} strokeLinecap="round" opacity={0.7} />
        {/* Marca central (posición de cumbrera) */}
        <line x1={pMid.x} y1={pMid.y - Math.max(4, zoom * 0.05)} x2={pMid.x} y2={pMid.y + Math.max(4, zoom * 0.05)}
          stroke={sc} strokeWidth={sw * 1.5} strokeLinecap="round" />
        {/* Nodos extremos */}
        <circle cx={pL.x} cy={pL.y} r={Math.max(2, zoom * 0.025)} fill={sc} />
        <circle cx={pR.x} cy={pR.y} r={Math.max(2, zoom * 0.025)} fill={sc} />
        <circle cx={pMid.x} cy={pMid.y} r={Math.max(2.5, zoom * 0.03)} fill={sc} stroke="#fff" strokeWidth="0.5" />
        {/* Etiqueta */}
        {zoom > 25 && <text x={pMid.x} y={pL.y - Math.max(6, zoom * 0.06)}
          fontSize={Math.max(7, zoom * 0.065)} fill={sc} textAnchor="middle" fontFamily="monospace" opacity="0.6">
          🏠 {pieza.largo.toFixed(2)}m
        </text>}
      </g>
    );
  }

  // ── Diagonal lateral (cara de fondo de torre) → línea en Z, punteada ──
  if (pieza.categoria === 'diagonalLateral') {
    const pA = worldToScreen(pieza.x, z), pB = worldToScreen(pieza.x, z + pieza.ancho);
    const sw = Math.max(1, zoom * 0.015);
    return (
      <g opacity={op * 0.7} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="transparent" strokeWidth={Math.max(8, sw * 4)} />
        {seleccionada && <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#E30613" strokeWidth={sw + 6} opacity="0.2" strokeLinecap="round" />}
        <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke={sc} strokeWidth={sw} strokeDasharray="4 3" strokeLinecap="round" />
      </g>
    );
  }

  // ── Diagonal alzado → línea X con rombo sutil + dimensiones reales ──
  if (pieza.categoria === 'diagonal') {
    const pA = worldToScreen(pieza.x1, z);
    const pB = worldToScreen(pieza.x2, z);
    const midX = (pA.x + pB.x) / 2, midY = (pA.y + pB.y) / 2;
    const s = Math.max(2.5, zoom * 0.03); // rombo más sutil
    const sw = Math.max(1, zoom * 0.015);
    // Calcular dimensiones reales del tramo de diagonal (ancho × alto)
    const ancho = Math.abs(pieza.x2 - pieza.x1);
    const alto = pieza.alto || pieza.alturaDiag || 0;
    const dimLabel = alto > 0 ? `${ancho.toFixed(2)}×${alto.toFixed(2)}m` : `${ancho.toFixed(2)}m`;
    return (
      <g opacity={op * 0.7} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y}
          stroke="#E30613" strokeWidth={sw + 6} opacity="0.2" strokeLinecap="round" />}
        {/* Línea entre posiciones X de los extremos */}
        <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y}
          stroke={sc} strokeWidth={sw} strokeDasharray="4 3" strokeLinecap="round" />
        {/* Rombo central sutil (marca de diagonal alzado) */}
        <rect x={midX - s} y={midY - s} width={s * 2} height={s * 2} fill={sc} fillOpacity="0.1"
          stroke={sc} strokeWidth={sw * 0.5} opacity="0.5" transform={`rotate(45 ${midX} ${midY})`} />
        {/* Puntos extremos */}
        <circle cx={pA.x} cy={pA.y} r={Math.max(1.5, zoom * 0.02)} fill={sc} />
        <circle cx={pB.x} cy={pB.y} r={Math.max(1.5, zoom * 0.02)} fill={sc} />
        {/* Etiqueta con dimensiones reales */}
        {zoom > 30 && <text x={midX} y={midY - s - 3} fontSize={Math.max(7, zoom * 0.06)}
          fill={sc} textAnchor="middle" fontFamily="monospace" opacity="0.6">{dimLabel}</text>}
      </g>
    );
  }

  // ── Rodapié → línea fina punteada ──
  if (pieza.categoria === 'rodapie') {
    const { x1, z1, x2, z2 } = extremosXZ(pieza);
    const pL = worldToScreen(x1, z1), pR = worldToScreen(x2, z2);
    const g = Math.max(1.5, zoom * 0.03);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke="#E30613" strokeWidth={g + 6} opacity="0.25" strokeLinecap="round" />}
        <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y}
          stroke={sc} strokeWidth={g} strokeLinecap="round" strokeDasharray="2 3" />
      </g>
    );
  }

  // ── Diagonal de planta → línea dash con puntos extremos ──
  if (pieza.categoria === 'diagonalPlanta') {
    const pA = worldToScreen(pieza.x1, pieza.z1), pB = worldToScreen(pieza.x2, pieza.z2);
    const g = Math.max(1.5, zoom * 0.035);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y}
          stroke="#E30613" strokeWidth={g + 6} opacity="0.25" strokeLinecap="round" />}
        <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y}
          stroke={sc} strokeWidth={g} strokeLinecap="round" strokeDasharray="6 2" />
        <circle cx={pA.x} cy={pA.y} r={Math.max(2, zoom * 0.03)} fill={sc} />
        <circle cx={pB.x} cy={pB.y} r={Math.max(2, zoom * 0.03)} fill={sc} />
      </g>
    );
  }

  // ── Ménsula (voladizo) → triángulo/flecha indicando dirección del voladizo ──
  // Soporta orientacion 'x' (brazo en X, triángulo perpendicular en Z)
  // y 'z' (brazo en Z, triángulo perpendicular en X).
  if (pieza.categoria === 'mensula') {
    const dir = pieza.flip ? -1 : 1;
    const ori = pieza.orientacion || 'x';
    const pBase = worldToScreen(pieza.x, z);
    const prof = Math.max(4, zoom * 0.06); // profundidad visual del triángulo
    const sw = Math.max(0.8, zoom * 0.012);

    let pTip, pWingA, pWingB;
    if (ori === 'z') {
      // Brazo se extiende en Z (vertical en pantalla), triángulo abre en X
      pTip = worldToScreen(pieza.x, z + pieza.largo * dir);
      pWingA = { x: pBase.x - prof, y: pBase.y };
      pWingB = { x: pBase.x + prof, y: pBase.y };
    } else {
      // Brazo se extiende en X (horizontal en pantalla), triángulo abre en Z
      pTip = worldToScreen(pieza.x + pieza.largo * dir, z);
      pWingA = { x: pBase.x, y: pBase.y - prof };
      pWingB = { x: pBase.x, y: pBase.y + prof };
    }

    const selX = Math.min(pBase.x, pTip.x, pWingA.x, pWingB.x);
    const selY = Math.min(pBase.y, pTip.y, pWingA.y, pWingB.y);
    const selW = Math.max(pBase.x, pTip.x, pWingA.x, pWingB.x) - selX;
    const selH = Math.max(pBase.y, pTip.y, pWingA.y, pWingB.y) - selY;

    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={selX - 3} y={selY - 3} width={selW + 6} height={selH + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Triángulo del voladizo */}
        <polygon points={`${pWingA.x},${pWingA.y} ${pWingB.x},${pWingB.y} ${pTip.x},${pTip.y}`}
          fill={sc} fillOpacity="0.15" stroke={sc} strokeWidth={sw} />
        {/* Línea central (eje del brazo) */}
        <line x1={pBase.x} y1={pBase.y} x2={pTip.x} y2={pTip.y}
          stroke={sc} strokeWidth={sw} strokeDasharray="4 2" />
        {/* Punto de conexión al vertical */}
        <circle cx={pBase.x} cy={pBase.y} r={Math.max(2, zoom * 0.025)} fill={sc} />
        {/* Etiqueta */}
        {zoom > 30 && <text x={(pBase.x + pTip.x) / 2}
          y={Math.min(pBase.y, pTip.y, pWingA.y, pWingB.y) - 3}
          fontSize={Math.max(6, zoom * 0.055)} fill={sc} textAnchor="middle" fontFamily="monospace" opacity="0.6">
          {pieza.largo}m
        </text>}
      </g>
    );
  }

  // ── Escalera → rectángulo con flecha de subida y peldaños transversales ──
  // Soporta orientacion 'x' (largo en X, ancho en Z) y 'z' (largo en Z, ancho en X).
  // flip controla la dirección de subida (invertida respecto al eje principal).
  if (pieza.categoria === 'escalera') {
    const eDir = pieza.flip ? -1 : 1;
    const anchoEsc = pieza.anchoEscalera || 0.64; // ancho real ~640mm
    const ori = pieza.orientacion || 'x';
    const sw = Math.max(0.8, zoom * 0.012);

    // Calcular esquinas del rectángulo en coordenadas mundo
    let pCornerA, pCornerB; // esquinas opuestas del rectángulo
    if (ori === 'z') {
      // Largo en Z, ancho en X
      pCornerA = worldToScreen(pieza.x - anchoEsc / 2, z);
      pCornerB = worldToScreen(pieza.x + anchoEsc / 2, z + pieza.largo * eDir);
    } else {
      // Largo en X, ancho en Z (default)
      pCornerA = worldToScreen(pieza.x, z - anchoEsc / 2);
      pCornerB = worldToScreen(pieza.x + pieza.largo * eDir, z + anchoEsc / 2);
    }

    const px = Math.min(pCornerA.x, pCornerB.x);
    const py = Math.min(pCornerA.y, pCornerB.y);
    const w = Math.abs(pCornerB.x - pCornerA.x);
    const h = Math.abs(pCornerB.y - pCornerA.y);

    // Peldaños transversales (perpendiculares al eje largo)
    const numPeld = 8;
    const peldanos = [];
    if (ori === 'z') {
      // Peldaños horizontales (perpendiculares a Z)
      for (let i = 1; i <= numPeld; i++) {
        const t = i / (numPeld + 1);
        const ly = py + h * t;
        peldanos.push(<line key={i} x1={px} y1={ly} x2={px + w} y2={ly}
          stroke={sc} strokeWidth={sw * 0.7} opacity="0.5" />);
      }
    } else {
      // Peldaños verticales (perpendiculares a X)
      for (let i = 1; i <= numPeld; i++) {
        const t = i / (numPeld + 1);
        const lx = px + w * t;
        peldanos.push(<line key={i} x1={lx} y1={py} x2={lx} y2={py + h}
          stroke={sc} strokeWidth={sw * 0.7} opacity="0.5" />);
      }
    }

    // Flecha de subida
    const arrowSize = Math.max(3, zoom * 0.035);
    let arrowLine, arrowHead;
    if (ori === 'z') {
      // Flecha apunta en Y (pantalla) = Z (mundo)
      const arrowMidX = px + w / 2;
      const arrowY = pieza.flip ? py + h * 0.15 : py + h * 0.85;
      const arrowTipY = pieza.flip ? arrowY - arrowSize * 1.5 : arrowY + arrowSize * 1.5;
      const lineStartY = pieza.flip ? py + h * 0.85 : py + h * 0.15;
      arrowLine = <line x1={arrowMidX} y1={lineStartY} x2={arrowMidX} y2={arrowY}
        stroke={sc} strokeWidth={sw * 1.2} />;
      arrowHead = <polygon points={`${arrowMidX - arrowSize},${arrowY} ${arrowMidX},${arrowTipY} ${arrowMidX + arrowSize},${arrowY}`}
        fill={sc} />;
    } else {
      // Flecha apunta en X (pantalla)
      const arrowMidY = py + h / 2;
      const arrowX = pieza.flip ? px + w * 0.15 : px + w * 0.85;
      const arrowTipX = pieza.flip ? arrowX - arrowSize * 1.5 : arrowX + arrowSize * 1.5;
      const lineStartX = pieza.flip ? px + w * 0.85 : px + w * 0.15;
      arrowLine = <line x1={lineStartX} y1={arrowMidY} x2={arrowX} y2={arrowMidY}
        stroke={sc} strokeWidth={sw * 1.2} />;
      arrowHead = <polygon points={`${arrowX},${arrowMidY - arrowSize} ${arrowTipX},${arrowMidY} ${arrowX},${arrowMidY + arrowSize}`}
        fill={sc} />;
    }

    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={px - 3} y={py - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Contorno del tramo */}
        <rect x={px} y={py} width={w} height={h}
          fill={sc} fillOpacity="0.1" stroke={sc} strokeWidth={sw} />
        {/* Peldaños */}
        {peldanos}
        {/* Línea central con flecha (dirección subida) */}
        {arrowLine}
        {arrowHead}
        {/* Etiqueta */}
        {zoom > 25 && <text x={px + w / 2} y={py - 3}
          fontSize={Math.max(7, zoom * 0.06)} fill={sc} textAnchor="middle" fontFamily="monospace" opacity="0.6">
          {pieza.largo}m
        </text>}
      </g>
    );
  }

  // ── Line Array → huella del cluster con punto de rigging y arco de cobertura ──
  if (pieza.categoria === 'lineArray') {
    const depth = 0.50;
    const pTL = worldToScreen(pieza.x, z - depth / 2);
    const pBR = worldToScreen(pieza.x + pieza.largo, z + depth / 2);
    const w = pBR.x - pTL.x;
    const h = pBR.y - pTL.y;
    const sw = Math.max(0.8, zoom * 0.012);
    const nCajas = pieza.cajas || 1;
    const esSub = pieza.tipoLA === 'subVolado' || pieza.tipoLA === 'subApilado';
    const esDelay = pieza.tipoLA === 'delay';
    const cx = pTL.x + w / 2, cy = pTL.y + h / 2;
    const crossS = Math.max(3, zoom * 0.04);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={pTL.x - 3} y={pTL.y - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Huella del cluster */}
        <rect x={pTL.x} y={pTL.y} width={w} height={h}
          fill={sc} fillOpacity={esSub ? 0.12 : 0.2} stroke={sc} strokeWidth={sw} />
        {/* Cruz central (punto de rigging) */}
        <line x1={cx - crossS} y1={cy} x2={cx + crossS} y2={cy} stroke={sc} strokeWidth={sw * 1.5} />
        <line x1={cx} y1={cy - crossS} x2={cx} y2={cy + crossS} stroke={sc} strokeWidth={sw * 1.5} />
        {/* Círculo de rigging (más visible) */}
        <circle cx={cx} cy={cy} r={Math.max(2.5, zoom * 0.03)} fill="none" stroke={sc} strokeWidth={sw} />
        {/* Arco de cobertura (solo tops, no subs) */}
        {!esSub && zoom > 30 && h > 6 && (
          <path d={`M ${pTL.x} ${cy} A ${w * 0.6} ${h * 1.2} 0 0 1 ${pTL.x + w} ${cy}`}
            fill="none" stroke={sc} strokeWidth={sw * 0.7} strokeDasharray="2 2" opacity="0.35" />
        )}
        {/* Etiqueta con tipo */}
        {zoom > 22 && w > 14 && (
          <text x={cx} y={pTL.y + h + Math.max(8, zoom * 0.07)}
            fontSize={Math.max(7, zoom * 0.055)} fill={sc} textAnchor="middle"
            fontFamily="monospace" fontWeight="bold" opacity="0.7">
            {esSub ? `SUB ×${nCajas}` : esDelay ? `DLY ×${nCajas}` : `LA ×${nCajas}`}
          </text>
        )}
      </g>
    );
  }

  // ── Pantalla LED → rectángulo con línea frontal + soportes ──
  if (pieza.categoria === 'pantallaLED') {
    const depth = 0.15;
    const pTL = worldToScreen(pieza.x, z - depth / 2);
    const pBR = worldToScreen(pieza.x + pieza.largo, z + depth / 2);
    const w = pBR.x - pTL.x;
    const h = pBR.y - pTL.y;
    const sw = Math.max(0.8, zoom * 0.012);
    const cx = pTL.x + w / 2;
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={pTL.x - 3} y={pTL.y - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Panel */}
        <rect x={pTL.x} y={pTL.y} width={w} height={h}
          fill={sc} fillOpacity="0.25" stroke={sc} strokeWidth={sw} />
        {/* Línea frontal (cara activa de la pantalla) */}
        <line x1={pTL.x} y1={pTL.y + h * 0.3} x2={pTL.x + w} y2={pTL.y + h * 0.3}
          stroke={sc} strokeWidth={sw * 2.5} opacity="0.5" />
        {/* Marcas de soporte superior (ménsulas) */}
        {zoom > 30 && w > 12 && <>
          <line x1={pTL.x + w * 0.2} y1={pTL.y - Math.max(2, zoom * 0.02)} x2={pTL.x + w * 0.2} y2={pTL.y}
            stroke={sc} strokeWidth={sw * 1.2} />
          <line x1={pTL.x + w * 0.8} y1={pTL.y - Math.max(2, zoom * 0.02)} x2={pTL.x + w * 0.8} y2={pTL.y}
            stroke={sc} strokeWidth={sw * 1.2} />
        </>}
        {/* Etiqueta */}
        {zoom > 22 && w > 14 && (
          <text x={cx} y={pTL.y + h + Math.max(8, zoom * 0.07)}
            fontSize={Math.max(7, zoom * 0.055)} fill={sc} textAnchor="middle"
            fontFamily="monospace" fontWeight="bold" opacity="0.7">
            LED {pieza.largo}×{(pieza.alto || pieza.largo * 0.55).toFixed(1)}
          </text>
        )}
      </g>
    );
  }

  // ── Luz → fixtures de iluminación (proporcionales al mundo real) ──
  if (pieza.categoria === 'luz') {
    const pC = worldToScreen(pieza.x + pieza.largo / 2, z);
    const pL2 = worldToScreen(pieza.x, z);
    const pR2 = worldToScreen(pieza.x + pieza.largo, z);
    const fixtureW = Math.max(4, pR2.x - pL2.x);
    const tipoLuz = pieza.tipoLuz || 'movingHead';
    const esBarra = tipoLuz === 'barra';
    const esBlinder = tipoLuz === 'blinder';
    const sw = Math.max(0.6, zoom * 0.008);

    if (esBarra) {
      // Barra LED: rectángulo alargado
      const barH = Math.max(3, zoom * 0.08);
      return (
        <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
          {seleccionada && <rect x={pL2.x - 3} y={pC.y - barH / 2 - 3} width={fixtureW + 6} height={barH + 6}
            fill="none" stroke="#E30613" strokeWidth="2" />}
          <rect x={pL2.x} y={pC.y - barH / 2} width={fixtureW} height={barH}
            fill={sc} fillOpacity="0.35" stroke={sc} strokeWidth={sw} rx="1" />
          {/* LEDs indicativos */}
          {zoom > 35 && fixtureW > 20 && Array.from({ length: Math.min(8, Math.round(fixtureW / 6)) }, (_, i, a) => (
            <circle key={i} cx={pL2.x + fixtureW * (i + 0.5) / Math.min(8, Math.round(fixtureW / 6))}
              cy={pC.y} r={Math.max(0.8, barH * 0.15)} fill={sc} opacity="0.5" />
          ))}
          {zoom > 25 && fixtureW > 12 && (
            <text x={pC.x} y={pC.y + barH / 2 + Math.max(7, zoom * 0.06)}
              fontSize={Math.max(6, zoom * 0.05)} fill={sc} textAnchor="middle"
              fontFamily="monospace" fontWeight="bold" opacity="0.6">BAR</text>
          )}
        </g>
      );
    }

    if (esBlinder) {
      // Blinder: rectángulo con divisiones de celdas
      const bH = Math.max(4, zoom * 0.12);
      const nCells = pieza.largo >= 0.5 ? 4 : 2;
      return (
        <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
          {seleccionada && <rect x={pL2.x - 3} y={pC.y - bH / 2 - 3} width={fixtureW + 6} height={bH + 6}
            fill="none" stroke="#E30613" strokeWidth="2" />}
          <rect x={pL2.x} y={pC.y - bH / 2} width={fixtureW} height={bH}
            fill={sc} fillOpacity="0.3" stroke={sc} strokeWidth={sw} />
          {Array.from({ length: nCells - 1 }, (_, i) => (
            <line key={i} x1={pL2.x + fixtureW * (i + 1) / nCells} y1={pC.y - bH / 2}
              x2={pL2.x + fixtureW * (i + 1) / nCells} y2={pC.y + bH / 2}
              stroke={sc} strokeWidth={sw * 0.7} opacity="0.5" />
          ))}
          {zoom > 25 && fixtureW > 12 && (
            <text x={pC.x} y={pC.y + bH / 2 + Math.max(7, zoom * 0.06)}
              fontSize={Math.max(6, zoom * 0.05)} fill={sc} textAnchor="middle"
              fontFamily="monospace" fontWeight="bold" opacity="0.6">BLD</text>
          )}
        </g>
      );
    }

    // Fixtures puntuales: moving head, wash, beam, par, fresnel, etc.
    // Radio proporcional al fixture real
    const r = Math.max(3, fixtureW / 2);
    const esMoving = ['movingHead', 'wash', 'beam', 'spot'].includes(tipoLuz);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <circle cx={pC.x} cy={pC.y} r={r + 4} fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Cuerpo del fixture */}
        <circle cx={pC.x} cy={pC.y} r={r}
          fill={sc} fillOpacity="0.25" stroke={sc} strokeWidth={sw} />
        {/* Moving heads: yugo como línea diametral */}
        {esMoving && r > 3 && <>
          <line x1={pC.x - r * 0.8} y1={pC.y} x2={pC.x + r * 0.8} y2={pC.y}
            stroke={sc} strokeWidth={sw * 1.5} opacity="0.5" />
          <circle cx={pC.x} cy={pC.y} r={r * 0.5} fill={sc} fillOpacity="0.4" stroke="none" />
        </>}
        {/* Fixtures simples: punto central */}
        {!esMoving && <circle cx={pC.x} cy={pC.y} r={r * 0.3} fill={sc} opacity="0.5" />}
        {/* Etiqueta con tipo */}
        {zoom > 30 && (
          <text x={pC.x} y={pC.y + r + Math.max(7, zoom * 0.06)}
            fontSize={Math.max(6, zoom * 0.05)} fill={sc} textAnchor="middle"
            fontFamily="monospace" fontWeight="bold" opacity="0.6">
            {tipoLuz === 'hazer' ? 'HAZ' : tipoLuz === 'laser' ? 'LSR' : tipoLuz === 'wash' ? 'W'
              : tipoLuz === 'beam' ? 'B' : tipoLuz === 'par' ? 'P' : tipoLuz === 'fresnel' ? 'F'
              : tipoLuz === 'profile' ? 'PR' : tipoLuz === 'strobe' ? 'ST' : tipoLuz === 'followSpot' ? 'FS' : 'MH'}
          </text>
        )}
      </g>
    );
  }

  // ── Fenólico → rectángulo marrón con achurado y texto "FEN" ──
  if (pieza.categoria === 'fenolico') {
    const anchoFen = pieza.anchoPlat || 1.22;
    const hor = pieza.orientacion !== 'z';
    let px, py, w, h;
    if (hor) {
      const pL = worldToScreen(pieza.x, z - anchoFen / 2);
      const pR = worldToScreen(pieza.x + pieza.largo, z + anchoFen / 2);
      px = pL.x; py = Math.min(pL.y, pR.y);
      w = pR.x - pL.x; h = Math.abs(pR.y - pL.y);
    } else {
      const pL = worldToScreen(pieza.x - anchoFen / 2, z);
      const pR = worldToScreen(pieza.x + anchoFen / 2, z + pieza.largo);
      px = Math.min(pL.x, pR.x); py = Math.min(pL.y, pR.y);
      w = Math.abs(pR.x - pL.x); h = Math.abs(pR.y - pL.y);
    }
    const sw = Math.max(0.6, zoom * 0.008);
    const fenColor = modoTecnico ? sc : '#5D3A1A';
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={px - 3} y={py - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Panel fenólico */}
        <rect x={px} y={py} width={w} height={h}
          fill={fenColor} fillOpacity="0.18" stroke={fenColor} strokeWidth={sw} />
        {/* Achurado diagonal (textura madera) */}
        {achuradoDiagonal(px, py, w, h, fenColor, zoom)}
        {/* Diagonales X (marca de panel) */}
        <line x1={px} y1={py} x2={px + w} y2={py + h}
          stroke={fenColor} strokeWidth={sw * 0.7} opacity="0.25" />
        <line x1={px + w} y1={py} x2={px} y2={py + h}
          stroke={fenColor} strokeWidth={sw * 0.7} opacity="0.25" />
        {/* Texto FEN */}
        {w > 20 && h > 10 && <text x={px + w / 2} y={py + h / 2 + 3}
          fontSize={Math.max(6, Math.min(h * 0.5, zoom * 0.06))} fill={fenColor} textAnchor="middle"
          fontFamily="monospace" fontWeight="bold" opacity="0.45">FEN</text>}
      </g>
    );
  }

  // ── ApoyaTecho → cuadrado con triángulo interior (soporte celosía/cubierta) ──
  if (pieza.categoria === 'apoyaTecho') {
    const p = worldToScreen(pieza.x, z);
    const s = Math.max(4.5, zoom * 0.065);
    const sw = Math.max(0.6, zoom * 0.008);
    return (
      <g opacity={op} onMouseDown={onMouseDown} style={{ cursor: cur }}>
        {seleccionada && <rect x={p.x - s - 3} y={p.y - s - 3} width={(s + 3) * 2} height={(s + 3) * 2}
          fill="none" stroke="#E30613" strokeWidth="2" />}
        {/* Cuadrado exterior */}
        <rect x={p.x - s} y={p.y - s} width={s * 2} height={s * 2}
          fill={sc} fillOpacity="0.15" stroke={sc} strokeWidth={sw} />
        {/* Triángulo interior (marca de soporte de techo) */}
        <polygon points={`${p.x},${p.y - s * 0.7} ${p.x - s * 0.6},${p.y + s * 0.5} ${p.x + s * 0.6},${p.y + s * 0.5}`}
          fill={sc} fillOpacity="0.2" stroke={sc} strokeWidth={sw * 0.8} />
        {/* Punto central */}
        <circle cx={p.x} cy={p.y} r={Math.max(1, zoom * 0.012)} fill={sc} opacity="0.6" />
        {/* Etiqueta */}
        {zoom > 35 && <text x={p.x} y={p.y + s + Math.max(7, zoom * 0.06)}
          fontSize={Math.max(5, zoom * 0.045)} fill={sc} textAnchor="middle"
          fontFamily="monospace" opacity="0.5">AT</text>}
      </g>
    );
  }

  return null;
}

// Vista de planta: plano X (horizontal) - Z (profundidad/fila). Comparte piezas, selección
// e historial con el Alzado — es el mismo modelo de datos visto desde arriba.
export default function Planta({ modelo, mostrarGrilla, mostrarCotas, modoTecnico, svgRefCb, fitTrigger, onStatusUpdate }) {
  const {
    piezas, herramientaActiva, piezasSeleccionadas, setPiezasSeleccionadas,
    clipboard, orientacionActiva, filas, alturaY,
    diagonalPlantaOrigen, setDiagonalPlantaOrigen,
    colocarPiezaPlanta, colocarDiagonalPlanta, calcularSnapPlanta, moverPiezasZ, commitPiezasActuales, pegar,
    capas, toggleCapa, rotacionActiva, colocarFestival, colocarArea, colocarRecorrido, colocarValladoRecorrido, colocarTorre, colocarEstructura, actualizarPiezas,
  } = modelo;

  // Capas: las ocultas no se dibujan; las bloqueadas se ven pero no se seleccionan ni se mueven.
  const piezasVisibles = useMemo(() => piezas.filter(p => capas[capaDe(p)]?.visible !== false), [piezas, capas]);
  // Conjuntos (torres) visibles con su caja en planta, para rotularlos.
  const conjuntos = useMemo(() => {
    const m = new Map();
    for (const p of piezasVisibles) {
      if (!p.grupo) continue;
      const b = piezaBoundsXZ(p);
      const g = m.get(p.grupo.id) ?? { ...p.grupo, ids: [], xMin: Infinity, xMax: -Infinity, zMin: Infinity, zMax: -Infinity };
      g.ids.push(p.id);
      g.xMin = Math.min(g.xMin, b.xMin); g.xMax = Math.max(g.xMax, b.xMax); g.zMin = Math.min(g.zMin, b.zMin); g.zMax = Math.max(g.zMax, b.zMax);
      m.set(p.grupo.id, g);
    }
    return [...m.values()];
  }, [piezasVisibles]);
  const esBloqueada = useCallback(p => !!capas[capaDe(p)]?.bloqueada, [capas]);
  // El trazo en curso pertenece a una herramienta: al cambiarla, queda descartado sin esperar un efecto.
  const claveTrazo = esHerramientaTrazo(herramientaActiva) ? `${herramientaActiva.id}:${herramientaActiva.uso ?? herramientaActiva.defId ?? ''}` : null;
  const [trazoGuardado, setTrazoGuardado] = useState({ clave: null, puntos: [] });
  const trazo = trazoGuardado.clave === claveTrazo ? trazoGuardado.puntos : [];
  const setTrazo = useCallback(fn => setTrazoGuardado(t => {
    const actual = t.clave === claveTrazo ? t.puntos : [];
    return { clave: claveTrazo, puntos: typeof fn === 'function' ? fn(actual) : fn };
  }), [claveTrazo]);
  const [informe, setInforme] = useState(null);

  const [arrastrando, setArrastrando] = useState(null);
  const [seleccionRect, setSeleccionRect] = useState(null);
  const [seleccionInicio, setSeleccionInicio] = useState(null);
  const [zoom, setZoom] = useState(60);
  const [pan, setPan] = useState({ x: 1, y: -1 });
  const [mousePos, setMousePos] = useState({ x: 0, z: 0 });
  const [mouseEnCanvas, setMouseEnCanvas] = useState(false);
  const [panneando, setPanneando] = useState(false);
  const [panInicio, setPanInicio] = useState(null);
  const [hoverPieza, setHoverPieza] = useState(null);
  const svgRef = useRef(null);
  const [dimCanvas, setDimCanvas] = useState({ w: 1000, h: 600 });
  const spaceHeld = useRef(false);
  const stateRef = useRef({});
  stateRef.current = { mousePos, clipboard, _zoom: zoom, _pan: pan, _dimCanvas: dimCanvas, trazo, herramientaActiva };

  // Cierra el trazo en curso. Dobles clics agregan puntos repetidos: se descartan acá.
  const terminarTrazo = useCallback(() => {
    const h = stateRef.current.herramientaActiva;
    const pts = stateRef.current.trazo.filter((q, i, a) => i === 0 || Math.hypot(q.x - a[i - 1].x, q.z - a[i - 1].z) > 1e-3);
    setTrazo([]);
    if (!esHerramientaTrazo(h)) return;
    try {
      const minimo = h.categoria === 'area' ? 3 : 2;
      if (pts.length < minimo) { setInforme({ error: `${h.nombre}: hacen falta al menos ${minimo} puntos (marcaste ${pts.length}).` }); return; }
      if (h.categoria === 'area') colocarArea(pts, h.uso);
      else if (h.categoria === 'recorrido') colocarRecorrido(pts, h.uso);
      else setInforme(colocarValladoRecorrido(pts, h.defId));
    } catch (err) { setInforme({ error: err.message }); }
  }, [colocarArea, colocarRecorrido, colocarValladoRecorrido, setTrazo]);

  // Reportar estado al padre (StatusBar)
  useEffect(() => {
    onStatusUpdate?.({ mousePos, zoom });
  }, [mousePos.x, mousePos.z, mousePos.snapRoseta, mousePos.snapModulo, zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const act = () => { if (svgRef.current) { const r = svgRef.current.getBoundingClientRect(); setDimCanvas({ w: r.width, h: r.height }); } };
    act(); window.addEventListener('resize', act); return () => window.removeEventListener('resize', act);
  }, []);

  useEffect(() => { if (svgRefCb) svgRefCb(svgRef.current); return () => { if (svgRefCb) svgRefCb(null); }; }, [svgRefCb]);

  // Zoom-to-fit: encuadrar todas las piezas
  useEffect(() => {
    if (!fitTrigger || !piezas.length) return;
    const bounds = piezas.reduce((acc, p) => {
      const b = piezaBoundsXZ(p);
      return { xMin: Math.min(acc.xMin, b.xMin), xMax: Math.max(acc.xMax, b.xMax), zMin: Math.min(acc.zMin, b.zMin), zMax: Math.max(acc.zMax, b.zMax) };
    }, { xMin: Infinity, xMax: -Infinity, zMin: Infinity, zMax: -Infinity });
    const pad = 1;
    const wW = (bounds.xMax - bounds.xMin) + pad * 2;
    const wH = (bounds.zMax - bounds.zMin) + pad * 2;
    if (wW <= 0 || wH <= 0) return;
    const nz = Math.min(dimCanvas.w / wW, dimCanvas.h / wH, 200);
    const cx = (bounds.xMin + bounds.xMax) / 2;
    const cz = (bounds.zMin + bounds.zMax) / 2;
    setZoom(Math.max(ZOOM_MIN, nz));
    setPan({ x: cx - dimCanvas.w / (2 * nz), y: cz - dimCanvas.h / (2 * nz) });
  }, [fitTrigger]);

  // Nota: sin flip vertical (la profundidad Z no tiene "gravedad") — Z crece hacia abajo en pantalla.
  const worldToScreen = useCallback((wx, wz) => ({ x: (wx - pan.x) * zoom, y: (wz - pan.y) * zoom }), [pan, zoom]);
  // Capa de piezas: se dibuja sin el pan y se desplaza con un transform, así desplazar el plano
  // no vuelve a dibujar las piezas (clave con miles de instancias).
  const worldToCapa = useCallback((wx, wz) => ({ x: wx * zoom, y: wz * zoom }), [zoom]);
  const screenToWorld = useCallback((sx, sy) => ({ x: sx / zoom + pan.x, z: sy / zoom + pan.y }), [pan, zoom]);
  const snapPara = (h, wx, wz, excluir) => {
    if (!usaGrillaPredio(h)) return calcularSnapPlanta(wx, wz, excluir);
    const paso = pasoGrilla(zoom);
    return { x: roundTo(wx, paso), z: roundTo(wz, paso), snapX: false, snapZ: false };
  };
  // Posición ajustada del propio evento: no depende del último mousemove.
  const puntoEvento = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const w = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    return snapPara(herramientaActiva, w.x, w.z);
  };

  useEffect(() => {
    const kd = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const ctrl = e.ctrlKey || e.metaKey;
      const PAN_STEP = 0.5;
      if (e.key === ' ' && !ctrl) { e.preventDefault(); spaceHeld.current = true; return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setPan(p => ({ ...p, x: p.x - PAN_STEP })); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); setPan(p => ({ ...p, x: p.x + PAN_STEP })); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setPan(p => ({ ...p, y: p.y - PAN_STEP })); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setPan(p => ({ ...p, y: p.y + PAN_STEP })); return; }
      if (ctrl && e.key.toLowerCase() === 'v') { e.preventDefault(); pegar({ x: stateRef.current.mousePos.x, z: stateRef.current.mousePos.z }, 'planta'); }
      if (stateRef.current.trazo.length) {
        if (e.key === 'Enter') { e.preventDefault(); terminarTrazo(); }
        else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); setTrazo(t => t.slice(0, -1)); }
      }
    };
    const ku = (e) => { if (e.key === ' ') spaceHeld.current = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [pegar, terminarTrazo, setTrazo]);

  const onMouseMove = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    if (panneando && panInicio) {
      setPan({ x: panInicio.panX - (sx - panInicio.sx) / zoom, y: panInicio.panY - (sy - panInicio.sy) / zoom }); return;
    }
    if (arrastrando) {
      const distPx = Math.hypot(sx - arrastrando.mouseIniPx.x, sy - arrastrando.mouseIniPx.y);
      if (distPx < DRAG_UMBRAL_PX && !arrastrando.moved) return;
      const w = screenToWorld(sx, sy);
      const posI = arrastrando.snapshotPosiciones[arrastrando.piezaAnclaId];
      const posIX = (arrastrando.categoriaAncla === 'diagonal' || arrastrando.categoriaAncla === 'diagonalPlanta') ? posI.x1 : posI.x;
      const posIZ = arrastrando.categoriaAncla === 'diagonalPlanta' ? posI.z1 : (posI.z ?? 0);
      const ancla = piezas.find(p => p.id === arrastrando.piezaAnclaId);
      const snapped = snapPara(esFestival(ancla) || esTrazo(ancla) ? { categoria: 'festival' } : null, w.x - arrastrando.offsetX, w.z - arrastrando.offsetZ, arrastrando.idsAMover);
      const dX = snapped.x - posIX, dZ = snapped.z - posIZ;
      moverPiezasZ(arrastrando.idsAMover, arrastrando.snapshotPosiciones, dX, dZ);
      setArrastrando(a => ({ ...a, moved: true })); return;
    }
    if (seleccionInicio) {
      if (Math.hypot(sx - seleccionInicio.sx, sy - seleccionInicio.sy) > 3) {
        const w = screenToWorld(sx, sy);
        setSeleccionRect({ x1: seleccionInicio.wx, z1: seleccionInicio.wz, x2: w.x, z2: w.z });
      }
    }
    const world = screenToWorld(sx, sy);
    setMousePos(snapPara(herramientaActiva, world.x, world.z));
  };
  const onMouseEnter = () => setMouseEnCanvas(true);
  const onMouseLeave = () => { setMouseEnCanvas(false); setPanneando(false); if (arrastrando?.moved) commitPiezasActuales(); setArrastrando(null); setSeleccionInicio(null); setSeleccionRect(null); };

  const onMouseDown = (e) => {
    if (e.button === 1 || (e.button === 0 && (e.altKey || spaceHeld.current))) {
      e.preventDefault(); const rect = svgRef.current.getBoundingClientRect();
      setPanneando(true); setPanInicio({ sx: e.clientX - rect.left, sy: e.clientY - rect.top, panX: pan.x, panY: pan.y }); return;
    }
    if (e.button !== 0) return;
    if (herramientaActiva) {
      const pos = puntoEvento(e);
      setMousePos(pos);
      if (herramientaActiva.categoria === 'diagonal') return; // diagonales de alzado solo desde el Alzado
      if (herramientaActiva.categoria === 'diagonalPlanta') {
        if (!diagonalPlantaOrigen) setDiagonalPlantaOrigen({ x: pos.x, z: pos.z });
        else { colocarDiagonalPlanta(diagonalPlantaOrigen, { x: pos.x, z: pos.z }); setDiagonalPlantaOrigen(null); }
        return;
      }
      if (esFestival(herramientaActiva)) { colocarFestival(herramientaActiva, pos.x, 0, pos.z); return; }
      if (herramientaActiva.categoria === 'torre') { setInforme({ torre: colocarTorre(herramientaActiva, pos.x, pos.z) }); return; }
      if (herramientaActiva.categoria === 'andamio' || herramientaActiva.categoria === 'escenario') { setInforme({ estructura: colocarEstructura(herramientaActiva, pos.x, pos.z) }); return; }
      if (esHerramientaTrazo(herramientaActiva)) { setTrazo(t => [...t, { x: pos.x, z: pos.z }]); return; }
      colocarPiezaPlanta(herramientaActiva, pos.x, pos.z);
      return;
    }
    const rect = svgRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const w = screenToWorld(sx, sy);
    setSeleccionInicio({ sx, sy, wx: w.x, wz: w.z, shift: e.shiftKey });
  };

  const onMouseUp = () => {
    setPanneando(false);
    if (arrastrando) { if (arrastrando.moved) commitPiezasActuales(); setArrastrando(null); }
    if (seleccionInicio) {
      if (seleccionRect) {
        const xMin = Math.min(seleccionRect.x1, seleccionRect.x2), xMax = Math.max(seleccionRect.x1, seleccionRect.x2);
        const zMin = Math.min(seleccionRect.z1, seleccionRect.z2), zMax = Math.max(seleccionRect.z1, seleccionRect.z2);
        const ns = piezasVisibles.filter(p => !esBloqueada(p)).filter(p => { const b = piezaBoundsXZ(p); return !(b.xMax < xMin || b.xMin > xMax || b.zMax < zMin || b.zMin > zMax); }).map(p => p.id);
        setPiezasSeleccionadas(seleccionInicio.shift ? prev => [...new Set([...prev, ...ns])] : ns);
      } else if (!seleccionInicio.shift) setPiezasSeleccionadas([]);
      setSeleccionInicio(null); setSeleccionRect(null);
    }
  };

  // Wheel con { passive: false } para evitar warnings de preventDefault
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const handler = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      const sw = stateRef.current;
      const z = sw._zoom ?? 60, p = sw._pan ?? { x: 1, y: -1 };
      const s2w = (sx2, sy2) => ({ x: sx2 / z + p.x, z: sy2 / z + p.y });
      if (e.ctrlKey || e.metaKey) {
        const wa = s2w(sx, sy); const f = e.deltaY < 0 ? 1.08 : 0.93;
        const nz = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z * f)); setZoom(nz);
        setPan({ x: wa.x - sx / nz, y: wa.z - sy / nz }); return;
      }
      if (Math.abs(e.deltaX) > 0 || !e.shiftKey) {
        setPan(pp => ({ x: pp.x + e.deltaX / z, y: pp.y + e.deltaY / z }));
      } else {
        const wa = s2w(sx, sy); const nz = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z * (e.deltaY < 0 ? 1.15 : 0.87)));
        setZoom(nz); setPan({ x: wa.x - sx / nz, y: wa.z - sy / nz });
      }
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  // Handlers estables para la capa de piezas memorizada: leen el estado vigente por ref.
  const handlersRef = useRef({});
  handlersRef.current.down = (e, p) => onMouseDownPieza(e, p);
  handlersRef.current.leave = () => setHoverPieza(null);
  handlersRef.current.enter = (e, p) => { if (!arrastrando && !herramientaActiva) setHoverPieza({ pieza: p, screenX: e.clientX, screenY: e.clientY }); };
  const seleccionSet = useMemo(() => new Set(piezasSeleccionadas), [piezasSeleccionadas]);
  const capaPiezas = useMemo(() => (
    <>
      {piezasVisibles.map(p => (
        <ItemPlanta key={p.id} pieza={p} worldToScreen={worldToCapa} zoom={zoom}
          seleccionada={seleccionSet.has(p.id)} otraAltura={(p.y ?? 0) !== alturaY}
          modoTecnico={modoTecnico} bloqueada={esBloqueada(p)} handlersRef={handlersRef} />
      ))}
      <EtiquetasConjuntos conjuntos={conjuntos} worldToScreen={worldToCapa} seleccionadas={piezasSeleccionadas} />
    </>
  ), [piezasVisibles, worldToCapa, zoom, seleccionSet, piezasSeleccionadas, alturaY, modoTecnico, esBloqueada, conjuntos]);

  const onMouseDownPieza = (e, pieza) => {
    if (esBloqueada(pieza)) return;
    if (herramientaActiva) {
      // Sobre áreas y recorridos, o con herramientas de predio, el clic sigue al lienzo para colocar o trazar.
      if (!esTrazo(pieza) && !esHerramientaTrazo(herramientaActiva) && !esFestival(herramientaActiva)) e.stopPropagation();
      return;
    }
    e.stopPropagation();
    const yaSel = piezasSeleccionadas.includes(pieza.id);
    if (e.shiftKey) { setPiezasSeleccionadas(yaSel ? prev => prev.filter(id => id !== pieza.id) : prev => [...prev, pieza.id]); return; }
    // Una pieza de un conjunto (torre) selecciona el conjunto entero; ⇧clic la suma o quita sola.
    const idsGrupo = pieza.grupo ? piezas.filter(q => q.grupo?.id === pieza.grupo.id).map(q => q.id) : [pieza.id];
    let ids = yaSel ? piezasSeleccionadas : idsGrupo;
    if (!yaSel) setPiezasSeleccionadas(idsGrupo);
    const rect = svgRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top, w = screenToWorld(sx, sy);
    const snap = {};
    ids.forEach(id => {
      const p = piezas.find(x => x.id === id); if (!p) return;
      if (p.categoria === 'diagonal') snap[id] = { x1: p.x1, x2: p.x2, z: p.z ?? 0 };
      else if (p.categoria === 'diagonalPlanta') snap[id] = { x1: p.x1, x2: p.x2, z1: p.z1, z2: p.z2 };
      else snap[id] = { x: p.x, z: p.z ?? 0 };
    });
    const offX = w.x - (pieza.categoria === 'diagonal' || pieza.categoria === 'diagonalPlanta' ? pieza.x1 : pieza.x);
    const offZ = w.z - (pieza.categoria === 'diagonalPlanta' ? pieza.z1 : (pieza.z ?? 0));
    setArrastrando({ idsAMover: ids, piezaAnclaId: pieza.id, categoriaAncla: pieza.categoria, offsetX: offX, offsetZ: offZ, snapshotPosiciones: snap, moved: false, mouseIniPx: { x: sx, y: sy } });
  };

  const worldVisible = useMemo(() => {
    const tl = screenToWorld(0, 0), br = screenToWorld(dimCanvas.w, dimCanvas.h);
    return { xMin: Math.min(br.x, tl.x), xMax: Math.max(br.x, tl.x), yMin: Math.min(br.z, tl.z), yMax: Math.max(br.z, tl.z) };
  }, [pan, zoom, dimCanvas, screenToWorld]);

  return (
    <div className={`flex-1 ${modoTecnico ? 'bg-white' : 'bg-gray-50'} relative overflow-hidden`}>
      <svg ref={svgRef} className="w-full h-full select-none" tabIndex={0}
        onMouseMove={onMouseMove} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}
        onMouseDown={onMouseDown} onMouseUp={onMouseUp}
        onDoubleClick={() => { if (trazo.length) terminarTrazo(); }}
        style={{ cursor: panneando ? 'grabbing' : arrastrando ? 'grabbing' : herramientaActiva ? 'crosshair' : 'default' }}>
        {/* Defs: flechas para cotas de distancia */}
        <defs>
          <marker id="arrowR" markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
            <path d="M0,0 L6,2 L0,4" fill="context-stroke" />
          </marker>
          <marker id="arrowL" markerWidth="6" markerHeight="4" refX="1" refY="2" orient="auto-start-reverse">
            <path d="M6,0 L0,2 L6,4" fill="context-stroke" />
          </marker>
        </defs>
        {mostrarGrilla && <Grilla worldVisible={worldVisible} worldToScreen={worldToScreen} zoom={zoom} />}
        <LineaBase worldVisible={worldVisible} worldToScreen={worldToScreen} y={0} />
        {/* Ejes de columna verticales — números 1, 2, 3... basados en posiciones X de verticales */}
        {(() => {
          const xs = [...new Set(piezas.filter(p => p.categoria === 'vertical' || p.categoria === 'base').map(p => p.x))].sort((a, b) => a - b);
          if (!xs.length) return null;
          const r = 9;
          const ejeColor = modoTecnico ? '#333' : '#999';
          const ejeFill = modoTecnico ? '#444' : '#666';
          return <>
            {xs.map((xw, i) => {
              const p1 = worldToScreen(xw, worldVisible.yMin);
              const p2 = worldToScreen(xw, worldVisible.yMax);
              const label = String(i + 1);
              return (
                <g key={`eje-x-${i}`}>
                  <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={ejeColor} strokeWidth="0.4" strokeDasharray="4 6" opacity="0.3" />
                  {/* Círculo arriba */}
                  <circle cx={p1.x} cy={8} r={r} fill="none" stroke={ejeColor} strokeWidth="1" />
                  <text x={p1.x} y={12} fontSize="10" fill={ejeFill} textAnchor="middle" fontFamily="monospace" fontWeight="bold">{label}</text>
                  {/* Círculo abajo */}
                  <circle cx={p1.x} cy={dimCanvas.h - 8} r={r} fill="none" stroke={ejeColor} strokeWidth="1" />
                  <text x={p1.x} y={dimCanvas.h - 4} fontSize="10" fill={ejeFill} textAnchor="middle" fontFamily="monospace" fontWeight="bold">{label}</text>
                </g>
              );
            })}
            {/* Etiquetas de distancia entre ejes */}
            {xs.length > 1 && xs.slice(0, -1).map((xw, i) => {
              const dist = (xs[i + 1] - xw).toFixed(2);
              const pL = worldToScreen(xw, 0);
              const pR = worldToScreen(xs[i + 1], 0);
              const cx = (pL.x + pR.x) / 2;
              const gap = pR.x - pL.x;
              if (gap < 25) return null;
              return (
                <g key={`dist-x-${i}`}>
                  <line x1={pL.x + 10} y1={20} x2={pR.x - 10} y2={20}
                    stroke={ejeColor} strokeWidth="0.5" opacity="0.4" markerEnd="url(#arrowR)" markerStart="url(#arrowL)" />
                  <rect x={cx - 18} y={16} width="36" height="10" fill="white" fillOpacity="0.85" rx="2" />
                  <text x={cx} y={24} fontSize="8" fill={ejeFill} textAnchor="middle" fontFamily="monospace">{dist}m</text>
                </g>
              );
            })}
          </>;

        })()}
        {/* Guías horizontales para cada fila — ejes con círculos tipo plano profesional */}
        {filas.map(f => {
          const p1 = worldToScreen(worldVisible.xMin, f.z), p2 = worldToScreen(worldVisible.xMax, f.z);
          const r = 9;
          const filaColor = modoTecnico ? '#222' : '#E30613';
          return (
            <g key={f.id}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={filaColor} strokeWidth="0.6" strokeDasharray="6 4" opacity="0.3" />
              {/* Círculo eje izquierdo */}
              <circle cx={14} cy={p1.y} r={r} fill={filaColor} fillOpacity="0.9" stroke="none" />
              <text x={14} y={p1.y + 3.5} fontSize="10" fill="white" textAnchor="middle" fontFamily="monospace" fontWeight="bold">{f.nombre}</text>
              {/* Círculo eje derecho */}
              <circle cx={dimCanvas.w - 14} cy={p1.y} r={r} fill={filaColor} fillOpacity="0.9" stroke="none" />
              <text x={dimCanvas.w - 14} y={p1.y + 3.5} fontSize="10" fill="white" textAnchor="middle" fontFamily="monospace" fontWeight="bold">{f.nombre}</text>
            </g>
          );
        })}
        {/* Etiquetas distancia entre filas Z */}
        {filas.length > 1 && (() => {
          const sorted = [...filas].sort((a, b) => a.z - b.z);
          const filaColor = modoTecnico ? '#222' : '#E30613';
          return sorted.slice(0, -1).map((f, i) => {
            const fNext = sorted[i + 1];
            const dist = (fNext.z - f.z).toFixed(2);
            const p1 = worldToScreen(worldVisible.xMin, f.z);
            const p2 = worldToScreen(worldVisible.xMin, fNext.z);
            const cy = (p1.y + p2.y) / 2;
            const gap = Math.abs(p2.y - p1.y);
            if (gap < 20) return null;
            return (
              <g key={`dist-z-${i}`}>
                <line x1={18} y1={p1.y + 10} x2={18} y2={p2.y - 10}
                  stroke={filaColor} strokeWidth="0.5" opacity="0.4" markerEnd="url(#arrowR)" markerStart="url(#arrowL)" />
                <rect x={4} y={cy - 5} width="30" height="10" fill="white" fillOpacity="0.85" rx="2" />
                <text x={19} y={cy + 3} fontSize="8" fill={filaColor} textAnchor="middle" fontFamily="monospace">{dist}m</text>
              </g>
            );
          });
        })()}
        <g transform={`translate(${-pan.x * zoom} ${-pan.y * zoom})`}>{capaPiezas}</g>
        {mouseEnCanvas && (herramientaActiva?.categoria === 'torre' || herramientaActiva?.categoria === 'andamio' || herramientaActiva?.categoria === 'escenario') && !panneando && (() => {
          const anchoT = herramientaActiva.categoria === 'torre' ? herramientaActiva.frente : (herramientaActiva.modulosAncho ?? 1) * (herramientaActiva.modulacion ?? 2.57);
          const fondoT = herramientaActiva.categoria === 'torre' ? herramientaActiva.fondo : (herramientaActiva.modulosProfundidad ?? 1) * (herramientaActiva.modulacion ?? 2.57);
          const color = herramientaActiva.categoria === 'escenario' ? '#b45309' : herramientaActiva.categoria === 'andamio' ? '#059669' : '#1e40af';
          const a = worldToScreen(mousePos.x, mousePos.z), b = worldToScreen(mousePos.x + anchoT, mousePos.z + fondoT);
          return <g pointerEvents="none" opacity="0.6">
            <rect x={a.x} y={a.y} width={b.x - a.x} height={b.y - a.y} fill={color} fillOpacity="0.08" stroke={color} strokeWidth="1.5" strokeDasharray="6 3" />
            {[[a.x, a.y], [b.x, a.y], [a.x, b.y], [b.x, b.y]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="4" fill={color} />)}
            <text x={a.x} y={a.y - 6} fontSize="10" fill={color} fontFamily="monospace" fontWeight="bold">{herramientaActiva.nombre}</text>
          </g>;
        })()}
        {mouseEnCanvas && herramientaActiva && !['torre', 'andamio', 'escenario'].includes(herramientaActiva.categoria) && herramientaActiva.categoria !== 'diagonal' && herramientaActiva.categoria !== 'diagonalPlanta' && !esHerramientaTrazo(herramientaActiva) && !panneando && !arrastrando && (
          <PiezaPlanta pieza={esFestival(herramientaActiva)
            ? { ...herramientaActiva, _def: herramientaActiva, x: mousePos.x, y: 0, z: mousePos.z, rot: rotacionActiva, id: 'ghost' }
            : { ...herramientaActiva, x: mousePos.x, z: mousePos.z, id: 'ghost', orientacion: orientacionActiva }} worldToScreen={worldToScreen} zoom={zoom} fantasma modoTecnico={modoTecnico} />
        )}
        {esHerramientaTrazo(herramientaActiva) && (
          <TrazoEnCurso herramienta={herramientaActiva} puntos={trazo} cursor={mouseEnCanvas && !panneando ? { x: mousePos.x, z: mousePos.z } : null}
            worldToScreen={worldToScreen} zoom={zoom} />
        )}
        {mouseEnCanvas && herramientaActiva?.categoria === 'diagonalPlanta' && diagonalPlantaOrigen && (() => {
          const pA = worldToScreen(diagonalPlantaOrigen.x, diagonalPlantaOrigen.z);
          const pB = worldToScreen(mousePos.x, mousePos.z);
          const cat = elegirDiagonalPlanta(mousePos.x - diagonalPlantaOrigen.x, mousePos.z - diagonalPlantaOrigen.z);
          const mid = { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 };
          return <g>
            <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#c026d3" strokeWidth="2" strokeDasharray="6 4" opacity="0.75" />
            <circle cx={pA.x} cy={pA.y} r="7" fill="none" stroke="#c026d3" strokeWidth="2" />
            <rect x={mid.x - 55} y={mid.y - 18} width="110" height="14" fill="#c026d3" rx="2" />
            <text x={mid.x} y={mid.y - 8} fontSize="9" fill="white" textAnchor="middle" fontFamily="monospace" fontWeight="bold">→ {cat.nombre.replace('Diagonal planta ', 'DP ')}</text>
          </g>;
        })()}
        <FlashColocacion piezas={piezas} worldToScreen={worldToScreen} useZ />
        {mostrarCotas && <CotasPlanta piezas={piezas} filas={filas} worldToScreen={worldToScreen} zoom={zoom} worldVisible={worldVisible} dimCanvas={dimCanvas} modoTecnico={modoTecnico} />}
        {seleccionRect && (() => {
          const p1 = worldToScreen(seleccionRect.x1, seleccionRect.z1), p2 = worldToScreen(seleccionRect.x2, seleccionRect.z2);
          return <rect x={Math.min(p1.x, p2.x)} y={Math.min(p1.y, p2.y)} width={Math.abs(p2.x - p1.x)} height={Math.abs(p2.y - p1.y)}
            fill="#3b82f6" fillOpacity="0.08" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 3" />;
        })()}
        {mouseEnCanvas && herramientaActiva && (mousePos.snapX || mousePos.snapZ) && (
          <IndicadoresSnap mousePos={{ x: mousePos.x, y: mousePos.z, snapX: mousePos.snapX, snapY: mousePos.snapZ }} worldToScreen={(wx, wy) => worldToScreen(wx, wy)} dimCanvas={dimCanvas} zoom={zoom} />
        )}
        {mouseEnCanvas && herramientaActiva && !panneando && !arrastrando && (
          <GuiasModulacion mousePos={{ ...mousePos, y: mousePos.z }} worldToScreen={(wx, wy) => worldToScreen(wx, wy)} dimCanvas={dimCanvas} zoom={zoom} vista="planta" />
        )}
      </svg>
      {mouseEnCanvas && (
        <div className="absolute bottom-2 left-2 bg-black/80 text-white text-[10px] px-2 py-1 rounded font-mono">
          X:{mousePos.x.toFixed(2)}m Z:{mousePos.z.toFixed(2)}m
          {mousePos.snapX && <span className="text-red-400 ml-1">◆X</span>}
          {mousePos.snapZ && <span className="text-red-400 ml-1">◆Z</span>}
          {mousePos.distanciaX > 0.01 && (
            <span className={mousePos.snapModuloX > 0 ? 'text-green-400 ml-1' : 'text-yellow-300 ml-1'}>
              ↔{mousePos.distanciaX.toFixed(2)}m
              {mousePos.snapModuloX > 0 && ' ✓mod'}
            </span>
          )}
        </div>
      )}
      {/* Capas y propiedades de la selección (entidades de predio) */}
      <div className="absolute top-2 left-8 flex flex-col gap-1.5 items-start z-10">
        <PanelCapas capas={capas} toggleCapa={toggleCapa} piezas={piezas} />
        {!herramientaActiva && <PanelPropiedades piezas={piezas} piezasSeleccionadas={piezasSeleccionadas} actualizarPiezas={actualizarPiezas} />}
      </div>
      {esHerramientaTrazo(herramientaActiva) && (
        <div className="pointer-events-none absolute bottom-9 left-1/2 -translate-x-1/2 bg-black/85 text-white text-[11px] px-3 py-1.5 rounded shadow">
          {herramientaActiva.nombre}: clic agrega un punto · <b>Enter</b> o doble clic termina · <b>⌫</b> borra el último · <b>Esc</b> cancela
        </div>
      )}
      {esFestival(herramientaActiva) && (
        <div className="pointer-events-none absolute bottom-9 left-1/2 -translate-x-1/2 bg-black/85 text-white text-[11px] px-3 py-1.5 rounded shadow">
          {herramientaActiva.nombre} · rotación {rotacionActiva}° · <b>R</b> gira 90° · <b>⇧R</b> gira 15°
        </div>
      )}
      {informe && (
        <div className={`absolute top-12 left-1/2 -translate-x-1/2 max-w-md text-[11px] px-3 py-2 rounded shadow border ${informe.error ? 'bg-red-50 border-red-300 text-red-800' : 'bg-white border-gray-300 text-gray-800'}`}>
          <div className="flex items-start gap-3">
            <div className="flex-1">
              {informe.error ? informe.error : informe.torre ? <>
                <div className="font-bold">{informe.torre.grupo.codigo} · {informe.torre.grupo.nombre}</div>
                <div>{informe.torre.cantidad} piezas Layher · {informe.torre.peso.toLocaleString('es-AR')} kg</div>
                {informe.torre.faltantes.length > 0
                  ? <div className="text-amber-700 font-semibold">Sin pieza de catálogo: {informe.torre.faltantes.join(' · ')}.</div>
                  : <div className="text-green-700">Diagonales en {informe.torre.grupo.diagonales === 4 ? 'las 4 caras' : 'las 2 caras del lado largo'}, cada piso.</div>}
                <div className="text-gray-500">Sin plataforma, barandas ni diagonal de planta (regla de MasAlto). Clic en cualquier pieza selecciona la torre entera.</div>
              </> : informe.estructura ? <>
                <div className="font-bold">{informe.estructura.grupo.codigo} · {informe.estructura.grupo.nombre}</div>
                <div>{informe.estructura.cantidad} piezas · {informe.estructura.peso.toLocaleString('es-AR')} kg</div>
                {informe.estructura.faltantes.length > 0
                  ? <div className="text-amber-700 font-semibold">Sin pieza de catálogo: {informe.estructura.faltantes.join(' · ')}.</div>
                  : <div className="text-green-700">Todas las piezas armadas con catálogo.</div>}
                <div className="text-gray-500">
                  {informe.estructura.grupo.tipo === 'escenario'
                    ? 'Incluye vigas puente, stringers, fenólico y diagonales de planta en todos los niveles.'
                    : 'Diagonales de planta: base completa + 1 de cada 5 módulos en niveles superiores (regla Layher).'}
                  {' '}Clic en cualquier pieza selecciona el conjunto.
                </div>
              </> : <>
                <div className="font-bold">{informe.cantidad} × {informe.nombre}</div>
                <div>Largo del recorrido {informe.largoRecorrido.toLocaleString('es-AR')} m · nominal colocado {informe.largoNominal.toLocaleString('es-AR')} m</div>
                {informe.remanentes.length > 0
                  ? <div className="text-amber-700 font-semibold">Sin cubrir: {informe.remanentes.map(r => `${r.largo.toLocaleString('es-AR')} m en tramo ${r.segmento}`).join(' · ')}. No se estiran ni recortan módulos.</div>
                  : <div className="text-green-700">Recorrido cubierto con módulos completos.</div>}
                <div className="text-gray-500">Módulos a paso nominal: la separación real depende de la unión, todavía sin definir.{informe.giros > 0 ? ` ${informe.giros} giro(s) sin esquinero verificado.` : ''}</div>
              </>}
            </div>
            <button onClick={() => setInforme(null)} className="text-gray-400 hover:text-gray-700 font-bold">✕</button>
          </div>
        </div>
      )}
      {/* Badge altura Y activa */}
      <div className="absolute top-2 right-2 bg-blue-600/90 text-white text-xs font-bold px-3 py-1 rounded shadow">
        Altura Y = {alturaY.toFixed(2)}m
      </div>
      {/* Banner selección cruzada: piezas seleccionadas en otra altura */}
      {(() => {
        const selFuera = piezasSeleccionadas.filter(id => { const p = piezas.find(x => x.id === id); return p && (p.y ?? 0) !== alturaY; });
        if (!selFuera.length) return null;
        const alturas = [...new Set(selFuera.map(id => { const p = piezas.find(x => x.id === id); return (p?.y ?? 0); }))];
        return (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-purple-600/90 text-white text-[11px] px-3 py-1.5 rounded shadow flex items-center gap-2">
            <span>{selFuera.length} pieza(s) en otra altura</span>
            {alturas.map(a => (
              <button key={a} onClick={() => modelo.setAlturaY(a)}
                className="bg-white/20 hover:bg-white/40 px-2 py-0.5 rounded text-[10px] font-bold">
                → Y={a.toFixed(2)}m
              </button>
            ))}
          </div>
        );
      })()}
      {/* Controles de zoom */}
      <div className="absolute bottom-2 right-56 flex items-center gap-1">
        <button onClick={() => { const nz = Math.max(ZOOM_MIN, zoom * 0.8); setZoom(nz); }} className="bg-white/90 hover:bg-gray-100 border border-gray-300 text-gray-600 w-6 h-6 rounded text-sm font-bold flex items-center justify-center" title="Alejar">−</button>
        <div className="bg-white/90 border border-gray-300 text-[9px] text-gray-500 px-1.5 py-0.5 rounded font-mono min-w-[40px] text-center">{Math.round(zoom)}%</div>
        <button onClick={() => { const nz = Math.min(ZOOM_MAX, zoom * 1.25); setZoom(nz); }} className="bg-white/90 hover:bg-gray-100 border border-gray-300 text-gray-600 w-6 h-6 rounded text-sm font-bold flex items-center justify-center" title="Acercar">+</button>
      </div>
      <div className="absolute bottom-2 right-2 bg-white/95 border border-gray-300 text-[9px] text-gray-500 px-2 py-0.5 rounded">
        Vista de planta · Z = profundidad/fila · Esquemático preliminar
      </div>
      {/* Leyenda de símbolos */}
      {zoom < 80 && piezas.length > 0 && (
        <div className="absolute top-10 right-2 bg-white/95 border border-gray-200 rounded shadow-sm text-[9px] text-gray-600 px-2 py-1.5 space-y-0.5 pointer-events-none">
          <div className="font-bold text-[10px] text-gray-700 mb-0.5">Simbología</div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 bg-blue-600 border border-black" style={{borderRadius:0}} /><span>Vertical (parante)</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-0.5 bg-green-600" style={{borderTop:'2px solid #16a34a',borderBottom:'2px solid #16a34a',height:4}} /><span>Horizontal O (tubo)</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-0.5 bg-amber-600" style={{borderTop:'2px solid #d97706',borderBottom:'2px solid #d97706',height:5}} /><span>Viga Puente U</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 bg-rose-900/20 border border-rose-800" /><span>Plataforma</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-0 border-t border-dashed border-sky-500" style={{height:0}} /><span>Barandilla</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 bg-amber-800/50 border border-amber-900 rounded-full" style={{width:10,height:10}} /><span>Base (husillo)</span></div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-0 border-t-2 border-dashed border-purple-600" style={{height:0}} /><span>Diagonal</span></div>
        </div>
      )}
      {hoverPieza && !arrastrando && !herramientaActiva && (
        <PiezaTooltip hoverPieza={hoverPieza} svgRef={svgRef.current} vista="planta" />
      )}
    </div>
  );
}
