import React from 'react'
import {referencias,metros} from '../modelo/conjunto.js'

export default function CapaPA({c,proyectar,planta=false}){
 if(!c)return null
 return <g pointerEvents="none" data-capa="PA y techo" aria-label="PA y techo conceptuales">
 {referencias(c).map(({x,z,w,d,y,id,techo})=>{
   const a=proyectar(x,planta?z:y), b=proyectar(x+w,planta?z+d:techo?y:0)
   const color=techo?'#007674':'#b44700'
   const label=techo?'Techo '+metros(c.techo)+' m':id
   const ancho=b.x-a.x, alto=b.y-a.y
   return <g key={id} data-ref={id} data-altura={y} data-z={z}>
     <rect x={a.x} y={a.y} width={ancho} height={Math.max(2,alto)}
       fill={color} fillOpacity={techo?.06:.16} stroke={color} strokeWidth={techo?2.4:1.6} strokeDasharray={techo?'7 3':'4 2'}/>
     <text x={a.x+ancho/2} y={a.y+(techo?-6:alto/2+3)} textAnchor="middle"
       fill={color} stroke="white" strokeWidth="3" paintOrder="stroke" fontSize={techo?11:Math.min(11,ancho/2.3)} fontWeight="bold">{label}</text>
   </g>
 })}
 </g>
}
