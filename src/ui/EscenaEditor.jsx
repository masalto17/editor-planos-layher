import React,{useState} from 'react'
import {editarConjunto,metros} from '../modelo/conjunto.js'
import VisorInterno from '../vistas/VisorInterno.jsx'

function Ajustes({modelo,c,cerrar}){
 const [torres,t]=useState(metros(c.torre)),[techo,h]=useState(metros(c.techo))
 const [fila,f]=useState(c.fila),[error,avisar]=useState('')
 function aplicar(e){
   e.preventDefault()
   try{
     const maia=editarConjunto(modelo.maia,[torres,techo],fila)
     modelo.commit(modelo.piezas,maia)
     cerrar()
   }catch(err){avisar(err.message)}
 }
 return <div className="fixed inset-0 z-[75] bg-black/50 flex items-center justify-center p-3">
  <form role="dialog" aria-label="Editar conjunto" onSubmit={aplicar} className="bg-white rounded-xl p-4 max-w-sm max-h-full overflow-auto space-y-3 text-sm" onKeyDown={e=>e.stopPropagation()}>
   <b>PA y techo · Capa conceptual</b>
   <p>Alturas desde el suelo. El techo conserva la huella inicial del piso. Sin uniones ni piezas de inventario.</p>
   <label className="block">Torres (m)<input className="block w-full border p-2 text-base" inputMode="decimal" value={torres} onChange={e=>t(e.target.value)}/></label>
   <label className="block">Techo (m)<input className="block w-full border p-2 text-base" inputMode="decimal" value={techo} onChange={e=>h(e.target.value)}/></label>
   <label className="block">Retiro de torres<select className="block w-full border p-2 text-base" value={fila} onChange={e=>f(Number(e.target.value))}>
     {Array.from({length:c.b},(_,i)=><option key={i} value={i}>{i?metros(i*2570)+' m':'Al frente'}</option>)}
   </select></label>
   {error&&<p role="alert" className="text-red-700">{error}</p>}
   <button className="p-3 rounded bg-red-700 text-white">Aplicar cambios</button>
   <button type="button" className="p-3" onClick={cerrar}>Cancelar</button>
  </form>
 </div>
}

export default function EscenaEditor({modelo,c,visible,alternar}){
 const [panel,abrir]=useState('')
 const cerrar=()=>abrir('')
 if(!modelo.piezas.length&&!c&&!modelo.historialIdx)return null
 return <>
 <div className="flex items-center justify-center gap-1 text-xs bg-white border-b py-1 shrink-0">
  <button className="bg-black text-white rounded px-3 h-10" onClick={()=>abrir('3d')}>Ver 3D</button>
  {c&&<>
   <button className="text-red-700 font-bold px-3 h-10" onClick={()=>abrir('editar')}>Editar PA y techo</button>
   <button className="px-3 h-10" aria-pressed={visible} onClick={alternar}>{visible?'Ocultar':'Mostrar'}</button>
  </>}
 </div>
 {panel==='3d'&&<VisorInterno piezas={modelo.piezas} c={visible?c:null} cerrar={cerrar}/>}
 {panel==='editar'&&c&&<Ajustes modelo={modelo} c={c} cerrar={cerrar}/>}
 </>
}
