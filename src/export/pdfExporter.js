import {recuperar,medidas} from '../modelo/conjunto.js'
import { coincidencias } from '../modelo/coincidencias.js';
/**
 * Export PDF con membrete corporativo MásAlto/MYD/Layout.
 * Formato A3 apaisado (420×297mm) — layout aprobado en mockup v3.
 *
 * Marcas:
 *   Header-izq: másalto estructuras (marca madre, dominante) + MasAlto Layout (separador)
 *   Header-der: MYD Estructuras S.A.S. (razón social) + datos
 *   Footer-der: "Creado con MasAlto Layout v2.0"
 */
import { origenMaia } from '../modelo/borrador.js';
import { jsPDF } from 'jspdf';
import { DESPIECE_ORDER } from '../catalogo/constantes.js';
import { resumenPeso, computaMaterial } from '../modelo/entidades.js';
import { dibujarPlantaPredio, dibujarLeyendaPredio, capasPresentes } from './pdfPredio.js';

// --- Constantes de diseño ---
const ROJO = '#E30613';
const NEGRO = '#000000';
const GRIS = '#777777';
const GRIS_CLARO = '#E0E0E0';
const M = 12; // margen mm
const W = 420; // A3 landscape width
const H = 297; // A3 landscape height
const HEADER_H = 22; // altura header mm
const FOOTER_H = 18; // altura footer mm
const PANEL_W = 80; // ancho panel derecho mm

// --- Helpers ---

/** Carga una imagen desde URL y devuelve data URL. */
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error(`No se pudo cargar: ${url}`));
    img.src = url;
  });
}

/** Rasteriza un SVG element a PNG data URL. */
function rasterizeSVGElement(svgEl, scale = 2) {
  return new Promise((resolve, reject) => {
    try {
      const clone = svgEl.cloneNode(true);
      clone.style.backgroundColor = 'white';
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const rect = svgEl.getBoundingClientRect();
      clone.setAttribute('width', rect.width);
      clone.setAttribute('height', rect.height);
      const data = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = rect.width * scale;
        c.height = rect.height * scale;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Error rasterizando SVG')); };
      img.src = url;
    } catch (err) { reject(err); }
  });
}

/** Carga todos los logos de branding. */
async function cargarLogos() {
  if (typeof Image === 'undefined') return {};
  const base = import.meta.env?.BASE_URL || '/';
  const results = {};
  try {
    const [masalto, myd, layout] = await Promise.all([
      loadImage(`${base}branding/masalto-estructuras.png`),
      loadImage(`${base}branding/myd-estructuras.jpg`),
      loadImage(`${base}branding/masalto-logo-horizontal.svg`).catch(() => null),
    ]);
    results.masalto = masalto;
    results.myd = myd;
    results.layout = layout;
  } catch (err) {
    console.warn('Error cargando logos:', err);
  }
  return results;
}

/** Calcula despiece agrupado. */
function calcularDespiece(todas) {
  const ag = {};
  const piezas = todas.filter(computaMaterial);
  piezas.forEach(p => {
    if (p.categoria === 'techo' && Array.isArray(p.componentes)) {
      p.componentes.forEach(c => {
        if (!ag[c.tipoId]) ag[c.tipoId] = { nombre: c.nombre, categoria: c.tipoId.startsWith('CEL') ? 'celosia' : 'cumbrera', peso: c.peso, ref: c.ref, cantidad: 0 };
        ag[c.tipoId].cantidad += c.cantidad;
      });
      return;
    }
    if (!ag[p.tipoId]) ag[p.tipoId] = { nombre: p._def?.nombre ?? p.nombre, categoria: p.categoria === 'diagonalLateral' ? 'diagonal' : p.categoria, peso: p.peso ?? null, ref: p.ref, cantidad: 0 };
    ag[p.tipoId].cantidad += 1;
  });
  const lista = Object.values(ag).sort((a, b) => (DESPIECE_ORDER[a.categoria] ?? 99) - (DESPIECE_ORDER[b.categoria] ?? 99));
  const peso = resumenPeso(piezas);
  return { lista, pesoTotal: peso.conocido, pesoCompleto: peso.completo, sinPeso: peso.sinDato, cantidadTotal: piezas.length };
}

// --- Dibujo ---

/** Header con 3 marcas: másalto estructuras + Layout (izq), nombre proyecto (centro), MYD (der). */
function dibujarHeader(doc, datos, logos) {
  const y0 = M;

  // Logo másalto estructuras (marca madre, dominante)
  if (logos.masalto) {
    // Original ~1200×700, mostrar ~18mm alto
    const logoH = 18;
    const logoW = logoH * (1200 / 700);
    doc.addImage(logos.masalto, 'PNG', M, y0 - 2, logoW, logoH);

    // Logo Layout al lado con separador
    const sepX = M + logoW + 3;
    doc.setDrawColor(GRIS_CLARO);
    doc.setLineWidth(0.3);
    doc.line(sepX, y0 + 2, sepX, y0 + 14);

    if (logos.layout) {
      // SVG 700×220 — mostrar ~8mm alto
      const lH = 8;
      const lW = lH * (700 / 220);
      doc.addImage(logos.layout, 'PNG', sepX + 2, y0 + 4, lW, lH);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(GRIS);
      doc.text('MasAlto Layout', sepX + 2, y0 + 10);
    }
  } else {
    // Fallback texto
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(NEGRO);
    doc.text('másalto', M, y0 + 10);
    doc.setFontSize(8);
    doc.setTextColor(ROJO);
    doc.text('estructuras', M, y0 + 15);
  }

  // Centro: nombre proyecto
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(NEGRO);
  doc.text(datos.nombre || 'Sin título', W / 2, y0 + 7, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(GRIS);
  const sub = [datos.ubicacion, datos.resumen].filter(Boolean).join(' · ');
  if (sub) doc.text(sub, W / 2, y0 + 12, { align: 'center' });

  // Derecha: MYD logo + datos
  if (logos.myd) {
    const mH = 12;
    const mW = mH * (2000 / 1000);
    doc.addImage(logos.myd, 'JPEG', W - M - mW - 45, y0, mW, mH);
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(GRIS);
  const derX = W - M;
  doc.text('MYD Estructuras S.A.S.', derX, y0 + 3, { align: 'right' });
  doc.text(`CUIT ${datos.cuit || '30-71XXXXXX-X'}`, derX, y0 + 6.5, { align: 'right' });
  doc.text(`${datos.fecha} · Rev. ${datos.revision || '01'}`, derX, y0 + 10, { align: 'right' });
  doc.text(`Plano Nº ${datos.planoNum || 'MA-XXXX-XXX'}`, derX, y0 + 13.5, { align: 'right' });

  // Línea roja bajo header
  const lineY = y0 + HEADER_H - 2;
  doc.setDrawColor(ROJO);
  doc.setLineWidth(0.6);
  doc.line(M, lineY, W - M, lineY);

  return lineY + 2;
}

// ──────────────────────────────────────────────────
// Cuadro de datos técnicos completo (estilo Balastegui)
// ──────────────────────────────────────────────────

/** Helper: dibuja un bloque sección dentro del cuadro.
 *  Retorna la nueva posición Y. */
function _seccionCuadro(doc, titulo, campos, x0, y, w, opts = {}) {
  const labelW = opts.labelW || 22;
  // Sub-header rojo
  doc.setFillColor(227, 6, 19); // ROJO
  doc.rect(x0, y, w, 4.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5);
  doc.setTextColor(255, 255, 255);
  doc.text(titulo, x0 + 1.5, y + 3);
  y += 5;

  campos.forEach(([label, valor], i) => {
    if (!valor && valor !== 0) return; // omitir vacíos
    const valStr = String(valor);
    // Fondo alterno
    if (i % 2 === 0) {
      doc.setFillColor(248, 248, 248);
      doc.rect(x0, y - 2.5, w, 3.8, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(GRIS);
    doc.text(label, x0 + 1.5, y);
    doc.setTextColor(NEGRO);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    // Truncar si excede ancho
    const maxW = w - labelW - 3;
    let txt = valStr;
    while (doc.getTextWidth(txt) > maxW && txt.length > 3) txt = txt.slice(0, -1);
    if (txt !== valStr) txt += '…';
    doc.text(txt, x0 + labelW, y);
    // Separador
    doc.setDrawColor(235, 235, 235);
    doc.setLineWidth(0.12);
    doc.line(x0, y + 1, x0 + w, y + 1);
    y += 3.5;
  });

  return y + 0.5;
}

/** Cuadro de datos técnicos del proyecto — versión completa. */
function dibujarCuadroDatos(doc, datos, x0, y0) {
  const w = PANEL_W;
  let y = y0;

  // ─── Header principal negro ───
  doc.setFillColor(17, 17, 17);
  doc.rect(x0, y, w, 5.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.text('DATOS DEL PROYECTO', x0 + 2, y + 3.8);
  y += 6.5;

  // ─── Sección 1: Identificación ───
  y = _seccionCuadro(doc, 'IDENTIFICACIÓN', [
    ['Proyecto', datos.nombre || 'Sin título'],
    ['Cliente', datos.cliente],
    ['Evento', datos.evento],
    ['Ubicación', datos.ubicacion],
    ['Plano Nº', datos.planoNum],
    ['Revisión', datos.revision],
    ['Fecha', datos.fecha],
    ['Escala', datos.escala || '1:100'],
  ], x0, y, w);

  // ─── Sección 2: Estructura ───
  const estrCampos = [
    ['Sistema', 'Layher Allround'],
    ['Dimensiones', datos.dimensiones],
    [datos.pesoCompleto === false ? 'Peso conocido' : 'Peso total', datos.pesoTotal ? `${datos.pesoTotal} kg${datos.pesoCompleto === false ? ' (parcial)' : ''}` : null],
    ['Piezas', datos.cantPiezas ? String(datos.cantPiezas) : null],
    ['Verticales', datos.cantVerts ? String(datos.cantVerts) : null],
    ['Niveles piso', datos.cantNiveles ? String(datos.cantNiveles) : null],
    ['Alt. pisos', datos.altPisos],
    ['Filas', datos.filasStr],
  ].filter(([, v]) => v);
  y = _seccionCuadro(doc, 'ESTRUCTURA', estrCampos, x0, y, w);

  // ─── Sección 3: Datos técnicos / Normativa ───
  const tecCampos = [
    ['Sobrecarga uso', datos.sobrecargaUso ? `${datos.sobrecargaUso} kg/m²` : null],
    ['Peso piso', '19.50 kg/m²'],
    ['Carga máx vert.', '4.000 kg (catálogo)'],
    ['Clasif. viento', datos.clasificacionViento],
    ['Normativa', 'CIRSOC 301-2005 / 102'],
    ['Tubo vertical', 'Ø48.3mm e=3.20mm'],
    ['Rosetas', 'cada 0.50m (8 perf.)'],
  ].filter(([, v]) => v);
  if (tecCampos.length > 0) {
    y = _seccionCuadro(doc, 'DATOS TÉCNICOS', tecCampos, x0, y, w);
  }

  // ─── Sección 4: Responsable técnico ───
  const respCampos = [
    ['Responsable', datos.responsable],
    ['Matrícula', datos.matricula],
  ].filter(([, v]) => v);
  if (respCampos.length > 0) {
    y = _seccionCuadro(doc, 'VERIFICACIÓN', respCampos, x0, y, w);
  }

  // Bloque firma (siempre presente)
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1, 0.8], 0);
  doc.line(x0 + 4, y + 6, x0 + w - 4, y + 6);
  doc.setLineDashPattern([], 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(GRIS);
  doc.text('Firma y sello Ing. Estructural', x0 + w / 2, y + 9, { align: 'center' });
  y += 12;

  // ─── Observaciones (si hay) ───
  if (datos.observaciones) {
    doc.setFillColor(255, 255, 240);
    doc.rect(x0, y, w, 3.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.5);
    doc.setTextColor(GRIS);
    doc.text('OBSERVACIONES', x0 + 1.5, y + 2.5);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(NEGRO);
    const lines = doc.splitTextToSize(datos.observaciones, w - 3);
    lines.slice(0, 5).forEach(ln => {
      doc.text(ln, x0 + 1.5, y + 1);
      y += 2.8;
    });
    y += 1;
  }

  // ─── Borde exterior del cuadro completo ───
  doc.setDrawColor(NEGRO);
  doc.setLineWidth(0.5);
  doc.rect(x0, y0, w, y - y0 + 0.5);

  return y + 2;
}

/** Tabla de despiece de materiales. */
function dibujarDespiece(doc, despiece, x0, y0, maxH) {
  const w = PANEL_W;
  let y = y0;

  // Header negro
  doc.setFillColor(17, 17, 17);
  doc.rect(x0, y, w, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.text('DESPIECE DE MATERIALES', x0 + 2, y + 3.5);
  y += 6;

  // Encabezados columnas
  doc.setFillColor(240, 240, 240);
  doc.rect(x0, y - 2.5, w, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(GRIS);
  doc.text('PIEZA', x0 + 1.5, y);
  doc.text('REF.', x0 + 38, y);
  doc.text('CANT', x0 + 58, y, { align: 'right' });
  doc.text('KG', x0 + w - 1.5, y, { align: 'right' });
  y += 4;

  // Filas
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  const bottomLimit = y0 + maxH - 14;

  despiece.lista.forEach((it) => {
    if (y > bottomLimit) return;
    doc.setDrawColor(238, 238, 238);
    doc.setLineWidth(0.1);
    doc.line(x0, y + 1, x0 + w, y + 1);
    doc.setTextColor(NEGRO);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.text(it.nombre, x0 + 1.5, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(GRIS);
    doc.setFontSize(5);
    doc.text(it.ref || '', x0 + 38, y);
    doc.setTextColor(NEGRO);
    doc.setFontSize(5.5);
    doc.text(String(it.cantidad), x0 + 58, y, { align: 'right' });
    doc.text(it.peso == null ? 'Sin dato' : (it.cantidad * it.peso).toFixed(1), x0 + w - 1.5, y, { align: 'right' });
    y += 3.5;
  });

  // Total
  y += 1;
  doc.setDrawColor(NEGRO);
  doc.setLineWidth(0.4);
  doc.line(x0, y - 1, x0 + w, y - 1);
  doc.setFillColor(245, 245, 245);
  doc.rect(x0, y - 1, w, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(NEGRO);
  doc.text(despiece.pesoCompleto ? 'TOTAL' : 'SUBTOTAL CONOCIDO', x0 + 1.5, y + 2.5);
  doc.setFontSize(10);
  doc.setTextColor(ROJO);
  doc.text(`${despiece.pesoTotal.toFixed(1)} kg`, x0 + w - 1.5, y + 3, { align: 'right' });
  doc.setFontSize(5.5);
  doc.setTextColor(GRIS);
  doc.text(`${despiece.cantidadTotal} piezas${despiece.pesoCompleto ? '' : ` · ${despiece.sinPeso} sin peso`}`, x0 + w - 1.5, y + 5.5, { align: 'right' });

  // Borde del cuadro
  doc.setDrawColor(NEGRO);
  doc.setLineWidth(0.4);
  doc.rect(x0, y0, w, y - y0 + 6);

  return y + 8;
}

/** Footer: sellos legales (izq) + escala (centro) + "Creado con Layout" (der). */
// Un renglón por eje y nivel, con continuación para más de seis tramos.
const FILAS_ANEXO = 17;
function prepararAnexo(piezas, filas) {
  const renglones = [];
  let total = 0, parciales = 0;
  for (const g of coincidencias(piezas, filas)) {
    total += g.pares.length;
    parciales += g.pares.filter(p => !p.completa).length;
    for (let i = 0; i < g.pares.length; i += 6) {
      renglones.push({ ...g, pares: g.pares.slice(i, i + 6) });
    }
  }
  return { renglones, total, parciales, paginas: Math.ceil(renglones.length / FILAS_ANEXO) };
}

function dibujarAnexo(doc, anexo, indice, top) {
  const metros = mm => (mm / 1000).toFixed(3).replace('.', ',');
  const { total, parciales, renglones } = anexo;
  const inicio = indice * FILAS_ANEXO;
  doc.setTextColor(NEGRO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Vigas puente y horizontales', M, top + 10);
  doc.setFontSize(11);
  doc.setTextColor(ROJO);
  doc.text('Pares coincidentes: ' + total + '    /    Completos: ' + (total - parciales) + '    /    Parciales: ' + parciales, W - M, top + 10, {align:'right'});
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(GRIS);
  doc.text('Medidas en metros. Cada intervalo indica un par de piezas. El asterisco (*) identifica una coincidencia parcial. Los contactos de punta quedan excluidos.', M, top + 19);
  doc.setFillColor(NEGRO);
  doc.rect(M, top + 25, W - 2*M, 10, 'F');
  doc.setFont('helvetica','bold');
  doc.setTextColor(255);
  const xs = [M+3, M+48, M+82, M+125, M+154];
  ['Fila', 'Nivel Y', 'Eje fijo', 'Sentido', 'Tramos compartidos (desde / hasta)'].forEach((t,i)=>doc.text(t,xs[i],top+32));
  doc.setFont('helvetica','normal');
  doc.setFontSize(10);
  renglones.slice(inicio, inicio + FILAS_ANEXO).forEach((g, i) => {
    const y = top + 35 + 11*i;
    if (i%2===0) {
      doc.setFillColor(242,244,246);
      doc.rect(M,y,W-2*M,11,'F');
    }
    doc.setTextColor(NEGRO);
    const fila = String(g.fila || '-').replace(/\s+/g,' ').trim();
    const corta = doc.splitTextToSize(fila, 37)[0] || '-';
    const fijo = (g.dir==='x'?'Z ':'X ') + metros(g.fijo);
    [corta === fila ? fila : corta+'...', metros(g.nivel), fijo, g.dir.toUpperCase()].forEach((t,j)=>doc.text(t,xs[j],y+7));
    g.pares.forEach((p,j)=>{
      doc.setTextColor(p.completa ? NEGRO : ROJO);
      doc.text(metros(p.desde)+' / '+metros(p.hasta)+(p.completa?'':' *'),xs[4]+40*j,y+7);
    });
  });
  doc.setFont('helvetica','bold');
  doc.setTextColor(NEGRO);
  doc.text('Revisión geométrica de ejes nominales al milímetro. Se conservan ambas piezas. Revisar los encuentros antes de ajustar el despiece.', M, top+233);
}

function dibujarFooter(doc, datos, logos, pagina, totalPaginas) {
  const y0 = H - FOOTER_H;

  // Línea roja
  doc.setDrawColor(ROJO);
  doc.setLineWidth(0.4);
  doc.line(M, y0, W - M, y0);

  // Sellos legales
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(ROJO);

  const sello1 = '1. Plano esquemático preliminar realizado únicamente con fines presupuestarios y comerciales. No utilizar como guía de armado ni documentación técnica definitiva.';
  const sello2 = '2. Debe ser verificado y aprobado por un ingeniero estructural matriculado antes de su construcción.';
  doc.text(sello1, M, y0 + 4, { maxWidth: W - M * 2 - 90 });
  doc.text(sello2, M, y0 + 8, { maxWidth: W - M * 2 - 90 });

  if (datos.borradorMaia) {
    doc.setFontSize(8);
    doc.text('BORRADOR MAIA - Sin aprobación estructural', M, y0 + 14);
  }

  // Centro: escala + formato
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(GRIS);
  doc.text(datos.anexo ? 'Informe sin escala · Formato A3' : `Escala ${datos.escala || '1:100'} · Formato A3`, W / 2, y0 + 14, { align: 'center' });

  // Derecha: "Creado con MasAlto Layout v2.0" + logo
  const footerRight = W - M;
  if (logos.layout) {
    const lH = 7;
    const lW = lH * (700 / 220);
    doc.addImage(logos.layout, 'PNG', footerRight - lW - 18, y0 + 3, lW, lH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(150, 150, 150);
    doc.text('Creado con', footerRight - lW - 20, y0 + 7.5, { align: 'right' });
    doc.text('v2.0', footerRight - 1, y0 + 7.5, { align: 'right' });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 150);
    doc.text('Creado con MasAlto Layout v2.0', footerRight, y0 + 7, { align: 'right' });
  }

  // Paginación
  doc.setFontSize(6);
  doc.text(`Pág. ${pagina} / ${totalPaginas}`, footerRight, y0 + 14, { align: 'right' });
}

// --- Corte transversal ---

/** Calcula piezas visibles en un corte a posición X. */
function calcularResumenCorte(piezas, posX) {
  const tol = 0.05;
  let verts = 0, horizX = 0, horizZ = 0, plats = 0, bases = 0, diags = 0, collarines = 0;
  piezas.forEach(p => {
    const z = p.z ?? 0;
    const matchX = Math.abs(p.x - posX) <= tol;
    const inRangeX = posX >= p.x - tol && posX <= p.x + (p.largo || 0) + tol;
    if (p.categoria === 'vertical' && matchX) verts++;
    else if (p.categoria === 'base' && p.tipoId !== 'CO' && matchX) bases++;
    else if (p.tipoId === 'CO' && matchX) collarines++;
    else if (p.categoria === 'plataforma' && inRangeX) plats++;
    else if (p.categoria === 'diagonal') diags++;
    else if (['horizontalO', 'vigaPuente', 'horizontalU', 'barandilla', 'rodapie'].includes(p.categoria)) {
      if (p.orientacion === 'z' && matchX) horizZ++;
      else if (inRangeX) horizX++;
    }
  });
  return { verts, horizX, horizZ, plats, bases, diags, collarines,
    total: verts + horizX + horizZ + plats + bases + diags + collarines };
}

/** Resumen de piezas del corte en panel derecho del PDF. */
function dibujarResumenCorte(doc, resumen, x0, y0, maxH) {
  const w = PANEL_W;
  let y = y0;

  // Header negro
  doc.setFillColor(17, 17, 17);
  doc.rect(x0, y, w, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.text('RESUMEN DEL CORTE', x0 + 2, y + 3.5);
  y += 6;

  const items = [
    ['Verticales', resumen.verts],
    ['Horizontales ∥ corte', resumen.horizZ],
    ['Horizontales ⊥ corte', resumen.horizX],
    ['Plataformas', resumen.plats],
    ['Bases/Husillos', resumen.bases],
    ['Collarines', resumen.collarines],
    ['Diagonales', resumen.diags],
  ].filter(([, v]) => v > 0);

  items.forEach(([label, valor], i) => {
    if (i % 2 === 0) {
      doc.setFillColor(245, 245, 245);
      doc.rect(x0, y - 2.5, w, 4, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(GRIS);
    doc.text(label, x0 + 1.5, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(NEGRO);
    doc.text(String(valor), x0 + w - 2, y, { align: 'right' });
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.15);
    doc.line(x0, y + 1.2, x0 + w, y + 1.2);
    y += 4;
  });

  // Total
  y += 1;
  doc.setDrawColor(NEGRO);
  doc.setLineWidth(0.4);
  doc.line(x0, y - 1, x0 + w, y - 1);
  doc.setFillColor(245, 245, 245);
  doc.rect(x0, y - 1, w, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(NEGRO);
  doc.text('TOTAL', x0 + 1.5, y + 2);
  doc.setTextColor(ROJO);
  doc.text(`${resumen.total} piezas`, x0 + w - 2, y + 2, { align: 'right' });

  // Borde
  doc.setDrawColor(NEGRO);
  doc.setLineWidth(0.4);
  doc.rect(x0, y0, w, y - y0 + 5);

  // Leyenda
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(GRIS);
  doc.text('LEYENDA', x0 + 1.5, y);
  y += 4;

  const syms = [
    ['●', 'Vertical (sección circular)'],
    ['○', 'Horizontal ⊥ corte'],
    ['—', 'Horizontal ∥ corte'],
    ['▨', 'Plataforma'],
    ['▬', 'Base / husillo'],
  ];
  syms.forEach(([sym, desc]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(NEGRO);
    doc.text(sym, x0 + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(GRIS);
    doc.text(desc, x0 + 7, y);
    y += 3.5;
  });

  return y;
}

/** Dibuja vista de corte transversal directamente en el PDF. */
function dibujarCorteEnPDF(doc, piezas, filas, posX, x0, y0, areaW, areaH) {
  const tol = 0.05;

  // Recopilar datos del corte
  const verts = [], horizX = [], horizZ = [], plats = [], basesPieza = [];
  piezas.forEach(p => {
    const z = p.z ?? 0;
    const matchX = Math.abs(p.x - posX) <= tol;
    const inRangeX = posX >= p.x - tol && posX <= p.x + (p.largo || 0) + tol;

    if (p.categoria === 'vertical' && matchX) {
      verts.push({ z, yBase: p.y, yTop: p.y + (p.largo || 0) });
    } else if (p.categoria === 'base' && matchX) {
      basesPieza.push({ z, y: p.y, largo: p.largo || 0, tipoId: p.tipoId });
    } else if (p.categoria === 'plataforma' && inRangeX) {
      plats.push({ z, y: p.y, largo: p.largo || 0, anchoPlat: p.anchoPlat || 0.32 });
    } else if (['horizontalO', 'vigaPuente', 'horizontalU', 'barandilla', 'rodapie'].includes(p.categoria)) {
      if (p.orientacion === 'z' && matchX) {
        horizZ.push({ z, y: p.y, largo: p.largo || 0, cat: p.categoria });
      } else if (inRangeX) {
        horizX.push({ z, y: p.y, cat: p.categoria });
      }
    }
  });

  // Calcular rangos
  const allZ = [], allY = [];
  verts.forEach(v => { allZ.push(v.z); allY.push(v.yBase, v.yTop); });
  horizX.forEach(h => { allZ.push(h.z); allY.push(h.y); });
  horizZ.forEach(h => { allZ.push(h.z, h.z + h.largo); allY.push(h.y); });
  plats.forEach(p => { allZ.push(p.z); allY.push(p.y); });
  basesPieza.forEach(b => { allZ.push(b.z); allY.push(b.y, b.y + b.largo); });
  filas.forEach(f => allZ.push(f.z));

  if (allZ.length === 0 || allY.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(GRIS);
    doc.text('No hay piezas visibles en esta posición de corte.', x0 + areaW / 2, y0 + areaH / 2, { align: 'center' });
    return;
  }

  const zMin = Math.min(...allZ) - 0.5;
  const zMax = Math.max(...allZ) + 0.5;
  const yMin = Math.min(...allY) - 0.5;
  const yMax = Math.max(...allY) + 0.5;

  const padX = 20, padY = 15;
  const drawW = areaW - padX * 2;
  const drawH = areaH - padY * 2;

  // Escala: Z → horizontal, Y → vertical (Y invertido en PDF)
  const scaleZ = drawW / Math.max(0.1, zMax - zMin);
  const scaleY = drawH / Math.max(0.1, yMax - yMin);
  const scale = Math.min(scaleZ, scaleY);

  const toX = (z) => x0 + padX + (z - zMin) * scale;
  const toY = (y) => y0 + padY + drawH - (y - yMin) * scale; // invertir Y

  // Fondo suave
  doc.setFillColor(250, 250, 252);
  doc.rect(x0, y0, areaW, areaH, 'F');
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(0.2);
  doc.rect(x0, y0, areaW, areaH);

  // Línea de suelo (Y=0)
  const sueloY = toY(0);
  if (sueloY >= y0 && sueloY <= y0 + areaH) {
    doc.setDrawColor(139, 115, 85);
    doc.setLineWidth(0.5);
    doc.line(x0, sueloY, x0 + areaW, sueloY);
    doc.setFontSize(5);
    doc.setTextColor(139, 115, 85);
    doc.text('±0.00', x0 + 2, sueloY - 1);
  }

  // Ejes de filas
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.15);
  filas.forEach(f => {
    const fx = toX(f.z);
    doc.line(fx, y0, fx, y0 + areaH);
    // Círculo con nombre de fila
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(0.3);
    doc.circle(fx, y0 + areaH + 5, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(NEGRO);
    doc.text(f.nombre, fx, y0 + areaH + 6.5, { align: 'center' });
  });

  // Dibujar bases/husillos
  basesPieza.forEach(b => {
    const bx = toX(b.z);
    if (b.tipoId === 'CO') {
      // Collarín
      const cw = 3, ch = 1.2;
      doc.setFillColor(139, 90, 43);
      doc.rect(bx - cw / 2, toY(b.y) - ch / 2, cw, ch, 'F');
    } else {
      // Husillo
      const by1 = toY(b.y);
      const by2 = toY(b.y + b.largo);
      doc.setDrawColor(139, 90, 43);
      doc.setLineWidth(0.6);
      doc.line(bx, by1, bx, by2);
      // Placa base
      const pw = 4;
      doc.setFillColor(139, 90, 43);
      doc.rect(bx - pw / 2, by1 - 0.5, pw, 1, 'F');
    }
  });

  // Dibujar verticales
  verts.forEach(v => {
    const vx = toX(v.z);
    const vy1 = toY(v.yBase);
    const vy2 = toY(v.yTop);
    doc.setDrawColor(44, 82, 130);
    doc.setLineWidth(0.8);
    doc.line(vx, vy1, vx, vy2);
    // Sección circular (marca)
    doc.setFillColor(44, 82, 130);
    doc.circle(vx, (vy1 + vy2) / 2, 1.2, 'F');
  });

  // Dibujar horizontales paralelas al corte (Z)
  horizZ.forEach(h => {
    const hx1 = toX(h.z);
    const hx2 = toX(h.z + h.largo);
    const hy = toY(h.y);
    const c = h.cat === 'vigaPuente' ? [180, 130, 30] : h.cat === 'barandilla' ? [100, 180, 220] : [50, 150, 70];
    doc.setDrawColor(...c);
    doc.setLineWidth(h.cat === 'vigaPuente' ? 1 : 0.6);
    if (h.cat === 'barandilla') {
      doc.setLineDashPattern([1.5, 1], 0);
    }
    doc.line(hx1, hy, hx2, hy);
    doc.setLineDashPattern([], 0);
  });

  // Dibujar horizontales perpendiculares al corte (X)
  horizX.forEach(h => {
    const hx = toX(h.z);
    const hy = toY(h.y);
    const r = h.cat === 'vigaPuente' ? 1.5 : 1;
    const c = h.cat === 'vigaPuente' ? [180, 130, 30] : h.cat === 'barandilla' ? [100, 180, 220] : [50, 150, 70];
    doc.setDrawColor(...c);
    doc.setLineWidth(0.3);
    doc.setFillColor(255, 255, 255);
    doc.circle(hx, hy, r, 'FD');
  });

  // Dibujar plataformas
  plats.forEach(p => {
    const px = toX(p.z);
    const py = toY(p.y);
    const pw = Math.max(2, p.anchoPlat * scale);
    const ph = 1.2;
    doc.setFillColor(128, 0, 32);
    doc.setDrawColor(100, 0, 25);
    doc.setLineWidth(0.2);
    doc.rect(px, py - ph, pw, ph, 'FD');
    // Marca de achurado
    for (let lx = px + 1; lx < px + pw; lx += 1.5) {
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.1);
      doc.line(lx, py - ph, lx, py);
    }
  });

  // Cotas de altura (izquierda)
  const alturas = [0, ...new Set(verts.map(v => v.yTop))].sort((a, b) => a - b);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  alturas.forEach(alt => {
    const ay = toY(alt);
    if (ay >= y0 && ay <= y0 + areaH) {
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.1);
      doc.setLineDashPattern([0.5, 0.5], 0);
      doc.line(x0 + 1, ay, x0 + padX - 2, ay);
      doc.setLineDashPattern([], 0);
      doc.setTextColor(GRIS);
      doc.text(`${alt.toFixed(2)}m`, x0 + 1, ay - 1);
    }
  });
}

// ============================================================
// API pública
// ============================================================

/**
 * Genera y descarga un PDF A3 apaisado con el plano actual.
 *
 * @param {Object} opciones
 * @param {string} opciones.nombreDiseno
 * @param {Array} opciones.piezas
 * @param {Array} opciones.filas
 * @param {SVGElement} opciones.svgAlzado
 * @param {SVGElement} [opciones.svgPlanta]
 * @param {Object} [opciones.datosProyecto] — { cliente, ubicacion, planoNum, revision, cuit }
 */
export async function exportarPDF({ maia, nombreDiseno, piezas, filas, svgAlzado, svgPlanta, datosProyecto = {} }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' });
  const fecha = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const incluyeCorte = datosProyecto.incluirCorte && datosProyecto.corteX != null;
  const incluyePredio = !!datosProyecto.incluirPredio;
  const anexo = prepararAnexo(piezas, filas);
  const escenario = recuperar(maia);
  const totalPaginas = 1 + Number(!!escenario) + anexo.paginas + (svgPlanta ? 1 : 0) + (incluyeCorte ? 1 : 0) + (incluyePredio ? 1 : 0);

  // Cargar logos
  const logos = await cargarLogos();

  // Datos compartidos — calculamos métricas de la estructura
  const filasStr = filas.map(f => `${f.nombre} (Z=${f.z.toFixed(2)}m)`).join(', ');

  // Auto-calcular métricas de la estructura
  const verts = piezas.filter(p => p.categoria === 'vertical');
  const allXpos = verts.map(p => p.x);
  const allYpos = verts.map(p => p.y + (p.largo || 0));
  const allZpos = [...new Set(piezas.map(p => p.z ?? 0))];
  const pesoR = resumenPeso(piezas);
  const pesoTotal = pesoR.conocido;
  const anchoEst = allXpos.length ? (Math.max(...allXpos) - Math.min(...allXpos)) : 0;
  const altoEst = allYpos.length ? Math.max(...allYpos) : 0;
  const profEst = allZpos.length > 1 ? (Math.max(...allZpos) - Math.min(...allZpos)) : 0;
  const altPisos = [...new Set(
    piezas.filter(p => p.categoria === 'plataforma').map(p => p.y)
  )].sort((a, b) => a - b);

  const dimStr = `${anchoEst.toFixed(2)} × ${altoEst.toFixed(2)}${profEst > 0 ? ` × ${profEst.toFixed(2)}` : ''}m`;
  const altPisosStr = altPisos.length > 0 ? altPisos.map(a => `+${a.toFixed(2)}m`).join(', ') : '';

  const datos = {
    borradorMaia: !!origenMaia({ maia, piezas }),
    nombre: nombreDiseno || datosProyecto.nombre || 'Sin título',
    cliente: datosProyecto.cliente || '',
    evento: datosProyecto.evento || '',
    ubicacion: datosProyecto.ubicacion || '',
    fecha,
    filasStr,
    planoNum: datosProyecto.planoNum || '',
    revision: datosProyecto.revision || '01',
    escala: datosProyecto.escala || '1:100',
    // Métricas calculadas
    dimensiones: dimStr,
    pesoTotal: pesoTotal > 0 ? pesoTotal.toFixed(0) : '',
    pesoCompleto: pesoR.completo,
    cantPiezas: pesoR.cantidad,
    cantVerts: verts.length,
    cantNiveles: altPisos.length,
    altPisos: altPisosStr,
    // Datos técnicos del modal
    responsable: datosProyecto.responsable || '',
    matricula: datosProyecto.matricula || '',
    sobrecargaUso: datosProyecto.sobrecargaUso || 150,
    clasificacionViento: datosProyecto.clasificacionViento || '',
    observaciones: datosProyecto.observaciones || '',
  };

  // === PÁGINA 1: Alzado + Despiece ===
  const contentTop = dibujarHeader(doc, datos, logos);
  const contentBottom = H - FOOTER_H - 2;

  // Panel derecho: datos + despiece
  const panelX = W - M - PANEL_W;
  let panelY = dibujarCuadroDatos(doc, datos, panelX, contentTop + 1);
  const despiece = calcularDespiece(piezas);
  const despieceMaxH = contentBottom - panelY;
  dibujarDespiece(doc, despiece, panelX, panelY, despieceMaxH);

  // Vista alzado (imagen ocupa todo el espacio izquierdo)
  const imgAreaW = panelX - M - 4;
  const imgAreaH = contentBottom - contentTop - 2;

  if (svgAlzado) {
    try {
      const imgData = await rasterizeSVGElement(svgAlzado, 2);
      const svgRect = svgAlzado.getBoundingClientRect();
      const aspect = svgRect.width / svgRect.height;
      let imgW = imgAreaW;
      let imgH = imgW / aspect;
      if (imgH > imgAreaH) { imgH = imgAreaH; imgW = imgH * aspect; }
      // Centrar vertical
      const imgY = contentTop + 1 + (imgAreaH - imgH) / 2;
      doc.addImage(imgData, 'PNG', M, imgY, imgW, imgH);

      // Título vista
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(GRIS);
      doc.text('VISTA DE ALZADO FRONTAL', M, contentTop + 4);
    } catch (err) {
      console.warn('Error rasterizando alzado:', err);
      doc.setFontSize(8);
      doc.setTextColor(GRIS);
      doc.text('(Vista de alzado no disponible)', M + 30, contentTop + 40);
    }
  }

  let paginaActual = 1;
  dibujarFooter(doc, datos, logos, paginaActual, totalPaginas);

  // === PÁGINA 2: Planta (si hay SVG) ===
  if (svgPlanta) {
    paginaActual++;
    doc.addPage('a3', 'landscape');
    const ct2 = dibujarHeader(doc, datos, logos);

    try {
      const imgData = await rasterizeSVGElement(svgPlanta, 2);
      const svgRect = svgPlanta.getBoundingClientRect();
      const aspect = svgRect.width / svgRect.height;
      const fullW = W - M * 2;
      const fullH = contentBottom - ct2 - 2;
      let imgW = fullW;
      let imgH = imgW / aspect;
      if (imgH > fullH) { imgH = fullH; imgW = imgH * aspect; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(GRIS);
      doc.text('VISTA DE PLANTA', M, ct2 + 4);
      const imgY = ct2 + 6;
      doc.addImage(imgData, 'PNG', M, imgY, imgW, imgH);
    } catch (err) {
      console.warn('Error rasterizando planta:', err);
    }

    dibujarFooter(doc, datos, logos, paginaActual, totalPaginas);
  }

  // === PÁGINA CORTE TRANSVERSAL (si se pidió) ===
  if (incluyeCorte) {
    paginaActual++;
    doc.addPage('a3', 'landscape');
    const ctC = dibujarHeader(doc, datos, logos);
    const corteBottom = H - FOOTER_H - 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(GRIS);
    doc.text(`VISTA DE CORTE TRANSVERSAL — X = ${datosProyecto.corteX.toFixed(2)}m`, M, ctC + 4);

    // Dibujar corte transversal directamente con jsPDF
    dibujarCorteEnPDF(doc, piezas, filas, datosProyecto.corteX, M, ctC + 8, W - M * 2 - PANEL_W - 4, corteBottom - ctC - 10);

    // Panel derecho: resumen de corte
    const corteResumen = calcularResumenCorte(piezas, datosProyecto.corteX);
    dibujarResumenCorte(doc, corteResumen, W - M - PANEL_W, ctC + 1, corteBottom - ctC - 3);

    dibujarFooter(doc, datos, logos, paginaActual, totalPaginas);
  }

  // === PÁGINA PLANTA DE PREDIO (vectorial, por capas) ===
  if (incluyePredio) {
    paginaActual++;
    doc.addPage('a3', 'landscape');
    const ctP = dibujarHeader(doc, datos, logos);
    const bottomP = H - FOOTER_H - 2;
    const capas = datosProyecto.capasPredio?.length ? datosProyecto.capasPredio : capasPresentes(piezas).map(c => c.id);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(GRIS);
    doc.text('PLANTA DE PREDIO POR CAPAS', M, ctP + 4);
    const r = dibujarPlantaPredio(doc, piezas, capas, M, ctP + 6, W - M * 2 - PANEL_W - 4, bottomP - ctP - 6);
    dibujarLeyendaPredio(doc, piezas, capas, W - M - PANEL_W, ctP + 1, PANEL_W, bottomP - ctP - 1);
    dibujarFooter(doc, { ...datos, escala: `1:${r.escala}` }, logos, paginaActual, totalPaginas);
  }

  for (let i = 0; i < anexo.paginas; i++) {
    doc.addPage('a3','landscape');
    const top = dibujarHeader(doc, datos, logos);
    dibujarAnexo(doc, anexo, i, top);
    dibujarFooter(doc, { ...datos, anexo:true }, logos, ++paginaActual, totalPaginas);
  }

  if (escenario) {
    doc.addPage('a3','landscape');
    const top = dibujarHeader(doc, datos, logos);
    doc.setFont('helvetica','bold').setFontSize(16).setTextColor('#172332');
    doc.text('Escenario MAIA · Referencia conceptual', M, top+10);
    doc.setFontSize(11).setFont('helvetica','normal');
    medidas(escenario).forEach((linea,i)=>doc.text(linea,M,top+20+i*6));
    const {total,fondo,torre,techo,volumenes}=escenario;
    const k=Math.min(172/total,110/Math.max(fondo,torre,techo));
    const base=top+163;
    for(const [i,[x,z,w,d,y]] of volumenes.entries()){
      const color=['#476783','#c87118','#c87118','#008576'][i];
      doc.setDrawColor(color).setFillColor(color).setLineWidth(i===3?1:.3);
      const dx=(x+2570)*k;
      doc.rect(M+dx,base-(z+d)*k,w*k,d*k,i===3?'S':'F');
      if(i===3) doc.line(218+dx,base-y*k,218+dx+w*k,base-y*k);
      else doc.rect(218+dx,base-y*k,w*k,y*k,'F');
    }
    doc.text('PLANTA · Público abajo',M,base+8);
    doc.text('FRENTE',218,base+8);
    doc.text('Azul = piso    /    Naranja = torres PA    /    Verde = techo',M,base+16);
    doc.text('Huella inicial del piso con PA y techo vigentes. Torres y techo sin despiece, apoyos ni uniones definidos.',M,base+23);
    dibujarFooter(doc,{...datos,anexo:true},logos,++paginaActual,totalPaginas);
  }

  // Descargar
  const filename = (nombreDiseno || 'plano').replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ _-]/g, '') + '.pdf';
  doc.save(filename);
  return filename;
}
