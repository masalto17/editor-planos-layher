// Armado rápido de escenarios: asistente de 4 pasos pensado primero para el celular.
// Carga la ficha (boca, fondo, altura, torres, paredes, pantalla, accesos) y llama a
// onArmar(resultado) con las piezas que arma src/armado/armadoRapido.js.
import { useMemo, useState } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import { armarEscenario, LIMITES, ALTURAS_RAPIDAS, MOD, PISO_TORRE, RAMPA_BAJA, normalizarFicha, revisarAccesos, huellaAcceso, planEstructuras, modulosLado, LADOS_ACCESO, escaleraArmada } from '../armado/armadoRapido.js';
import { calcularRegulacion } from '../catalogo/estructuras.js';

const PASOS = ['Plataforma', 'Torres y pantalla', 'Accesos', 'Revisar'];
const f2 = v => Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const CLAVE = 'masalto-armado-rapido';

function cargarFicha() {
  try { return normalizarFicha(JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch { return normalizarFicha({}); }
}

function Contador({ valor, min, max, onCambiar, detalle, unidad = 'módulos' }) {
  return (
    <div className="flex items-center gap-2 bg-gray-100 rounded-xl p-1.5">
      <button type="button" aria-label="Menos" disabled={valor <= min} onClick={() => onCambiar(valor - 1)}
        className="w-12 h-12 rounded-lg bg-black text-white flex items-center justify-center disabled:opacity-25"><Minus size={22} /></button>
      <div className="flex-1 text-center">
        <div className="text-xl font-bold">{valor} {unidad}</div>
        <div className="text-xs text-gray-500">{detalle}</div>
      </div>
      <button type="button" aria-label="Más" disabled={valor >= max} onClick={() => onCambiar(valor + 1)}
        className="w-12 h-12 rounded-lg bg-black text-white flex items-center justify-center disabled:opacity-25"><Plus size={22} /></button>
    </div>
  );
}

function Interruptor({ activo, onCambiar, titulo, detalle }) {
  return (
    <label className="flex items-center justify-between gap-3 py-3 border-b border-gray-200">
      <div><div className="font-bold text-sm">{titulo}</div><div className="text-xs text-gray-500">{detalle}</div></div>
      <input type="checkbox" checked={activo} onChange={e => onCambiar(e.target.checked)} className="w-6 h-6 accent-red-600" />
    </label>
  );
}

function Opciones({ valor, opciones, onCambiar }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map(([v, t]) => (
        <button key={String(v)} type="button" onClick={() => onCambiar(v)}
          className={`min-h-11 px-3.5 py-2 rounded-full border-2 text-sm font-semibold ${Math.abs(Number(v) - Number(valor)) < 1e-9 || v === valor ? 'bg-black text-white border-black' : 'bg-white border-gray-200'}`}>{t}</button>
      ))}
    </div>
  );
}

const Titulo = ({ children }) => <div className="font-bold text-sm mt-4 mb-2">{children}</div>;

const LADO_CORTO = { frente: 'Frente', fondo: 'Fondo', izq: 'Costado izq.', der: 'Costado der.' };
const LADO_CHIP = { frente: 'Frente', fondo: 'Fondo', izq: 'Izq.', der: 'Der.' };
// Índices de los accesos que nombra un error ("Acceso 2 …", "Acceso 1 y acceso 3 …").
const accesosConError = errores => new Set(errores.flatMap(t => [...t.matchAll(/[Aa]cceso (\d+)/g)].map(m => Number(m[1]) - 1)));

// Plano chico del escenario visto desde arriba, con el público abajo. Cada borde del piso se
// divide en módulos que se tocan para ubicar el acceso elegido.
export function MiniPlano({ ficha, sel, malos, onBorde, onElegir }) {
  const f = ficha, B = f.boca * MOD, F = f.fondo * MOD;
  const est = planEstructuras(f).map(e => ({ tipo: e.tipo, x0: e.i0 * MOD, x1: e.i1 * MOD, z0: e.j0 * MOD, z1: e.j1 * MOD }));
  const hs = f.accesos.map(a => (a.modulo >= 1 && a.modulo <= modulosLado(f, a.lado) ? huellaAcceso(f, a) : null));
  const todo = [{ x0: 0, x1: B, z0: 0, z1: F }, ...est, ...hs.filter(Boolean)];
  const pad = 1.2, x0 = Math.min(...todo.map(r => r.x0)) - pad, x1 = Math.max(...todo.map(r => r.x1)) + pad;
  const z0 = Math.min(...todo.map(r => r.z0)) - pad - 1, z1 = Math.max(...todo.map(r => r.z1)) + pad;
  const k = 400 / Math.max(x1 - x0, z1 - z0);
  const X = x => (x - x0) * k, Y = z => (z1 - z) * k;
  const rect = (r, props, key) => <rect key={key} x={X(r.x0)} y={Y(r.z1)} width={(r.x1 - r.x0) * k} height={(r.z1 - r.z0) * k} {...props} />;
  const color = { torre: '#a8551b', pared: '#9ca3af', pantalla: '#7dd3fc' };
  const t = Math.max(0.7, MOD * 0.32), seg = [];
  for (let m = 1; m <= f.boca; m++) seg.push(['frente', m, { x0: (m - 1) * MOD, x1: m * MOD, z0: -t, z1: 0 }], ['fondo', m, { x0: (m - 1) * MOD, x1: m * MOD, z0: F, z1: F + t }]);
  for (let m = 1; m <= f.fondo; m++) seg.push(['izq', m, { x0: -t, x1: 0, z0: (m - 1) * MOD, z1: m * MOD }], ['der', m, { x0: B, x1: B + t, z0: (m - 1) * MOD, z1: m * MOD }]);
  const a = f.accesos[sel];
  return (
    <svg viewBox={`0 0 ${(x1 - x0) * k} ${(z1 - z0) * k}`} className="w-full h-auto bg-gray-50 rounded-xl border border-gray-200 select-none" role="img" aria-label="Plano del escenario con sus accesos">
      {est.map((r, i) => rect(r, { fill: color[r.tipo], fillOpacity: r.tipo === 'pantalla' ? 0.8 : 0.35, stroke: color[r.tipo] }, 'e' + i))}
      {rect({ x0: 0, x1: B, z0: 0, z1: F }, { fill: '#f1e6cf', stroke: '#111', strokeWidth: 2 }, 'piso')}
      {Array.from({ length: f.boca - 1 }, (_, i) => <line key={'v' + i} x1={X((i + 1) * MOD)} y1={Y(0)} x2={X((i + 1) * MOD)} y2={Y(F)} stroke="#111" strokeOpacity=".2" />)}
      {Array.from({ length: f.fondo - 1 }, (_, j) => <line key={'h' + j} x1={X(0)} y1={Y((j + 1) * MOD)} x2={X(B)} y2={Y((j + 1) * MOD)} stroke="#111" strokeOpacity=".2" />)}
      {hs.map((h, i) => h && <g key={'a' + i} onClick={() => onElegir(i)} style={{ cursor: 'pointer' }}>
        {rect(h, { fill: malos.has(i) ? '#dc2626' : f.accesos[i].tipo === 'rampa' ? '#d6127e' : '#a8551b', fillOpacity: i === sel ? 0.55 : 0.3, stroke: malos.has(i) ? '#dc2626' : f.accesos[i].tipo === 'rampa' ? '#d6127e' : '#a8551b', strokeWidth: i === sel ? 3 : 1.5, strokeDasharray: f.accesos[i].tipo === 'rampa' ? '6 3' : undefined })}
        <text x={X((h.x0 + h.x1) / 2)} y={Y((h.z0 + h.z1) / 2) + 5} textAnchor="middle" fontSize="15" fontWeight="800" pointerEvents="none">{i + 1}</text>
      </g>)}
      {seg.map(([l, m, r]) => rect(r, { fill: '#d6127e', fillOpacity: a && a.lado === l && a.modulo === m ? 0.8 : 0.08, stroke: '#d6127e', strokeOpacity: 0.4, onClick: () => onBorde(l, m), style: { cursor: 'pointer' }, 'aria-label': `${LADO_CORTO[l]} módulo ${m}` }, `${l}${m}`))}
      <text x={X(B / 2)} y={Y(z0 + 0.35)} textAnchor="middle" fontSize="15" fontWeight="800" fill="#6b7280">PÚBLICO</text>
    </svg>
  );
}


export default function ArmadoRapido({ onArmar, onCerrar, hayDiseno }) {
  const [ficha, setFicha] = useState(cargarFicha);
  const [paso, setPaso] = useState(0);
  const [alturaTxt, setAlturaTxt] = useState(f2(ficha.altura));
  const set = (k, v) => setFicha(f => ({ ...f, [k]: v }));
  const [sel, setSel] = useState(0);
  // Al cambiar boca o fondo, un acceso que estaba en el último módulo de ese lado sigue en el último.
  const setMedida = (k, v) => setFicha(f => {
    const lados = k === 'boca' ? ['frente', 'fondo'] : ['izq', 'der'];
    return { ...f, [k]: v, accesos: f.accesos.map(a => (lados.includes(a.lado) && a.modulo === f[k] ? { ...a, modulo: v } : a)) };
  });
  const setAcceso = (i, cambio) => setFicha(f => ({ ...f, accesos: f.accesos.map((a, j) => (j === i ? { ...a, ...cambio } : a)) }));
  const nuevoAcceso = (a) => { setSel(ficha.accesos.length); setFicha(f => ({ ...f, accesos: [...f.accesos, a] })); };
  const agregarAcceso = () => {
    const usados = new Set(ficha.accesos.filter(a => a.lado === 'fondo').map(a => a.modulo));
    let m = 1; while (usados.has(m) && m < ficha.boca) m++;
    nuevoAcceso({ tipo: 'escalera', lado: 'fondo', modulo: m });
  };
  const quitarAcceso = i => { setFicha(f => ({ ...f, accesos: f.accesos.filter((_, j) => j !== i) })); setSel(-1); };
  const tocarBorde = (lado, modulo) => {
    if (sel >= 0 && sel < ficha.accesos.length) setAcceso(sel, { lado, modulo });
    else nuevoAcceso({ tipo: 'escalera', lado, modulo });
  };
  const revision = revisarAccesos(ficha);
  const malos = accesosConError(revision.errores);
  const largoRampa = ficha.altura / RAMPA_BAJA * MOD;
  const escArmada = escaleraArmada(ficha.altura);

  const fijarAltura = (txt) => {
    let v = parseFloat(String(txt).replace(',', '.'));
    if (!isFinite(v)) v = ficha.altura;
    v = Math.min(LIMITES.altura[1], Math.max(LIMITES.altura[0], Math.round(v * 20) / 20));
    set('altura', v); setAlturaTxt(f2(v));
  };

  const reg = calcularRegulacion(ficha.altura);
  const receta = !reg ? 'Esa altura no se arma con piezas de catálogo.'
    : !reg.tramos.length ? `Piso bajo: tornillón extendido ${f2(reg.extension)} m + collarín, sin parante (a confirmar).`
    : `Parante ${reg.tramos.map(f2).join(' + ')} m y tornillón ${reg.husiloId === 'HUS080' ? '0,80' : '0,60'} extendido ${f2(reg.extension)} m.`;

  const resultado = useMemo(() => {
    if (paso < 3) return null;
    try { let n = 0; return armarEscenario(ficha, () => `vista_${n++}`); } catch (e) { return { error: e.message }; }
  }, [ficha, paso]);

  const armar = () => {
    try { localStorage.setItem(CLAVE, JSON.stringify(ficha)); } catch { /* sin almacenamiento */ }
    onArmar(ficha);
  };

  const kg = resultado?.piezas ? Math.round(resultado.piezas.reduce((s, p) => s + (p.peso ?? 0), 0)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={onCerrar}>
      <div className="bg-white w-full sm:w-[460px] h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:rounded-xl flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 bg-black text-white shrink-0">
          <h2 className="font-bold">Armado rápido</h2>
          <button onClick={onCerrar} aria-label="Cerrar" className="text-white/70 hover:text-white"><X size={20} /></button>
        </div>
        <div className="flex gap-1.5 px-4 pt-3 shrink-0">{PASOS.map((_, i) => <i key={i} className={`flex-1 h-1.5 rounded ${i <= paso ? 'bg-red-600' : 'bg-gray-200'}`} />)}</div>
        <div className="px-4 pb-4 overflow-y-auto flex-1">
          <h3 className="text-2xl font-extrabold mt-3">{PASOS[paso]}</h3>

          {paso === 0 && <>
            <p className="text-sm text-gray-500">Boca y fondo en módulos de 2,57 m.</p>
            <Titulo>Boca</Titulo>
            <Contador valor={ficha.boca} min={LIMITES.boca[0]} max={LIMITES.boca[1]} onCambiar={v => setMedida('boca', v)} detalle={`${f2(ficha.boca * MOD)} m`} />
            <Titulo>Fondo</Titulo>
            <Contador valor={ficha.fondo} min={LIMITES.fondo[0]} max={LIMITES.fondo[1]} onCambiar={v => setMedida('fondo', v)} detalle={`${f2(ficha.fondo * MOD)} m`} />
            <Titulo>Altura de piso (m)</Titulo>
            <div className="flex items-center gap-3">
              <input type="text" inputMode="decimal" value={alturaTxt} onChange={e => setAlturaTxt(e.target.value)} onBlur={e => fijarAltura(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') fijarAltura(e.currentTarget.value); }}
                className="w-28 min-h-12 text-xl font-bold px-3 rounded-lg border-2 border-gray-200" aria-label="Altura de piso en metros" />
              <span className="text-xs text-gray-500">de {f2(LIMITES.altura[0])} a {f2(LIMITES.altura[1])} m, cada 5 cm</span>
            </div>
            <div className="mt-2"><Opciones valor={ficha.altura} opciones={ALTURAS_RAPIDAS.map(v => [v, f2(v)])} onCambiar={v => { set('altura', v); setAlturaTxt(f2(v)); }} /></div>
            <p className="text-xs text-gray-500 mt-2">{receta}</p>
          </>}

          {paso === 1 && <>
            <Interruptor activo={ficha.torre} onCambiar={v => set('torre', v)} titulo="Torre de PA" detalle="Una por lado, adelante, de 2,57 × 2,57 m, con el sonido en la torre" />
            {ficha.torre && <><Titulo>Alto de la torre de PA (pisos de 2,00 m)</Titulo>
              <Contador valor={ficha.pisosTorre} min={LIMITES.pisosTorre[0]} max={LIMITES.pisosTorre[1]} unidad="pisos" onCambiar={v => set('pisosTorre', v)} detalle={`${f2(ficha.pisosTorre * PISO_TORRE)} m`} /></>}
            <Interruptor activo={ficha.paredes} onCambiar={v => set('paredes', v)} titulo="Paredes laterales y fondo" detalle="Siguen la torre hacia atrás y cierran la espalda. Con o sin techo." />
            {ficha.paredes && <><Titulo>Alto de las paredes (pisos de 2,00 m)</Titulo>
              <Contador valor={ficha.pisosParedes} min={LIMITES.pisosParedes[0]} max={LIMITES.pisosParedes[1]} unidad="pisos" onCambiar={v => set('pisosParedes', v)} detalle={`${f2(ficha.pisosParedes * PISO_TORRE)} m, el mismo para laterales y fondo`} /></>}
            <Interruptor activo={ficha.pantalla} onCambiar={v => set('pantalla', v)} titulo="Estructura Layher para pantalla" detalle="Una por lado, afuera. Fondo de 1 módulo. La pantalla se carga aparte." />
            {ficha.pantalla && <>
              <Titulo>Ancho de la estructura</Titulo>
              <Contador valor={ficha.pantallaAncho} min={LIMITES.pantallaAncho[0]} max={LIMITES.pantallaAncho[1]} onCambiar={v => set('pantallaAncho', v)} detalle={`${f2(ficha.pantallaAncho * MOD)} m`} />
              <Titulo>Alto de la estructura (pisos de 2,00 m)</Titulo>
              <Contador valor={ficha.pantallaPisos} min={LIMITES.pantallaPisos[0]} max={LIMITES.pantallaPisos[1]} unidad="pisos" onCambiar={v => set('pantallaPisos', v)} detalle={`${f2(ficha.pantallaPisos * PISO_TORRE)} m`} />
            </>}
          </>}

          {paso === 2 && <>
            <p className="text-sm text-gray-500">Escaleras y rampas, las que necesites. La escalera es de {f2(MOD)} m de ancho, con zancas Layher y escalones de plataforma perforada{escArmada ? `: ${escArmada.n} tramo${escArmada.n === 1 ? '' : 's'} de ${f2(MOD)} m con este piso` : ' (en pisos bajos va la escalera chica de catálogo)'}. La rampa baja {f2(RAMPA_BAJA)} m cada {f2(MOD)} m: con este piso mide {f2(largoRampa)} m.</p>
            {ficha.accesos.map((a, i) => {
              const n = modulosLado(ficha, a.lado), abierto = i === sel;
              return (
                <div key={i} className={`mt-2 rounded-xl border-2 ${abierto ? 'border-red-600' : 'border-gray-200'}`}>
                  <button type="button" onClick={() => setSel(abierto ? -1 : i)} aria-expanded={abierto} className="w-full min-h-12 px-3 flex items-center justify-between gap-2 text-left">
                    <span className="text-sm"><span className={`text-xs font-bold text-white px-2 py-0.5 rounded ${a.tipo === 'rampa' ? 'bg-pink-700' : 'bg-amber-700'}`}>{a.tipo === 'rampa' ? 'Rampa' : 'Escalera'}</span> {LADO_CORTO[a.lado] ?? a.lado}, módulo {a.modulo}{a.tipo === 'escalera' && a.descanso && escArmada?.tramos.length > 1 ? ', con descanso' : ''}</span>
                    {malos.has(i) && <span className="text-xs font-bold text-red-600">Choca</span>}
                  </button>
                  {abierto && <div className="px-3 pb-3 grid gap-2">
                    <Opciones valor={a.tipo} opciones={[['escalera', 'Escalera'], ['rampa', 'Rampa']]} onCambiar={v => setAcceso(i, { tipo: v })} />
                    <Opciones valor={a.lado} opciones={LADOS_ACCESO.map(l => [l, LADO_CHIP[l]])} onCambiar={v => setAcceso(i, { lado: v, modulo: Math.min(a.modulo, modulosLado(ficha, v)) })} />
                    <Contador valor={a.modulo} min={1} max={n} unidad="" onCambiar={v => setAcceso(i, { modulo: v })} detalle={`módulo de ${n}`} />
                    {a.tipo === 'escalera' && escArmada?.tramos.length > 1 && <Opciones valor={!!a.descanso} opciones={[[false, 'Sin descanso'], [true, 'Con descanso']]} onCambiar={v => setAcceso(i, { descanso: v })} />}
                    <button type="button" onClick={() => quitarAcceso(i)} className="justify-self-end min-h-10 px-2 text-sm font-semibold text-red-600">Quitar</button>
                  </div>}
                </div>
              );
            })}
            <button type="button" onClick={agregarAcceso} className="mt-2 w-full min-h-12 rounded-xl border-2 border-dashed border-red-600 text-red-600 font-bold">+ Agregar acceso</button>
            <Titulo>Plano: tocá un borde para ubicar el acceso elegido</Titulo>
            <MiniPlano ficha={ficha} sel={sel} malos={malos} onBorde={tocarBorde} onElegir={setSel} />
            {revision.errores.map((t, i) => <div key={'e' + i} className="mt-2 p-2.5 rounded-lg bg-red-50 text-red-800 text-xs">{t}.</div>)}
            {revision.avisos.map((t, i) => <div key={'w' + i} className="mt-2 p-2.5 rounded-lg bg-amber-50 text-amber-900 text-xs">{t}</div>)}
            {!ficha.accesos.length && <div className="mt-2 p-2.5 rounded-lg bg-amber-50 text-amber-900 text-xs">El escenario no tiene accesos.</div>}
          </>}

          {paso === 3 && <>
            {resultado?.error && <div className="mt-3 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{resultado.error}</div>}
            {resultado?.piezas && <>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <div className="bg-gray-100 rounded-lg p-3"><div className="text-2xl font-extrabold">{resultado.piezas.length.toLocaleString('es-AR')}</div><div className="text-xs text-gray-500">piezas</div></div>
                <div className="bg-gray-100 rounded-lg p-3"><div className="text-2xl font-extrabold">{kg.toLocaleString('es-AR')}</div><div className="text-xs text-gray-500">kg</div></div>
              </div>
              <div className="mt-3 text-sm divide-y divide-gray-200 bg-gray-50 rounded-lg px-3">
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Plataforma</span><b>{f2(ficha.boca * MOD)} × {f2(ficha.fondo * MOD)} m, piso {f2(ficha.altura)} m</b></div>
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Torre de PA</span><b>{ficha.torre ? `1 por lado, ${f2(ficha.pisosTorre * PISO_TORRE)} m` : 'No'}</b></div>
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Paredes y fondo</span><b>{ficha.paredes ? `${f2(ficha.pisosParedes * PISO_TORRE)} m` : 'No'}</b></div>
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Estructura pantalla</span><b>{ficha.pantalla ? `${ficha.pantallaAncho} × ${ficha.pantallaPisos} (${f2(ficha.pantallaAncho * MOD)} × ${f2(ficha.pantallaPisos * PISO_TORRE)} m)` : 'No'}</b></div>
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Accesos</span><b>{(() => { const e = ficha.accesos.filter(a => a.tipo === 'escalera').length, r = ficha.accesos.length - e; return `${e} escalera${e === 1 ? '' : 's'} y ${r} rampa${r === 1 ? '' : 's'}`; })()}</b></div>
              </div>
              {[...resultado.faltantes.map(t => ['Falta', t]), ...resultado.avisos.map(t => ['A confirmar', t])].map(([tipo, t], i) => (
                <div key={i} className="mt-2 p-2.5 rounded-lg bg-amber-50 text-amber-900 text-xs"><b>{tipo}:</b> {t}</div>
              ))}
              {hayDiseno && <p className="mt-3 text-xs text-gray-500">Armar reemplaza el diseño que tenés abierto. Guardalo antes si lo querés conservar.</p>}
            </>}
          </>}
        </div>
        <div className="flex gap-2 px-4 py-3 border-t border-gray-200 shrink-0" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
          {paso > 0 && <button onClick={() => setPaso(p => p - 1)} className="flex-1 min-h-12 rounded-xl bg-gray-100 font-bold">Atrás</button>}
          {paso < 3
            ? <button disabled={paso === 2 && revision.errores.length > 0} onClick={() => { if (paso === 0) fijarAltura(alturaTxt); setPaso(p => p + 1); }} className="flex-1 min-h-12 rounded-xl bg-red-600 text-white font-bold disabled:opacity-40">{paso === 2 ? 'Revisar' : 'Siguiente'}</button>
            : <button disabled={!resultado?.piezas} onClick={armar} className="flex-1 min-h-12 rounded-xl bg-red-600 text-white font-bold disabled:opacity-40">Armar escenario</button>}
        </div>
      </div>
    </div>
  );
}
