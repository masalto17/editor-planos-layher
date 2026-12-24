// Sólo compara ejes dibujados dentro de una misma familia.
// Dos piezas de familias distintas pueden compartir una posición.
const familias = new Map([['base','Tornillón'],['collarin','Collarín'],['vertical','Parante']])
const mm = valor => Math.round(valor * 1000)
export function encuentros(piezas, filas = []) {
  const ejes = new Map()
  const porFila = new Map(filas.map(f => [mm(f.z), f]))
  const ids = new Set(), ambiguos = new Set()
  for (const {id,categoria,x,y,z=0,largo} of piezas) {
    if (ids.has(id)) ambiguos.add(id)
    ids.add(id)
    if (!familias.has(categoria) || ![x,y,z,largo].every(Number.isFinite)) continue
    const inicio = mm(y), fin = mm(y+largo)
    if (fin <= inicio) continue
    const clave = [categoria,mm(x),mm(z)].join('/')
    if (!ejes.has(clave)) ejes.set(clave, {categoria,x:mm(x),z:mm(z),tramos:[]})
    ejes.get(clave).tramos.push({inicio,fin,id})
  }
  const resultados = []
  for (const {categoria,x,z,tramos} of ejes.values()) {
    tramos.sort((a,b)=>a.inicio-b.inicio || a.fin-b.fin)
    let grupo
    for (const t of tramos) {
      if (!grupo || t.inicio >= grupo.fin) {
        grupo = {inicio:t.inicio,fin:t.fin,ids:[t.id],exacto:true}
        continue
      }
      if (grupo.ids.length === 1) resultados.push(grupo)
      grupo.ids.push(t.id)
      grupo.exacto &&= t.inicio === grupo.inicio && t.fin === grupo.fin
      grupo.fin = Math.max(grupo.fin,t.fin)
      Object.assign(grupo,{x,z,familia:familias.get(categoria),fila:porFila.get(z)})
    }
  }
  for (const r of resultados) r.seleccionable = r.ids.every(id => id != null && !ambiguos.has(id))
  return resultados.sort((a,b)=>a.z-b.z || a.x-b.x || a.inicio-b.inicio)
}
