import {referencias} from './conjunto.js'

// Ejes del editor, en metros. Las barras se representan por su eje nominal.
export function geometria(p){
  const {x,y=0,z=0,x1,y1,z1,x2,y2,z2,largo:l,ancho,alto,categoria:k}=p
  if(k==='diagonal')return [[x1,y1,z],[x2,y2,z]]
  if(k==='diagonalPlanta')return [[x1,y,z1],[x2,y,z2]]
  if(k==='diagonalLateral')return [[x,y+(p.invertida?alto:0),z],[x,y+(p.invertida?0:alto),z+ancho]]
  if(['base','vertical','collarin'].includes(k))return [[x,y,z],[x,y+l,z]]
  const lateral=p.orientacion==='z'
  if(k==='plataforma'||k==='fenolico'){
    const w=p.anchoPlat
    const inicio=k==='fenolico'&&p.grupo?.id==='maia-01'?0:-w/2
    return [[0,inicio],[l,inicio],[l,inicio+w],[0,inicio+w]].map(([u,v])=>
      [x+(lateral?v:u),y,z+(lateral?u:v)])
  }
  if(['horizontalO','horizontalU','vigaPuente','stringer','barandilla','rodapie'].includes(k))
    return [[x,y,z],[x+(lateral?0:l),y,z+(lateral?l:0)]]
  return []
}

export function escena(piezas,c){
  const trazos=[]
  for(const p of piezas){
    const puntos=geometria(p)
    if(!puntos.length||!puntos.every(v=>v.every(Number.isFinite)))continue
    const color=({fenolico:'#7396b4',plataforma:'#7396b4',vertical:'#e3f1ff',vigaPuente:'#ffcd76',
      base:'#ffe6b0',stringer:'#9cb1c9',diagonal:'#c9a8ff',diagonalPlanta:'#c9a8ff',diagonalLateral:'#c9a8ff'})[p.categoria]||'#64d9b6'
    trazos.push({puntos,color,ancho:p.categoria==='vertical'?2:1})
  }
  const cantidad=trazos.length
  for(const {x,z,w,d,y,techo} of referencias(c)){
    const tapa=[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]]
    const color=techo?'#45e7df':'#ffa543'
    trazos.push({puntos:tapa,color,concepto:true})
    if(!techo)for(let i=0;i<4;i++){
      const a=tapa[i],b=tapa[(i+1)%4]
      trazos.push({puntos:[a,b,[b[0],0,b[2]],[a[0],0,a[2]]],color,concepto:true})
    }
  }
  const min=[Infinity,Infinity,Infinity],max=min.map(n=>-n)
  for(const t of trazos)for(const p of t.puntos)p.forEach((v,i)=>{
    min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v)
  })
  const centro=min.map((n,i)=>(n+max[i])/2)
  const radio=Math.max(.5,Math.hypot(...max.map((n,i)=>n-min[i]))/2)
  return {trazos,cantidad,centro,radio}
}
