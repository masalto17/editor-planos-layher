// Ejes nominales del modelo en mm. No evalúa perfiles físicos ni capacidad.
const mm = m => Math.round(m * 1000)
const horizontales = new Set(['horizontalO','horizontalU','horizontalUT14'])

export function coincidencias(piezas, filas = []) {
  const nombres = new Map(filas.map(f => [mm(f.z), f.nombre || f.id]))
  const ejes = new Map()
  for (const p of piezas) {
    const viga = p.categoria === 'vigaPuente'
    if (!viga && !horizontales.has(p.categoria)) continue
    const {x,y,z=0,largo,orientacion:dir='x'} = p
    if (!['x','z'].includes(dir) || ![x,y,z,largo].every(Number.isFinite) || largo <= 0) continue
    const nivel = mm(y), fijo = mm(dir==='x'?z:x)
    const inicio = mm(dir==='x'?x:z)
    const key = [dir,nivel,fijo].join('/')
    if (!ejes.has(key)) ejes.set(key,{dir,nivel,fijo,vigas:[],barras:[]})
    const eje = ejes.get(key)
    ;(viga ? eje.vigas : eje.barras).push({inicio,fin:inicio+mm(largo),id:p.id})
  }
  const grupos = []
  for (const {dir,nivel,fijo,vigas,barras} of ejes.values()) {
    if (!vigas.length || !barras.length) continue
    const pares = []
    barras.sort((a,b)=>a.inicio-b.inicio)
    for (const v of vigas) for (const h of barras) {
      if (h.inicio>=v.fin) break
      const desde=Math.max(h.inicio,v.inicio), hasta=Math.min(h.fin,v.fin)
      if (hasta<=desde) continue
      pares.push({desde,hasta,completa:v.inicio===h.inicio&&v.fin===h.fin,ids:[v.id,h.id]})
    }
    if (pares.length) grupos.push({dir,nivel,fijo,fila:dir==='x'?nombres.get(fijo):null,
      pares:pares.sort((a,b)=>a.desde-b.desde || a.hasta-b.hasta)})
  }
  return grupos.sort((a,b)=>a.nivel-b.nivel || a.dir.localeCompare(b.dir) || a.fijo-b.fijo)
}
