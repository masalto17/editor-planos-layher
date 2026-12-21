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
// El cordón superior también ocupa el vano, en X y en Z.
for(const eje of ["x","z"]){
 const cel=["CEL257","A",0,500,eje]
 for(const tipo of ["HO257","VP257","CEL257"]){
   const otra=[tipo,"A",0,1000,eje]
   assert.throws(()=>crear(cel,otra),/Tramo repetido/)
   assert.throws(()=>crear(otra,cel),/Tramo repetido/)
 }
 assert.equal(crear(cel,["HO257","A",0,1000,eje==="x"?"z":"x"],["HO257","A",0,1500,eje]).piezas.length,3)
}
console.log('Relevamiento OK')

const perfil={fila:'A',col:0,nivel:1500,ejes:[100,900]}
const vigas=[['VP257','A',0,1500],['VP257','B',0,1500]]
const piloto=(perfiles,tramos=vigas)=>desdeRelevamiento({nombre:'QA',filasXZ:{A:0,B:1},tramos,perfiles})
const prueba=piloto([perfil])
assert.deepEqual(prueba.piezas.slice(2).map(p=>[p.tipoId,p.x,p.y,p.z,p.orientacion]),
 [['STR257',.1,1.5,0,'z'],['STR257',.9,1.5,0,'z']])
assert.ok(parseDesign(JSON.stringify(prueba)).items.every(i=>i.rendered))
assert.throws(()=>piloto([perfil,perfil]),/repetido/)
for(const ejes of [[],[0],[2570],[-1],[90.5],[NaN],[null]])assert.throws(()=>piloto([{...perfil,ejes}]))
for(const extremo of [[],[['VP257','B',0,2000]],[['VP257','B',1,1500]],[['HO257','B',0,1500]],[['VP257','A',0,1500,'z']]]){
 assert.throws(()=>piloto([perfil],[vigas[0],...extremo]),/extremo/)
}
assert.throws(()=>piloto([{...perfil,fila:'C'}]),/Vano/)
console.log('Perfiles OK')

import {medirPerfiles} from './cotas.mjs'
const copia=JSON.stringify(prueba)
const cotas=medirPerfiles(prueba,1600)
assert.deepEqual(cotas,prueba.piezas.slice(2).map(p=>({
 id:p.id,baseMm:1555,topeMm:1635,asientoMm:55,sobrePisoMm:35
})))
assert.equal(medirPerfiles(prueba,1635)[0].sobrePisoMm,0)
assert.equal(medirPerfiles(prueba,1650)[0].sobrePisoMm,-15)
assert.deepEqual(medirPerfiles(doc,0),[])
assert.throws(()=>medirPerfiles(prueba))
assert.equal(JSON.stringify(prueba),copia)
console.log('Cotas OK')
