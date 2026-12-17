import { useState } from 'react'
import { X } from 'lucide-react'

export const beta = import.meta.env.VITE_MAIA_BETA === '1'
const key = 'masalto:guia-layout-1'
export function GuiaLayout(){
 return <div className="space-y-3 text-sm text-gray-700 leading-relaxed">
  <p><strong>Definí la plataforma.</strong> En Plantillas, abrí MAIA. Escribí o dictá con el teclado «15 de boca por 10 de fondo, piso a 1,50». También podés completar los tres campos.</p>
  <p><strong>Escenario + PA.</strong> Indicá alturas de torres y techo desde el suelo. Las dos torres ocupan un módulo por lado y se desplazan juntas hacia el fondo. El techo sigue la planta del piso. Alterná 3D, Planta y Frente. Para omitirlos, elegí Solo piso.</p>
  <p><strong>Revisá las medidas.</strong> La grilla usa módulos de 2,57 m. Si tenés un límite de espacio, elegí «No exceder». Confirmá las medidas y tocá «Abrir en el editor» con un diseño vacío.</p>
  <p><strong>Editar PA y techo.</strong> En Planta y Alzado, cambiá alturas y retiro. Ocultar y Mostrar controlan la capa conceptual, también en 3D. Las flechas deshacen y rehacen ediciones. La huella original no se desplaza al mover piezas.</p>
  <p><strong>Ver 3D.</strong> Girá con un dedo y acercá con dos. Encuadrar restablece la cámara. Guardar → Guardar archivo conserva los cambios. Para recuperarlos, usá Cargar → Abrir archivo .json desde disco.</p>
  <p><strong>Editá el plano.</strong> Alterná entre Planta y Alzado. En el celular, tocá Piezas para abrir el catálogo. Para consultar materiales, tocá el contador de piezas. En computadora, usá los paneles laterales.</p>
  <p><strong>Revisá coincidencias.</strong> En MAIA o en «Validar estructura», desplegá «Vigas y horizontales» si aparece. Elegí un eje y nivel. En el editor, «Seleccionar par» marca ambas piezas sin borrarlas. El control compara ejes nominales al milímetro y omite contactos de punta.</p>
  <p><strong>Exportá el PDF.</strong> Si quedan coincidencias, el informe agrega un anexo con los tramos por eje y nivel. El asterisco marca los parciales. Cada exportación usa las piezas actuales.</p>
  <p><strong>Guardá una copia.</strong> Guardar conserva el diseño en este navegador. El borrador conserva el pedido original y los pendientes de revisión. El PDF de MAIA sigue marcado como borrador aunque cambies el nombre. En MAIA, JSON Layout descarga el borrador y CSV del piso descarga el despiece estimado.</p>
  <p className="rounded bg-amber-50 p-2">Los planos y cantidades requieren revisión antes del montaje. En Plantillas podés volver a ver el conjunto guardado en JSON. El PDF lo incluye como referencia. Solo el piso genera piezas. Torres y techo son esquemáticos, sin cálculo de uniones ni cargas.</p>
 </div>
}
export default function AyudaRapida({forzar,onCerrar,onCrear}){
 const [primera,setPrimera]=useState(()=>{try{return !beta&&!localStorage.getItem(key)}catch{return !beta}})
 if(!primera&&!forzar)return null
 function cerrar(){
  setPrimera(false)
  try{localStorage.setItem(key,'1')}catch{}
  onCerrar?.()
 }
 return <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={cerrar}>
  <section role="dialog" aria-modal="true" aria-label="Guía de MasAlto Layout" className="bg-white rounded-xl w-[460px] max-w-[94vw] max-h-[88vh] overflow-auto" onClick={e=>e.stopPropagation()}>
   <header className="bg-black text-white flex items-center justify-between px-4 py-3"><strong>MasAlto Layout · Guía rápida</strong><button aria-label="Cerrar ayuda" onClick={cerrar}><X/></button></header>
   <div className="p-4"><GuiaLayout/>
   {onCrear&&<button className="mt-4 bg-red-700 text-white rounded px-4 py-3" onClick={()=>{cerrar();onCrear()}}>Crear con MAIA</button>}
   <button className="p-3" onClick={cerrar}>Volver al plano</button></div>
  </section>
 </div>
}
