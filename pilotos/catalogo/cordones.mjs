// Piloto de vanos 2,57 m. El relevamiento independiente usa milímetros.
// Cada eje se registra una vez, aunque el PDF repita bordes o trazos.
// Una retícula documentada identifica el cordón inferior de una celosía.
export function cotejarCordones(piezas,{ejes,reticulas,desde}) {
  const clave=(z,x,y)=>{
    if(![z,x,y,desde].every(Number.isSafeInteger))throw Error('Coordenadas inválidas')
    return [z,x,y].join('/')
  }
  const esperados=new Map()
  for(const [z,x,y] of ejes){
    const k=clave(z,x,y)
    if(y<desde || esperados.has(k)) throw Error('Eje fuera de rango o repetido')
    esperados.set(k,'HO257')
  }
  for(const [z,x,y] of reticulas){
    for(const nivel of [y,y+500]){
      const k=clave(z,x,nivel)
      if(esperados.get(k)!=='HO257')throw Error('Cordón ausente o compartido')
      esperados.set(k,'CEL257')
    }
  }
  const mm=v=>Number.isFinite(v)?Math.round(v*1000):NaN
  const vistos=new Set(), incidencias=[]
  for(const p of piezas){
    if(!['horizontalO','celosia'].includes(p.categoria)||p.orientacion!=='x')continue
    const z=mm(p.z), x=mm(p.x), y=mm(p.y)
    const cel=p.categoria==='celosia'
    if(y<desde && (!cel || y+mm(p.alto)<desde))continue
    if(mm(p.largo)!==2570 || (cel && mm(p.alto)!==500) ||
       p.tipoId!==(cel?'CEL257':'HO257') || p.ref!==(cel?'2.656.257':'2607.257'))
      incidencias.push({id:p.id,motivo:'referencia o dimensiones'})
    for(const nivel of cel?[y,y+mm(p.alto)]:[y]){
      const eje=clave(z,x,nivel)
      if(vistos.has(eje))incidencias.push({eje,motivo:'superposición'})
      if(esperados.get(eje)!==p.tipoId)incidencias.push({eje,motivo:'sin respaldo o tipo distinto'})
      vistos.add(eje)
    }
  }
  for(const eje of esperados.keys())if(!vistos.has(eje))incidencias.push({eje,motivo:'faltante'})
  return incidencias
}
