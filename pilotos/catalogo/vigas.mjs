// Control geométrico de vigas en alzado X. La matriz externa usa mm y
// cuatro bordes distintos del PDF (dos largos y dos inferiores más cortos).
// No atribuye al plano la referencia comercial del editor.
export function cotejarVigas(piezas, registros) {
  const pendientes = new Map(), usados = new Set()
  for (const {x,y,z,largo,bordes} of registros) {
    if (![x,y,z,largo].every(Number.isSafeInteger) || largo<=0 ||
        !Array.isArray(bordes) || bordes.length!==4) throw Error('Registro incompleto')
    for (const id of bordes) {
      if (typeof id!=='string' || !id.trim() || usados.has(id)) throw Error('Borde ausente o repetido')
      usados.add(id)
    }
    const clave=[x,y,z,largo].join('/')
    if (pendientes.has(clave)) throw Error('Registro repetido')
    pendientes.set(clave,{x,y,z,largo})
  }
  const sinTrazo=[], coincidentes=[]
  for (const p of piezas) {
    if (p.categoria!=='vigaPuente' || p.orientacion!=='x') continue
    const coords=[p.x,p.y,p.z,p.largo]
    if (!coords.every(Number.isFinite) || p.largo<=0) throw Error('Viga sin geometría')
    const clave=coords.map(v=>Math.round(1000*v)).join('/')
    if (pendientes.delete(clave)) coincidentes.push(p.id)
    else sinTrazo.push(p.id)
  }
  return {coincidentes,sinTrazo,sinPieza:[...pendientes.values()]}
}
