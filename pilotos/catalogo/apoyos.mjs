// Cotejo gráfico en mm. Los extremos son nodos del dibujo, no bases certificadas.
// Recibe posiciones ya referidas a la misma grilla. No ajusta ni borra piezas.
export function cotejarApoyos(doc, { planta, alzado, declarados, nivelMm }) {
  if (!Number.isSafeInteger(nivelMm) || !Number.isSafeInteger(declarados) || declarados < 0)
    throw Error('Nivel o cantidad inválida')
  const mm = v => {
    if (!Number.isFinite(v) || !Number.isSafeInteger(Math.round(v*1000))) throw Error('Coordenada inválida')
    return Math.round(v*1000)
  }
  const nodos = new Map()
  for (const p of doc.piezas) {
    if (p.categoria !== 'horizontalO' || mm(p.y) !== nivelMm) continue
    if (!['x','z'].includes(p.orientacion) || mm(p.largo) <= 0) throw Error('Tramo inválido')
    const x=mm(p.x), z=mm(p.z), largo=mm(p.largo)
    for (const [a,b] of [[x,z],[x+(p.orientacion==='x'?largo:0),z+(p.orientacion==='z'?largo:0)]])
      nodos.set([a,b].join('/'),[a,b])
  }
  if (!nodos.size || !planta.length || !alzado.length) throw Error('Sin evidencia en una vista')
  const mapa = new Map()
  for (const [vista,puntos] of Object.entries({planta,alzado,modelo:[...nodos.values()]})) {
    for (const par of puntos) {
      if (!Array.isArray(par)||par.length!==2||!par.every(Number.isSafeInteger)) throw Error('Posición inválida')
      const [x,z]=par, clave=par.join('/')
      if (!mapa.has(clave)) mapa.set(clave,{x,z,planta:0,alzado:0,modelo:0})
      mapa.get(clave)[vista]++
    }
  }
  const posiciones=[...mapa.values()].sort((a,b)=>a.z-b.z||a.x-b.x)
  const diferencias=posiciones.filter(p=>!p.planta||!p.alzado||!p.modelo)
  const repetidas=posiciones.filter(p=>p.planta>1||p.alzado>1)
  return {posiciones,diferencias,repetidas,nodos:nodos.size,desvio:nodos.size-declarados}
}

// Mantener separado el dato de la memoria del recuento operativo confirmado.
export function revisarConteo(doc, evidencia, confirmados) {
  if (!Number.isSafeInteger(confirmados) || confirmados <= 0) throw Error('Cantidad confirmada inválida')
  const r = cotejarApoyos(doc, evidencia)
  return {...r, declarados: evidencia.declarados, confirmados,
    desvioOperativo: r.nodos - confirmados,
    coincideConReferencia: r.nodos === confirmados && r.diferencias.length === 0}
}
