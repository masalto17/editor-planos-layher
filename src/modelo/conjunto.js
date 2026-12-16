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
