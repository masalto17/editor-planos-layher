import assert from 'node:assert/strict'
import { compararStringers } from './stringers.mjs'
for (const n of [1, 7, 100]) {
  assert.deepEqual(compararStringers(n), compararStringers(n, 'tarima4'))
  for (const [opcion, tipo, cantidad] of [
    ['tarima4','tarima',4], ['tarima3','tarima',3], ['individual5','individual',5]
  ]) {
    const r = compararStringers(n, opcion)
    assert.deepEqual(r.referencia, {tipo:'individual', porModulo:5, total:5*n})
    assert.deepEqual(r.presupuesto, {tipo, porModulo:cantidad, total:n*cantidad})
    assert.equal(r.difiereDelPlano, tipo === 'tarima')
  }
}
for (const n of [0, -2, 1.5, NaN, '4', Number.MAX_SAFE_INTEGER])
  assert.throws(() => compararStringers(n), RangeError)
for (const opcion of ['tarima', 'constructor', null, ['individual5']])
  assert.throws(() => compararStringers(1, opcion), RangeError)
console.log('Comparación de cantidades OK')
