// Comparación gráfica de horizontales de base. Los bordes vienen del plano,
// no de la plantilla. El signo de Z depende de la orientación del dibujo.
export function plantaBase(piezas,bordes,{origenX,origenZ,escala,signoZ,nivelMm,tolerancia}) {
  if(![origenX,origenZ,escala,tolerancia].every(Number.isFinite) ||
     !Number.isSafeInteger(nivelMm)||![1,-1].includes(signoZ)||escala<=0||
     tolerancia<=0||tolerancia>=escala*2.57/2)throw Error('Registro inválido')
  const segmentos=bordes.map(b=>{
    if(b.length!==4||!b.every(Number.isFinite))throw Error('Borde inválido')
    const [x,z,u,v]=b
    if((x===u)===(z===v))throw Error('Se requieren bordes ortogonales')
    return x>u||z>v?[u,v,x,z]:b
  })
  const usados=new Set(),repetidos=new Set(),nodos=new Set(),tramos=[]
  for(const p of piezas){
    if(p.categoria!=='horizontalO')continue
    if(!Number.isFinite(p.y))throw Error('Nivel inválido')
    if(Math.round(p.y*1000)!==nivelMm)continue
    const {x,z,largo,orientacion:eje}=p
    if(![x,z,largo].every(Number.isFinite)||!['x','z'].includes(eje))throw Error('Tramo inválido')
    const u=x+(eje==='x'?largo:0),v=z+(eje==='z'?largo:0)
    for(const par of [[x,z],[u,v]])nodos.add(par.map(a=>Math.round(a*1000)).join('/'))
    const a=origenX+x*escala,b=origenX+u*escala
    const c=origenZ+z*escala*signoZ,d=origenZ+v*escala*signoZ
    const objetivo=[a,Math.min(c,d),b,Math.max(c,d)]
    const indices=[]
    segmentos.forEach((s,i)=>{
      if((s[0]===s[2])!==(eje==='z'))return
      if(!s.every((n,j)=>Math.abs(n-objetivo[j])<=tolerancia))return
      if(usados.has(i))repetidos.add(i)
      usados.add(i)
      indices.push(i)
    })
    const k=eje==='x'?1:0
    const lados=indices.map(i=>segmentos[i][k]-objetivo[k])
    const coincide=lados.length===2 && lados[0]*lados[1]<0 && Math.round(largo*1000)===2570
      && p.tipoId==='HO257' && p.ref==='2607.257'
    tramos.push({id:p.id,eje,indices,coincide})
  }
  for(const t of tramos)if(t.indices.some(i=>repetidos.has(i)))t.coincide=false
  return {tramos,nodos:nodos.size,sinAsignar:bordes.filter((_,i)=>!usados.has(i))}
}
