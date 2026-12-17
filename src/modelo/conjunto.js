// Envolventes del pedido original en mm. No se convierten en piezas.
export function conjunto({a,b,h}, [torre,techo,fila]) {
  const m=2570, ancho=a*m, fondo=b*m
  if(![a,b,h,torre,techo,fila].every(Number.isSafeInteger) ||
     a<1||a>20||b<1||b>10||h<600||h>2800||fila<0||fila>=b||
     torre<=h||techo<=h||torre>99999||techo>99999)
    throw Error('Torres y techo deben superar el piso. Elegí una fila dentro del fondo.')
  return {a,b,h,torre,techo,fila,ancho,fondo,total:ancho+2*m,
    // x, z, ancho, fondo, cota desde suelo
    volumenes:[[0,0,ancho,fondo,h],[-m,fila*m,m,m,torre],[ancho,fila*m,m,m,torre],[0,0,ancho,fondo,techo]]}
}
export function recuperar(maia) {
  const c=maia?.conjunto
  if(!c)return null
  try{return conjunto(c,[c.torre,c.techo,c.fila])}catch{return null}
}
export const metros=n=>String(n/1000).replace('.',',')
export function medidas(c) {
  return [
    'Plataforma '+metros(c.ancho)+' × '+metros(c.fondo)+' m a '+metros(c.h)+' m',
    '2 torres de sonido de 2,57 × 2,57 m a '+metros(c.torre)+' m · retiro frontal '+metros(c.fila*2570)+' m',
    'Techo sobre plataforma a '+metros(c.techo)+' m · libre sobre piso '+metros(c.techo-c.h)+' m',
    'Ancho total '+metros(c.total)+' m · entre ejes de torres '+metros(c.ancho+2570)+' m'
  ]
}

// Coordenadas del editor en metros. La capa no pertenece al inventario.
export function referencias(c) {
  if(!c)return []
  return c.volumenes.slice(1).map((v,i)=>{
    const [x,z,w,d,y]=v.map(n=>n/1000)
    return {x,z,w,d,y,id:['PA I','PA D','Techo'][i],techo:i===2}
  })
}

export function ampliar(bounds,c) {
  for(const {x,z,w,d,y} of referencias(c)){
    bounds.xMin=Math.min(bounds.xMin,x)
    bounds.xMax=Math.max(bounds.xMax,x+w)
    if('zMin' in bounds){
      bounds.zMin=Math.min(bounds.zMin,z)
      bounds.zMax=Math.max(bounds.zMax,z+d)
    }else{
      bounds.yMin=Math.min(bounds.yMin,0)
      bounds.yMax=Math.max(bounds.yMax,y)
    }
  }
}

export function editarConjunto(maia,alturas,fila){
  const c=recuperar(maia)
  const mm=alturas.map(s=>{
    if(!/^\d{1,2}([.,]\d{1,3})?$/.test(s.trim()))throw Error('Usá metros con hasta tres decimales.')
    return Math.round(Number(s.replace(',','.'))*1000)
  })
  const {torre,techo}=conjunto(c,[...mm,fila])
  return {...maia,aprobado:false,conjunto:{...maia.conjunto,torre,techo,fila}}
}
