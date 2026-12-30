// Armado rápido de escenarios: asistente de 4 pasos pensado primero para el celular.
// Carga la ficha (boca, fondo, altura, torres, paredes, pantalla, accesos) y llama a
// onArmar(resultado) con las piezas que arma src/armado/armadoRapido.js.
import { useMemo, useState } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import { armarEscenario, FICHA_INICIAL, LIMITES, ALTURAS_RAPIDAS, MOD, PISO_TORRE, RAMPA_BAJA, normalizarFicha } from '../armado/armadoRapido.js';
import { calcularRegulacion } from '../catalogo/estructuras.js';

const PASOS = ['Plataforma', 'Torres y pantalla', 'Accesos', 'Revisar'];
const f2 = v => Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const CLAVE = 'masalto-armado-rapido';

function cargarFicha() {
  try { return normalizarFicha(JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch { return { ...FICHA_INICIAL }; }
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

export default function ArmadoRapido({ onArmar, onCerrar, hayDiseno }) {
  const [ficha, setFicha] = useState(cargarFicha);
  const [paso, setPaso] = useState(0);
  const [alturaTxt, setAlturaTxt] = useState(f2(ficha.altura));
  const set = (k, v) => setFicha(f => ({ ...f, [k]: v }));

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
            <Contador valor={ficha.boca} min={LIMITES.boca[0]} max={LIMITES.boca[1]} onCambiar={v => set('boca', v)} detalle={`${f2(ficha.boca * MOD)} m`} />
            <Titulo>Fondo</Titulo>
            <Contador valor={ficha.fondo} min={LIMITES.fondo[0]} max={LIMITES.fondo[1]} onCambiar={v => set('fondo', v)} detalle={`${f2(ficha.fondo * MOD)} m`} />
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
            <p className="text-sm text-gray-500">Nunca en la boca.</p>
            <Titulo>Escaleras de acceso</Titulo>
            <Opciones valor={ficha.escaleras} opciones={[[0, 'Ninguna'], [1, '1'], [2, '2']]} onCambiar={v => set('escaleras', v)} />
            {ficha.escaleras > 0 && <div className="mt-2"><Opciones valor={ficha.ladoEscalera} opciones={[['atras-der', 'Atrás derecha'], ['atras-izq', 'Atrás izquierda']]} onCambiar={v => set('ladoEscalera', v)} /></div>}
            <Interruptor activo={ficha.rampa} onCambiar={v => set('rampa', v)} titulo="Rampa de acceso" detalle={`1 módulo de ancho, baja ${f2(RAMPA_BAJA)} m cada ${f2(MOD)} m${resultado?.rampa ? ` · ${f2(resultado.rampa.recorrido)} m de largo` : ''}`} />
            {ficha.rampa && <div className="mt-2"><Opciones valor={ficha.ladoRampa} opciones={[['atras-izq', 'Atrás izquierda'], ['atras-der', 'Atrás derecha']]} onCambiar={v => set('ladoRampa', v)} /></div>}
            {resultado?.error && <div className="mt-3 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{resultado.error}</div>}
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
                <div className="py-2 flex justify-between gap-2"><span className="text-gray-500">Accesos</span><b>{ficha.escaleras} escalera{ficha.escaleras === 1 ? '' : 's'}{ficha.rampa ? ' + rampa' : ''}</b></div>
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
            ? <button onClick={() => { if (paso === 0) fijarAltura(alturaTxt); setPaso(p => p + 1); }} className="flex-1 min-h-12 rounded-xl bg-red-600 text-white font-bold">{paso === 2 ? 'Revisar' : 'Siguiente'}</button>
            : <button disabled={!resultado?.piezas} onClick={armar} className="flex-1 min-h-12 rounded-xl bg-red-600 text-white font-bold disabled:opacity-40">Armar escenario</button>}
        </div>
      </div>
    </div>
  );
}
