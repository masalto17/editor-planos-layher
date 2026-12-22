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

import { compararDocumento } from './stringers.mjs'
import { desdeRelevamiento } from './relevamiento.mjs'
const ejemplo = desdeRelevamiento({
  nombre:'QA',filasXZ:{A:0,B:1,C:2},
  tramos:['A','B','C'].map(f=>['VP257',f,0,1500]),
  perfiles:['A','B'].map(fila=>({fila,col:0,nivel:1500,ejes:[90,690,1290,1890,2490]}))
})
const antes=JSON.stringify(ejemplo)
assert.equal(compararDocumento(ejemplo).presupuesto.total,8)
assert.equal(compararDocumento(ejemplo,'tarima3').presupuesto.total,6)
assert.equal(compararDocumento(ejemplo,'individual5').referencia.total,10)
assert.equal(JSON.stringify(ejemplo),antes)
const ps=ejemplo.piezas
for(const piezas of [[],ps.slice(1),ps.slice(0,-1),[...ps,ps[0]],[...ps,ps[3]]])
  assert.throws(()=>compararDocumento({piezas}))
for(const cambio of [{x:.1},{y:1.51},{orientacion:'x'},{largo:2},{z:NaN}])
  assert.throws(()=>compararDocumento({piezas:ps.map((p,i)=>i===3?{...p,...cambio}:p)}))
