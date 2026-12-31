import assert from 'node:assert/strict'
import {cotejarVigas as cotejo} from './vigas.mjs'
const p={id:'v',categoria:'vigaPuente',orientacion:'x',x:2.57,y:1,z:0,largo:2.57}
const r={x:2570,y:1000,z:0,largo:2570,bordes:['a','b','c','d']}
assert.deepEqual(cotejo([p],[r]),{coincidentes:['v'],sinTrazo:[],sinPieza:[]})
for(const cambio of [{y:0.5},{z:2.57},{x:0},{largo:1.57},{orientacion:'z'},{categoria:'horizontalO'}]){
 const t=cotejo([{...p,...cambio}],[r])
 assert.equal(t.coincidentes.length,0)
 assert.equal(t.sinPieza.length,1)
}
assert.deepEqual(cotejo([p,{...p,id:'otra'}],[r]).sinTrazo,['otra'])
assert.throws(()=>cotejo([],[r,{...r,y:500}]),/Borde/)
assert.throws(()=>cotejo([],[{...r,bordes:['1','2']}]),/incompleto/)
assert.throws(()=>cotejo([],[r,{...r,bordes:['1','2','3','4']}]),/Registro repetido/)
assert.throws(()=>cotejo([{...p,y:null}],[r]),/geometría/)
