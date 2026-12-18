import assert from 'node:assert/strict'
import {desdeRelevamiento} from './relevamiento.mjs'
import {parseDesign} from '../../public/visualizador/model.mjs'
import {migrarDiseno} from '../../src/modelo/entidades.js'
// Datos sintéticos exclusivamente para probar el contrato de importación.
const crear=(...tramos)=>desdeRelevamiento({nombre:'QA',filasXZ:{A:0,B:1},tramos})
const h=['HO257','A',0,500]
const doc=crear(h,[...h,'z'],['D257x200','B',1,500,'x',false],['VP257','B',0,2000],['CEL257','A',1,2500])
assert.equal(doc.version,'2.1')
assert.equal(doc.filas[1].z,2.57)
assert.deepEqual(doc.piezas.map(p=>p.ref),['2607.257','2607.257','2620.257','2624.257','2.656.257'])
assert.equal(doc.piezas[2].y1,2.5)
assert.equal(doc.piezas[2].y2,.5)
const json=JSON.stringify(doc)
assert.equal(migrarDiseno(JSON.parse(json)).piezas.length,5)
assert.ok(parseDesign(json).items.every(i=>i.rendered))
assert.throws(()=>crear(h,h))
assert.throws(()=>crear(h,['VP257','A',0,500]))
for(const x of [['HO257','Q',0,500],['HO257','B',1,0,'z'],['?', 'A',1,0],['HO257','A',1,NaN],['V200','A',0,0],['HO257','A',.5,0]])assert.throws(()=>crear(x))
console.log('Relevamiento OK')
