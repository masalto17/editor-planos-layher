import assert from 'node:assert/strict'
import {encuentros} from '../../src/modelo/encuentros.js'
const p=(id,y,largo=1,categoria='vertical')=>({id,x:0,z:1,y,largo,categoria})
const fila={id:'B',z:1}
const originales=[p(1,0),p(2,1),p(3,0,1,'base'),p(4,0,1,'collarin')]
assert.deepEqual(encuentros(originales),[])
const muestra=Object.freeze([...originales,p(5,0),p(6,0,1,'base'),p(7,0,1,'collarin')])
const grupos=encuentros(muestra,[fila])
assert.equal(grupos.length,3)
assert.ok(grupos.every(g=>g.exacto && g.ids.length===2 && g.seleccionable && g.fila===fila))
const solapes=encuentros([p(1,-1),p(2,-.5),p(3,.2),p(4,1.2),p(5,1.2)])
assert.equal(solapes.length,2)
assert.deepEqual(solapes[0].ids,[1,2,3])
assert.equal(solapes[0].exacto,false)
assert.equal(solapes[0].inicio,-1000)
assert.equal(solapes[0].fin,1200)
assert.ok(solapes[1].exacto)
assert.equal(encuentros([p(1,0),p(1,0)])[0].seleccionable,false)
assert.equal(encuentros([p(1,0),p(2,0),p(1,2)])[0].seleccionable,false)
assert.equal(encuentros([p(1,0),p(undefined,0)])[0].seleccionable,false)
for(const cambio of [{z:1.001},{x:.001},{y:1},{y:NaN},{largo:0},{largo:-1},{categoria:'horizontalO'}])
 assert.deepEqual(encuentros([p(1,0),{...p(2,0),...cambio}]),[])
assert.equal(encuentros([p(1,0),{...p(2,0),x:.0001}]).length,1)
console.log('Coincidencias verticales OK')
