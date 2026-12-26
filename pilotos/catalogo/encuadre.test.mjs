import assert from 'node:assert/strict'
import {distanciaEncuadre} from '../../public/visualizador/encuadre.mjs'

const ejes = [[1,0,0],[0,1,0],[0,0,1]]
const caja = {min:[1,-2,-3],max:[11,2,3],center:[6,0,0]}
const calcular = (aspecto, distancia=1, base=ejes) =>
  distanciaEncuadre(caja,base,aspecto,90,distancia)
const cerca = (a,b) => assert.ok(Math.abs(a-b)<1e-9)
cerca(calcular(.5),3+1.12*10)
cerca(calcular(4),3+1.12*2)
cerca(calcular(.5,1,[ejes[2],ejes[1],[-1,0,0]]),5+1.12*6)
assert.equal(calcular(1,50),50)
assert.equal(calcular(0,8),8)
assert.equal(calcular(Infinity,8),8)
for(const aspecto of [360/780,390/780,1,16/9]){
  const r=Math.SQRT1_2
  const d=calcular(aspecto,1,[[r,0,-r],[0,1,0],[r,0,r]])
  for(const x of [-5,5]) for(const z of [-3,3]) {
    const fondo=d-(x+z)*r
    assert.ok(fondo>0 && Math.abs((x-z)*r)/(aspecto*fondo)<.9 && 2/fondo<.9)
  }
}
console.log('Encuadre de perspectiva OK')
