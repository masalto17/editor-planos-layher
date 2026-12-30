import assert from 'node:assert/strict'
import {plantaBase} from './plantaBase.mjs'
const reg={origenX:10,origenZ:40,escala:10,signoZ:-1,nivelMm:200,tolerancia:1}
const pieza={categoria:'horizontalO',x:0,z:0,y:.2,largo:2.57,tipoId:'HO257',ref:'2607.257'}
const x={...pieza,id:1,orientacion:'x'},z={...pieza,id:2,orientacion:'z'}
const b=[[35,39.5,11,39.5],[11,40.5,35,40.5],[9.5,15,9.5,39],[10.5,39,10.5,15]]
const ver=(ps=[x,z],bs=b,r=reg)=>plantaBase(ps,bs,r)
const ok=ver([x,z,{...z,y:2.2}])
assert.equal(ok.tramos.length,2)
assert.equal(ok.nodos,3)
assert.ok(ok.tramos.every(t=>t.coincide))
assert.equal(ok.sinAsignar.length,0)
for(const cambio of [{x:2.57},{y:.7},{orientacion:'x'},{ref:'otro'},{largo:2.56}]){
 const t=ver([x,{...z,...cambio}])
 assert.equal(t.tramos.filter(s=>s.coincide).length<2,true)
}
assert.ok(ver([z,z]).tramos.every(t=>!t.coincide))
assert.ok(!ver([x],[b[0],b[0]]).tramos[0].coincide)
assert.equal(ver([z],b,{...reg,signoZ:1}).sinAsignar.length,4)
assert.throws(()=>ver([],[[0,0,1,1]]),/ortogonales/)
assert.throws(()=>ver([],[],{...reg,escala:0}),/Registro/)
console.log('Planta base por pares de bordes OK')
