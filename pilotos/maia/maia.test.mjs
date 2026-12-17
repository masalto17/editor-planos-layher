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
 assert.equal(coincidencias(doc.piezas,doc.filas).reduce((n,g)=>n+g.pares.length,0),a*(b+1))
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

import {coincidencias} from '../../src/modelo/coincidencias.js'
const geometria = coincidencias(inicial.piezas,inicial.filas)
assert.deepEqual(geometria.map(g=>g.fila),['A','B','C','D','E'])
assert.ok(geometria.every(g=>g.nivel===1500 && g.pares.length===6 && g.pares.every(p=>p.completa)))
const viga=Object.freeze({id:'v',categoria:'vigaPuente',x:0,y:1.5,z:0,largo:2.57})
const horizontal=Object.freeze({...viga,id:'h',categoria:'horizontalO'})
for(const cambio of [{x:2.57},{x:-2.57},{z:0.001},{y:1.501},{orientacion:'z'},{largo:NaN},{categoria:'stringer'}])
  assert.deepEqual(coincidencias([viga,{...horizontal,...cambio}]),[])
const lateral=coincidencias([{...horizontal,orientacion:'z',z:-1,categoria:'horizontalU'},{...viga,orientacion:'z'}])
assert.deepEqual(lateral[0].pares,[{desde:0,hasta:1570,completa:false,ids:['v','h']}])
assert.equal(coincidencias([viga,{...horizontal,x:1e-12}])[0].pares[0].completa,true)
console.log('Coincidencias · 30 pares completos en 5 filas y casos de borde OK')

import {recuperar} from '../../src/modelo/conjunto.js'
const combinado=proyecto(pedido,'cerca',['10','8,25',3])
const origen=recuperar(migrarDiseno(JSON.parse(JSON.stringify(combinado.doc))).maia)
assert.deepEqual(origen.volumenes,[[0,0,15420,10280,1500],[-2570,7710,2570,2570,10000],[15420,7710,2570,2570,10000],[0,0,15420,10280,8250]])
assert.equal(origen.total,20560)
assert.equal(recuperar(inicial.maia),null)
assert.equal(recuperar({conjunto:{...origen,fila:-1}}),null)
assert.deepEqual(combinado.items,proyecto(pedido).items)
assert.equal(combinado.doc.piezas.length,inicial.piezas.length)
for(const datos of [[10,8,4],[10,1.5,0],[0,8,0],[10,8,.5],['',8,0]])
 assert.throws(()=>proyecto(pedido,'cerca',datos))
assert.equal(recuperar(proyecto(pedido,'max',[10,8,0]).doc.maia).total,17990)
console.log('Conjunto · geometría, límites, persistencia y despiece OK')

import {editarConjunto,ampliar} from '../../src/modelo/conjunto.js'
import {escena} from '../../src/modelo/escena3d.js'
const vigente=editarConjunto(combinado.doc.maia,['11','9,5'],2)
assert.equal(vigente.conjunto.techo,9500)
assert.equal(combinado.doc.maia.conjunto.techo,8250)
assert.throws(()=>editarConjunto(vigente,['1','8'],1))
assert.throws(()=>editarConjunto(vigente,['11','8'],4))
const limites={xMin:0,xMax:0,yMin:0,yMax:0}
ampliar(limites,recuperar(vigente))
assert.deepEqual(limites,{xMin:-2.57,xMax:17.99,yMin:0,yMax:11})
const vista=escena(combinado.doc.piezas,recuperar(vigente))
assert.equal(vista.cantidad,502)
assert.equal(vista.trazos.filter(t=>t.concepto).length,11)
assert.equal(escena(combinado.doc.piezas.slice(1),null).cantidad,501)
assert.deepEqual(escena([{categoria:'vertical',x:2,y:1,z:4,largo:2}],null).trazos[0].puntos,[[2,1,4],[2,3,4]])
