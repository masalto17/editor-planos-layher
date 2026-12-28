import assert from 'node:assert/strict'
import {cotejarDiagonales} from './trazos.mjs'
const p={id:1,categoria:'diagonal',x1:0,y1:1,x2:2,y2:3,z:0}
const r=new Map([[0,{x0:0,y0:50,escala:10,retiro:1,pagina:1}]])
const a={pagina:1,puntos:[1,39,19,19]}, b={pagina:1,puntos:[19,21,1,41]}
const probar=(ps=[p],ts=[a,b])=>cotejarDiagonales(ps,r,ts,1)
assert.ok(probar().resultados[0].coincide)
assert.ok(probar([{...p,x1:2,y1:3,x2:0,y2:1}]).resultados[0].coincide)
for(const ts of [[a],[a,a],[a,b,a],[a,{...b,pagina:2}]])
  assert.equal(probar([p],ts).resultados[0].coincide,false)
assert.ok(probar([p,{...p,id:2}]).resultados.every(d=>!d.coincide))
assert.equal(probar([{...p,y1:3,y2:1}]).sinAsignar.length,2)
assert.equal(probar([{...p,x2:3}]).sinAsignar.length,2)
assert.throws(()=>probar([{...p,z:1}]),/Fila/)
assert.throws(()=>probar([{...p,y2:NaN}]),/finito/)
console.log('Cotejo de extremos y sentido OK')
assert.equal(probar([p],[{pagina:1,puntos:[1,39,19,21]},{pagina:1,puntos:[1,41,19,19]}]).resultados[0].coincide,false)
