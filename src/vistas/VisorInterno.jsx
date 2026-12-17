import React,{useEffect,useMemo,useRef,useState} from 'react'
import {escena} from '../modelo/escena3d.js'

const inicio={giro:.42,elev:.32,zoom:1}
const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
function pintar(canvas,{trazos,centro,radio},{giro,elev,zoom}){
 const {clientWidth:w,clientHeight:h}=canvas
 const pixel=Math.min(devicePixelRatio||1,2)
 if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){
   canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
 }
 const ctx=canvas.getContext('2d')
 ctx.setTransform(pixel,0,0,pixel,0,0)
 ctx.clearRect(0,0,w,h)
 const s=.47*Math.min(w,h)*zoom/radio
 const [cx,cy,cz]=centro,cos=Math.cos(giro),sin=Math.sin(giro),ce=Math.cos(elev),se=Math.sin(elev)
 function proyectar([x,y,z]){
   const u=(x-cx)*cos+(z-cz)*sin,v=(z-cz)*cos-(x-cx)*sin
   return [w/2+s*u,h/2-s*((y-cy)*ce+v*se),v*ce-(y-cy)*se]
 }
 const orden=trazos.map(t=>{
   const puntos=t.puntos.map(proyectar)
   return {...t,puntos,prof:puntos.reduce((n,p)=>n+p[2],0)/puntos.length}
 }).sort((a,b)=>b.prof-a.prof)
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const {puntos,color,concepto,ancho} of orden){
   ctx.beginPath()
   for(const [x,y] of puntos)ctx.lineTo(x,y)
   if(puntos.length>2){
     ctx.closePath();ctx.fillStyle=color+(concepto?'24':'c0');ctx.fill()
   }
   ctx.lineWidth=concepto?1.6:ancho
   ctx.strokeStyle=color;ctx.stroke()
 }
}

export default function VisorInterno({piezas,c,cerrar}){
 const modelo=useMemo(()=>escena(piezas,c),[piezas,c])
 const [cam,set]=useState(inicio)
 const canvas=useRef(),dedos=useRef(new Map())
 useEffect(()=>{
   const dibujar=()=>pintar(canvas.current,modelo,cam)
   const obs=new ResizeObserver(dibujar)
   obs.observe(canvas.current);dibujar()
   return ()=>obs.disconnect()
 },[modelo,cam])
 const zoom=f=>set(v=>({...v,zoom:limitar(v.zoom*f,.4,8)}))
 function mover(e){
   const mapa=dedos.current,antes=mapa.get(e.pointerId)
   if(!antes)return
   const otro=[...mapa.values()].find(p=>p!==antes)
   mapa.set(e.pointerId,[e.clientX,e.clientY])
   if(otro){
     const distancia=(x,y)=>Math.max(1,Math.hypot(x-otro[0],y-otro[1]))
     zoom(distancia(e.clientX,e.clientY)/distancia(...antes))
   }else{
     const dx=e.clientX-antes[0],dy=e.clientY-antes[1]
     set(v=>({...v,giro:v.giro+dx*.012,elev:limitar(v.elev+dy*.012,-1.5,1.5)}))
   }
 }
 const soltar=e=>dedos.current.delete(e.pointerId)
 return <section role="dialog" aria-label="Diseño 3D" className="fixed inset-0 z-[80] flex flex-col bg-slate-950 text-white p-3 gap-2 text-sm">
   <div className="flex justify-between items-center"><b>MasAlto Layout · 3D</b><button className="p-3 bg-slate-700 rounded" onClick={cerrar}>Volver al plano</button></div>
   <p>{modelo.cantidad} de {piezas.length} piezas representadas · Vista esquemática</p>
   {c&&<p><span className="text-orange-300">■ Torres PA</span> · <span className="text-teal-300">■ Techo</span> · Conceptuales</p>}
   <canvas ref={canvas} aria-label="Vista del diseño vigente" className="flex-1 min-h-0 w-full touch-none bg-slate-900 rounded-xl"
     onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);dedos.current.set(e.pointerId,[e.clientX,e.clientY])}}
     onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onLostPointerCapture={soltar}
     onWheel={e=>zoom(e.deltaY>0?.9:1.1)}/>
   <p className="text-center">{modelo.cantidad?'Arrastrá para girar · Pellizcá para acercar':'Sin piezas compatibles con el visor'}</p>
   <div className="flex justify-center gap-2 pb-3">
    <button className="p-3 bg-slate-700 rounded" onClick={()=>zoom(.8)}>−</button>
    <button className="p-3 bg-slate-700 rounded" onClick={()=>set(inicio)}>Encuadrar</button>
    <button className="p-3 bg-slate-700 rounded" onClick={()=>zoom(1.25)}>+</button>
   </div>
 </section>
}
