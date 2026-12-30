import { abrirVisualizador } from './export/visualizador.js';
import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import { CAT_KEYS } from './catalogo/piezas.js';
import { useDisenoState } from './modelo/estado.js';
import Toolbar from './ui/Toolbar.jsx';
import Paleta from './ui/Paleta.jsx';
import Despiece from './ui/Despiece.jsx';
import Alzado from './vistas/Alzado.jsx';
import ModalGuardarCargar from './ui/ModalGuardarCargar.jsx';
import ModalConfirmar from './ui/ModalConfirmar.jsx';
import AyudaRapida from './ui/AyudaRapida.jsx';
import Onboarding from './ui/Onboarding.jsx';
import StatusBar from './ui/StatusBar.jsx';
import { CATALOGO } from './catalogo/piezas.js';
import { uid } from './modelo/operaciones.js';
import { resumenPeso, asignarCodigos } from './modelo/entidades.js';
import { armarEscenario } from './armado/armadoRapido.js';

const Planta = lazy(() => import('./vistas/Planta.jsx'));
const ModalCorte = lazy(() => import('./ui/ModalCorte.jsx'));
const ModalExportPDF = lazy(() => import('./ui/ModalExportPDF.jsx'));
const ModalImportDXF = lazy(() => import('./ui/ModalImportDXF.jsx'));
const ModalPlantillas = lazy(() => import('./ui/ModalPlantillas.jsx'));
const ArmadoRapido = lazy(() => import('./ui/ArmadoRapido.jsx'));
const ValidacionesEstructura = lazy(() => import('./ui/ValidacionesEstructura.jsx'));
const AtajosPanel = lazy(() => import('./ui/AtajosPanel.jsx'));

function useIsMobile(breakpoint = 768) {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < breakpoint);
  useEffect(() => {
    const check = () => setMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [breakpoint]);
  return mobile;
}

export default function LayherEditor() {
  const modelo = useDisenoState();
  const isMobile = useIsMobile();
  const [vista, setVista] = useState('alzado');
  const [mostrarGrilla, setMostrarGrilla] = useState(true);
  const [mostrarCotas, setMostrarCotas] = useState(true);
  const [modoTecnico, setModoTecnico] = useState(false);
  const [modal, setModal] = useState(null);
  const [modalPDF, setModalPDF] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [confirmar, setConfirmar] = useState(null);
  const [mostrarAyuda, setMostrarAyuda] = useState(false);
  const [mostrarCorte, setMostrarCorte] = useState(false);
  const [mostrarPlantillas, setMostrarPlantillas] = useState(false);
  const [mostrarArmado, setMostrarArmado] = useState(false);
  const [mostrarValidaciones, setMostrarValidaciones] = useState(false);
  const [mostrarAtajos, setMostrarAtajos] = useState(false);
  const [mostrarImportDXF, setMostrarImportDXF] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(60);
  // Mobile drawers
  const [paletaAbierta, setPaletaAbierta] = useState(false);
  const [despieceAbierto, setDespieceAbierto] = useState(false);

  const svgAlzadoRef = useRef(null);
  const svgPlantaRef = useRef(null);
  const setSvgAlzado = useCallback((el) => { svgAlzadoRef.current = el; }, []);
  const setSvgPlanta = useCallback((el) => { svgPlantaRef.current = el; }, []);

  const duplicarEnVista = () => modelo.duplicar(vista);
  const pegarEnVista = (punto) => modelo.pegar(punto, vista);
  const zoomEncuadrar = () => setFitTrigger(t => t + 1);
  const resumenP = useMemo(() => resumenPeso(modelo.piezas), [modelo.piezas]);
  const pesoTotal = resumenP.conocido;
  const pesoCompleto = resumenP.completo;
  const cantPiezas = resumenP.cantidad;

  // Auto-cerrar paleta al elegir pieza en móvil
  const setHerramientaMobile = useCallback((h) => {
    modelo.setHerramientaActiva(h);
    if (isMobile && h) setPaletaAbierta(false);
  }, [isMobile, modelo.setHerramientaActiva]);

  const handleNuevo = () => {
    if (modelo.piezas.length === 0) { modelo.nuevoDiseno(); return; }
    setConfirmar({
      mensaje: '¿Nuevo diseño?',
      detalle: `Se descartarán ${modelo.piezas.length} pieza(s). Asegurate de guardar antes si querés conservar el diseño actual.`,
      onConfirmar: () => { modelo.nuevoDiseno(); setConfirmar(null); },
      label: 'Nuevo diseño',
    });
  };

  const handleBorrarTodo = () => {
    if (modelo.piezas.length === 0) return;
    setConfirmar({
      mensaje: '¿Borrar todo?',
      detalle: `Se eliminarán ${modelo.piezas.length} pieza(s) del diseño. Esta acción se puede deshacer con Ctrl+Z.`,
      onConfirmar: () => { modelo.borrarTodo(); setConfirmar(null); },
      label: 'Borrar todo',
    });
  };

  const handleEliminarFila = (id) => {
    if (modelo.filas.length <= 1) return;
    const info = modelo.infoFila(id);
    if (!info) return;
    if (info.cantPiezas > 0) {
      setConfirmar({
        mensaje: `¿Eliminar fila ${info.fila.nombre}?`,
        detalle: `Tiene ${info.cantPiezas} pieza(s) en Z=${info.fila.z}m. Se quita del listado pero las piezas quedan en ese Z.`,
        onConfirmar: () => { modelo.eliminarFila(id); setConfirmar(null); },
        label: 'Eliminar fila',
      });
    } else {
      modelo.eliminarFila(id);
    }
  };

  const handleCargarPlantilla = (tpl) => {
    modelo.commit(tpl.piezas);
    modelo.setArmado(null);
    modelo.setNombreDiseno(tpl.nombre);
    // Sincronizar filas de la plantilla
    tpl.filas.forEach(f => {
      if (!modelo.filas.find(mf => mf.id === f.id)) {
        modelo.agregarFilaConDatos(f);
      }
    });
    setMostrarPlantillas(false);
    setTimeout(() => setFitTrigger(t => t + 1), 100);
  };

  // Armado rápido: arma el escenario completo desde la ficha y reemplaza el diseño abierto.
  const handleArmado = (ficha) => {
    let n = 0; const base = `ar${Date.now().toString(36)}`;
    const r = armarEscenario(ficha, () => `${base}_${(n++).toString(36)}`);
    modelo.commit(asignarCodigos([], r.piezas));
    modelo.setNombreDiseno(r.nombre);
    modelo.setArmado({ motor: 'armado-rapido', fecha: new Date().toISOString(), ficha, faltantes: r.faltantes, avisos: r.avisos });
    r.filas.forEach(f => {
      if (!modelo.filas.find(mf => mf.id === f.id || Math.abs(mf.z - f.z) < 0.01)) modelo.agregarFilaConDatos(f);
    });
    setMostrarArmado(false);
    setTimeout(() => setFitTrigger(t => t + 1), 100);
  };

  // Mapea categoría DXF + largo a la pieza real del catálogo más cercana
  const buscarPiezaCatalogo = useCallback((categoria, largo) => {
    const catMap = {
      vertical: 'verticales',
      horizontalO: 'horizontalesO',
      plataforma: 'plataformas',
    };
    const catKey = catMap[categoria];
    if (!catKey || !CATALOGO[catKey]) return null;
    const lista = CATALOGO[catKey];
    let mejor = lista[0];
    let mejorDist = Math.abs(mejor.largo - largo);
    for (const p of lista) {
      const d = Math.abs(p.largo - largo);
      if (d < mejorDist) { mejor = p; mejorDist = d; }
    }
    return mejorDist < 0.2 ? mejor : null;
  }, []);

  const handleImportarDXF = useCallback((piezasDXF) => {
    const filaZ = modelo.filaZ ?? 0;
    const nuevas = [];
    for (const p of piezasDXF) {
      if (p.categoria === 'diagonal') {
        // Diagonales no se mapean por catálogo aquí — se importan como geometría
        continue;
      }
      const cat = buscarPiezaCatalogo(p.categoria, p.largo);
      if (!cat) continue;
      const pieza = {
        id: uid(),
        tipoId: cat.id,
        nombre: cat.nombre,
        categoria: p.categoria === 'horizontalO' ? 'horizontalO' : p.categoria === 'plataforma' ? 'plataforma' : 'vertical',
        largo: cat.largo,
        peso: cat.peso,
        ref: cat.ref,
        color: cat.color,
        x: parseFloat((p.x ?? 0).toFixed(3)),
        y: parseFloat((p.y ?? 0).toFixed(3)),
        z: filaZ,
        _importadaDXF: true,
      };
      if (cat.anchoPlat) pieza.anchoPlat = cat.anchoPlat;
      if (p.categoria === 'horizontalO' || p.categoria === 'plataforma') pieza.orientacion = 'x';
      nuevas.push(pieza);
    }
    if (nuevas.length > 0) {
      modelo.commit([...modelo.piezas, ...nuevas]);
      modelo.setPiezasSeleccionadas(nuevas.map(n => n.id));
      setTimeout(() => setFitTrigger(t => t + 1), 100);
    }
    setMostrarImportDXF(false);
  }, [modelo, buscarPiezaCatalogo]);

  useEffect(() => {
    const h = modelo.herramientaActiva;
    if (!h) return;
    const sec = CAT_KEYS.find(ck => ck.cat === h.categoria);
    if (sec?.vistas && !sec.vistas.includes(vista)) modelo.setHerramientaActiva(null);
    // Áreas, recorridos y vallado por recorrido se trazan en Planta.
    if (vista === 'alzado' && ['area', 'recorrido', 'valladoRecorrido'].includes(h.categoria)) modelo.setHerramientaActiva(null);
  }, [vista, modelo.herramientaActiva]);

  // Atajo global: ? para atajos, G para grilla, T para técnico
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setMostrarAtajos(v => !v);
      } else if (e.key === 'g' && !e.ctrlKey && !e.metaKey) {
        setMostrarGrilla(v => !v);
      } else if (e.key === 't' && !e.ctrlKey && !e.metaKey) {
        setModoTecnico(v => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleExportPDF = async (datosProyecto) => {
    setExportando(true);
    try {
      const { exportarPDF } = await import('./export/pdfExporter.js');
      await exportarPDF({
        nombreDiseno: datosProyecto.nombre || modelo.nombreDiseno,
        piezas: modelo.piezas,
        filas: modelo.filas,
        svgAlzado: svgAlzadoRef.current,
        svgPlanta: datosProyecto.incluirPlanta ? svgPlantaRef.current : null,
        datosProyecto: { ...datosProyecto, armado: modelo.armado },
      });
      setModalPDF(false);
    } catch (err) {
      console.error('Error exportando PDF:', err);
      alert('Error al exportar PDF: ' + err.message);
    }
    setExportando(false);
  };

  return (
    <Suspense fallback={<div className="w-full h-screen flex items-center justify-center bg-gray-100"><div className="text-gray-500">Cargando editor...</div></div>}>
    <div style={{ fontFamily: 'Nunito Sans, system-ui, sans-serif' }} className="w-full h-screen flex flex-col bg-gray-100">
      <Toolbar
        vista={vista} setVista={setVista}
        nombreDiseno={modelo.nombreDiseno} mensajeGuardado={modelo.mensajeGuardado}
        nuevo={handleNuevo}
        guardar={() => setModal('guardar')} guardarComo={() => setModal('guardarComo')} cargar={() => setModal('cargar')}
        verEn3D={() => {
          abrirVisualizador(modelo, import.meta.env.BASE_URL)
            .catch((error) => window.alert(error.message));
        }}
        exportarPDF={() => setModalPDF(true)} exportando={exportando}
        zoomEncuadrar={zoomEncuadrar}
        undo={modelo.undo} redo={modelo.redo}
        historialIdx={modelo.historialIdx} historialLen={modelo.historial.length}
        copiar={modelo.copiar} pegar={pegarEnVista} duplicar={duplicarEnVista}
        seleccionarTodo={modelo.seleccionarTodo} flipMensulas={modelo.flipMensulas}
        piezasSeleccionadas={modelo.piezasSeleccionadas} clipboard={modelo.clipboard}
        piezas={modelo.piezas}
        mostrarGrilla={mostrarGrilla} setMostrarGrilla={setMostrarGrilla}
        borrarTodo={handleBorrarTodo}
        herramientaActiva={modelo.herramientaActiva} diagonalOrigen={modelo.diagonalOrigen}
        diagonalPlantaOrigen={modelo.diagonalPlantaOrigen}
        filas={modelo.filas} filaActivaId={modelo.filaActivaId} setFilaActivaId={modelo.setFilaActivaId}
        agregarFila={modelo.agregarFila} eliminarFila={handleEliminarFila}
        renombrarFila={modelo.renombrarFila} moverFila={modelo.moverFila}
        alturaY={modelo.alturaY} setAlturaY={modelo.setAlturaY}
        orientacionActiva={modelo.orientacionActiva} toggleOrientacion={modelo.toggleOrientacion}
        mostrarCotas={mostrarCotas} setMostrarCotas={setMostrarCotas}
        modoTecnico={modoTecnico} setModoTecnico={setModoTecnico}
        pesoTotal={pesoTotal} pesoCompleto={pesoCompleto} cantPiezas={cantPiezas}
        onAyuda={() => setMostrarAyuda(true)}
        onCorte={() => setMostrarCorte(true)}
        onPlantillas={() => setMostrarPlantillas(true)}
        onArmadoRapido={() => setMostrarArmado(true)}
        onImportDXF={() => setMostrarImportDXF(true)}
        onValidaciones={() => setMostrarValidaciones(v => !v)}
        isMobile={isMobile}
        onTogglePaleta={() => setPaletaAbierta(p => !p)}
        onToggleDespiece={() => setDespieceAbierto(d => !d)}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Desktop: paleta fija. Mobile: drawer overlay */}
        {isMobile ? (
          <>
            {paletaAbierta && <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setPaletaAbierta(false)} />}
            <div className={`fixed top-0 left-0 h-full w-72 bg-white z-50 shadow-2xl transform transition-transform duration-200 overflow-hidden ${paletaAbierta ? 'translate-x-0' : '-translate-x-full'}`}>
              <div className="flex items-center justify-between px-3 py-2 bg-black text-white border-b border-red-600">
                <span className="text-sm font-bold">Catálogo</span>
                <button onClick={() => setPaletaAbierta(false)} className="text-white/70 hover:text-white text-lg px-2">✕</button>
              </div>
              <div className="overflow-y-auto overflow-x-hidden h-[calc(100%-44px)]">
                <Paleta herramientaActiva={modelo.herramientaActiva} setHerramientaActiva={setHerramientaMobile} vista={vista} piezas={modelo.piezas} embedded />
              </div>
            </div>
          </>
        ) : (
          <Paleta herramientaActiva={modelo.herramientaActiva} setHerramientaActiva={modelo.setHerramientaActiva} vista={vista} piezas={modelo.piezas} />
        )}

        {/* Canvas — siempre full flex-1 */}
        {vista === 'alzado'
          ? <Alzado modelo={modelo} mostrarGrilla={mostrarGrilla} mostrarCotas={mostrarCotas} modoTecnico={modoTecnico} svgRefCb={setSvgAlzado} fitTrigger={fitTrigger}
              onStatusUpdate={({ mousePos: mp, zoom: z }) => { setMousePos(mp); setZoomLevel(z); }} />
          : <Planta modelo={modelo} mostrarGrilla={mostrarGrilla} mostrarCotas={mostrarCotas} modoTecnico={modoTecnico} svgRefCb={setSvgPlanta} fitTrigger={fitTrigger}
              onStatusUpdate={({ mousePos: mp, zoom: z }) => { setMousePos(mp); setZoomLevel(z); }} />}

        {/* Panel de validaciones — overlay sobre canvas */}
        <ValidacionesEstructura
          piezas={modelo.piezas} filas={modelo.filas}
          setPiezasSeleccionadas={modelo.setPiezasSeleccionadas}
          visible={mostrarValidaciones}
          onCerrar={() => setMostrarValidaciones(false)}
        />

        {/* Desktop: despiece fijo. Mobile: drawer overlay */}
        {isMobile ? (
          <>
            {despieceAbierto && <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setDespieceAbierto(false)} />}
            <div className={`fixed top-0 right-0 h-full w-72 bg-white z-50 shadow-2xl transform transition-transform duration-200 overflow-hidden ${despieceAbierto ? 'translate-x-0' : 'translate-x-full'}`}>
              <div className="flex items-center justify-between px-3 py-2 bg-black text-white border-b border-red-600">
                <span className="text-sm font-bold">Despiece</span>
                <button onClick={() => setDespieceAbierto(false)} className="text-white/70 hover:text-white text-lg px-2">✕</button>
              </div>
              <div className="overflow-y-auto overflow-x-hidden h-[calc(100%-44px)]">
                <Despiece
                  armado={modelo.armado}
                  piezas={modelo.piezas} piezasSeleccionadas={modelo.piezasSeleccionadas}
                  setPiezasSeleccionadas={modelo.setPiezasSeleccionadas}
                  copiar={modelo.copiar} duplicar={duplicarEnVista} eliminarSeleccion={modelo.eliminarSeleccion}
                  isMobile
                />
              </div>
            </div>
          </>
        ) : (
          <Despiece
            armado={modelo.armado}
            piezas={modelo.piezas} piezasSeleccionadas={modelo.piezasSeleccionadas}
            setPiezasSeleccionadas={modelo.setPiezasSeleccionadas}
            copiar={modelo.copiar} duplicar={duplicarEnVista} eliminarSeleccion={modelo.eliminarSeleccion}
          />
        )}

        {/* Mobile FABs */}
        {isMobile && (
          <>
            {/* Pieza activa badge */}
            {modelo.herramientaActiva && (
              <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-2">
                <span>✦ {modelo.herramientaActiva.nombre || modelo.herramientaActiva.id}</span>
                <button onClick={() => modelo.setHerramientaActiva(null)} className="bg-white/20 rounded-full w-5 h-5 flex items-center justify-center text-[10px]">✕</button>
              </div>
            )}
            {/* Bottom bar with FABs */}
            <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-gray-300 px-3 py-2 flex items-center justify-between safe-area-bottom">
              <button onClick={() => setPaletaAbierta(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300 text-xs font-bold">
                📦 Piezas
              </button>
              <div className="flex items-center gap-1">
                <button onClick={modelo.undo} disabled={modelo.historialIdx === 0}
                  className="p-2 bg-gray-100 rounded-lg border border-gray-300 disabled:opacity-30 text-sm">↩</button>
                <button onClick={modelo.redo} disabled={modelo.historialIdx >= modelo.historial.length - 1}
                  className="p-2 bg-gray-100 rounded-lg border border-gray-300 disabled:opacity-30 text-sm">↪</button>
                <button onClick={modelo.eliminarSeleccion} disabled={modelo.piezasSeleccionadas.length === 0}
                  className="p-2 bg-gray-100 rounded-lg border border-gray-300 disabled:opacity-30 text-sm">🗑</button>
              </div>
              <button onClick={() => setDespieceAbierto(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300 text-xs font-bold">
                📋 {cantPiezas > 0 ? `${cantPiezas} pzas` : 'Despiece'}
              </button>
            </div>
          </>
        )}
      </div>

      {modal && (
        <ModalGuardarCargar
          modo={modal === 'guardarComo' ? 'guardar' : modal}
          nombreActual={modal === 'guardarComo' ? '' : modelo.nombreDiseno}
          listarDisenos={modelo.listarDisenos}
          onGuardar={(n) => { modelo.guardar(n); setModal(null); }}
          onCargar={(n) => { modelo.cargar(n); setModal(null); setTimeout(zoomEncuadrar, 100); }}
          onEliminar={modelo.eliminarDiseno}
          onGuardarArchivo={async (n) => { await modelo.guardarComoArchivo(n); setModal(null); }}
          onCargarArchivo={async () => { await modelo.cargarDesdeArchivo(); setModal(null); setTimeout(zoomEncuadrar, 100); }}
          onCerrar={() => setModal(null)}
        />
      )}

      {modalPDF && (
        <ModalExportPDF
          nombreActual={modelo.nombreDiseno}
          piezas={modelo.piezas}
          filas={modelo.filas}
          onExportar={handleExportPDF}
          onCerrar={() => setModalPDF(false)}
          exportando={exportando}
          tienePlanta={!!svgPlantaRef.current}
        />
      )}

      {mostrarCorte && (
        <ModalCorte
          piezas={modelo.piezas}
          filas={modelo.filas}
          onCerrar={() => setMostrarCorte(false)}
        />
      )}

      <AyudaRapida forzar={mostrarAyuda} onCerrar={() => setMostrarAyuda(false)} />

      {mostrarPlantillas && (
        <ModalPlantillas
          onCargar={handleCargarPlantilla}
          onCerrar={() => setMostrarPlantillas(false)}
        />
      )}

      {mostrarArmado && (
        <ArmadoRapido
          onArmar={handleArmado}
          onCerrar={() => setMostrarArmado(false)}
          hayDiseno={modelo.piezas.length > 0}
        />
      )}

      {mostrarImportDXF && (
        <ModalImportDXF
          onImportar={handleImportarDXF}
          onClose={() => setMostrarImportDXF(false)}
        />
      )}

      <Onboarding />

      {/* Barra de estado inferior (solo desktop) */}
      {!isMobile && (
        <StatusBar
          zoom={zoomLevel} mousePos={mousePos} vista={vista}
          piezasSeleccionadas={modelo.piezasSeleccionadas} piezas={modelo.piezas}
          pesoTotal={pesoTotal} pesoCompleto={pesoCompleto} cantPiezas={cantPiezas}
          herramientaActiva={modelo.herramientaActiva}
        />
      )}

      {/* Panel de atajos de teclado */}
      {mostrarAtajos && <AtajosPanel onClose={() => setMostrarAtajos(false)} />}

      {confirmar && (
        <ModalConfirmar
          mensaje={confirmar.mensaje}
          detalle={confirmar.detalle}
          onConfirmar={confirmar.onConfirmar}
          onCancelar={() => setConfirmar(null)}
          labelConfirmar={confirmar.label}
        />
      )}
    </div>
    </Suspense>
  );
}
