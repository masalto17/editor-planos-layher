// Compara alzados vectoriales de doble línea en puntos del PDF.
// Las referencias de página, escala y registro se calibran fuera del repositorio.
export function cotejarDiagonales(piezas, registros, trazos, tolerancia) {
  const exigir = valores => {
    if (!valores.every(Number.isFinite)) throw Error('Registro no finito')
  }
  exigir([tolerancia])
  if (tolerancia<=0) throw Error('Tolerancia inválida')
  function ordenar(v) {
    if(v.length!==4) throw Error('Segmento incompleto')
    exigir(v)
    const [x,y,u,w]=v
    return x<=u ? v : [u,w,x,y]
  }
  const lineas=trazos.map(t=>ordenar(t.puntos))
  const usos=new Set(), compartidos=new Set()
  const resultados=piezas.filter(p=>p.categoria==='diagonal').map(p=>{
    exigir([p.z])
    const r=registros.get(Math.round(p.z*1000))
    if(!r || r.pagina==null) throw Error('Fila sin registro')
    const {x0,y0,escala,retiro}=r
    exigir([x0,y0,escala,retiro])
    const [x,y,u,v]=ordenar([p.x1,p.y1,p.x2,p.y2])
    if(escala<=0 || retiro<0 || (u-x)*escala<=2*retiro || v===y) throw Error('Proyección inválida')
    const objetivo=[x0+x*escala+retiro,y0-y*escala,x0+u*escala-retiro,y0-v*escala]
    const indices=[]
    lineas.forEach((l,i)=>{
      if(trazos[i].pagina!==r.pagina || !l.every((a,k)=>Math.abs(a-objetivo[k])<=tolerancia))return
      if(usos.has(i)) compartidos.add(i)
      usos.add(i)
      indices.push(i)
    })
    return {id:p.id,indices}
  })
  for(const a of resultados){
    const [i,j]=a.indices
    a.coincide=a.indices.length===2 && !compartidos.has(i) && !compartidos.has(j)
    if(a.coincide) {
      // Los bordes deben quedar separados en ambos extremos, sin cruzarse.
      const [x,y,u,v]=lineas[i], [X,Y,U,V]=lineas[j]
      const lado=(dx,dy)=>(u-x)*dy-(v-y)*dx
      a.coincide=lado(X-x,Y-y)*lado(U-u,V-v)>0
    }
  }
  return {resultados,sinAsignar:trazos.filter((_,i)=>!usos.has(i))}
}
