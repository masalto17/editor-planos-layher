import assert from 'node:assert/strict'
import {cotejarApoyos} from './apoyos.mjs'
const h={categoria:'horizontalO',x:0,y:.3,z:0,largo:2.57,orientacion:'x'}
const doc={piezas:[h,{...h,orientacion:'z'},{...h,y:.8,x:2.57}]}
const planta=[[0,0],[2570,0],[0,2570]]
const run=(alzado,otros={})=>cotejarApoyos(doc,{nivelMm:300,planta,alzado,declarados:2,...otros})
const r=run([...planta,[0,0]])
assert.equal(r.nodos,3)
assert.equal(r.desvio,1)
assert.deepEqual(r.diferencias,[])
assert.deepEqual(r.repetidas,[{x:0,z:0,planta:1,alzado:2,modelo:1}])
assert.equal(run([[0,0],[2570,0],[0,2571]]).diferencias.length,2)
assert.equal(run(planta,{declarados:3}).desvio,0)
assert.throws(()=>run([]))
assert.throws(()=>run([[0,NaN]]))
assert.throws(()=>run(planta,{nivelMm:0}))
console.log('Cotejo de posiciones OK')
import { revisarConteo } from './apoyos.mjs'
const evidencia={nivelMm:300,planta,alzado:[...planta,planta[0]],declarados:2}
const confirmado=revisarConteo(doc,evidencia,3)
assert.equal(confirmado.desvio,1)
assert.equal(confirmado.desvioOperativo,0)
assert.equal(confirmado.coincideConReferencia,true)
assert.equal(confirmado.repetidas.length,1)
assert.equal(revisarConteo(doc,evidencia,4).coincideConReferencia,false)
assert.equal(revisarConteo({...doc,piezas:[h]},evidencia,3).desvioOperativo,-1)
assert.equal(revisarConteo(doc,{...evidencia,planta:[[0,0],[2570,0],[0,2571]]},3).coincideConReferencia,false)
assert.throws(()=>revisarConteo(doc,evidencia,null))
