// Comparación de cantidades para presupuesto. Nunca modifica el plano,
// asigna cargas, genera posiciones ni convierte perfiles en tarimas.
export function compararStringers(modulos, opcion = 'tarima4') {
  const porModulo = { tarima4: 4, tarima3: 3, individual5: 5 }
  if (!Object.hasOwn(porModulo, opcion) || typeof opcion !== 'string')
    throw new RangeError('Opción desconocida')
  if (!Number.isSafeInteger(modulos) || modulos < 1 || !Number.isSafeInteger(modulos * 5))
    throw new RangeError('Cantidad de módulos inválida')
  const cantidad = porModulo[opcion]
  return {
    referencia: { tipo: 'individual', porModulo: 5, total: modulos * 5 },
    presupuesto: {
      tipo: opcion === 'individual5' ? 'individual' : 'tarima',
      porModulo: cantidad, total: modulos * cantidad
    },
    difiereDelPlano: opcion !== 'individual5'
  }
}

// Solo el patrón de referencia VP257 en X y STR257 en Z.
// No deducir módulos a partir de un total ni rellenar huecos.
export function compararDocumento(doc, opcion) {
  const mm = n => {
    if (!Number.isFinite(n)) throw Error('Coordenada inválida')
    return Math.round(n * 1000)
  }
  const vigas = new Map()
  const grupos = new Map()
  for (const p of doc.piezas) {
    if (p.tipoId !== 'VP257' || p.orientacion !== 'x') continue
    if (p.categoria !== 'vigaPuente' || mm(p.largo) !== 2570) throw Error('Viga incompatible')
    const x = mm(p.x), z = mm(p.z), y = mm(p.y)
    const clave = [x,y,z].join('/')
    if (vigas.has(clave)) throw Error('Viga repetida')
    vigas.set(clave, {x,y,z})
  }
  for (const p of doc.piezas) {
    if (p.categoria !== 'stringer' && p.tipoId !== 'STR257') continue
    if (p.categoria !== 'stringer' || p.tipoId !== 'STR257' || p.orientacion !== 'z' || mm(p.largo) !== 2570)
      throw Error('Perfil fuera del patrón de referencia')
    const x = mm(p.x), z = mm(p.z), y = mm(p.y)
    const candidatas = [...vigas.values()].filter(v =>
      v.y === y && v.z === z && v.x < x && x < v.x + 2570 && vigas.has([v.x,y,z+2570].join('/')))
    if (candidatas.length !== 1) throw Error('Falta identificar un único par de vigas')
    const v = candidatas[0]
    const clave = [v.x,y,z].join('/')
    if (!grupos.has(clave)) grupos.set(clave, new Set())
    const ejes = grupos.get(clave)
    if (ejes.has(x)) throw Error('Perfil repetido')
    ejes.add(x)
  }
  for (const ejes of grupos.values()) {
    const xs = [...ejes].sort((a,b) => a-b)
    if (xs.length !== 5 || xs.some((x,i) => x !== xs[0] + 600*i))
      throw Error('El vano no coincide con el patrón de cinco perfiles')
  }
  return { modulosConPerfiles: grupos.size, ...compararStringers(grupos.size, opcion) }
}
