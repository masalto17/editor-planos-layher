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
