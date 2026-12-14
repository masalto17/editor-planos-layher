import assert from 'node:assert/strict'
import {proyecto,interpretar} from '../../src/modelo/maia.js'
import {migrarDiseno} from '../../src/modelo/entidades.js'
const pedido=interpretar('15 por 10 piso a 1,50')
assert.throws(()=>interpretar('15 por 10 piso a 1,50 con torres'))
assert.throws(()=>proyecto([0,10,1.5]))
assert.throws(()=>proyecto([10,10,Infinity]))
assert.equal(proyecto(pedido,'max').a,5)
assert.equal(proyecto(pedido,'min').b,4)
for(let a=1;a<=20;a++)for(let b=1;b<=10;b++){
 const r=proyecto([(a*2.57).toFixed(2),(b*2.57).toFixed(2),'1,5'])
 assert.deepEqual(r.errors,[])
 const doc=migrarDiseno(JSON.parse(JSON.stringify(r.doc)))
 assert.equal(doc.filas.length,b+1)
 assert.equal(new Set(doc.piezas.map(p=>p.id)).size,doc.piezas.length)
 assert.equal(doc.maia.aprobado,false)
 assert.equal(doc.piezas.filter(p=>p.categoria==='base').length,(a+1)*(b+1))
 assert.equal(doc.piezas.filter(p=>p.categoria==='stringer').length,a*b*5)
}
console.log('200 grillas · importación y geometría OK')
assert.deepEqual(interpretar('15 de boca por 10 de fondo, piso a 1,50'),pedido)
assert.deepEqual(interpretar('Escenario 15 metros de ancho por 10 metros de profundidad, piso a 1 coma 50'),pedido)
assert.throws(()=>interpretar('15 de boca por 10 de fondo, piso a 1,50 con PA'))


import {conOrigen, origenMaia} from '../../src/modelo/borrador.js'
const inicial=proyecto(pedido).doc
const copia=JSON.parse(JSON.stringify(conOrigen({nombre:'Renombrado',piezas:inicial.piezas},origenMaia(inicial))))
assert.deepEqual(origenMaia(migrarDiseno(copia)),inicial.maia)
assert.equal(origenMaia({...copia,maia:{aprobado:true}}).aprobado,false)
assert.deepEqual(origenMaia({piezas:copia.piezas}).pendientes,inicial.maia.pendientes)
assert.deepEqual(conOrigen({piezas:[]},null),{piezas:[]})
assert.equal(origenMaia({piezas:[],maia:inicial.maia}).aprobado,false)
