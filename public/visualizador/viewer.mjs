import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js';
import { parseDesign } from './model.mjs';
import { sectorizar } from './sectores.mjs';
import { distanciaEncuadre } from './encuadre.mjs';

const $ = (selector) => document.querySelector(selector);
const sceneHost = $('#scene');
const fmt = (value) => value.toLocaleString('es-AR', { maximumFractionDigits: 2 });

let model = null;
let category = '';
let selected = -1;
let style = 'premium';
let explode = 0;
let sectores = { nombres: [], de: [] };
const ocultos = new Set();
let encuadreAutomatico = true;
let loadToken = 0;
let raf = 0;
let presentationViews = [];
let activePresentationView = '';
let cameraTween = null;
let tour = { running: false, index: 0, timer: 0 };

// Sin WebGL la página quedaba en blanco y sin aviso: se explica y se corta la carga del visor.
function sinVista3D() {
  const aviso = 'Este equipo o navegador no puede mostrar la vista 3D (WebGL desactivado o no disponible). Probá con Chrome actualizado, activá la aceleración por hardware o abrí el diseño en otro equipo.';
  const vacio = $('#empty');
  if (vacio) {
    vacio.hidden = false;
    vacio.innerHTML = '<strong>Vista 3D no disponible</strong><p></p>';
    vacio.querySelector('p').textContent = aviso;
  }
  $('#error').textContent = aviso;
  $('#error').hidden = false;
  document.querySelectorAll('header button, .views button, .bottomcontrols button').forEach((b) => { b.disabled = true; });
  const archivo = $('#file');
  if (archivo) archivo.disabled = true;
  throw Error('WebGL no disponible');
}
let renderer;
try {
  const prueba = document.createElement('canvas');
  if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) sinVista3D();
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
} catch (error) {
  if (error.message !== 'WebGL no disponible') sinVista3D();
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(sceneHost.clientWidth, sceneHost.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// La sombra solo se recalcula cuando cambia la escena, no en cada cuadro al orbitar.
renderer.shadowMap.autoUpdate = false;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('aria-label', 'Vista 3D del diseño. Arrastrá para orbitar, dos dedos para desplazar y pinch o rueda para acercar.');
sceneHost.append(renderer.domElement);

const scene = new THREE.Scene();
const FONDO = 0x1e2022;
scene.background = new THREE.Color(FONDO);
// Los metales reflejan un entorno neutro; sin él, un tubo galvanizado se ve casi negro.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.85;
pmrem.dispose();
// El alcance de la niebla se ajusta al tamaño de cada diseño (ajustarAmbiente).
const niebla = new THREE.Fog(FONDO, 60, 240);
scene.fog = niebla;

// Perspectiva para la vista general; Alzado, Planta y Lateral son proyecciones ortogonales:
// escala uniforme, sin fuga, para que las medidas se lean en proporción real.
const perspCam = new THREE.PerspectiveCamera(45, 1, 0.02, 240);
const orthoCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.01, 1000);
const ORTOGONALES = new Set(['front', 'top', 'side']);
let camera = perspCam;
let modoOrto = null;
let ortoMedioAlto = 10;
const controls = new OrbitControls(camera, renderer.domElement);
controls.minZoom = 0.15;
controls.maxZoom = 60;
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.92;
controls.minDistance = 1.5;
controls.maxDistance = 100;

const root = new THREE.Group();
const dimensionLayer = new THREE.Group();
const ghostLayer = new THREE.Group();
const labelLayer = new THREE.Group();
const referencia = crearFiguraHumana();
let mostrarPersona = true;
referencia.visible = false;
scene.add(root, dimensionLayer, ghostLayer, labelLayer, referencia);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.23 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(80, 80, 0xe30613, 0x4a4a45);
grid.material.transparent = true;
grid.material.opacity = 0.16;
scene.add(grid);

const hemi = new THREE.HemisphereLight(0xffffff, 0x4a453f, 0.9);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.position.set(-10, 16, 8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 80;
key.shadow.camera.left = -26;
key.shadow.camera.right = 26;
key.shadow.camera.top = 26;
key.shadow.camera.bottom = -26;
scene.add(key, key.target);

const rim = new THREE.PointLight(0xe30613, 28, 36);
rim.position.set(12, 7, -10);
scene.add(rim);

const materials = {
  wood: new THREE.MeshStandardMaterial({ color: 0x65432c, metalness: 0, roughness: 0.88, side: THREE.DoubleSide }),
  imported: new THREE.MeshStandardMaterial({ color: 0xe8b76b, metalness: 0.15, roughness: 0.7 }),
  tube: new THREE.MeshStandardMaterial({ color: 0xbfc3b8, metalness: 0.88, roughness: 0.2 }),
  tubeTechnical: new THREE.MeshStandardMaterial({ color: 0x2b2b29, metalness: 0.25, roughness: 0.58 }),
  brace: new THREE.MeshStandardMaterial({ color: 0x9aa092, metalness: 0.78, roughness: 0.24 }),
  platform: new THREE.MeshStandardMaterial({ color: 0x737b6e, metalness: 0.62, roughness: 0.28 }),
  platformTop: new THREE.MeshStandardMaterial({ color: 0xa6ac9e, metalness: 0.52, roughness: 0.34 }),
  head: new THREE.MeshStandardMaterial({ color: 0x2f322e, metalness: 0.72, roughness: 0.3 }),
  rail: new THREE.MeshStandardMaterial({ color: 0xcbd2c2, metalness: 0.82, roughness: 0.21 }),
  rosette: new THREE.MeshStandardMaterial({ color: 0x30342f, metalness: 0.8, roughness: 0.22 }),
  edge: new THREE.MeshStandardMaterial({ color: 0x41463f, metalness: 0.78, roughness: 0.26 }),
  profile: new THREE.MeshStandardMaterial({ color: 0x555b52, metalness: 0.74, roughness: 0.24 }),
  trussChord: new THREE.MeshStandardMaterial({ color: 0xb8bdb2, metalness: 0.84, roughness: 0.21 }),
  selected: new THREE.MeshStandardMaterial({ color: 0xe30613, metalness: 0.62, roughness: 0.2, emissive: 0x3c0004, emissiveIntensity: 0.28 }),
  ghost: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false }),
  dimension: new THREE.LineBasicMaterial({ color: 0xe30613, transparent: true, opacity: 0.9 }),
  festival: new THREE.MeshStandardMaterial({ color: 0x8d9189, metalness: 0.55, roughness: 0.35 }),
  route: new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.1, roughness: 0.8 }),
  area: new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide, depthWrite: false }),
  deck: new THREE.MeshStandardMaterial({ color: 0x6b4a2f, metalness: 0.05, roughness: 0.85, side: THREE.DoubleSide }),
  deckTechnical: new THREE.MeshStandardMaterial({ color: 0x8a8a84, metalness: 0.1, roughness: 0.7, side: THREE.DoubleSide }),
};
materials.festivalNegro = new THREE.MeshStandardMaterial({ color: 0x4a4e54, metalness: 0.35, roughness: 0.5 });
// Chapa perforada del antiavalancha: se ve el paño y, a través, la estructura de atrás.
materials.chapaNegra = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
materials.chapaPlata = new THREE.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
materials.placaNegra = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide });
materials.placaPlata = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 0.65, roughness: 0.35, side: THREE.DoubleSide });
const OPACIDAD_CHAPA = { chapaNegra: 0.62, chapaPlata: 0.55 };
materials.generadorCabina = new THREE.MeshStandardMaterial({ color: 0xc8161d, metalness: 0.25, roughness: 0.45, side: THREE.DoubleSide });
materials.generadorBase = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, metalness: 0.3, roughness: 0.6, side: THREE.DoubleSide });
materials.marker =new THREE.MeshStandardMaterial({ color: 0xe30613, metalness: 0.2, roughness: 0.5 });
// Áreas: superficies translúcidas, nunca cajas opacas. Color según el uso de cada área o recorrido.
const OPACIDAD_AREA = 0.22;
const porColor = new Map();
function materialDeColor(kind, color) {
  const key = `${kind}:${color}`;
  if (!porColor.has(key)) {
    const base = kind === 'area' ? materials.area : materials.route;
    const m = base.clone();
    if (color) m.color.set(color);
    porColor.set(key, m);
  }
  return porColor.get(key);
}

function crearFiguraHumana() {
  // Figura de referencia de 1,75 m para leer la escala de un vistazo.
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.85, metalness: 0 });
  const add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  add(new THREE.CylinderGeometry(0.07, 0.06, 0.86, 12), -0.1, 0.43, 0);
  add(new THREE.CylinderGeometry(0.07, 0.06, 0.86, 12), 0.1, 0.43, 0);
  add(new THREE.CylinderGeometry(0.2, 0.16, 0.62, 16), 0, 1.17, 0);
  add(new THREE.SphereGeometry(0.11, 16, 12), 0, 1.64, 0);
  add(new THREE.CylinderGeometry(0.045, 0.04, 0.62, 10), -0.26, 1.14, 0);
  add(new THREE.CylinderGeometry(0.045, 0.04, 0.62, 10), 0.26, 1.14, 0);
  g.userData.alto = 1.75;
  return g;
}

function rotuloSprite(texto) {
  const pad = 14, fs = 30;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `700 ${fs}px "Nunito Sans", system-ui, sans-serif`;
  c.width = Math.ceil(ctx.measureText(texto).width) + pad * 2;
  c.height = fs + pad * 1.4;
  ctx.font = `700 ${fs}px "Nunito Sans", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(16,16,15,0.82)';
  ctx.beginPath(); ctx.roundRect(0, 0, c.width, c.height, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
  ctx.fillText(texto, pad, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, depthTest: false, transparent: true }));
  const alto = 0.024;
  sprite.userData.escala = [alto * c.width / c.height, alto];
  sprite.scale.set(...sprite.userData.escala, 1);
  sprite.renderOrder = 10;
  return sprite;
}

// ─── Dibujo por lotes ───────────────────────────────────────
// Cada tramo es una instancia de una forma unitaria y las caras se unen por material.
// Un escenario de miles de piezas se dibuja con decenas de lotes en lugar de miles de mallas.
const formas = {
  tubo: new THREE.CylinderGeometry(1, 1, 1, 12),
  fino: new THREE.CylinderGeometry(1, 1, 1, 6),
  caja: new THREE.BoxGeometry(1, 1, 1),
  roseta: new THREE.TorusGeometry(0.061, 0.007, 6, 16),
};
let partes = []; // { forma, matriz | pts, indice, origen, primitiva, material }

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const EJE_Y = new THREE.Vector3(0, 1, 0);
const GIRO_ROSETA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const SIN_GIRO = new THREE.Quaternion();
const vector = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const matriz = (pos, giro, escala) => new THREE.Matrix4().compose(pos, giro, escala);

function lineParts(primitive) {
  const start = vector(primitive.a), end = vector(primitive.b);
  const dir = end.clone().sub(start);
  const length = dir.length();
  if (!length) return;
  const item = model.items[primitive.index];
  // El anillo de addRosette ya representa la roseta del parante: no se dibuja dos veces.
  if (primitive.kind === 'rosette' && item.category === 'vertical') return;
  const radius = Math.max(primitive.r, 0.003);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const giro = new THREE.Quaternion().setFromUnitVectors(EJE_Y, dir.normalize());
  const fino = radius < 0.0121;
  const sumar = (forma, m, material) => partes.push({ forma, matriz: m, indice: primitive.index, origen: primitive.a, primitiva: primitive, material });
  const fijo = { rosette: materials.rosette, grating: materials.edge, head: materials.head }[primitive.kind] ?? null;
  sumar(fino ? 'fino' : 'tubo', matriz(mid, giro, new THREE.Vector3(radius, length, radius)), fijo);
  if (fijo || ['imported', 'envelope', 'festival', 'festivalNegro', 'route', 'marker'].includes(primitive.kind)) return;

  const base = matriz(mid, giro, new THREE.Vector3(1, 1, 1));
  const local = (forma, pos, q, escala, material) => sumar(forma, base.clone().multiply(matriz(pos, q, escala)), material);
  const tapa = Math.max(radius * 1.35, 0.02);
  const puntas = () => { for (const y of [-length / 2, length / 2]) local('tubo', new THREE.Vector3(0, y, 0), SIN_GIRO, new THREE.Vector3(tapa, 0.012, tapa), materials.head); };
  if (item.category === 'vertical') {
    for (let y = -length / 2; y <= length / 2 + 0.001; y += 0.5) local('roseta', new THREE.Vector3(0, y, 0), GIRO_ROSETA, new THREE.Vector3(1, 1, 1), materials.rosette);
    puntas();
    if (length > 2.5) local('tubo', new THREE.Vector3(), SIN_GIRO, new THREE.Vector3(radius * 1.38, 0.14, radius * 1.38), materials.head);
  } else if (item.category === 'horizontalO' || item.category === 'barandilla') {
    puntas();
    for (const lado of [-1, 1]) local('caja', new THREE.Vector3(0.018 * lado, lado * (length / 2 - 0.055), 0), SIN_GIRO, new THREE.Vector3(0.12, 0.055, 0.065), materials.head);
  } else if (['diagonal', 'diagonalPlanta', 'diagonalLateral'].includes(item.category)) {
    puntas();
  }
}

function faceParts(primitive) {
  if (primitive.pts.length < 3) return;
  partes.push({ forma: 'cara', pts: primitive.pts, indice: primitive.index, origen: primitive.pts[0], primitiva: primitive, material: null });
}

function faceMaterial(points) {
  const o = vector(points[0]);
  const normal = new THREE.Vector3().crossVectors(vector(points[1]).sub(o), vector(points[2]).sub(o)).normalize();
  return Math.abs(normal.y) > 0.7 ? materials.platformTop : materials.platform;
}

function chooseMaterial(primitive) {
  if (primitive.kind === 'area') return materialDeColor('area', primitive.color);
  if (primitive.kind === 'route') return materialDeColor('route', primitive.color);
  if (primitive.kind === 'marker') return materials.marker;
  if (primitive.kind === 'deck') return style === 'technical' ? materials.deckTechnical : materials.deck;
  if (primitive.kind === 'wood' && style !== 'technical') return materials.wood;
  if (style === 'technical') return materials.tubeTechnical;
  if (primitive.kind === 'imported' || primitive.kind === 'envelope') return materials.imported;
  if (primitive.kind === 'head') return materials.head;
  if (primitive.kind === 'rail') return materials.rail;
  if (primitive.kind === 'rosette') return materials.rosette;
  if (primitive.kind === 'grating') return materials.edge;
  if (primitive.kind === 'brace') return materials.brace;
  if (primitive.kind === 'festival') return materials.festival;
  if (primitive.kind === 'festivalNegro') return materials.festivalNegro;
  if (['generadorCabina', 'generadorBase', 'chapaNegra', 'chapaPlata', 'placaNegra', 'placaPlata'].includes(primitive.kind)) return materials[primitive.kind];
  return materials.tube;
}

const variantes = new Map();
function conOpacidad(material, opacidad) {
  const clave = `${material.uuid}:${opacidad.toFixed(3)}`;
  if (!variantes.has(clave)) {
    const m = material.clone();
    m.transparent = true;
    m.opacity = opacidad;
    m.depthWrite = false;
    variantes.set(clave, m);
  }
  const m = variantes.get(clave);
  m.color.copy(material.color);
  return m;
}

const pieceVisible = (index) => (!category || model.items[index].category === category) && !ocultos.has(sectores.de[index]);

function materialDeParte(parte) {
  if (parte.indice === selected) return materials.selected;
  const p = parte.primitiva;
  const base = parte.material ?? (p?.type === 'face' && p.kind === 'plate' && style !== 'technical' ? faceMaterial(parte.pts) : chooseMaterial(p));
  const propia = p?.kind === 'area' ? OPACIDAD_AREA : OPACIDAD_CHAPA[p?.kind];
  const opacidad = (selected < 0 ? 1 : 0.2) * (propia ?? 1);
  return opacidad < 1 ? conOpacidad(base, opacidad) : base;
}

function limpiarLotes() {
  for (const lote of root.children) {
    if (lote.isInstancedMesh) lote.dispose(); else lote.geometry.dispose();
  }
  root.clear();
}

function resetRoot() {
  labelLayer.children.forEach(sp => { sp.material.map?.dispose(); sp.material.dispose(); });
  labelLayer.clear();
  limpiarLotes();
  dimensionLayer.clear();
  ghostLayer.clear();
  partes = [];
}

function buildScene() {
  resetRoot();
  if (!model) return;
  for (const primitive of model.primitives) (primitive.type === 'face' ? faceParts : lineParts)(primitive);
  addPieceSpecificGeometry();
  for (const l of model.labels ?? []) {
    const sp = rotuloSprite(l.text);
    sp.position.set(...l.pos);
    labelLayer.add(sp);
  }
  // Figura humana junto a la esquina frontal izquierda, fuera del diseño.
  referencia.position.set(model.min[0] - 1.2, 0, model.max[2] + 1.2);
  referencia.visible = mostrarPersona;
  buildDimensions();
  ajustarAmbiente();
  applyVisualState();
  frameModel();
}

// Niebla, sombra y alcance de la cámara proporcionales al diseño abierto.
function ajustarAmbiente() {
  const c = vector(model.center);
  const radio = Math.max(Math.hypot(...model.max.map((v, i) => v - model.min[i])) / 2, 3);
  niebla.near = radio * 8;
  niebla.far = radio * 26;
  controls.maxDistance = Math.max(100, radio * 14);
  key.position.set(c.x - radio * 0.7, c.y + radio * 1.3, c.z + radio * 0.9);
  key.target.position.copy(c);
  Object.assign(key.shadow.camera, { left: -radio, right: radio, top: radio, bottom: -radio, near: 0.5, far: radio * 4 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = radio / 600;
  rim.position.set(c.x + radio, c.y + radio * 0.5, c.z - radio);
  rim.distance = radio * 3;
  floor.position.x = grid.position.x = c.x;
  floor.position.z = grid.position.z = c.z;
}

function desplazamiento(parte) {
  if (!explode) return [0, 0];
  const dx = parte.origen[0] - model.center[0], dz = parte.origen[2] - model.center[2];
  const l = Math.hypot(dx, dz);
  return l > 0.001 ? [dx / l * explode, dz / l * explode] : [0, 0];
}

function applyVisualState() {
  if (!model) return;
  limpiarLotes();
  const lotes = new Map();
  for (const parte of partes) {
    if (!pieceVisible(parte.indice)) continue;
    const material = materialDeParte(parte);
    const clave = `${parte.forma}:${material.uuid}`;
    if (!lotes.has(clave)) lotes.set(clave, { forma: parte.forma, material, partes: [] });
    lotes.get(clave).partes.push(parte);
  }
  const m = new THREE.Matrix4();
  for (const { forma, material, partes: lista } of lotes.values()) {
    let lote;
    const indices = [];
    if (forma === 'cara') {
      const pos = [];
      for (const parte of lista) {
        const [ox, oz] = desplazamiento(parte), p = parte.pts;
        for (let i = 1; i < p.length - 1; i++) {
          for (const v of [p[0], p[i], p[i + 1]]) pos.push(v[0] + ox, v[1], v[2] + oz);
          indices.push(parte.indice);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geometry.computeVertexNormals();
      lote = new THREE.Mesh(geometry, material);
    } else {
      lote = new THREE.InstancedMesh(formas[forma], material, lista.length);
      lista.forEach((parte, i) => {
        const [ox, oz] = desplazamiento(parte);
        m.copy(parte.matriz);
        m.elements[12] += ox;
        m.elements[14] += oz;
        lote.setMatrixAt(i, m);
        indices.push(parte.indice);
      });
    }
    lote.userData.indices = indices;
    lote.castShadow = forma !== 'fino' && !material.transparent;
    lote.receiveShadow = true;
    root.add(lote);
  }
  document.body.classList.toggle('technical', style === 'technical');
  scene.background.set(style === 'technical' ? 0xf5f5f2 : FONDO);
  scene.environmentIntensity = style === 'technical' ? 0.5 : 0.85;
  niebla.color.copy(scene.background);
  floor.visible = style !== 'technical';
  grid.material.opacity = style === 'technical' ? 0.13 : 0.16;
  renderer.shadowMap.needsUpdate = true;
  requestRender();
}

function addPieceSpecificGeometry() {
  for (const item of model.items) {
    if (!item.rendered || item.representation) continue;
    const p = item.raw;
    if (item.category === 'plataforma') addPlatformDetails(item);
    if (item.category === 'vigaPuente' || item.category === 'horizontalU') addUProfile(item);
    if (item.category === 'vigaIPN') addIProfile(item);
    if (item.category === 'celosia' || item.category === 'truss') addSpatialTruss(item);
  }
}

function addPlatformDetails(item) {
  const p = item.raw;
  const length = Number(p.largo);
  const width = Number(p.anchoPlat);
  if (!Number.isFinite(length) || !Number.isFinite(width)) return;
  const height = 0.075;
  const railSize = 0.035;
  addOrientedBox(item, length, railSize, railSize, { y: height + 0.012, cross: -width / 2 + railSize / 2, material: materials.edge });
  addOrientedBox(item, length, railSize, railSize, { y: height + 0.012, cross: width / 2 - railSize / 2, material: materials.edge });
  for (let cross = -width / 2 + 0.11; cross < width / 2 - 0.06; cross += 0.11) {
    addOrientedBox(item, length, 0.012, 0.01, { y: height + 0.026, cross, material: materials.platformTop });
  }
}

function addUProfile(item) {
  const p = item.raw;
  const length = Number(p.largo);
  if (!Number.isFinite(length)) return;
  const height = item.category === 'vigaPuente' ? 0.18 : 0.12;
  const width = item.category === 'vigaPuente' ? 0.16 : 0.11;
  const wall = 0.026;
  addOrientedBox(item, length, wall, width, { y: height, material: materials.profile });
  addOrientedBox(item, length, height, wall, { y: height / 2, cross: -width / 2 + wall / 2, material: materials.profile });
  addOrientedBox(item, length, height, wall, { y: height / 2, cross: width / 2 - wall / 2, material: materials.profile });
  addProfileEnd(item, 0, height, width);
  addProfileEnd(item, length, height, width);
}

function addIProfile(item) {
  const p = item.raw;
  const length = Number(p.largo);
  if (!Number.isFinite(length)) return;
  const height = 0.22;
  const flange = 0.16;
  const wall = 0.028;
  addOrientedBox(item, length, wall, flange, { y: 0.02, material: materials.profile });
  addOrientedBox(item, length, wall, flange, { y: height, material: materials.profile });
  addOrientedBox(item, length, height, wall, { y: height / 2, material: materials.profile });
  addProfileEnd(item, 0, height, flange);
  addProfileEnd(item, length, height, flange);
}

function addSpatialTruss(item) {
  const p = item.raw;
  const length = Number(p.largo);
  if (!Number.isFinite(length)) return;
  const height = Number.isFinite(Number(p.alto)) ? Number(p.alto) : 0.5;
  const depth = 0.34;
  const radius = 0.018;
  for (const cross of [-depth / 2, depth / 2]) {
    addDetailTube(item, pointOnPiece(p, 0, 0, cross), pointOnPiece(p, length, 0, cross), radius, materials.trussChord);
    addDetailTube(item, pointOnPiece(p, 0, height, cross), pointOnPiece(p, length, height, cross), radius, materials.trussChord);
  }
  const panels = Math.max(3, Math.round(length / 0.52));
  for (let index = 0; index <= panels; index++) {
    const u = index * length / panels;
    addDetailTube(item, pointOnPiece(p, u, 0, -depth / 2), pointOnPiece(p, u, height, depth / 2), 0.011, materials.brace);
    addDetailTube(item, pointOnPiece(p, u, height, -depth / 2), pointOnPiece(p, u, 0, depth / 2), 0.011, materials.brace);
  }
  for (let index = 0; index < panels; index++) {
    const a = index * length / panels;
    const b = (index + 1) * length / panels;
    addDetailTube(item, pointOnPiece(p, a, index % 2 ? height : 0, -depth / 2), pointOnPiece(p, b, index % 2 ? 0 : height, -depth / 2), 0.011, materials.brace);
    addDetailTube(item, pointOnPiece(p, a, index % 2 ? 0 : height, depth / 2), pointOnPiece(p, b, index % 2 ? height : 0, depth / 2), 0.011, materials.brace);
  }
}

function addProfileEnd(item, u, height, width) {
  addOrientedBox(item, 0.045, height, width, { u: u - 0.0225, y: height / 2, material: materials.head });
}

function addOrientedBox(item, length, height, width, options = {}) {
  const p = item.raw;
  const u = Number(options.u ?? 0);
  const y = Number(options.y ?? 0);
  const cross = Number(options.cross ?? 0);
  const material = options.material ?? materials.profile;
  const medidas = p.orientacion === 'z' ? new THREE.Vector3(width, height, length) : new THREE.Vector3(length, height, width);
  const centro = vector(pointOnPiece(p, u + length / 2, y, cross));
  partes.push({ forma: 'caja', matriz: matriz(centro, SIN_GIRO, medidas), indice: item.index, origen: pointOnPiece(p, u, 0, cross), primitiva: null, material });
}

function addDetailTube(item, a, b, radius, material) {
  const start = vector(a), dir = vector(b).sub(start);
  const length = dir.length();
  if (!length) return;
  const mid = start.addScaledVector(dir, 0.5);
  const giro = new THREE.Quaternion().setFromUnitVectors(EJE_Y, dir.normalize());
  partes.push({ forma: radius < 0.0121 ? 'fino' : 'tubo', matriz: matriz(mid, giro, new THREE.Vector3(radius, length, radius)), indice: item.index, origen: a, primitiva: null, material });
}

function pointOnPiece(piece, u = 0, y = 0, cross = 0) {
  const x = Number(piece.x) || 0;
  const baseY = Number(piece.y) || 0;
  const z = Number(piece.z) || 0;
  return piece.orientacion === 'z'
    ? [x + cross, baseY + y, z + u]
    : [x + u, baseY + y, z + cross];
}

function buildDimensions() {
  const [minX, minY, minZ] = model.min;
  const [maxX, maxY, maxZ] = model.max;
  floor.position.y = minY - 0.02;
  grid.position.y = minY - 0.015;
  const y = minY + 0.02;
  const linePoints = [
    [minX, y, minZ],
    [maxX, y, minZ],
    [maxX, y, maxZ],
    [minX, y, maxZ],
    [minX, y, minZ],
  ].map((p) => new THREE.Vector3(...p));
  const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);
  dimensionLayer.add(new THREE.Line(geometry, materials.dimension));

  const box = new THREE.Box3(
    new THREE.Vector3(minX, minY, minZ),
    new THREE.Vector3(maxX, maxY, maxZ)
  );
  const helper = new THREE.Box3Helper(box, 0xe30613);
  helper.material.transparent = true;
  helper.material.opacity = 0.22;
  dimensionLayer.add(helper);
}

function frameModel(mode = 'iso') {
  if (!model) return;
  encuadreAutomatico = mode === 'iso';
  const pose = poseForMode(mode);
  setCameraPose(pose);
  requestRender();
}

function poseForMode(mode = 'iso') {
  const size = new THREE.Vector3(
    model.max[0] - model.min[0],
    model.max[1] - model.min[1],
    model.max[2] - model.min[2]
  );
  const center = new THREE.Vector3(...model.center);
  const span = Math.max(size.x, size.y, size.z, 1);
  if (mode === 'iso') return { ...posicionPerspectiva(center), mode };
  const positions = {
    front: [center.x, center.y, center.z + span * 4],
    top: [center.x, center.y + span * 4, center.z],
    side: [center.x + span * 4, center.y, center.z],
  };
  const [x, y, z] = positions[mode] ?? positions.front;
  return { position: [x, y, z], target: [center.x, center.y, center.z], mode };
}

const DIRECCION_ISO = [0.52, 0.42, 1];
function posicionPerspectiva(center) {
  const aspect = sceneHost.clientWidth / Math.max(sceneHost.clientHeight, 1);
  const d = Math.max(distanciaEncuadre(model.min, model.max, DIRECCION_ISO, perspCam.fov, aspect, 1.14), 2);
  // Se apunta algo por debajo del centro para que los controles no tapen la base.
  const target = center.clone();
  target.y -= d * Math.tan(THREE.MathUtils.degToRad(perspCam.fov / 2)) * 0.14;
  return { position: target.clone().add(vector(DIRECCION_ISO).normalize().multiplyScalar(d)).toArray(), target: target.toArray() };
}

function usarCamara(mode) {
  const orto = ORTOGONALES.has(mode);
  modoOrto = orto ? mode : null;
  const next = orto ? orthoCam : perspCam;
  if (camera !== next) { camera = next; controls.object = next; }
  controls.enableRotate = !orto;
  scene.fog = orto ? null : niebla;
  document.body.classList.toggle('ortogonal', orto);
}

function setCameraPose(pose) {
  const [x, y, z] = pose.position;
  const [tx, ty, tz] = pose.target;
  const size = model
    ? [model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2]]
    : [20, 20, 20];
  const span = Math.max(...size, 1);
  usarCamara(pose.mode);
  if (modoOrto) {
    // Encuadre: el plano de la vista entra completo con 12 % de margen.
    // +3 m de margen horizontal para que entre la figura humana de referencia.
    const [w, h] = { front: [size[0] + 3, size[1]], top: [size[0] + 3, size[2] + 3], side: [size[2] + 3, size[1]] }[modoOrto];
    const aspect = sceneHost.clientWidth / Math.max(sceneHost.clientHeight, 1);
    ortoMedioAlto = Math.max(h / 2, w / 2 / aspect, 1) * 1.12;
    orthoCam.up.set(...(modoOrto === 'top' ? [0, 0, -1] : [0, 1, 0]));
    orthoCam.zoom = pose.zoom ?? 1;
    orthoCam.near = 0.01;
    orthoCam.far = span * 12;
  } else {
    camera.near = Math.max(span / 500, 0.01);
    camera.far = Math.max(span * 12, controls.maxDistance * 2);
  }
  camera.position.set(x, y, z);
  controls.target.set(tx, ty, tz);
  resize();
  controls.update();
}

function requestRender() {
  if (!raf) raf = requestAnimationFrame(render);
}

function render() {
  raf = 0;
  updateCameraTween();
  controls.update();
  ajustarRotulos();
  renderer.render(scene, camera);
  actualizarEscala();
  if (controls.enableDamping) requestRender();
}

// Con sizeAttenuation desactivado, la perspectiva mantiene el tamaño en pantalla, pero la
// ortogonal lo toma en metros: se escala por los metros visibles para igualar el tamaño.
function ajustarRotulos() {
  const k = modoOrto ? (orthoCam.top - orthoCam.bottom) / orthoCam.zoom / (2 * Math.tan(THREE.MathUtils.degToRad(perspCam.fov / 2))) : 1;
  for (const sp of labelLayer.children) sp.scale.set(sp.userData.escala[0] * k, sp.userData.escala[1] * k, 1);
}

// Barra de escala gráfica: solo en proyecciones ortogonales, donde la escala es uniforme.
let escalaPrevia = '';
function actualizarEscala() {
  const el = $('#escala');
  if (!el) return;
  if (!modoOrto) { if (!el.hidden) el.hidden = true; escalaPrevia = ''; return; }
  const pxPorMetro = sceneHost.clientHeight / ((orthoCam.top - orthoCam.bottom) / orthoCam.zoom);
  const L = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find(v => v * pxPorMetro >= 70) ?? 200;
  const clave = `${L}:${Math.round(L * pxPorMetro)}`;
  if (clave === escalaPrevia) return;
  escalaPrevia = clave;
  el.hidden = false;
  el.querySelector('i').style.width = `${Math.round(L * pxPorMetro)}px`;
  el.querySelector('b').textContent = `${fmt(L)} m`;
}

function updateCameraTween() {
  if (!cameraTween) return;
  const elapsed = performance.now() - cameraTween.startedAt;
  const t = Math.min(elapsed / cameraTween.duration, 1);
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
  controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
  if (t >= 1) cameraTween = null;
}

function animateCameraTo(view, duration = 900, interruptTour = true) {
  if (interruptTour) stopTour(false);
  encuadreAutomatico = false;
  activePresentationView = view.name;
  // No se interpola entre proyecciones distintas: las vistas ortogonales se aplican directo.
  if (ORTOGONALES.has(view.mode) || modoOrto) {
    cameraTween = null;
    setCameraPose(view);
  } else cameraTween = {
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPosition: new THREE.Vector3(...view.position),
    toTarget: new THREE.Vector3(...view.target),
    startedAt: performance.now(),
    duration,
  };
  if (view.style) {
    style = view.style;
    document.querySelectorAll('[data-style]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.style === style)));
  }
  if (typeof view.explode === 'number') {
    explode = view.explode;
    $('#explode').value = String(explode);
  }
  category = view.category ?? '';
  $('#category').value = category;
  selected = view.selected ?? -1;
  if (Array.isArray(view.ocultos)) {
    ocultos.clear();
    view.ocultos.filter((n) => sectores.nombres.some((x) => x.nombre === n)).forEach((n) => ocultos.add(n));
    renderSectores();
  }
  $('#selection').hidden = selected < 0;
  rebuildList();
  applyVisualState();
  renderPresentationViews();
  setPresentationStatus(`Vista activa: ${view.name}`);
}

function setupPresentationViews() {
  if (!model) return;
  presentationViews = [...defaultPresentationViews(), ...loadCustomViews()];
  activePresentationView = 'General';
  renderPresentationViews();
  setPresentationStatus(`${presentationViews.length} vistas listas para presentar.`);
}

function defaultPresentationViews() {
  return [
    { name: 'General', ...poseForMode('iso'), style: 'premium', explode: 0 },
    { name: 'Frente técnico', ...poseForMode('front'), style: 'technical', explode: 0 },
    { name: 'Planta comercial', ...poseForMode('top'), style: 'premium', explode: 0.45 },
    { name: 'Lateral', ...poseForMode('side'), style: 'technical', explode: 0 },
  ];
}

function viewFromCamera(name) {
  return {
    name,
    position: camera.position.toArray(),
    target: controls.target.toArray(),
    mode: modoOrto ?? 'libre',
    zoom: modoOrto ? orthoCam.zoom : undefined,
    style,
    explode,
    category,
    selected,
    ocultos: [...ocultos],
    custom: true,
  };
}

function storageKey() {
  return `masalto-layout:presentacion:${model?.name ?? 'sin-diseno'}`;
}

function loadCustomViews() {
  try {
    const raw = localStorage.getItem(storageKey());
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(isSavedView) : [];
  } catch {
    return [];
  }
}

function saveCustomViews(views) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(views.filter((view) => view.custom)));
  } catch {
    setPresentationStatus('No se pudo guardar la vista en este navegador.');
  }
}

function isSavedView(view) {
  return view
    && typeof view.name === 'string'
    && Array.isArray(view.position)
    && view.position.length === 3
    && Array.isArray(view.target)
    && view.target.length === 3;
}

function renderPresentationViews() {
  const host = $('#saved-views');
  if (!host) return;
  host.replaceChildren(...presentationViews.map((view) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(view.name === activePresentationView));
    const name = document.createElement('span');
    const type = document.createElement('span');
    name.textContent = view.name;
    type.textContent = view.custom ? 'Guardada' : 'Base';
    button.append(name, type);
    button.onclick = () => animateCameraTo(view);
    return button;
  }));
}

function setPresentationStatus(text) {
  const status = $('#presentation-status');
  if (status) status.textContent = text;
}

function toggleTour() {
  if (!model || !presentationViews.length) return;
  if (tour.running) {
    stopTour();
    return;
  }
  tour.running = true;
  tour.index = 0;
  $('#tour').textContent = 'Pausar';
  setPresentationStatus('Recorrido automático activo.');
  runTourStep();
}

function runTourStep() {
  if (!tour.running || !presentationViews.length) return;
  const view = presentationViews[tour.index % presentationViews.length];
  tour.index += 1;
  animateCameraTo(view, 1100, false);
  tour.timer = window.setTimeout(runTourStep, 3300);
}

function stopTour(updateStatus = true) {
  if (tour.timer) window.clearTimeout(tour.timer);
  tour.running = false;
  tour.timer = 0;
  const button = $('#tour');
  if (button) button.textContent = 'Recorrido';
  if (updateStatus) setPresentationStatus('Recorrido detenido.');
}

function saveCurrentView() {
  if (!model) return;
  const customCount = presentationViews.filter((view) => view.custom).length + 1;
  const view = viewFromCamera(`Vista ${customCount}`);
  presentationViews.push(view);
  activePresentationView = view.name;
  saveCustomViews(presentationViews);
  renderPresentationViews();
  setPresentationStatus(`Vista guardada: ${view.name}`);
}

function resetPresentationViews() {
  if (!model) return;
  try {
    localStorage.removeItem(storageKey());
  } catch {
    setPresentationStatus('No se pudo borrar el guardado local.');
  }
  setupPresentationViews();
}

function capturePng() {
  if (!model) return;
  renderer.render(scene, camera);
  const slug = model.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'masalto-layout';
  const filename = `${slug}-visualizador-masalto-layout.png`;
  const saveUrl = (url) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    setPresentationStatus('Captura PNG generada desde la vista actual.');
  };
  if (typeof renderer.domElement.toBlob === 'function') {
    renderer.domElement.toBlob((blob) => {
      if (!blob) {
        setPresentationStatus('La captura no está disponible en este navegador.');
        return;
      }
      const url = URL.createObjectURL(blob);
      saveUrl(url);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
    return;
  }
  if (typeof renderer.domElement.toDataURL === 'function') {
    saveUrl(renderer.domElement.toDataURL('image/png'));
    return;
  }
  setPresentationStatus('La captura no está disponible en este navegador.');
}

async function togglePresentationMode() {
  const entering = !document.body.classList.contains('presenting');
  document.body.classList.toggle('presenting', entering);
  $('#present').textContent = entering ? 'Salir' : 'Pantalla';
  try {
    if (entering && document.fullscreenElement !== $('#drop') && $('#drop').requestFullscreen) {
      await $('#drop').requestFullscreen();
    } else if (!entering && document.fullscreenElement) {
      await document.exitFullscreen();
    }
  } catch {
    setPresentationStatus(entering ? 'Modo presentación activo.' : 'Modo presentación cerrado.');
  }
  window.setTimeout(resize, 80);
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && document.body.classList.contains('presenting')) {
    document.body.classList.remove('presenting');
    $('#present').textContent = 'Pantalla';
    window.setTimeout(resize, 80);
  }
});

let aspectoPrevio = 0;
function resize() {
  const { clientWidth, clientHeight } = sceneHost;
  const aspect = clientWidth / Math.max(clientHeight, 1);
  renderer.setSize(clientWidth, clientHeight);
  perspCam.aspect = aspect;
  perspCam.updateProjectionMatrix();
  Object.assign(orthoCam, { left: -ortoMedioAlto * aspect, right: ortoMedioAlto * aspect, top: ortoMedioAlto, bottom: -ortoMedioAlto });
  orthoCam.updateProjectionMatrix();
  // Al girar el teléfono, la perspectiva inicial se vuelve a encuadrar si nadie la movió.
  if (model && encuadreAutomatico && !modoOrto && Math.abs(aspect - aspectoPrevio) > 0.05) {
    aspectoPrevio = aspect;
    const pose = posicionPerspectiva(vector(model.center));
    camera.position.set(...pose.position);
    controls.target.set(...pose.target);
  }
  aspectoPrevio = aspect;
  requestRender();
}

new ResizeObserver(resize).observe(sceneHost);
controls.addEventListener('change', requestRender);
controls.addEventListener('start', () => { encuadreAutomatico = false; });

function fail(error) {
  $('#error').textContent = error.message || String(error);
  $('#error').hidden = false;
}

function load(text, source) {
  const next = parseDesign(text);
  model = next;
  selected = -1;
  category = '';
  explode = 0;
  sectores = sectorizar(model.items);
  ocultos.clear();
  renderSectores();
  $('#ficha').hidden = true;
  $('#explode').value = '0';
  $('#error').hidden = true;
  $('#empty').hidden = !!model.primitives.length;
  $('#name').textContent = model.name;
  $('#source').textContent = source;
  $('#count').textContent = `${model.items.filter((item) => item.rendered).length} / ${model.items.length} representadas`;
  const simplified = model.items.filter(item => item.representation).length;
  $('#coverage').textContent = simplified ? `${simplified} piezas especiales en esquema: contorno guardado o envolvente dimensional, sin detalle de fabricación.` : '';
  $('#summary').textContent = model.weight === null ? 'Peso incompleto en el archivo' : `${fmt(model.weight)} kg declarados en el archivo`;
  $('#dimensions').textContent = model.primitives.length
    ? `${model.max.map((value, index) => fmt(value - model.min[index])).join(' x ')} m (X · Y · Z)`
    : 'Sin geometría representable';
  $('#category').replaceChildren(
    new Option('Todas', ''),
    ...[...new Set(model.items.map((item) => item.category))].sort().map((itemCategory) => new Option(itemCategory, itemCategory))
  );
  $('#issues').replaceChildren(...model.issues.map((issue) => {
    const li = document.createElement('li');
    li.textContent = issue;
    return li;
  }));
  $('#warning-count').textContent = model.issues.length ? `${model.issues.length} observaciones de representación` : 'Alcance de esta prueba';
  $('#warnings').open = !!model.issues.length;
  $('#selection').hidden = true;
  rebuildList();
  buildScene();
  setupPresentationViews();
}

function renderSectores() {
  const host = $('#sectores');
  host.hidden = sectores.nombres.length < 2;
  const boton = (texto, activo, accion) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.setAttribute('aria-pressed', String(activo));
    b.onclick = accion;
    return b;
  };
  const cambio = () => { if (selected >= 0 && !pieceVisible(selected)) select(-1); else applyVisualState(); renderSectores(); };
  const scroll = host.scrollLeft;
  host.replaceChildren(
    boton('Ver todo', !ocultos.size, () => { ocultos.clear(); cambio(); }),
    ...sectores.nombres.map(({ nombre, cantidad }) => boton(`${nombre} (${cantidad})`, !ocultos.has(nombre), () => {
      if (!ocultos.delete(nombre)) ocultos.add(nombre);
      cambio();
    })),
  );
  host.scrollLeft = scroll;
}

function rebuildList() {
  if (!model) return;
  const groups = new Map();
  for (const item of model.items) {
    if (category && item.category !== category) continue;
    const key = `${item.category}|${item.ref}|${item.name}`;
    if (!groups.has(key)) groups.set(key, { item, count: 0 });
    groups.get(key).count++;
  }
  $('#list').replaceChildren(...[...groups.values()].map(({ item, count }) => {
    const button = document.createElement('button');
    button.className = item.rendered ? '' : 'unsupported';
    button.setAttribute('aria-pressed', String(selected === item.index));
    const name = document.createElement('span');
    const quantity = document.createElement('span');
    name.textContent = item.name + (item.representation ? ' (esquema)' : item.rendered ? '' : ' (sin vista)');
    quantity.textContent = count;
    button.append(name, quantity);
    button.onclick = () => select(item.index);
    return button;
  }));
}

function select(index) {
  selected = index;
  $('#selection').hidden = index < 0;
  if (index >= 0) {
    const item = model.items[index];
    $('#detail').textContent = `${item.name} · Ref. ${item.ref}. ${item.rendered ? 'Seleccionada en rojo.' : 'Esta pieza no está representada.'} Selección individual.`;
    $('#ficha').textContent = `${item.name} · Ref. ${item.ref} · ${sectores.de[index]}`;
  }
  $('#ficha').hidden = index < 0;
  rebuildList();
  applyVisualState();
}

function pick(event) {
  if (!model) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(root.children, false)[0];
  select(hit ? hit.object.userData.indices[hit.instanceId ?? hit.faceIndex] : -1);
}

// Un toque o clic sin arrastrar selecciona; arrastrar orbita y dos dedos acercan.
let toque = null;
renderer.domElement.addEventListener('pointerdown', (event) => {
  toque = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY, t: performance.now() } : null;
});
renderer.domElement.addEventListener('pointerup', (event) => {
  if (toque && event.isPrimary && Math.hypot(event.clientX - toque.x, event.clientY - toque.y) < 6 && performance.now() - toque.t < 450) pick(event);
  toque = null;
});

$('#clear').onclick = () => select(-1);
$('#category').onchange = (event) => {
  category = event.target.value;
  selected = -1;
  $('#selection').hidden = true;
  applyVisualState();
  rebuildList();
};

async function openFile(file) {
  if (!file) return;
  const token = ++loadToken;
  try {
    if (file.size > 15 * 1024 * 1024) throw Error('El archivo supera 15 MB.');
    const text = await file.text();
    if (token === loadToken) load(text, `Archivo local: ${file.name}`);
  } catch (error) {
    if (token === loadToken) fail(error);
  } finally {
    $('#file').value = '';
  }
}

$('#file').onchange = (event) => openFile(event.target.files[0]);
async function openExample(path) {
  const token = ++loadToken;
  try {
    const response = await fetch(path);
    if (!response.ok) throw Error('No se pudo abrir el ejemplo.');
    const text = await response.text();
    if (token === loadToken) load(text, 'Ejemplo guardado del proyecto · No es una obra validada');
  } catch (error) {
    if (token === loadToken) fail(error);
  }
};

$('#example').onclick = () => openExample('./ejemplo.masalto.json');
$('#special-example').onclick = () => openExample('./ejemplo-especiales.masalto.json');

$('#drop').ondragover = (event) => {
  event.preventDefault();
  $('#drop').classList.add('over');
};
$('#drop').ondragleave = () => $('#drop').classList.remove('over');
$('#drop').ondrop = (event) => {
  event.preventDefault();
  $('#drop').classList.remove('over');
  openFile(event.dataTransfer.files[0]);
};

for (const button of document.querySelectorAll('[data-view]')) {
  button.onclick = () => {
    stopTour(false);
    document.querySelectorAll('[data-view]').forEach((viewButton) => viewButton.setAttribute('aria-pressed', String(viewButton === button)));
    frameModel(button.dataset.view);
  };
}

for (const button of document.querySelectorAll('[data-style]')) {
  button.onclick = () => {
    stopTour(false);
    style = button.dataset.style;
    document.querySelectorAll('[data-style]').forEach((styleButton) => styleButton.setAttribute('aria-pressed', String(styleButton === button)));
    applyVisualState();
  };
}

$('#fit').onclick = () => {
  stopTour(false);
  const pressed = [...document.querySelectorAll('[data-view]')].find((button) => button.getAttribute('aria-pressed') === 'true');
  frameModel(pressed?.dataset.view ?? 'iso');
};
$('#explode').oninput = (event) => {
  stopTour(false);
  explode = Number(event.target.value);
  applyVisualState();
};
$('#focus').onclick = () => {
  stopTour(false);
  if (!model || selected < 0) return;
  const box = new THREE.Box3();
  for (const p of model.primitives) if (p.index === selected) (p.type === 'face' ? p.pts : [p.a, p.b]).forEach((v) => box.expandByPoint(vector(v)));
  if (box.isEmpty()) return;
  encuadreAutomatico = false;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 0.8);
  if (modoOrto) {
    usarCamara('iso');
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === 'iso')));
  }
  controls.target.copy(center);
  camera.position.copy(center.clone().add(new THREE.Vector3(span * 1.8, span * 1.1, span * 1.8)));
  controls.update();
  requestRender();
};
// Los diseños no declaran de qué lado está el público: este botón pasa al lado opuesto.
$('#lado').onclick = () => {
  if (!model) return;
  stopTour(false);
  encuadreAutomatico = false;
  const t = controls.target;
  camera.position.set(2 * t.x - camera.position.x, camera.position.y, 2 * t.z - camera.position.z);
  controls.update();
  requestRender();
};
$('#tour').onclick = toggleTour;
$('#persona').onclick = () => {
  mostrarPersona = !mostrarPersona;
  referencia.visible = mostrarPersona && !!model;
  $('#persona').setAttribute('aria-pressed', String(mostrarPersona));
  requestRender();
};
$('#capture').onclick = capturePng;
$('#present').onclick = togglePresentationMode;
$('#save-view').onclick = saveCurrentView;
$('#reset-views').onclick = resetPresentationViews;

window.addEventListener('keydown', (event) => {
  if (event.key === 'Home') {
    event.preventDefault();
    $('#fit').click();
  }
});

resize();
const transferId = new URLSearchParams(location.hash.slice(1)).get('proyecto');
if (transferId) {
  try {
    // IndexedDB primero (transferencia desde el editor); sessionStorage como respaldo.
    let text = null;
    try {
      const data = await new Promise((resolve, reject) => {
        const req = indexedDB.open('masalto-layout', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('datos');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const g = db.transaction('datos', 'readonly').objectStore('datos').get(`visor:${transferId}`);
          g.onsuccess = () => resolve(g.result);
          g.onerror = () => reject(g.error);
        };
      });
      if (data) text = typeof data === 'string' ? data : JSON.stringify(data);
    } catch { /* usar respaldo */ }
    if (!text) text = sessionStorage.getItem(`masalto:visor:${transferId}`);
    if (!text) throw Error('No se encontró el diseño. Volvé a Layout y pulsá Ver en 3D, o abrí el archivo guardado.');
    load(text, 'Desde Layout · Vista del momento de apertura. Para actualizarla, volvé a pulsar Ver en 3D.');
    const back = document.createElement('button');
    back.textContent = 'Volver a Layout';
    back.onclick = () => { window.close(); };
    back.title = 'Cerrar esta vista y continuar en la pestaña del editor';
    document.querySelector('header').append(back);
  } catch (error) { fail(error); }
} else {
  if (new URLSearchParams(location.search).get('ejemplo') === 'especiales') $('#special-example').click();
  else $('#example').click();
}
