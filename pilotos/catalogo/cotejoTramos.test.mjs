import assert from 'node:assert/strict'
import {cotejar} from './cotejoTramos.mjs'
import {desdeRelevamiento} from './relevamiento.mjs'
const fuente={nombre:'Prueba',filasXZ:{A:0,B:1},tramos:[
 ['HO257','A',0,200,'z'],['HO257','A',1,200,'z'],
 ['D257x200','B',0,200,'x',false],['CEL257','A',2,1700],
 ['VP257','A',1,1700],['VP257','B',1,1700]],
 perfiles:[{fila:'A',col:1,nivel:1700,ejes:[100,500]}]}
const doc=desdeRelevamiento(fuente)
function prueba(editar){
 const copia=structuredClone(doc)
 editar(copia.piezas,copia.filas)
 return cotejar(fuente,copia).diferencias.map(t=>t.faltan).sort()
}
assert.deepEqual(prueba(p=>{
 const d=p[2]
 ;[d.x1,d.x2]=[d.x2,d.x1]
 ;[d.y1,d.y2]=[d.y2,d.y1]
 p.reverse()
}),[])
for(const editar of [
 p=>p[0].x=p[1].x,p=>p[1].orientacion='x',p=>p[2].z=0,
 p=>[p[2].y1,p[2].y2]=[p[2].y2,p[2].y1],
 p=>p[3].alto+=.001,p=>p[4].ref='otro',p=>p[5].peso++,
 p=>p[6].x+=.001,p=>p[7].y+=.001,(_,f)=>f[1].z=3
])assert.deepEqual(prueba(editar),[-1,1])
assert.deepEqual(prueba(p=>p.pop()),[1])
assert.deepEqual(prueba(p=>p.push(p[0])),[-1])
assert.throws(()=>prueba(p=>p[2].x1=null),/Coordenada/)
console.log('Cotejo por tramo y sentido OK')
