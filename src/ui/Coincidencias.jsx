import React, {useMemo} from 'react'
import {coincidencias} from '../modelo/coincidencias.js'

const metros = n => (n/1000).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:3})
export default function Coincidencias({piezas,filas,seleccionar}) {
  const grupos = useMemo(()=>coincidencias(piezas,filas),[piezas,filas])
  if (!grupos.length) return null
  const total=grupos.reduce((n,g)=>n+g.pares.length,0)
  return <details className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-gray-900">
    <summary className="cursor-pointer font-bold py-2">Vigas y horizontales · {total} {total===1?'par coincidente':'pares coincidentes'}</summary>
    <p>Comparten un tramo del eje dibujado. Revisá el encuentro antes de ajustar el despiece. Se conservan ambas piezas.</p>
    {grupos.map(g=><details className="mt-2 border-t border-amber-300" key={[g.dir,g.nivel,g.fijo].join('/')}>
      <summary className="cursor-pointer py-3 font-semibold">
        {g.fila?'Fila '+g.fila+' · ':''}{g.dir==='x'?'Z':'X'} {metros(g.fijo)} m · Nivel {metros(g.nivel)} m ({g.pares.length})
      </summary>
      {g.pares.map((p,i)=><div className="flex items-center justify-between gap-1 py-1" key={i}>
        <span>{g.dir.toUpperCase()} {metros(p.desde)} a {metros(p.hasta)} m · {p.completa?'Total':'Parcial'}</span>
        {seleccionar && p.ids.every(id=>id!=null) && <button type="button" className="bg-white border rounded p-2" onClick={()=>seleccionar(p.ids)}>Seleccionar par</button>}
      </div>)}
    </details>)}
  </details>
}
