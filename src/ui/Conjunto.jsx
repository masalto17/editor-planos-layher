import React,{useState} from 'react'
import {medidas} from '../modelo/conjunto.js'

export default function Conjunto({c,compacto=false,detalle=false}) {
 const [vista,cambiar]=useState('3D')
 const info=<>
 {medidas(c).map(t=><p key={t}>{t}</p>)}
 <aside>Esquema de ubicación. Solo el piso aporta piezas al editor y al despiece. Sin definir uniones, apoyos ni cargas.</aside>
 </>
 if(detalle)return info
 const planta=vista==='Planta'
 const proyectar=([x,z,y])=>planta?[x,-z]:vista==='Frente'?[x,-y]:[x+.54*z,-y-.34*z+.12*x]
 const caras=[]
 function cara(vertices,color,opacidad=1){
   caras.push({p:vertices.map(proyectar),color,opacidad})
 }
 function dibujar(i){
   const [x,z,w,d,y]=c.volumenes[i],color=['#446981','#f09b35','#f09b35','#46daca'][i]
   const arriba=[[x,z,y],[x+w,z,y],[x+w,z+d,y],[x,z+d,y]]
   if(!planta&&i!==3){
     cara([[x+w,z,0],[x+w,z+d,0],arriba[2],arriba[1]],color,.64)
     cara([[x,z,0],[x+w,z,0],arriba[1],arriba[0]],color)
   }
   if(vista!=='Frente')cara(arriba,color,i===3?.22:1)
   if(i===3&&!planta)cara(arriba.slice(0,2),color)
   if(i===0&&vista!=='Frente'){
     for(let j=1;j<c.a;j++)cara([[j*2570,0,y],[j*2570,d,y]],color)
     for(let j=1;j<c.b;j++)cara([[0,j*2570,y],[w,j*2570,y]],color)
   }
 }
 ;[1,0,3,2].forEach(dibujar)
 const puntos=caras.flatMap(f=>f.p)
 const limites=i=>[Math.min(...puntos.map(p=>p[i])),Math.max(...puntos.map(p=>p[i]))]
 const [x,X]=limites(0),[y,Y]=limites(1),s=Math.min(324/(X-x),210/(Y-y))
 return <>
 <div style={{display:'flex',gap:4}}>{['3D','Planta','Frente'].map(v=><button key={v} aria-pressed={vista===v} style={{flex:1,background:vista===v?'#b50716':'#374555'}} onClick={()=>cambiar(v)}>{v}</button>)}</div>
 <svg viewBox="0 0 350 244" role="img" aria-label={vista+' del escenario conceptual'} style={{width:'100%',borderRadius:10,background:'#101b28'}}>
 {caras.map(({p,color,opacidad},i)=><polygon key={i} points={p.map(([u,v])=>[175+s*(u-(X+x)/2),116+s*(v-(Y+y)/2)].join(',')).join(' ')}
 stroke={color==='#46daca'?color:color==='#f09b35'?'#ffe0ac':'#acd5ee'} strokeWidth={p.length===2&&color==='#46daca'?3:1} fill={color} fillOpacity={opacidad}/>)}
 <text x="175" y="237" textAnchor="middle" fill="white" fontSize="11">FRENTE · PÚBLICO</text></svg>
 <div style={{display:'flex',justifyContent:'space-around',fontSize:13,fontWeight:700}}><span>■ Piso</span><span style={{color:'#985200'}}>■ Torres PA</span><span style={{color:'#006f66'}}>■ Techo</span></div>
 {!compacto&&info}
 </>
}
