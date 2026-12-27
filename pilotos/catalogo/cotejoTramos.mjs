// Control del piloto de 2,57 m. Lee la matriz original sin instanciar otra plantilla.
// Un tramo transversal se cuenta una vez, desde su fila de origen.
import {CATALOGO,CAT_KEYS} from '../../src/catalogo/piezas.js'
const paso=2570
function mm(valor) {
  if(!Number.isFinite(valor)) throw Error('Coordenada no finita')
  return Math.round(valor*1000)
}
export function cotejar({filasXZ,tramos,perfiles=[]},doc) {
  const saldo=new Map(), detalle=[]
  function registrar(signo,datos) {
    const k=JSON.stringify(datos)
    saldo.set(k,(saldo.get(k)||0)+signo)
    if(signo<0) detalle.push(datos)
  }
  for(const [fila,i] of Object.entries(filasXZ)) registrar(1,['fila',fila,i*paso])
  for(const f of doc.filas) registrar(-1,['fila',f.id,mm(f.z)])
  function esperado(tipo,fila,x,y,eje='x',sube=true) {
    const familia=CAT_KEYS.find(f=>CATALOGO[f.key]?.some(t=>t.id===tipo))
    if(!familia || !Object.hasOwn(filasXZ,fila)) throw Error('Tramo sin catálogo o fila')
    const t=CATALOGO[familia.key].find(t=>t.id===tipo)
    const dy=familia.cat==='diagonal'?mm(t.alto):0
    registrar(1,[tipo,t.ref,familia.cat,filasXZ[fila]*paso,x,y+(sube?0:dy),
      eje==='x'?paso:0,sube?dy:-dy,eje==='z'?paso:0,mm(t.alto??0),t.peso])
  }
  for(const [tipo,fila,col,y,eje,sube] of tramos) esperado(tipo,fila,col*paso,y,eje,sube)
  for(const {fila,col,nivel,ejes} of perfiles)
    for(const offset of ejes) esperado('STR257',fila,col*paso+offset,nivel,'z')
  for(const p of doc.piezas) {
    let x,y,dx,dy=0,dz=0
    if(p.categoria==='diagonal') {
      x=mm(p.x1);y=mm(p.y1);dx=mm(p.x2)-x;dy=mm(p.y2)-y
      if(dx<0){ x+=dx;y+=dy;dx=-dx;dy=-dy }
      if(mm(p.ancho)!==dx || mm(p.alto)!==Math.abs(dy)) throw Error('Diagonal incoherente')
    } else {
      x=mm(p.x);y=mm(p.y)
      if(!['x','z'].includes(p.orientacion)) throw Error('Orientación inválida')
      dx=p.orientacion==='x'?mm(p.largo):0
      dz=p.orientacion==='z'?mm(p.largo):0
    }
    registrar(-1,[p.tipoId,p.ref,p.categoria,mm(p.z),x,y,dx,dy,dz,mm(p.alto??0),p.peso])
  }
  const diferencias=[...saldo].filter(([,n])=>n).map(([k,n])=>({tramo:JSON.parse(k),faltan:n}))
  return {diferencias,detalle:detalle.filter(t=>t[0]!=='fila')}
}
